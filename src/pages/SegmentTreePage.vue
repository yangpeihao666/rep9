<script setup lang="ts">
// L3 专题14：线段树与树状数组 —— 建树/查询/更新路径高亮、lowbit 跳跃
import { computed, ref } from 'vue'
import Player from '../components/Player.vue'
import ArrayCells, { type Cell } from '../components/ArrayCells.vue'
import type { StepFrame } from '../engine/types'
import {
  bitFrames, segBuildFrames, segQueryFrames, segUpdateFrames,
  type BitSnap, type SegSnap,
} from '../algorithms/segmentTree'

type Mode = 'build' | 'query' | 'update' | 'bit'
const mode = ref<Mode>('query')
const A = [5, 2, 4, 7, 1, 3, 6, 8]
const TITLES: Record<Mode, string> = {
  build: '线段树建树',
  query: '线段树区间查询 [1,5]',
  update: '线段树单点更新 a[3]=10',
  bit: '树状数组 lowbit 跳跃',
}
const PSEUDO: Record<Mode, string[]> = {
  build: ['节点管一段区间，根=1', '叶子存单个元素', '父 = 左孩子 + 右孩子（后序）', '建树 O(n)，空间 O(4n)'],
  query: ['从根出发查 [ql,qr]', '节点区间被完全覆盖 → 直接取值', '部分重叠 → 下钻孩子', '至多 O(log n) 个节点'],
  update: ['沿二分定位到叶子', '叶子改值', '回溯重算祖先', '只动 O(log n) 个节点'],
  bit: ['bit[i] 管 (i-lowbit(i), i] 一段', 'add：i += lowbit(i) 向上跳', 'sum：i -= lowbit(i) 向下跳', '代码几行，常数小'],
}

const frames = computed<StepFrame<unknown>[]>(() => {
  switch (mode.value) {
    case 'build': return segBuildFrames(A)
    case 'query': return segQueryFrames(A, 1, 5)
    case 'update': return segUpdateFrames(A, 3, 10)
    case 'bit': return bitFrames(A, 5, 3, 3)
  }
})
const asSeg = (f: StepFrame<unknown>) => f.data as SegSnap
const asBit = (f: StepFrame<unknown>) => f.data as BitSnap

// 线段树布局：堆式下标 → 深度与层内位置，x 按完全二叉树槽位均布
function segLayout(tree: (number | null)[], n: number) {
  const depth = Math.ceil(Math.log2(Math.max(2, n))) + 1
  const slots = 2 ** (depth - 1)
  const w = Math.max(640, slots * 72)
  const nodes: { id: number; x: number; y: number; value: number; l: number; r: number }[] = []
  const pos = new Map<number, { x: number; y: number }>()
  const walk = (id: number, l: number, r: number, d: number) => {
    if (l > r || tree[id] === null || tree[id] === undefined) return
    const levelSlots = 2 ** d
    const idxInLevel = id - levelSlots
    const x = ((idxInLevel + 0.5) / levelSlots) * w
    const y = 36 + d * 58
    nodes.push({ id, x, y, value: tree[id]!, l, r })
    pos.set(id, { x, y })
    if (l !== r) {
      const mid = (l + r) >> 1
      walk(id * 2, l, mid, d + 1)
      walk(id * 2 + 1, mid + 1, r, d + 1)
    }
  }
  walk(1, 0, n - 1, 0)
  const edges = nodes
    .filter((nd) => nd.id > 1 && pos.has(nd.id >> 1))
    .map((nd) => ({ x1: pos.get(nd.id >> 1)!.x, y1: pos.get(nd.id >> 1)!.y, x2: nd.x, y2: nd.y }))
  return { nodes, edges, w, h: 30 + depth * 58 }
}
function segFill(f: StepFrame<unknown>, id: number): string {
  const s = asSeg(f)
  if (s.taken.includes(id)) return 'var(--done)'
  if (s.path.includes(id)) return 'var(--active)'
  return 'var(--panel-2)'
}
function aCells(f: StepFrame<unknown>): Cell[] {
  if (mode.value === 'bit') {
    const s = asBit(f)
    return s.a.map((v, i) => ({ label: v, sub: String(i), state: '' as Cell['state'] }))
  }
  const s = asSeg(f)
  return s.a.map((v, i) => ({
    label: v,
    sub: String(i),
    state: (s.range && i >= s.range[0] && i <= s.range[1] ? 'window' : '') as Cell['state'],
  }))
}
function bitCells(f: StepFrame<unknown>): Cell[] {
  const s = asBit(f)
  return s.bit.slice(1).map((v, i) => ({
    label: v ?? '·',
    sub: `bit[${i + 1}]`,
    state: (s.jumps.includes(i + 1) ? 'active' : '') as Cell['state'],
    pointer: s.jumps.includes(i + 1) ? `lowbit=${(i + 1) & -(i + 1)}` : '',
  }))
}
</script>

<template>
  <div>
    <p class="page-sub">L3 深入 · 线段树与树状数组：区间查询与单点修改都要快时的数据结构。数组固定 [{{ A.join(', ') }}]。橙=访问路径，绿=直接取值的节点，蓝底=查询区间。</p>

    <div class="tabs">
      <button v-for="(t, m) in TITLES" :key="m" class="btn" :class="{ active: mode === m }" @click="mode = m as Mode">{{ t }}</button>
    </div>

    <Player :frames="frames" :title="TITLES[mode]" :pseudocode="PSEUDO[mode]">
      <template #default="{ frame }">
        <template v-if="mode !== 'bit'">
          <svg :viewBox="`0 0 ${segLayout(asSeg(frame).tree, A.length).w} ${segLayout(asSeg(frame).tree, A.length).h}`" class="seg">
            <line v-for="(e, i) in segLayout(asSeg(frame).tree, A.length).edges" :key="i"
              :x1="e.x1" :y1="e.y1" :x2="e.x2" :y2="e.y2" stroke="var(--muted)" stroke-width="1.2" />
            <g v-for="nd in segLayout(asSeg(frame).tree, A.length).nodes" :key="nd.id">
              <circle :cx="nd.x" :cy="nd.y" r="19" :fill="segFill(frame, nd.id)" stroke="var(--border)" stroke-width="1.5" />
              <text :x="nd.x" :y="nd.y + 1" text-anchor="middle" class="node-val">{{ nd.value }}</text>
              <text :x="nd.x" :y="nd.y + 13" text-anchor="middle" class="node-range">[{{ nd.l }},{{ nd.r }}]</text>
            </g>
          </svg>
          <ArrayCells :cells="aCells(frame)" row-label="原数组 a" />
          <p class="info">{{ asSeg(frame).info }}</p>
        </template>
        <template v-else>
          <ArrayCells :cells="aCells(frame)" row-label="原数组 a" />
          <ArrayCells :cells="bitCells(frame)" row-label="bit 数组" />
          <p class="info">{{ asBit(frame).info }}</p>
        </template>
      </template>
    </Player>

    <h2>复杂度</h2>
    <table class="complexity">
      <thead><tr><th>结构</th><th>区间查询</th><th>单点修改</th><th>适用</th></tr></thead>
      <tbody>
        <tr><td>前缀和</td><td>O(1)</td><td>O(n)</td><td>静态数组</td></tr>
        <tr><td>树状数组</td><td>O(log n)</td><td>O(log n)</td><td>前缀可减的运算（求和），代码最短</td></tr>
        <tr><td>线段树</td><td>O(log n)</td><td>O(log n)</td><td>最值/区间修改（懒标记）、不可减运算</td></tr>
      </tbody>
    </table>

    <h2>要点</h2>
    <ul class="points">
      <li>线段树查询至多访问 2·log n 个「完全覆盖」节点：区间被拆成 O(log n) 段，这是复杂度的来源。</li>
      <li>树状数组的 lowbit 跳跃：add 向上更新所有管辖者，sum 向下拼凑前缀，每步跳过一段已汇总区间。</li>
      <li>区间修改+区间查询要给线段树加懒标记（lazy propagation）：整段覆盖时只记标记、不下钻。</li>
      <li>选型口诀：静态前缀和、动态求和树状数组、其余线段树。面试先问清操作类型再选。</li>
    </ul>

    <h2>面试题</h2>
    <details class="qa"><summary>区域和检索（可修改）为什么不用前缀和？</summary>
      <div>单点修改后其后所有前缀和失效，重建 O(n)；查询与修改各 10⁵ 次时 O(nq) 爆炸。树状数组两者都 O(log n)。</div></details>
    <details class="qa"><summary>树状数组为什么不能做区间最大值查询？</summary>
      <div>最大值不可减：知道前缀 max[0..r] 与 max[0..l-1] 推不出 max[l..r]。求和可减所以行；区间最值用线段树/ST 表。</div></details>
    <details class="qa"><summary>线段树数组为什么开 4n？</summary>
      <div>堆式下标下最深层节点编号可达约 2·2^⌈log2 n⌉，上界 4n。n 不是 2 的幂时空洞浪费，但 4n 保证不越界。</div></details>
    <details class="qa"><summary>逆序对计数怎么用树状数组？</summary>
      <div>离散化后从右往左扫：已插入的都是右边元素，查询比当前小的个数累加，再把当前插入。O(n log n)。</div></details>
  </div>
</template>

<style scoped>
.seg { width: 100%; max-height: 320px; }
.node-val { fill: var(--text); font-size: 14px; font-weight: 700; font-family: ui-monospace, Menlo, monospace; }
.node-range { fill: var(--muted); font-size: 9px; font-family: ui-monospace, Menlo, monospace; }
.info { color: var(--muted); margin: 8px 0 0; }
</style>
