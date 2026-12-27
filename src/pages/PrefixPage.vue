<script setup lang="ts">
// L2 专题12：前缀和与差分 —— 区间和查询、差分区间加还原
import { computed, ref } from 'vue'
import Player from '../components/Player.vue'
import ArrayCells, { type Cell } from '../components/ArrayCells.vue'
import type { StepFrame } from '../engine/types'
import { diffFrames, prefixSumFrames, type PrefixSnap } from '../algorithms/prefix'

type Mode = 'prefix' | 'diff'
const mode = ref<Mode>('prefix')
const numsText = ref('3,1,4,1,5,9,2,6')
const TITLES: Record<Mode, string> = {
  prefix: '前缀和：区间和 O(1) 查询',
  diff: '差分：区间加只改两端',
}
const PSEUDO: Record<Mode, string[]> = {
  prefix: ['prefix[0]=0（哨兵）', 'prefix[i+1]=prefix[i]+a[i]', '区间 [l,r] 和 = prefix[r+1]-prefix[l]', '预处理 O(n)，查询 O(1)'],
  diff: ['diff[i]=a[i]-a[i-1]', '区间 [l,r] 加 v：diff[l]+=v，diff[r+1]-=v', '前缀扫描还原数组', '每次区间加 O(1)'],
}

const nums = computed(() => {
  const a = numsText.value.split(/[,，\s]+/).map(Number).filter(Number.isFinite).slice(0, 10)
  return a.length >= 3 ? a : [3, 1, 4, 1, 5]
})
const frames = computed<StepFrame<unknown>[]>(() => {
  const a = nums.value
  const n = a.length
  return mode.value === 'prefix'
    ? prefixSumFrames(a, [[0, n - 1], [1, Math.min(4, n - 1)], [2, 2]])
    : diffFrames(a, [[1, Math.min(4, n - 1), 10], [0, 2, 5], [Math.max(0, n - 3), n - 1, -3]])
})
const asSnap = (f: StepFrame<unknown>) => f.data as PrefixSnap

function aCells(f: StepFrame<unknown>): Cell[] {
  const s = asSnap(f)
  return s.a.map((v, i) => ({
    label: v,
    sub: String(i),
    state: (s.range && i >= s.range[0] && i <= s.range[1] ? 'window' : '') as Cell['state'],
  }))
}
function prefixCells(f: StepFrame<unknown>): Cell[] {
  const s = asSnap(f)
  const len = mode.value === 'prefix' ? s.prefix.length : s.a.length
  return Array.from({ length: len }, (_, i) => ({
    label: s.prefix[i] ?? '·',
    sub: String(i),
    state: (f.active?.includes(i) ? 'active' : f.compare?.includes(i) ? 'compare' : '') as Cell['state'],
  }))
}
function diffCells(f: StepFrame<unknown>): Cell[] {
  const s = asSnap(f)
  return (s.diff ?? []).map((v, i) => ({
    label: v ?? '·',
    sub: String(i),
    state: (f.active?.includes(i) ? 'active' : '') as Cell['state'],
  }))
}
</script>

<template>
  <div>
    <p class="page-sub">L2 进阶 · 前缀和与差分：一对逆运算。前缀和把区间查询压到 O(1)，差分把区间加压到 O(1)。蓝底=当前区间，橙=正在读写的格子。</p>

    <div class="tabs">
      <button v-for="(t, m) in TITLES" :key="m" class="btn" :class="{ active: mode === m }" @click="mode = m as Mode">{{ t }}</button>
    </div>

    <div class="toolbar">
      <label>数组（≤10 个）<input v-model="numsText" type="text" size="26" /></label>
      <span class="hint">{{ mode === 'prefix' ? '查询依次为全区间、[1,4]、单点 [2,2]' : '区间加依次为 [1,4]+10、[0,2]+5、末三位 -3' }}</span>
    </div>

    <Player :frames="frames" :title="TITLES[mode]" :pseudocode="PSEUDO[mode]">
      <template #default="{ frame }">
        <ArrayCells :cells="aCells(frame)" row-label="原数组 a" />
        <ArrayCells v-if="mode === 'diff'" :cells="diffCells(frame)" row-label="差分 diff" />
        <ArrayCells :cells="prefixCells(frame)" :row-label="mode === 'prefix' ? '前缀和' : '还原结果'" />
        <p class="info">{{ asSnap(frame).info }}</p>
      </template>
    </Player>

    <h2>复杂度</h2>
    <table class="complexity">
      <thead><tr><th>场景</th><th>暴力</th><th>前缀和/差分</th><th>失效条件</th></tr></thead>
      <tbody>
        <tr><td>静态区间和查询 ×q</td><td>O(nq)</td><td>O(n+q)</td><td>数组被修改 → 升级树状数组</td></tr>
        <tr><td>区间加 ×q 后输出</td><td>O(nq)</td><td>O(n+q)</td><td>中途要查询 → 升级线段树</td></tr>
        <tr><td>二维子矩阵和</td><td>O(n²q)</td><td>O(1) 查询</td><td>容斥四角，同样怕修改</td></tr>
      </tbody>
    </table>

    <h2>要点</h2>
    <ul class="points">
      <li>prefix[0]=0 哨兵让 [0,r] 与 [l,r] 用同一公式，面试写代码少一个特判就少一个 bug。</li>
      <li>和为 K 的子数组 = 前缀和之差为 K + 哈希计数：遍历时查 map[prefix-K] 出现次数，注意先放 {0:1}。</li>
      <li>差分是前缀和的逆运算：对 a 求差分再求前缀和还原 a。区间加只动 diff 两端，是「把影响范围编码成端点事件」。</li>
      <li>航班预订统计、拼车、区间加法都是差分模板题；坐标范围大时先离散化。</li>
    </ul>

    <h2>面试题</h2>
    <details class="qa"><summary>和为 K 的子数组为什么不能用滑动窗口？</summary>
      <div>含负数时窗口和不单调，扩张不保证变大。改用前缀和：子数组和 = prefix[r]-prefix[l]=K，哈希统计 prefix 值出现次数，O(n)。</div></details>
    <details class="qa"><summary>二维前缀和查询公式？</summary>
      <div>S[i][j] 为左上子矩阵和。子矩阵 (x1,y1)-(x2,y2) 和 = S[x2][y2]-S[x1-1][y2]-S[x2][y1-1]+S[x1-1][y1-1]，容斥原理。</div></details>
    <details class="qa"><summary>前缀和与树状数组怎么选？</summary>
      <div>静态只查用前缀和 O(1)；有单点修改用树状数组 O(log n)；区间修改+区间查询用线段树懒标记。先问清「改不改、改多频繁」。</div></details>
    <details class="qa"><summary>差分数组为什么要开 n+1 长度？</summary>
      <div>区间加到 r=n-1 时要写 diff[r+1]=diff[n]，多开一格哨兵免越界判断，与 prefix[0] 同理。</div></details>
  </div>
</template>

<style scoped>
.info { color: var(--muted); margin: 8px 0 0; }
</style>
