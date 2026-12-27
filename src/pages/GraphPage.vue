<script setup lang="ts">
// 专题5：图 —— BFS/DFS、Dijkstra、Prim/Kruskal、拓扑排序；节点可拖动（不影响算法帧）
import { computed, ref } from 'vue'
import Player from '../components/Player.vue'
import type { StepFrame } from '../engine/types'
import {
  adjacencyList, bfsFrames, dfsFrames, dijkstraFrames, edgeKey, GRAPH_EDGES, GRAPH_NODES,
  kruskalFrames, primFrames, topoFrames, TOPO_EDGES, type GraphSnap,
} from '../algorithms/graph'

type Mode = 'bfs' | 'dfs' | 'dijkstra' | 'prim' | 'kruskal' | 'topo'
const mode = ref<Mode>('bfs')
const start = ref('A')
const adjView = ref<'list' | 'matrix'>('list')

const TITLES: Record<Mode, string> = {
  bfs: 'BFS 广度优先', dfs: 'DFS 深度优先', dijkstra: 'Dijkstra 最短路',
  prim: 'Prim 最小生成树', kruskal: 'Kruskal 最小生成树', topo: '拓扑排序（Kahn）',
}
const PSEUDO: Record<Mode, string[]> = {
  bfs: ['起点入队并标记', '出队访问', '未发现的邻居标记并入队', '队列空结束'],
  dfs: ['从起点递归', '进入节点即访问', '沿未访问邻居深入', '无路可走则回溯', '全部访问完结束'],
  dijkstra: ['dist[起点]=0，其余 ∞', '选 dist 最小的未定节点定版', '用它松弛所有邻居', '全部定版结束'],
  prim: ['树内集合 = {起点}', '选跨切口最便宜的边', '把新节点拉进树', 'n-1 条边完成'],
  kruskal: ['边按权升序排序', '两端不同集合 → 选入并合并', '两端已连通 → 跳过（防环）', '选满 n-1 条结束'],
  topo: ['统计入度，0 入度入队', '取出节点加入拓扑序，删出边', '邻居入度降 0 则入队', '排不满 n 个 → 有环'],
}

const frames = computed<StepFrame<unknown>[]>(() => {
  switch (mode.value) {
    case 'bfs': return bfsFrames(start.value)
    case 'dfs': return dfsFrames(start.value)
    case 'dijkstra': return dijkstraFrames(start.value)
    case 'prim': return primFrames(start.value)
    case 'kruskal': return kruskalFrames()
    case 'topo': return topoFrames()
  }
})
const edges = computed(() => (mode.value === 'topo' ? TOPO_EDGES : GRAPH_EDGES))
const asGraph = (f: StepFrame<unknown>) => f.data as GraphSnap

// ---- 节点拖动：位置是纯视图状态，与算法帧数据无关 ----
const positions = ref(GRAPH_NODES.map((n) => ({ ...n })))
const dragging = ref<string | null>(null)
const svgRef = ref<SVGSVGElement | null>(null)
const posOf = (id: string) => positions.value.find((n) => n.id === id)!
function onPointerDown(id: string, e: PointerEvent) {
  dragging.value = id
  ;(e.target as Element).setPointerCapture?.(e.pointerId)
}
function onPointerMove(e: PointerEvent) {
  if (!dragging.value || !svgRef.value) return
  const rect = svgRef.value.getBoundingClientRect()
  const x = ((e.clientX - rect.left) / rect.width) * 640
  const y = ((e.clientY - rect.top) / rect.height) * 420
  const node = posOf(dragging.value)
  node.x = Math.min(615, Math.max(25, x))
  node.y = Math.min(395, Math.max(25, y))
}
function resetLayout() {
  positions.value = GRAPH_NODES.map((n) => ({ ...n }))
}

const adj = adjacencyList()
const matrixCell = (a: string, b: string) => {
  if (a === b) return '0'
  const e = GRAPH_EDGES.find((x) => edgeKey(x.from, x.to) === edgeKey(a, b))
  return e ? String(e.w) : '∞'
}
const nodeFill = (f: StepFrame<unknown>, id: string) => {
  const s = asGraph(f)
  if (s.current === id) return 'var(--active)'
  if (s.visited.includes(id)) return 'var(--done)'
  if (s.frontier.includes(id)) return 'var(--compare)'
  return 'var(--panel-2)'
}
const edgeStroke = (f: StepFrame<unknown>, from: string, to: string) => {
  const s = asGraph(f)
  const key = edgeKey(from, to)
  if (s.activeEdge === key) return 'var(--active)'
  if (s.mstEdges.includes(key)) return 'var(--done)'
  return 'var(--border)'
}
const edgeWidth = (f: StepFrame<unknown>, from: string, to: string) => {
  const s = asGraph(f)
  const key = edgeKey(from, to)
  return s.activeEdge === key || s.mstEdges.includes(key) ? 4 : 2
}
</script>

<template>
  <div>
    <p class="page-sub">固定 8 节点带权图（A–H）。节点可以拖动摆放——拖动只改视图坐标，不影响算法步骤。</p>

    <div class="tabs">
      <button v-for="(t, m) in TITLES" :key="m" class="btn" :class="{ active: mode === m }" @click="mode = m as Mode">{{ t }}</button>
    </div>

    <div class="toolbar">
      <label v-if="mode !== 'kruskal' && mode !== 'topo'">起点
        <select v-model="start">
          <option v-for="n in GRAPH_NODES" :key="n.id" :value="n.id">{{ n.id }}</option>
        </select>
      </label>
      <label>图的存储
        <select v-model="adjView">
          <option value="list">邻接表</option>
          <option value="matrix">邻接矩阵</option>
        </select>
      </label>
      <button class="btn" @click="resetLayout">重置布局</button>
      <span class="hint">橙=当前节点/边，紫=队列/栈中，绿=已访问/已选边</span>
    </div>

    <Player :frames="frames" :title="TITLES[mode]" :pseudocode="PSEUDO[mode]">
      <template #default="{ frame }">
        <svg ref="svgRef" viewBox="0 0 640 420" class="graph-svg"
          @pointermove="onPointerMove" @pointerup="dragging = null" @pointerleave="dragging = null">
          <defs>
            <marker id="arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
              <path d="M 0 0 L 10 5 L 0 10 z" fill="var(--muted)" />
            </marker>
          </defs>
          <g v-for="e in edges" :key="e.from + e.to">
            <line :x1="posOf(e.from).x" :y1="posOf(e.from).y" :x2="posOf(e.to).x" :y2="posOf(e.to).y"
              :stroke="edgeStroke(frame, e.from, e.to)" :stroke-width="edgeWidth(frame, e.from, e.to)"
              :marker-end="mode === 'topo' ? 'url(#arrow)' : undefined" />
            <text v-if="mode !== 'topo'" :x="(posOf(e.from).x + posOf(e.to).x) / 2" :y="(posOf(e.from).y + posOf(e.to).y) / 2 - 6" class="weight">{{ e.w }}</text>
          </g>
          <g v-for="n in positions" :key="n.id" class="node" @pointerdown="onPointerDown(n.id, $event)">
            <circle :cx="n.x" :cy="n.y" r="23" :fill="nodeFill(frame, n.id)" class="node-circle" />
            <text :x="n.x" :y="n.y + 6" class="node-text">{{ n.id }}</text>
          </g>
        </svg>

        <div class="state-row">
          <span v-if="asGraph(frame).visited.length">已访问/已定版：<b>{{ asGraph(frame).visited.join(' → ') }}</b></span>
          <span v-if="asGraph(frame).frontier.length">{{ mode === 'dfs' ? '调用栈' : '队列' }}：[{{ asGraph(frame).frontier.join(', ') }}]</span>
          <span v-if="asGraph(frame).mstEdges.length">已选边：{{ asGraph(frame).mstEdges.join('，') }}</span>
        </div>

        <table v-if="mode === 'dijkstra'" class="complexity complexity-table mini">
          <thead><tr><th>节点</th><th v-for="n in GRAPH_NODES" :key="n.id">{{ n.id }}</th></tr></thead>
          <tbody>
            <tr><td>dist</td><td v-for="n in GRAPH_NODES" :key="n.id" :class="{ hot: asGraph(frame).current === n.id }">{{ asGraph(frame).dist[n.id] }}</td></tr>
            <tr><td>前驱</td><td v-for="n in GRAPH_NODES" :key="n.id">{{ asGraph(frame).prev[n.id] ?? '—' }}</td></tr>
          </tbody>
        </table>
        <table v-if="mode === 'topo'" class="complexity complexity-table mini">
          <thead><tr><th>节点</th><th v-for="n in GRAPH_NODES" :key="n.id">{{ n.id }}</th></tr></thead>
          <tbody><tr><td>当前入度</td><td v-for="n in GRAPH_NODES" :key="n.id" :class="{ hot: asGraph(frame).indegree[n.id] === 0 && !asGraph(frame).visited.includes(n.id) }">{{ asGraph(frame).indegree[n.id] }}</td></tr></tbody>
        </table>
      </template>
    </Player>

    <h2>图的存储：{{ adjView === 'list' ? '邻接表' : '邻接矩阵' }}</h2>
    <div v-if="adjView === 'list'" class="card adj">
      <div v-for="n in GRAPH_NODES" :key="n.id">
        <b>{{ n.id }}</b> → {{ adj.get(n.id)!.map((x) => `${x.to}(${x.w})`).join('，') }}
      </div>
      <p class="hint">空间 O(V+E)，遍历邻居快；稀疏图首选。</p>
    </div>
    <table v-else class="complexity complexity-table mini">
      <thead><tr><th></th><th v-for="n in GRAPH_NODES" :key="n.id">{{ n.id }}</th></tr></thead>
      <tbody>
        <tr v-for="a in GRAPH_NODES" :key="a.id">
          <td><b>{{ a.id }}</b></td>
          <td v-for="b in GRAPH_NODES" :key="b.id">{{ matrixCell(a.id, b.id) }}</td>
        </tr>
      </tbody>
    </table>
    <p v-if="adjView === 'matrix'" class="hint">空间 O(V²)，查任意两点边权 O(1)；稠密图或 Floyd 适用。</p>

    <h2>复杂度（V 节点，E 边）</h2>
    <table class="complexity complexity-table">
      <thead><tr><th>算法</th><th>时间</th><th>空间</th><th>适用 / 注意</th></tr></thead>
      <tbody>
        <tr><td>BFS / DFS</td><td>O(V+E)</td><td>O(V)</td><td>BFS 求无权最短路；DFS 适合连通性、拓扑、回溯</td></tr>
        <tr><td>Dijkstra（堆优化）</td><td>O((V+E) log V)</td><td>O(V+E)</td><td>边权必须非负；负权用 Bellman-Ford</td></tr>
        <tr><td>Prim（堆优化）</td><td>O((V+E) log V)</td><td>O(V+E)</td><td>稠密图占优</td></tr>
        <tr><td>Kruskal</td><td>O(E log E)</td><td>O(V+E)</td><td>稀疏图占优，靠并查集判环</td></tr>
        <tr><td>拓扑排序</td><td>O(V+E)</td><td>O(V+E)</td><td>仅 DAG；排不满即有环</td></tr>
      </tbody>
    </table>

    <h2>要点</h2>
    <ul class="points">
      <li>BFS 的「逐层」来自队列 FIFO，DFS 的「深入-回溯」来自栈/递归——同一副骨架换容器。</li>
      <li>Dijkstra 贪心定版的前提是边权非负：已定版的最小 dist 不可能被更长的路刷新。</li>
      <li>Prim 长树、Kruskal 选边，骨子里都是割性质：跨切口的最便宜边必在某棵 MST 里。</li>
      <li>拓扑排序两种写法：Kahn 入度法（本页）与 DFS 后序逆序；前者顺带判环。</li>
    </ul>

    <h2>面试题</h2>
    <details class="card qa"><summary>Dijkstra 为什么不能有负权边？</summary>
      <p>定版逻辑假设「当前最小 dist 已是最短」；负权边可能让一条看似更长的路在后面被拉得更短，推翻已定版结果。负权无负环用 Bellman-Ford（O(VE)）或 SPFA。</p></details>
    <details class="card qa"><summary>课程表问题（判环 + 输出顺序）怎么做？</summary>
      <p>建图后跑 Kahn 拓扑：入度 0 依次出队并删边；最终排出数 &lt; 课程数说明有环、无解，排出序列即一种合法修课顺序。</p></details>
    <details class="card qa"><summary>并查集为什么要路径压缩 + 按秩合并？</summary>
      <p>两者使单次 find/union 均摊接近 O(α(n))（反阿克曼，实际常数）；Kruskal 每条边都要判环，不优化会退化成 O(E·V)。</p></details>
    <details class="card qa"><summary>BFS 和 Dijkstra 是什么关系？</summary>
      <p>BFS 是边权全为 1 时的 Dijkstra：队列天然按距离递增出队；边权不一时队列换成优先队列即 Dijkstra。0-1 边权可用双端队列优化。</p></details>
  </div>
</template>

<style scoped>
.graph-svg { width: 100%; max-height: 460px; touch-action: none; }
.node { cursor: grab; }
.node:active { cursor: grabbing; }
.node-circle { stroke: var(--border); stroke-width: 1.5; }
.node-text { text-anchor: middle; font-size: 16px; font-weight: 700; fill: var(--text); pointer-events: none; }
.weight { text-anchor: middle; font-size: 13px; font-weight: 700; fill: var(--accent); }
.state-row { display: flex; flex-wrap: wrap; gap: 8px 22px; margin: 6px 0; color: var(--muted); }
.state-row b { color: var(--accent); }
table.mini { margin-top: 8px; }
table.mini td, table.mini th { text-align: center; }
td.hot { background: var(--accent-dim); color: var(--accent); font-weight: 700; }
.card { background: var(--panel); border: 1px solid var(--border); border-radius: 10px; padding: 12px 18px; }
.adj div { margin: 4px 0; font-family: ui-monospace, Menlo, monospace; }
.qa { margin-bottom: 8px; }
.qa summary { cursor: pointer; font-weight: 600; }
</style>
