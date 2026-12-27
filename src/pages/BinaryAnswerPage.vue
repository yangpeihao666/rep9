<script setup lang="ts">
// L2 专题13：二分答案 —— 切绳子 / 分巧克力，判定单调性与答案空间收缩
import { computed, ref } from 'vue'
import Player from '../components/Player.vue'
import ArrayCells, { type Cell } from '../components/ArrayCells.vue'
import type { StepFrame } from '../engine/types'
import {
  chocolateFrames, ropeCutFrames, type BinaryAnswerSnap,
} from '../algorithms/binaryAnswer'

type Mode = 'rope' | 'chocolate'
const mode = ref<Mode>('rope')
const ropesText = ref('8,5,3')
const k = ref(6)
const TITLES: Record<Mode, string> = {
  rope: '二分答案：切绳子',
  chocolate: '二分答案：分巧克力',
}
const PSEUDO = [
  '答案空间 [1, 最大可能值]，best=0',
  'mid = (lo+hi)/2，写 check(mid) 判定',
  '可行 → best=mid，lo=mid+1 找更大',
  '不可行 → 由单调性 hi=mid-1',
  '空间耗尽，best 即答案 O(n log Max)',
]

const frames = computed<StepFrame<unknown>[]>(() => {
  if (mode.value === 'rope') {
    const ropes = ropesText.value.split(/[,，\s]+/).map(Number).filter((v) => Number.isFinite(v) && v > 0).slice(0, 6)
    return ropeCutFrames(ropes.length ? ropes : [8, 5, 3], Math.max(1, k.value))
  }
  return chocolateFrames([[6, 5], [5, 6], [4, 4]], Math.max(1, k.value))
})
const asSnap = (f: StepFrame<unknown>) => f.data as BinaryAnswerSnap

function domainCells(f: StepFrame<unknown>): Cell[] {
  const s = asSnap(f)
  return Array.from({ length: s.domainMax }, (_, i) => {
    const v = i + 1
    let state: Cell['state'] = ''
    if (v < s.lo || v > s.hi) state = 'dim' // 已被排除的答案空间
    if (v === s.best) state = 'done'
    if (v === s.mid) state = s.ok === false ? 'danger' : 'active'
    return {
      label: v,
      state,
      pointer: v === s.mid ? 'mid' : v === s.best ? 'best' : v === s.lo ? 'lo' : v === s.hi ? 'hi' : '',
    }
  })
}
</script>

<template>
  <div>
    <p class="page-sub">L2 进阶 · 二分答案：答案本身不好直接求，但「给定答案是否可行」好判定且单调——就对答案空间二分。灰=已排除，橙=试探 mid，红=判定不可行，绿=当前最优 best。</p>

    <div class="tabs">
      <button v-for="(t, m) in TITLES" :key="m" class="btn" :class="{ active: mode === m }" @click="mode = m as Mode">{{ t }}</button>
    </div>

    <div class="toolbar">
      <label v-if="mode === 'rope'">绳长（≤6 根）<input v-model="ropesText" type="text" size="16" /></label>
      <span v-else class="hint">巧克力 6×5、5×6、4×4</span>
      <label>需要段数/块数 k <input v-model.number="k" type="number" min="1" max="50" style="width: 64px" /></label>
      <span class="hint">把 k 调大到无解，看答案空间如何全部排除</span>
    </div>

    <Player :frames="frames" :title="TITLES[mode]" :pseudocode="PSEUDO">
      <template #default="{ frame }">
        <ArrayCells :cells="domainCells(frame)" row-label="答案空间" />
        <p class="info">{{ asSnap(frame).detail || '判定函数 check(x)：x 越小越容易可行——这就是单调性' }}</p>
      </template>
    </Player>

    <h2>复杂度</h2>
    <table class="complexity">
      <thead><tr><th>环节</th><th>复杂度</th><th>说明</th></tr></thead>
      <tbody>
        <tr><td>check(mid) 判定</td><td>O(n)</td><td>一次计数/模拟，早停优化：够数即返回</td></tr>
        <tr><td>二分次数</td><td>O(log 答案域)</td><td>答案域 10⁹ 也只要约 30 次</td></tr>
        <tr><td>总复杂度</td><td>O(n log Max)</td><td>浮点答案则二分到精度 1e-5，约 50 次</td></tr>
      </tbody>
    </table>

    <h2>要点</h2>
    <ul class="points">
      <li>识别信号：「最小可行值/最大可行值」+ 可行性随答案单调。先证明单调，再写 check，最后套二分骨架。</li>
      <li>check 里计数可能溢出：段数/块数用 long 累加，或够 k 就提前返回 true。</li>
      <li>边界口径统一：lo=1、hi=最大可能值、best 记录可行值；无解返回 0/-1 按题意。</li>
      <li>同族题：爱吃香蕉的珂珂、分割数组的最大值、制作 m 束花所需的最少天数、磁力球间距——骨架全同，只换 check。</li>
    </ul>

    <h2>面试题</h2>
    <details class="qa"><summary>怎么向面试官证明可以二分答案？</summary>
      <div>指出单调性：若段长 x 可行，则任何更小的段长也可行（切得更多段）；可行集合是 [1, ans] 的前缀，于是二分找右边界。</div></details>
    <details class="qa"><summary>分割数组的最大值（二分答案版）check 怎么写？</summary>
      <div>贪心装箱：依次累加，超过 mid 就新开一段，数段数是否 ≤ m。check 是贪心、二分是外壳，这是经典组合。</div></details>
    <details class="qa"><summary>答案是浮点数怎么办？</summary>
      <div>二分固定次数（如 100 次）或直到 hi-lo &lt; 1e-6；check 用 double 比较。切绳子浮点版即如此。</div></details>
    <details class="qa"><summary>二分答案和普通二分查找区别？</summary>
      <div>普通二分在有序数组里找位置，比较对象是元素；二分答案在答案空间里找边界，比较对象是 check(mid) 的可行性。骨架相同，单调性来源不同。</div></details>
  </div>
</template>

<style scoped>
.info { color: var(--muted); margin: 8px 0 0; }
</style>
