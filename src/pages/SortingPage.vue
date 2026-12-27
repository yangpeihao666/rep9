<script setup lang="ts">
/** 专题 1：排序。单算法播放 + 双算法同数据竞速（按进度比例同步帧）。 */
import { computed, ref } from 'vue'
import Player from '../components/Player.vue'
import BarChart from '../components/BarChart.vue'
import { sortAlgorithms, type SortFrame } from '../algorithms/sorting'
import type { StepFrame } from '../engine/types'

const algoId = ref('bubble')
const compareId = ref('quick')
const compareMode = ref(false)
const size = ref(16)
const customText = ref('')
const error = ref('')

function genRandom(n: number): number[] {
  return Array.from({ length: n }, () => 5 + Math.floor(Math.random() * 95))
}
const data = ref<number[]>(genRandom(size.value))

const algo = computed(() => sortAlgorithms.find((a) => a.id === algoId.value)!)
const algoB = computed(() => sortAlgorithms.find((a) => a.id === compareId.value)!)
const frames = computed(() => algo.value.fn(data.value))
const framesB = computed(() => algoB.value.fn(data.value))

/** 竞速帧：总步数取两者较大者，各自按进度比例取帧，保证同进度同步 */
interface RaceData {
  a: SortFrame
  b: SortFrame
}
const raceFrames = computed<StepFrame<RaceData>[]>(() => {
  const fa = frames.value
  const fb = framesB.value
  const total = Math.max(fa.length, fb.length)
  const pick = (fs: SortFrame[], i: number) =>
    fs[total <= 1 ? 0 : Math.round((i / (total - 1)) * (fs.length - 1))]
  return Array.from({ length: total }, (_, i) => {
    const a = pick(fa, i)
    const b = pick(fb, i)
    return {
      data: { a, b },
      description: `${algo.value.name}：${a.description}　｜　${algoB.value.name}：${b.description}`,
      counters: {
        [`${algo.value.name} 比较`]: a.counters?.['比较'] ?? 0,
        [`${algo.value.name} 交换`]: a.counters?.['交换'] ?? 0,
        [`${algoB.value.name} 比较`]: b.counters?.['比较'] ?? 0,
        [`${algoB.value.name} 交换`]: b.counters?.['交换'] ?? 0,
      },
    }
  })
})

function regenerate(kind: 'random' | 'nearly' | 'reversed') {
  error.value = ''
  const n = size.value
  if (kind === 'random') {
    data.value = genRandom(n)
  } else if (kind === 'reversed') {
    data.value = Array.from({ length: n }, (_, i) => Math.round(((n - i) / n) * 95) + 5)
  } else {
    const arr = Array.from({ length: n }, (_, i) => Math.round(((i + 1) / n) * 95) + 5)
    // 随机扰动约 15% 的位置
    for (let k = 0; k < Math.max(1, Math.floor(n * 0.15)); k++) {
      const i = Math.floor(Math.random() * n)
      const j = Math.floor(Math.random() * n)
      ;[arr[i], arr[j]] = [arr[j], arr[i]]
    }
    data.value = arr
  }
}

function applyCustom() {
  const nums = customText.value
    .split(/[\s,，、]+/)
    .filter(Boolean)
    .map(Number)
  if (nums.length < 2 || nums.length > 60 || nums.some((v) => !Number.isFinite(v) || v < 0 || v > 999)) {
    error.value = '请输入 2~60 个 0~999 的数字，用逗号或空格分隔。'
    return
  }
  error.value = ''
  size.value = nums.length
  data.value = nums
}

const qa = [
  {
    q: '为什么实际库排序不用纯快排 / 纯归并？',
    a: '各取所长：Java Arrays.sort 对基本类型用双轴快排（快、原地），对对象用 TimSort（归并+插入，稳定且利用已有序片段）；C++ std::sort 是内省排序（快排打底，递归过深切堆排，小区间切插入）。核心思想：小 n 用插入、怕退化设兜底、要稳定用归并系。',
  },
  {
    q: '快排最坏 O(n²) 什么时候发生？怎么避免？',
    a: '每次分区都极不均衡时，如已有序数组取首/末元素作基准。避免：随机选基准、三数取中、或内省排序的深度兜底。注意「已有序」在业务里很常见，所以固定取末元素是真实事故源。',
  },
  {
    q: '稳定性有什么用？哪些排序稳定？',
    a: '相等元素保持原相对顺序，多关键字排序时可逐级排（如先按时间、再按金额，金额相同者时间序不乱）。稳定：冒泡、插入、归并、计数/基数。不稳定：选择、希尔、快排、堆排。',
  },
  {
    q: 'n 很大但只需前 10 名，怎么办？',
    a: '不要全排。用大小为 10 的小顶堆扫一遍：堆顶是当前第 10 名，比它大才入堆。O(n log 10) ≈ O(n)，空间 O(10)。数据流场景同理。',
  },
  {
    q: '比较排序的下界为什么是 Ω(n log n)？',
    a: 'n 个元素有 n! 种排列，每次比较至多排除一半，决策树高度至少 log2(n!) ≈ n log n。所以计数/基数/桶排序能突破，是因为它们不靠比较、利用了数值范围信息。',
  },
]
</script>

<template>
  <h1>排序算法</h1>
  <p class="page-sub">
    橙色 = 正在操作，紫色 = 正在比较，绿色 = 已就位。点击播放器后可用 ← → 单步、空格播放/暂停。
  </p>

  <div class="tabs">
    <button
      v-for="a in sortAlgorithms"
      :key="a.id"
      class="btn"
      :class="{ active: a.id === algoId }"
      @click="algoId = a.id"
    >{{ a.name }}</button>
  </div>

  <div class="toolbar">
    <label>
      规模 {{ size }}
      <input v-model.number="size" type="range" min="5" max="40" @change="regenerate('random')" />
    </label>
    <button class="btn" @click="regenerate('random')">随机生成</button>
    <button class="btn" @click="regenerate('nearly')">近乎有序</button>
    <button class="btn" @click="regenerate('reversed')">逆序</button>
    <label>
      自定义数组
      <input v-model="customText" type="text" placeholder="如 5,2,9,1,7" size="18" @keyup.enter="applyCustom" />
    </label>
    <button class="btn" @click="applyCustom">应用</button>
    <label>
      <input v-model="compareMode" type="checkbox" /> 对比模式
    </label>
    <label v-if="compareMode">
      对手
      <select v-model="compareId">
        <option v-for="a in sortAlgorithms" :key="a.id" :value="a.id">{{ a.name }}</option>
      </select>
    </label>
    <span v-if="error" class="error">{{ error }}</span>
  </div>

  <Player
    v-if="!compareMode"
    :frames="frames"
    :title="algo.name"
    :pseudocode="algo.pseudocode"
  >
    <template #default="{ frame }">
      <BarChart
        :data="frame.data"
        :active="frame.active"
        :compare="frame.compare"
        :done="frame.done"
      />
    </template>
  </Player>

  <Player
    v-else
    :frames="raceFrames"
    :title="`${algo.name} vs ${algoB.name}（同数据、按进度同步）`"
  >
    <template #default="{ frame }">
      <div class="race">
        <div>
          <p class="race-name">{{ algo.name }}（共 {{ frames.length }} 步）</p>
          <BarChart
            :data="frame.data.a.data"
            :active="frame.data.a.active"
            :compare="frame.data.a.compare"
            :done="frame.data.a.done"
          />
        </div>
        <div>
          <p class="race-name">{{ algoB.name }}（共 {{ framesB.length }} 步）</p>
          <BarChart
            :data="frame.data.b.data"
            :active="frame.data.b.active"
            :compare="frame.data.b.compare"
            :done="frame.data.b.done"
          />
        </div>
      </div>
    </template>
  </Player>

  <h2>{{ algo.name }}要点</h2>
  <ul class="points">
    <li v-for="p in algo.points" :key="p">{{ p }}</li>
  </ul>

  <h2>复杂度总表</h2>
  <table class="complexity">
    <thead>
      <tr><th>算法</th><th>平均</th><th>最好</th><th>最坏</th><th>空间</th><th>稳定性</th></tr>
    </thead>
    <tbody>
      <tr
        v-for="a in sortAlgorithms"
        :key="a.id"
        :class="{ current: a.id === algoId || (compareMode && a.id === compareId) }"
      >
        <td>{{ a.name }}</td>
        <td v-for="(c, i) in a.complexity" :key="i">{{ c }}</td>
      </tr>
    </tbody>
  </table>

  <h2>面试题</h2>
  <details v-for="item in qa" :key="item.q" class="qa">
    <summary>{{ item.q }}</summary>
    <div>{{ item.a }}</div>
  </details>
</template>

<style scoped>
.race {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 18px;
}
.race-name {
  margin: 0 0 4px;
  color: var(--muted);
  font-size: 13.5px;
}
@media (max-width: 720px) {
  .race {
    grid-template-columns: 1fr;
  }
}
</style>
