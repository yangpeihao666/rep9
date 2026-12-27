<script setup lang="ts">
// L2 专题9：双指针与滑动窗口 —— 对撞 / 快慢判环 / 最长无重复 / 最小覆盖
import { computed, ref } from 'vue'
import Player from '../components/Player.vue'
import ArrayCells, { type Cell } from '../components/ArrayCells.vue'
import type { StepFrame } from '../engine/types'
import {
  cycleFrames, longestUniqueFrames, minWindowFrames, twoSumSortedFrames,
  type PointerSnap,
} from '../algorithms/pointers'

type Mode = 'two-sum' | 'cycle' | 'longest' | 'min-window'
const mode = ref<Mode>('longest')
const numsText = ref('1,3,4,5,7,10,12')
const target = ref(9)
const text = ref('abcabcbb')
const sText = ref('ADOBECODEBANC')
const tText = ref('ABC')
const cyclePreset = ref('cycle')

const CYCLE_PRESETS: Record<string, { label: string; next: (number | null)[] }> = {
  cycle: { label: '有环：0→1→2→3→4→2（入口 2）', next: [1, 2, 3, 4, 2] },
  cycleHead: { label: '环在头部：0→1→2→0（入口 0）', next: [1, 2, 0] },
  noCycle: { label: '无环：0→1→2→3→∅', next: [1, 2, 3, null] },
}

const TITLES: Record<Mode, string> = {
  'two-sum': '对撞指针：有序两数之和',
  cycle: '快慢指针：链表判环找入口',
  longest: '滑动窗口：最长无重复子串',
  'min-window': '滑动窗口：最小覆盖子串',
}
const PSEUDO: Record<Mode, string[]> = {
  'two-sum': ['lo=0，hi=n-1（数组须升序）', 'sum = a[lo] + a[hi]', 'sum==target → 命中', 'sum<target → lo++（排除 lo）', 'sum>target → hi--（排除 hi）', '相遇未命中 → 不存在'],
  cycle: ['slow、fast 从头出发', 'slow 走 1 步、fast 走 2 步', '相遇 → 有环', '一指针回起点，与 slow 同速', '再次相遇处 = 环入口', 'fast 到尾 → 无环'],
  longest: ['left=0，记录每字符上次位置', 'right 扩张入窗', '重复 → left 跳到重复位置+1', '更新最优窗口长度', 'left/right 各走一遍 O(n)'],
  'min-window': ['统计 t 的需求计数', 'right 扩张凑齐需求', '凑齐后 left 收缩并记录候选', '收缩到刚不满足为止', '取最短候选'],
}

const frames = computed<StepFrame<unknown>[]>(() => {
  switch (mode.value) {
    case 'two-sum': {
      const nums = numsText.value.split(/[,，\s]+/).map(Number).filter(Number.isFinite).slice(0, 12)
      return twoSumSortedFrames([...nums].sort((a, b) => a - b), target.value)
    }
    case 'cycle':
      return cycleFrames(CYCLE_PRESETS[cyclePreset.value].next)
    case 'longest':
      return longestUniqueFrames(text.value.slice(0, 16) || 'a')
    case 'min-window':
      return minWindowFrames(sText.value.slice(0, 16) || 'A', tText.value.slice(0, 6) || 'A')
  }
})
const asSnap = (f: StepFrame<unknown>) => f.data as PointerSnap

function cellsOf(f: StepFrame<unknown>): Cell[] {
  const s = asSnap(f)
  return s.cells.map((label, i) => {
    let state: Cell['state'] = ''
    if (s.best && i >= s.best[0] && i <= s.best[1] && mode.value !== 'two-sum') state = 'done'
    if (s.window && i >= s.window[0] && i <= s.window[1]) state = state || 'window'
    if (f.compare?.includes(i)) state = 'compare'
    if (f.active?.includes(i)) state = 'active'
    if (f.done?.includes(i)) state = 'done'
    const pointer = s.pointers.filter((p) => p.index === i).map((p) => p.label).join('/')
    return { label, sub: String(i), state, pointer }
  })
}
</script>

<template>
  <div>
    <p class="page-sub">L2 进阶 · 双指针与滑动窗口：两个指针同向或相向移动，把 O(n²) 枚举压成 O(n) 一次扫描。识别信号：有序找配对、连续子串求最长/最短、链表判环。</p>

    <div class="tabs">
      <button v-for="(t, m) in TITLES" :key="m" class="btn" :class="{ active: mode === m }" @click="mode = m as Mode">{{ t }}</button>
    </div>

    <div class="toolbar">
      <template v-if="mode === 'two-sum'">
        <label>数组（自动排序）<input v-model="numsText" type="text" size="22" /></label>
        <label>target <input v-model.number="target" type="number" style="width: 70px" /></label>
      </template>
      <template v-else-if="mode === 'cycle'">
        <label>链表形态
          <select v-model="cyclePreset">
            <option v-for="(p, k) in CYCLE_PRESETS" :key="k" :value="k">{{ p.label }}</option>
          </select>
        </label>
      </template>
      <template v-else-if="mode === 'longest'">
        <label>字符串（≤16）<input v-model="text" type="text" maxlength="16" size="18" /></label>
      </template>
      <template v-else>
        <label>s（≤16）<input v-model="sText" type="text" maxlength="16" size="18" /></label>
        <label>t（≤6）<input v-model="tText" type="text" maxlength="6" size="8" /></label>
      </template>
      <span class="hint">蓝底=当前窗口，橙=指针位置，绿=最优窗口/命中</span>
    </div>

    <Player :frames="frames" :title="TITLES[mode]" :pseudocode="PSEUDO[mode]">
      <template #default="{ frame }">
        <ArrayCells :cells="cellsOf(frame)" />
        <p class="info">{{ asSnap(frame).info }}</p>
      </template>
    </Player>

    <h2>复杂度</h2>
    <table class="complexity">
      <thead><tr><th>套路</th><th>时间</th><th>空间</th><th>前提/信号</th></tr></thead>
      <tbody>
        <tr><td>对撞指针</td><td>O(n)</td><td>O(1)</td><td>数组有序（或先排序 O(n log n)）</td></tr>
        <tr><td>快慢指针判环</td><td>O(n)</td><td>O(1)</td><td>链表；哈希判环要 O(n) 空间</td></tr>
        <tr><td>滑动窗口</td><td>O(n)</td><td>O(字符集)</td><td>连续子串/子数组 + 约束单调</td></tr>
        <tr><td>暴力枚举子串</td><td>O(n²)~O(n³)</td><td>O(1)</td><td>对照组：窗口把左界只向前推</td></tr>
      </tbody>
    </table>

    <h2>要点</h2>
    <ul class="points">
      <li>对撞指针每步排除一个端点，靠的是有序性：sum 偏小则 lo 配谁都偏小。无序数组先想哈希，排序会丢下标。</li>
      <li>滑动窗口成立的前提：右界扩张时约束单调变化，左界只需向前。求最长收缩到刚满足，求最短收缩到刚不满足前记录。</li>
      <li>快慢指针找环入口的数学：相遇时 slow 走 a+b、fast 走 a+b+k·环长，由 2(a+b)=a+b+kL 得 a=kL-b，所以回起点同速必在入口相遇。</li>
      <li>窗口内状态用计数数组/HashMap 维护，入窗 +1、出窗 -1，formed 计数避免每次全表检查。</li>
    </ul>

    <h2>面试题</h2>
    <details class="qa"><summary>三数之和为什么排序后对撞？去重怎么做？</summary>
      <div>固定第一个数，剩下两数用对撞指针 O(n)，总 O(n²)。去重三处：固定值与前一个相同跳过；命中后 lo/hi 跳过相同值。排序让去重变成相邻比较。</div></details>
    <details class="qa"><summary>滑动窗口和双指针是什么关系？什么时候窗口失效？</summary>
      <div>滑动窗口是同向双指针 + 窗内状态维护。失效场景：约束不单调，如「和恰好为 K 且含负数」——扩张可能让和变小，左界不能只向前，要改前缀和+哈希。</div></details>
    <details class="qa"><summary>最小覆盖子串中 formed 计数的作用？</summary>
      <div>formed 记录已凑齐的字符种类数，判断「是否满足覆盖」从扫一遍需求表 O(|t|) 降到 O(1) 比较。入窗达到需求量时 formed++，出窗跌破时 formed--。</div></details>
    <details class="qa"><summary>链表找倒数第 k 个节点怎么做？</summary>
      <div>快指针先走 k 步，再快慢同速，快到尾时慢指针即倒数第 k 个。同一套快慢指针思想：保持固定间距。</div></details>
  </div>
</template>

<style scoped>
.info { color: var(--muted); margin: 8px 0 0; }
</style>
