<script setup lang="ts">
// L2 专题11：并查集 —— 森林结构图，find/union 步进，路径压缩前后对比
import { computed, ref } from 'vue'
import Player from '../components/Player.vue'
import ArrayCells, { type Cell } from '../components/ArrayCells.vue'
import type { StepFrame } from '../engine/types'
import { DEFAULT_UF_OPS, unionFindFrames, type UfOp, type UfSnap } from '../algorithms/unionfind'

const preset = ref('default')
const PRESETS: Record<string, { label: string; n: number; ops: UfOp[] }> = {
  default: { label: '默认：两棵树合并 + 压缩 + 判环', n: 8, ops: DEFAULT_UF_OPS },
  chain: {
    label: '链式合并（看按秩如何防退化）',
    n: 6,
    ops: [
      { type: 'union', a: 0, b: 1 }, { type: 'union', a: 1, b: 2 },
      { type: 'union', a: 2, b: 3 }, { type: 'union', a: 3, b: 4 },
      { type: 'union', a: 4, b: 5 }, { type: 'find', a: 5 },
    ],
  },
  cycle: {
    label: '判环：三角形第三条边',
    n: 5,
    ops: [
      { type: 'union', a: 0, b: 1 }, { type: 'union', a: 1, b: 2 },
      { type: 'union', a: 2, b: 0 }, { type: 'union', a: 3, b: 4 },
    ],
  },
}
const PSEUDO = [
  'parent[i]=i，rank[i]=0，各自成树',
  'find(x)：沿 parent 链走到根',
  '路径压缩：沿途节点直挂根下',
  'union：根相同 → 已连通（成环信号）',
  '按秩合并：矮树挂到高树下',
  '均摊近乎 O(1)（α(n)）',
]

const frames = computed<StepFrame<unknown>[]>(() => {
  const p = PRESETS[preset.value]
  return unionFindFrames(p.n, p.ops)
})
const asSnap = (f: StepFrame<unknown>) => f.data as UfSnap

// ---- 森林布局：每棵树中序定 x、深度定 y，树与树横向排开 ----
interface Placed { id: number; x: number; y: number }
function forest(parent: number[]) {
  const children: number[][] = parent.map(() => [])
  const roots: number[] = []
  parent.forEach((p, i) => (p === i ? roots.push(i) : children[p].push(i)))
  const nodes: Placed[] = []
  const pos = new Map<number, Placed>()
  let counter = 0
  let maxDepth = 0
  const walk = (id: number, depth: number): number => {
    maxDepth = Math.max(maxDepth, depth)
    let x: number
    if (!children[id].length) x = 40 + counter++ * 64
    else {
      const xs = children[id].map((c) => walk(c, depth + 1))
      x = (xs[0] + xs[xs.length - 1]) / 2
    }
    const p = { id, x, y: 38 + depth * 62 }
    nodes.push(p)
    pos.set(id, p)
    return x
  }
  roots.forEach((r) => walk(r, 0))
  const edges = parent
    .map((p, i) => (p === i ? null : { x1: pos.get(i)!.x, y1: pos.get(i)!.y, x2: pos.get(p)!.x, y2: pos.get(p)!.y }))
    .filter((e): e is NonNullable<typeof e> => e !== null)
  return { nodes, edges, roots, w: Math.max(560, 80 + counter * 64), h: 84 + maxDepth * 62 }
}
const fill = (f: StepFrame<unknown>, id: number) =>
  f.done?.includes(id) ? 'var(--done)' : f.active?.includes(id) ? 'var(--active)' : 'var(--panel-2)'
function parentCells(f: StepFrame<unknown>): Cell[] {
  const s = asSnap(f)
  return s.parent.map((p, i) => ({
    label: p,
    sub: `节点${i}`,
    state: (f.active?.includes(i) ? 'active' : p === i ? 'done' : '') as Cell['state'],
    pointer: p === i ? `根 rank=${s.rank[i]}` : '',
  }))
}
</script>

<template>
  <div>
    <p class="page-sub">L2 进阶 · 并查集：用一片森林维护动态连通性。find 沿 parent 链找根并路径压缩，union 按秩合并矮树挂高树。橙=当前查找路径，绿=根。</p>

    <div class="toolbar">
      <label>操作序列
        <select v-model="preset">
          <option v-for="(p, k) in PRESETS" :key="k" :value="k">{{ p.label }}</option>
        </select>
      </label>
      <span class="hint">箭头指向父节点；压缩后深层节点会直接挂到根下</span>
    </div>

    <Player :frames="frames" title="并查集：路径压缩 + 按秩合并" :pseudocode="PSEUDO">
      <template #default="{ frame }">
        <svg :viewBox="`0 0 ${forest(asSnap(frame).parent).w} ${forest(asSnap(frame).parent).h}`" class="forest">
          <defs>
            <marker id="uf-arrow" markerWidth="8" markerHeight="8" refX="7" refY="3" orient="auto">
              <path d="M0,0 L7,3 L0,6 Z" fill="var(--muted)" />
            </marker>
          </defs>
          <line v-for="(e, i) in forest(asSnap(frame).parent).edges" :key="i"
            :x1="e.x1" :y1="e.y1 - 18" :x2="e.x2" :y2="e.y2 + 20"
            stroke="var(--muted)" stroke-width="1.5" marker-end="url(#uf-arrow)" />
          <g v-for="nd in forest(asSnap(frame).parent).nodes" :key="nd.id">
            <circle :cx="nd.x" :cy="nd.y" r="18" :fill="fill(frame, nd.id)" stroke="var(--border)" stroke-width="1.5" />
            <text :x="nd.x" :y="nd.y + 5" text-anchor="middle" class="node-text">{{ nd.id }}</text>
          </g>
        </svg>
        <ArrayCells :cells="parentCells(frame)" row-label="parent" />
        <p class="info">{{ asSnap(frame).info }}</p>
      </template>
    </Player>

    <h2>复杂度</h2>
    <table class="complexity">
      <thead><tr><th>优化组合</th><th>单次 find/union</th><th>说明</th></tr></thead>
      <tbody>
        <tr><td>无优化（乱挂）</td><td>O(n) 最坏</td><td>退化成链，每次 find 走全链</td></tr>
        <tr><td>只按秩合并</td><td>O(log n)</td><td>树高被秩锁住</td></tr>
        <tr><td>只路径压缩</td><td>均摊近乎 O(1)</td><td>实际够用，面试至少写这个</td></tr>
        <tr><td>两者都做</td><td>O(α(n)) 均摊</td><td>反阿克曼函数，n 宇宙级也 ≤ 5</td></tr>
      </tbody>
    </table>

    <h2>要点</h2>
    <ul class="points">
      <li>识别信号：动态加边问连通、连通分量个数、判断加边是否成环（Kruskal 最小生成树）。</li>
      <li>union 返回 false（根相同）就是成环信号：冗余连接、省份数量、等式方程可满足性都靠它。</li>
      <li>按秩合并的 rank 是树高上界而非精确高度（压缩后不更新），等高合并才 rank+1。</li>
      <li>并查集只支持合并、不支持拆分；需要删边的问题要离线逆序处理或换数据结构。</li>
    </ul>

    <h2>面试题</h2>
    <details class="qa"><summary>手写并查集要注意什么？</summary>
      <div>parent 初始化为自身；find 递归版一行压缩 <code>parent[x]=find(parent[x])</code>；union 先 find 两根、相同直接返回 false；按 rank/size 挂接并维护分量计数。</div></details>
    <details class="qa"><summary>Kruskal 算法里并查集起什么作用？</summary>
      <div>边按权排序后逐条考察：两端不在同一集合才选入生成树并 union，否则会成环跳过。判环从 O(n) DFS 降到近乎 O(1)。</div></details>
    <details class="qa"><summary>带权并查集（如除法求值、等式方程）多维护什么？</summary>
      <div>每个节点到父节点的权值（比值/差值），find 压缩时累乘/累加更新；union 时反推两根之间的权值。核心仍是路径压缩时同步维护关系。</div></details>
    <details class="qa"><summary>省份数量（朋友圈）怎么做？</summary>
      <div>n 个人初始 n 个分量，邻接矩阵中相连的逐对 union，最后数根的个数（或维护 components 计数）。</div></details>
  </div>
</template>

<style scoped>
.forest { width: 100%; max-height: 340px; }
.node-text { fill: var(--text); font-size: 15px; font-weight: 700; font-family: ui-monospace, Menlo, monospace; }
.info { color: var(--muted); margin: 8px 0 0; }
</style>
