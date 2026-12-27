<script setup lang="ts">
/** 专题 2：查找。区间收缩高亮：区间外变暗，探查位置橙色，命中绿色。 */
import { computed, ref } from 'vue'
import Player from '../components/Player.vue'
import { searchAlgorithms } from '../algorithms/search'

const algoId = ref('binary')
const size = ref(15)
const withDup = ref(true)
const target = ref(0)

function genArray(n: number, dup: boolean): number[] {
  const arr: number[] = []
  let v = 3 + Math.floor(Math.random() * 8)
  for (let i = 0; i < n; i++) {
    arr.push(v)
    // 有重复模式：约 1/3 概率步长为 0
    v += dup && Math.random() < 0.33 ? 0 : 2 + Math.floor(Math.random() * 9)
  }
  return arr
}

const data = ref<number[]>(genArray(size.value, withDup.value))
target.value = data.value[Math.floor(data.value.length / 2)]

const algo = computed(() => searchAlgorithms.find((a) => a.id === algoId.value)!)
const frames = computed(() => algo.value.fn(data.value, target.value))

function regenerate() {
  data.value = genArray(size.value, withDup.value)
  target.value = data.value[Math.floor(data.value.length / 2)]
}
/** 演示未找到：取一个必然不在数组中的值（最大值 + 1 之类太好猜，取间隙值） */
function demoNotFound() {
  const set = new Set(data.value)
  for (let v = data.value[0] + 1; v < data.value[data.value.length - 1]; v++) {
    if (!set.has(v)) {
      target.value = v
      return
    }
  }
  target.value = data.value[data.value.length - 1] + 7
}
function demoDuplicate() {
  const counts = new Map<number, number>()
  for (const v of data.value) counts.set(v, (counts.get(v) ?? 0) + 1)
  const dup = [...counts.entries()].find(([, c]) => c > 1)
  if (dup) target.value = dup[0]
  else regenerate()
}

const qa = [
  {
    q: '二分查找 mid = (lo+hi)/2 有什么问题？',
    a: 'lo+hi 可能整数溢出（Java/C 里数组很大时）。写 lo+(hi-lo)/2，或无符号右移 (lo+hi)>>>1。Joshua Bloch 2006 年指出 JDK 的 binarySearch 就有这个藏了 9 年的 bug。',
  },
  {
    q: 'while (lo <= hi) 和 while (lo < hi) 怎么选？',
    a: '看区间定义：闭区间 [lo,hi] 用 <=，收缩时 hi=mid-1；左闭右开 [lo,hi) 用 <，收缩时 hi=mid。混用是死循环/漏查的头号来源——先定区间语义，再写循环条件。',
  },
  {
    q: '有序数组查重复元素个数，怎么做到 O(log n)？',
    a: '左边界（第一个）+ 右边界（最后一个），个数 = 右-左+1。命中时不返回、继续向一侧收缩是关键，见本页「左/右边界」演示。',
  },
  {
    q: '二分只能用在数组上吗？',
    a: '本质是「单调性 + 可判定」：答案空间单调时都能二分，如「最小的满足条件 x」（二分答案）、旋转数组查找、求平方根。前提不是数组有序，而是判定函数单调。',
  },
  {
    q: '哈希表 O(1) 了，为什么还要二分？',
    a: '二分支持范围查询（找第一个 ≥ x、区间计数）、有序遍历、找前驱后继，哈希都不行；且二分无哈希冲突/扩容抖动，内存紧凑。数据库 B+ 树、跳表本质都是多路/分层二分。',
  },
]
</script>

<template>
  <h1>查找算法</h1>
  <p class="page-sub">
    紫色底 = 当前搜索区间，橙色 = 本步探查位置，绿色 = 命中，区间外自动变暗——看区间怎么收缩。
  </p>

  <div class="tabs">
    <button
      v-for="a in searchAlgorithms"
      :key="a.id"
      class="btn"
      :class="{ active: a.id === algoId }"
      @click="algoId = a.id"
    >{{ a.name }}</button>
  </div>

  <div class="toolbar">
    <label>
      规模 {{ size }}
      <input v-model.number="size" type="range" min="7" max="24" @change="regenerate" />
    </label>
    <label><input v-model="withDup" type="checkbox" @change="regenerate" /> 含重复值</label>
    <button class="btn" @click="regenerate">换一组数据</button>
    <label>
      目标值
      <input v-model.number="target" type="number" style="width: 80px" />
    </label>
    <button class="btn" @click="demoDuplicate">演示重复值</button>
    <button class="btn" @click="demoNotFound">演示未找到</button>
    <span class="hint">{{ algo.needsSorted ? '本算法要求数组升序（已保证）' : '本算法不要求有序' }}</span>
  </div>

  <Player :frames="frames" :title="`${algo.name}：查找 ${target}`" :pseudocode="algo.pseudocode">
    <template #default="{ frame }">
      <div class="cells">
        <div
          v-for="(v, i) in frame.data.arr"
          :key="i"
          class="cell"
          :class="{
            outside: i < frame.data.lo || i > frame.data.hi,
            probe: i === frame.data.probe,
            found: i === frame.data.found,
          }"
        >
          <span class="cell-val">{{ v }}</span>
          <span class="cell-idx">{{ i }}</span>
          <span v-if="i === frame.data.lo && frame.data.lo <= frame.data.hi" class="cell-mark">lo</span>
          <span v-if="i === frame.data.hi && frame.data.lo <= frame.data.hi" class="cell-mark hi">hi</span>
        </div>
      </div>
      <p class="hint">
        当前区间 [{{ frame.data.lo }}, {{ frame.data.hi }}]
        <template v-if="frame.data.probe >= 0">，探查下标 {{ frame.data.probe }}</template>
      </p>
    </template>
  </Player>

  <h2>{{ algo.name }}要点</h2>
  <ul class="points">
    <li v-for="p in algo.points" :key="p">{{ p }}</li>
  </ul>

  <h2>复杂度总表</h2>
  <table class="complexity">
    <thead>
      <tr><th>算法</th><th>平均</th><th>最好</th><th>最坏</th><th>空间</th><th>要求有序</th></tr>
    </thead>
    <tbody>
      <tr v-for="a in searchAlgorithms" :key="a.id" :class="{ current: a.id === algoId }">
        <td>{{ a.name }}</td>
        <td>{{ a.complexity[0] }}</td>
        <td>{{ a.complexity[1] }}</td>
        <td>{{ a.complexity[2] }}</td>
        <td>{{ a.complexity[3] }}</td>
        <td>{{ a.needsSorted ? '是' : '否' }}</td>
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
.cells {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  padding: 18px 0 8px;
}
.cell {
  position: relative;
  width: 52px;
  padding: 10px 0 6px;
  text-align: center;
  background: var(--accent-dim);
  border: 1px solid var(--border);
  border-radius: 8px;
  transition: opacity 0.25s, background 0.25s;
}
.cell-val {
  display: block;
  font-size: 17px;
  font-weight: 600;
  font-variant-numeric: tabular-nums;
}
.cell-idx {
  display: block;
  color: var(--muted);
  font-size: 11px;
}
.cell.outside {
  opacity: 0.28;
  background: var(--panel-2);
}
.cell.probe {
  background: var(--active);
  color: #1a1206;
  border-color: var(--active);
}
.cell.probe .cell-idx {
  color: #5c430f;
}
.cell.found {
  background: var(--done);
  color: #08130c;
  border-color: var(--done);
}
.cell.found .cell-idx {
  color: #14401f;
}
.cell-mark {
  position: absolute;
  top: -18px;
  left: 2px;
  font-size: 11px;
  color: var(--accent);
  font-family: ui-monospace, monospace;
}
.cell-mark.hi {
  left: auto;
  right: 2px;
}
</style>
