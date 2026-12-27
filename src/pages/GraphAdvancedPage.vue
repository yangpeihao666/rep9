<script setup lang="ts">
// L3 专题17：图进阶 —— Floyd 矩阵更新、拓扑判环、二分图染色
import { computed, ref } from 'vue'
import Player from '../components/Player.vue'
import type { StepFrame } from '../engine/types'
import {
  BIPARTITE_ODD, BIPARTITE_OK, DEFAULT_FLOYD_DIST, TOPO_CYCLE, TOPO_DAG,
  bipartiteFrames, floydFrames, topoCycleFrames,
  type FloydSnap, type GraphAdvSnap,
} from '../algorithms/graphAdvanced'

type Mode = 'floyd' | 'topo-dag' | 'topo-cycle' | 'bipartite' | 'odd-cycle'
const mode = ref<Mode>('floyd')
const TITLES: Record<Mode, string> = {
  floyd: 'Floyd 全源最短路',
  'topo-dag': '拓扑排序（无环）',
  'topo-cycle': '拓扑判环（有环）',
  bipartite: '二分图染色（成功）',
  'odd-cycle': '二分图染色（奇环冲突）',
}
const PSEUDO: Record<Mode, string[]> = {
  floyd: ['dist 初始为直达边权', 'k 逐个作中转点（最外层！）', 'dist[i][j]=min(dist[i][j], dist[i][k]+dist[k][j])', 'O(n³)，可处理负权边'],
  'topo-dag': ['统计入度，0 入度入队', '排出节点，后继入度 -1', '全部排出 → 拓扑序', '排不完 → 有环'],
  'topo-cycle': ['统计入度，0 入度入队', '排出节点，后继入度 -1', '全部排出 → 拓扑序', '排不完 → 剩余节点在环上'],
  bipartite: ['未染色节点染颜色 A 入队', 'BFS 扩散', '邻居染相反色', '同色相邻 → 奇环冲突', '无冲突 → 是二分图'],
  'odd-cycle': ['未染色节点染颜色 A 入队', 'BFS 扩散', '邻居染相反色', '同色相邻 → 奇环冲突', '无冲突 → 是二分图'],
}

const frames = computed<StepFrame<unknown>[]>(() => {
  switch (mode.value) {
    case 'floyd': return floydFrames(DEFAULT_FLOYD_DIST)
    case 'topo-dag': return topoCycleFrames(TOPO_DAG.n, TOPO_DAG.edges)
    case 'topo-cycle': return topoCycleFrames(TOPO_CYCLE.n, TOPO_CYCLE.edges)
    case 'bipartite': return bipartiteFrames(BIPARTITE_OK.n, BIPARTITE_OK.edges)
    case 'odd-cycle': return bipartiteFrames(BIPARTITE_ODD.n, BIPARTITE_ODD.edges)
  }
})
const asFloyd = (f: StepFrame<unknown>) => f.data as FloydSnap
const asGraph = (f: StepFrame<unknown>) => f.data as GraphAdvSnap
const isFloyd = computed(() => mode.value === 'floyd')
const isTopo = computed(() => mode.value.startsWith('topo'))

// 图布局：节点均布圆周
function circleLayout(n: number) {
  const cx = 300
  const cy = 160
  const r = 118
  return Array.from({ length: n }, (_, i) => {
    const angle = (i / n) * Math.PI * 2 - Math.PI / 2
    return { id: i, x: cx + r * Math.cos(angle), y: cy + r * Math.sin(angle) }
  })
}
function nodeFill(f: StepFrame<unknown>, id: number): string {
  const s = asGraph(f)
  const st = s.state[id]
  if (isTopo.value) {
    return st === 2 ? 'var(--done)' : st === 1 ? 'var(--active)' : st === 3 ? 'var(--danger)' : 'var(--panel-2)'
  }
  return st === 0 ? 'var(--accent)' : st === 1 ? 'var(--active)' : st === 2 ? 'var(--danger)' : 'var(--panel-2)'
}
function floydCellClass(f: StepFrame<unknown>, i: number, j: number): string {
  const s = asFloyd(f)
  if (s.cell && s.cell[0] === i && s.cell[1] === j) return 'cur'
  if (s.k >= 0 && s.cell && ((i === s.cell[0] && j === s.k) || (i === s.k && j === s.cell[1]))) return 'via'
  if (i === s.k || j === s.k) return 'kline'
  return ''
}
</script>

<template>
  <div>
    <p class="page-sub">L3 深入 · 图进阶：Floyd 一次求全部点对最短路；拓扑排不完即判环；二分图染色查奇环。拓扑：橙=队列中，绿=已排出，红=环上剩余。二分图：蓝/橙=两种颜色，红=冲突。</p>

    <div class="tabs">
      <button v-for="(t, m) in TITLES" :key="m" class="btn" :class="{ active: mode === m }" @click="mode = m as Mode">{{ t }}</button>
    </div>

    <Player :frames="frames" :title="TITLES[mode]" :pseudocode="PSEUDO[mode]">
      <template #default="{ frame }">
        <template v-if="isFloyd">
          <div class="matrix-wrap">
            <table class="matrix">
              <thead>
                <tr><th>dist</th><th v-for="j in asFloyd(frame).dist.length" :key="j">{{ j - 1 }}</th></tr>
              </thead>
              <tbody>
                <tr v-for="(row, i) in asFloyd(frame).dist" :key="i">
                  <th>{{ i }}</th>
                  <td v-for="(v, j) in row" :key="j" :class="floydCellClass(frame, i, j)">{{ v ?? '∞' }}</td>
                </tr>
              </tbody>
            </table>
          </div>
          <p class="info">{{ asFloyd(frame).info }}<span v-if="asFloyd(frame).k >= 0">；本轮中转点 k={{ asFloyd(frame).k }}（行列淡蓝）</span></p>
        </template>
        <template v-else>
          <svg viewBox="0 0 600 320" class="graph">
            <defs>
              <marker id="ga-arrow" markerWidth="8" markerHeight="8" refX="7" refY="3" orient="auto">
                <path d="M0,0 L7,3 L0,6 Z" fill="var(--muted)" />
              </marker>
            </defs>
            <line v-for="([u, v], i) in asGraph(frame).edges" :key="i"
              :x1="circleLayout(asGraph(frame).n)[u].x" :y1="circleLayout(asGraph(frame).n)[u].y"
              :x2="circleLayout(asGraph(frame).n)[v].x" :y2="circleLayout(asGraph(frame).n)[v].y"
              stroke="var(--muted)" stroke-width="1.5" :marker-end="isTopo ? 'url(#ga-arrow)' : undefined" />
            <g v-for="nd in circleLayout(asGraph(frame).n)" :key="nd.id">
              <circle :cx="nd.x" :cy="nd.y" r="19" :fill="nodeFill(frame, nd.id)" stroke="var(--border)" stroke-width="1.5" />
              <text :x="nd.x" :y="nd.y + 5" text-anchor="middle" class="node-text">{{ nd.id }}</text>
              <text v-if="asGraph(frame).indegree" :x="nd.x" :y="nd.y + 34" text-anchor="middle" class="node-sub">
                入度 {{ asGraph(frame).indegree![nd.id] }}
              </text>
            </g>
          </svg>
          <p class="info">{{ asGraph(frame).info }}</p>
        </template>
      </template>
    </Player>

    <h2>复杂度</h2>
    <table class="complexity">
      <thead><tr><th>算法</th><th>复杂度</th><th>适用/限制</th></tr></thead>
      <tbody>
        <tr><td>Floyd</td><td>O(n³)</td><td>全源、n≤400、可负权边、不可负环</td></tr>
        <tr><td>Dijkstra（对照）</td><td>O(m log n)</td><td>单源、边权非负；全源要跑 n 次</td></tr>
        <tr><td>拓扑判环（Kahn）</td><td>O(n+m)</td><td>有向图依赖排序/判环</td></tr>
        <tr><td>二分图染色</td><td>O(n+m)</td><td>无向图两组划分、无奇环判定</td></tr>
      </tbody>
    </table>

    <h2>要点</h2>
    <ul class="points">
      <li>Floyd 的 k 必须在最外层：dist[i][j] 的含义是「只允许用前 k 个节点作中转」的最短路，DP 状态就是 k 这一维。</li>
      <li>判负环：Floyd 跑完后若 dist[i][i] &lt; 0 则存在负环。传递闭包（可达性）是 Floyd 的布尔版。</li>
      <li>拓扑两种写法：Kahn 入度法（判环直观）与 DFS 后序逆序；课程表、任务调度、编译依赖都用它。</li>
      <li>二分图等价于无奇环；染色冲突即找到奇环。可能的二分法、判断二分图是模板题。</li>
    </ul>

    <h2>面试题</h2>
    <details class="qa"><summary>Floyd 为什么 k 在最外层？放内层会怎样？</summary>
      <div>DP 定义 dist_k[i][j] 只允许前 k 个节点中转。k 在内层会用到本轮刚更新的、含更大编号中转点的结果，破坏状态定义，可能算出用了未放行中转点的错误答案。</div></details>
    <details class="qa"><summary>全源最短路选 Floyd 还是 n 次 Dijkstra？</summary>
      <div>n 小（≤400）或有负权边用 Floyd，代码短；n 大、边稀疏、非负权用 n 次堆优化 Dijkstra O(n·m log n)。先看数据范围与边权符号。</div></details>
    <details class="qa"><summary>课程表 II（输出一种修课顺序）怎么做？</summary>
      <div>Kahn 入度法排出顺序即答案；排不完返回空数组。与判环同一套代码，多记录 order。</div></details>
    <details class="qa"><summary>二分图判定用 DFS 还是 BFS？非连通图呢？</summary>
      <div>都可以；非连通图要对每个未染色节点起一轮。BFS 染色顺带得到距离奇偶性，写法更直观。</div></details>
  </div>
</template>

<style scoped>
.info { color: var(--muted); margin: 8px 0 0; }
.matrix-wrap { overflow-x: auto; }
table.matrix { border-collapse: collapse; font-family: ui-monospace, Menlo, monospace; font-size: 15px; }
table.matrix th, table.matrix td { border: 1px solid var(--border); padding: 7px 16px; text-align: center; }
table.matrix th { background: var(--panel-2); color: var(--muted); }
table.matrix td.kline { background: var(--accent-dim); }
table.matrix td.via { background: var(--compare); color: #111; font-weight: 700; }
table.matrix td.cur { background: var(--active); color: #111; font-weight: 700; }
.graph { width: 100%; max-height: 340px; }
.node-text { fill: var(--text); font-size: 15px; font-weight: 700; font-family: ui-monospace, Menlo, monospace; }
.node-sub { fill: var(--muted); font-size: 11px; }
</style>
