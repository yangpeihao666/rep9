<script setup lang="ts">
// L2 专题10：单调栈 / 单调队列 —— 下一个更大元素、滑动窗口最大值
import { computed, ref } from 'vue'
import Player from '../components/Player.vue'
import ArrayCells, { type Cell } from '../components/ArrayCells.vue'
import type { StepFrame } from '../engine/types'
import {
  nextGreaterFrames, slidingWindowMaxFrames, type MonoSnap,
} from '../algorithms/monotonic'

type Mode = 'next-greater' | 'window-max'
const mode = ref<Mode>('next-greater')
const numsText = ref('2,1,2,4,3,5')
const k = ref(3)

const TITLES: Record<Mode, string> = {
  'next-greater': '单调栈：下一个更大元素',
  'window-max': '单调队列：滑动窗口最大值',
}
const PSEUDO: Record<Mode, string[]> = {
  'next-greater': ['递减栈存未结算下标', '扫描 nums[i]', '比栈顶大 → 弹栈并结算', 'nums[i] 压栈', '剩余下标结算为 -1'],
  'window-max': ['双端队列存下标、值递减', '队头滑出窗口 → 移除', '队尾 ≤ 新元素 → 踢出队尾', '新元素入队尾，队头即最大值', '每元素入队出队各一次 O(n)'],
}

const nums = computed(() =>
  numsText.value.split(/[,，\s]+/).map(Number).filter(Number.isFinite).slice(0, 12),
)
const frames = computed<StepFrame<unknown>[]>(() => {
  const a = nums.value.length ? nums.value : [2, 1, 2]
  return mode.value === 'next-greater'
    ? nextGreaterFrames(a)
    : slidingWindowMaxFrames(a, Math.min(Math.max(1, k.value), a.length))
})
const asSnap = (f: StepFrame<unknown>) => f.data as MonoSnap

function cellsOf(f: StepFrame<unknown>): Cell[] {
  const s = asSnap(f)
  return s.values.map((v, i) => {
    let state: Cell['state'] = ''
    if (s.window && i >= s.window[0] && i <= s.window[1]) state = 'window'
    if (s.stack.includes(i)) state = 'compare'
    if (f.done?.includes(i)) state = 'done'
    if (i === s.current) state = 'active'
    const pos = s.stack.indexOf(i)
    const pointer =
      pos >= 0
        ? mode.value === 'next-greater'
          ? pos === s.stack.length - 1 ? '栈顶' : '栈内'
          : pos === 0 ? '队头' : '队列'
        : ''
    return { label: v, sub: String(i), state, pointer }
  })
}
function resultCells(f: StepFrame<unknown>): Cell[] {
  const s = asSnap(f)
  return s.result.map((v, i) => ({
    label: v ?? '·',
    sub: mode.value === 'next-greater' ? `下标${i}` : `窗口${i}`,
    state: (v !== null ? 'done' : '') as Cell['state'],
  }))
}
</script>

<template>
  <div>
    <p class="page-sub">L2 进阶 · 单调栈/单调队列：维护一个单调结构，让「找更大元素」「窗口最值」从 O(n²)/O(nk) 降到 O(n)。紫=栈/队列内元素（保持递减），橙=当前扫描，绿=队头最大值/已结算。</p>

    <div class="tabs">
      <button v-for="(t, m) in TITLES" :key="m" class="btn" :class="{ active: mode === m }" @click="mode = m as Mode">{{ t }}</button>
    </div>

    <div class="toolbar">
      <label>数组（≤12 个）<input v-model="numsText" type="text" size="24" /></label>
      <label v-if="mode === 'window-max'">窗口 k <input v-model.number="k" type="number" min="1" max="12" style="width: 60px" /></label>
      <span class="hint">试试递减数组 5,4,3,2,1：单调栈从不弹出；递增数组 1,2,3,4,5：每步都结算</span>
    </div>

    <Player :frames="frames" :title="TITLES[mode]" :pseudocode="PSEUDO[mode]">
      <template #default="{ frame }">
        <ArrayCells :cells="cellsOf(frame)" row-label="数组" />
        <ArrayCells :cells="resultCells(frame)" row-label="结果" />
        <p class="info">{{ asSnap(frame).info }}</p>
      </template>
    </Player>

    <h2>复杂度</h2>
    <table class="complexity">
      <thead><tr><th>问题</th><th>暴力</th><th>单调结构</th><th>关键不变量</th></tr></thead>
      <tbody>
        <tr><td>下一个更大元素</td><td>O(n²)</td><td>O(n) 单调栈</td><td>栈内值严格递减，未结算者都在等更大元素</td></tr>
        <tr><td>滑动窗口最大值</td><td>O(nk)</td><td>O(n) 单调队列</td><td>队列值递减，队头即窗口最大值</td></tr>
        <tr><td>接雨水</td><td>O(n²)</td><td>O(n) 单调栈</td><td>凹槽出现时弹栈结算水量</td></tr>
      </tbody>
    </table>

    <h2>要点</h2>
    <ul class="points">
      <li>单调栈存下标不存值：结算时既要值也要位置（每日温度要距离差）。</li>
      <li>每个元素入栈、出栈各至多一次，所以总复杂度 O(n)——这是面试必答的均摊论证。</li>
      <li>找「更大」用递减栈、找「更小」用递增栈；相等元素弹不弹决定找的是严格大于还是大于等于，按题意定。</li>
      <li>单调队列踢队尾的理由：更小且过期更早的元素永远当不了最大值。队头过期靠下标判断。</li>
    </ul>

    <h2>面试题</h2>
    <details class="qa"><summary>每日温度怎么做？和下一个更大元素差在哪？</summary>
      <div>同一套递减栈，结算时记录的是下标差 i-j（还要等几天），而不是值本身。栈里存下标的原因正在于此。</div></details>
    <details class="qa"><summary>循环数组的下一个更大元素？</summary>
      <div>遍历 2n 个位置（下标取模），只对前 n 个记录答案；或把数组复制一份拼接。栈逻辑不变。</div></details>
    <details class="qa"><summary>滑动窗口最大值用堆行不行？复杂度？</summary>
      <div>行：最大堆存 (值, 下标)，取顶时懒删除已滑出的，O(n log n)。单调队列 O(n) 更优，但堆写法更通用（窗口大小可变时）。</div></details>
    <details class="qa"><summary>柱状图最大矩形为什么用单调栈？</summary>
      <div>以每根柱子为高，矩形宽度由左右第一个更矮的柱子决定——两次单调栈（或一次同时结算左右边界）O(n) 求出。</div></details>
  </div>
</template>

<style scoped>
.info { color: var(--muted); margin: 8px 0 0; }
</style>
