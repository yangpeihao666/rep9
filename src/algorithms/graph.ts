// 专题5：图 —— BFS/DFS、Dijkstra、Prim/Kruskal、拓扑排序（纯函数生成器）
import type { StepFrame } from '../engine/types'

export interface GraphNode { id: string; x: number; y: number }
export interface GraphEdge { from: string; to: string; w: number }

/** 固定示例图：8 节点带权无向图（坐标为 SVG 画布 640×420 内的初始位置） */
export const GRAPH_NODES: GraphNode[] = [
  { id: 'A', x: 80, y: 210 }, { id: 'B', x: 200, y: 80 }, { id: 'C', x: 200, y: 340 },
  { id: 'D', x: 340, y: 140 }, { id: 'E', x: 340, y: 300 }, { id: 'F', x: 480, y: 70 },
  { id: 'G', x: 480, y: 250 }, { id: 'H', x: 580, y: 160 },
]
export const GRAPH_EDGES: GraphEdge[] = [
  { from: 'A', to: 'B', w: 4 }, { from: 'A', to: 'C', w: 2 }, { from: 'B', to: 'C', w: 1 },
  { from: 'B', to: 'D', w: 5 }, { from: 'C', to: 'D', w: 8 }, { from: 'C', to: 'E', w: 10 },
  { from: 'D', to: 'E', w: 2 }, { from: 'D', to: 'F', w: 6 }, { from: 'E', to: 'G', w: 3 },
  { from: 'F', to: 'G', w: 1 }, { from: 'F', to: 'H', w: 4 }, { from: 'G', to: 'H', w: 5 },
  { from: 'D', to: 'G', w: 7 },
]
/** 拓扑排序用的有向无环图（课程依赖示意，复用同一批节点坐标） */
export const TOPO_EDGES: GraphEdge[] = [
  { from: 'A', to: 'B', w: 0 }, { from: 'A', to: 'C', w: 0 }, { from: 'B', to: 'D', w: 0 },
  { from: 'C', to: 'D', w: 0 }, { from: 'C', to: 'E', w: 0 }, { from: 'D', to: 'F', w: 0 },
  { from: 'D', to: 'G', w: 0 }, { from: 'E', to: 'G', w: 0 }, { from: 'F', to: 'H', w: 0 },
  { from: 'G', to: 'H', w: 0 },
]

export const edgeKey = (a: string, b: string) => [a, b].sort().join('-')
export const nodeIndex = (id: string) => GRAPH_NODES.findIndex((n) => n.id === id)

export interface GraphSnap {
  visited: string[]
  current?: string
  frontier: string[] // 队列/栈内容
  dist: Record<string, number> // Dijkstra 距离表（Infinity 表示未达）
  prev: Record<string, string>
  mstEdges: string[] // 已选入生成树的边 key
  activeEdge?: string
  indegree: Record<string, number> // 拓扑排序用
  directed: boolean
}

const baseSnap = (directed = false): GraphSnap => ({
  visited: [], frontier: [], dist: {}, prev: {}, mstEdges: [], indegree: {}, directed,
})
const snap = (s: GraphSnap): GraphSnap => JSON.parse(JSON.stringify(s, (_k, v) => (v === Infinity ? '∞' : v))) as GraphSnap
// 注意：JSON 无法存 Infinity，距离表在快照里用字符串 '∞' 占位，页面直接显示即可

function adjacency(directed = false): Map<string, { to: string; w: number }[]> {
  const adj = new Map(GRAPH_NODES.map((n) => [n.id, [] as { to: string; w: number }[]]))
  for (const e of directed ? TOPO_EDGES : GRAPH_EDGES) {
    adj.get(e.from)!.push({ to: e.to, w: e.w })
    if (!directed) adj.get(e.to)!.push({ to: e.from, w: e.w })
  }
  for (const list of adj.values()) list.sort((a, b) => a.to.localeCompare(b.to))
  return adj
}
export const adjacencyList = () => adjacency(false)

/** BFS：队列逐层扩散 */
export function bfsFrames(start = 'A'): StepFrame<GraphSnap>[] {
  const adj = adjacency()
  const s = baseSnap()
  const seen = new Set([start])
  const q = [start]
  const frames: StepFrame<GraphSnap>[] = []
  const push = (d: string, codeLine: number) => {
    s.frontier = [...q]
    frames.push({ data: snap(s), description: d, codeLine, active: s.current ? [nodeIndex(s.current)] : [], done: s.visited.map(nodeIndex) })
  }
  push(`BFS 从 ${start} 出发，${start} 入队并标记已发现`, 0)
  while (q.length) {
    const u = q.shift()!
    s.current = u; s.visited.push(u)
    push(`出队 ${u} 并访问（第 ${s.visited.length} 个），检查它的邻居`, 1)
    for (const { to } of adj.get(u)!) {
      if (!seen.has(to)) {
        seen.add(to); q.push(to); s.activeEdge = edgeKey(u, to)
        push(`邻居 ${to} 未发现 → 标记并入队，队列 [${q.join(', ')}]`, 2)
      }
    }
    s.activeEdge = undefined
  }
  s.current = undefined
  push(`BFS 完成，访问序 ${s.visited.join(' → ')}；无权图里这就是到各点的最少边数路径`, 3)
  return frames
}

/** DFS：递归深入（用显式调用栈展示） */
export function dfsFrames(start = 'A'): StepFrame<GraphSnap>[] {
  const adj = adjacency()
  const s = baseSnap()
  const seen = new Set<string>()
  const frames: StepFrame<GraphSnap>[] = []
  const push = (d: string, codeLine: number) =>
    frames.push({ data: snap(s), description: d, codeLine, active: s.current ? [nodeIndex(s.current)] : [], done: s.visited.map(nodeIndex) })
  const walk = (u: string, stack: string[]) => {
    seen.add(u); s.current = u; s.visited.push(u); s.frontier = [...stack, u]
    push(`进入 ${u} 并访问，调用栈 [${s.frontier.join(' → ')}]`, 1)
    for (const { to } of adj.get(u)!) {
      if (!seen.has(to)) {
        s.activeEdge = edgeKey(u, to)
        push(`${u} 的邻居 ${to} 未访问 → 沿边 ${u}-${to} 深入一层`, 2)
        s.activeEdge = undefined
        walk(to, [...stack, u])
        s.current = u; s.frontier = [...stack, u]
        push(`从 ${to} 回溯到 ${u}，继续看下一个邻居`, 3)
      }
    }
  }
  push(`DFS 从 ${start} 出发：一条路走到底再回溯`, 0)
  walk(start, [])
  s.current = undefined; s.frontier = []
  push(`DFS 完成，访问序 ${s.visited.join(' → ')}`, 4)
  return frames
}

/** Dijkstra：每次定版距离最小的未定节点，松弛其邻居 */
export function dijkstraFrames(start = 'A'): StepFrame<GraphSnap>[] {
  const adj = adjacency()
  const s = baseSnap()
  for (const n of GRAPH_NODES) s.dist[n.id] = Infinity
  s.dist[start] = 0
  const done = new Set<string>()
  const frames: StepFrame<GraphSnap>[] = []
  const push = (d: string, codeLine: number) =>
    frames.push({ data: snap(s), description: d, codeLine, active: s.current ? [nodeIndex(s.current)] : [], done: [...done].map(nodeIndex) })
  push(`初始化：dist[${start}]=0，其余为 ∞`, 0)
  while (done.size < GRAPH_NODES.length) {
    let u = ''
    let best = Infinity
    for (const n of GRAPH_NODES) if (!done.has(n.id) && s.dist[n.id] < best) { best = s.dist[n.id]; u = n.id }
    if (!u) break
    done.add(u); s.current = u; s.visited = [...done]
    push(`未定节点中 dist 最小的是 ${u}（${best}）→ 定版：这就是 ${start}→${u} 的最短距离（贪心成立靠边权非负）`, 1)
    for (const { to, w } of adj.get(u)!) {
      if (done.has(to)) continue
      s.activeEdge = edgeKey(u, to)
      if (s.dist[u] + w < s.dist[to]) {
        const old = s.dist[to]
        s.dist[to] = s.dist[u] + w; s.prev[to] = u
        push(`松弛边 ${u}-${to}（权 ${w}）：dist[${to}] ${old === Infinity ? '∞' : old} → ${s.dist[to]}，前驱记为 ${u}`, 2)
      } else {
        push(`松弛边 ${u}-${to}（权 ${w}）：${s.dist[u]}+${w}=${s.dist[u] + w} 不优于现有 dist[${to}]=${s.dist[to]}，不更新`, 2)
      }
    }
    s.activeEdge = undefined
  }
  s.current = undefined
  push(`完成：${GRAPH_NODES.map((n) => `${n.id}=${s.dist[n.id]}`).join('，')}`, 3)
  return frames
}

/** 纯计算版 Dijkstra 距离（供测试） */
export function dijkstraDistances(start = 'A'): Record<string, number> {
  const last = dijkstraFrames(start).at(-1)!
  return Object.fromEntries(Object.entries(last.data.dist).map(([k, v]) => [k, Number(v)]))
}

/** Prim：从一个点长出一棵树，每次加跨越切口的最便宜边 */
export function primFrames(start = 'A'): StepFrame<GraphSnap>[] {
  const s = baseSnap()
  const inTree = new Set([start])
  s.visited = [start]
  const frames: StepFrame<GraphSnap>[] = []
  let total = 0
  const push = (d: string, codeLine: number) =>
    frames.push({ data: snap(s), description: d, codeLine, active: s.current ? [nodeIndex(s.current)] : [], done: [...inTree].map(nodeIndex) })
  push(`Prim 从 ${start} 开始，树内集合 {${start}}`, 0)
  while (inTree.size < GRAPH_NODES.length) {
    let bestEdge: GraphEdge | null = null
    for (const e of GRAPH_EDGES) {
      const cross = inTree.has(e.from) !== inTree.has(e.to)
      if (cross && (!bestEdge || e.w < bestEdge.w)) bestEdge = e
    }
    const e = bestEdge!
    const fresh = inTree.has(e.from) ? e.to : e.from
    s.activeEdge = edgeKey(e.from, e.to); s.current = fresh
    push(`所有跨切口的边里最便宜的是 ${e.from}-${e.to}（权 ${e.w}）→ 选入，把 ${fresh} 拉进树`, 1)
    inTree.add(fresh); s.visited = [...inTree]; s.mstEdges.push(edgeKey(e.from, e.to)); total += e.w
    s.activeEdge = undefined
    push(`树内 {${[...inTree].join(', ')}}，已选 ${s.mstEdges.length} 条边，总权 ${total}`, 2)
  }
  s.current = undefined
  push(`最小生成树完成：${GRAPH_NODES.length - 1} 条边，总权 ${total}`, 3)
  return frames
}

/** Kruskal：边按权排序，并查集判环 */
export function kruskalFrames(): StepFrame<GraphSnap>[] {
  const s = baseSnap()
  const parent = new Map(GRAPH_NODES.map((n) => [n.id, n.id]))
  const find = (x: string): string => (parent.get(x) === x ? x : (parent.set(x, find(parent.get(x)!)), parent.get(x)!))
  const sorted = [...GRAPH_EDGES].sort((a, b) => a.w - b.w)
  const frames: StepFrame<GraphSnap>[] = []
  let total = 0
  const push = (d: string, codeLine: number) =>
    frames.push({ data: snap(s), description: d, codeLine, done: s.visited.map(nodeIndex) })
  push(`Kruskal：全部边按权升序 [${sorted.map((e) => `${e.from}${e.to}:${e.w}`).join(' ')}]，逐条考察`, 0)
  for (const e of sorted) {
    s.activeEdge = edgeKey(e.from, e.to); s.current = e.to
    if (find(e.from) !== find(e.to)) {
      parent.set(find(e.from), find(e.to))
      s.mstEdges.push(edgeKey(e.from, e.to)); total += e.w
      s.visited = [...new Set(s.mstEdges.flatMap((k) => k.split('-')))]
      push(`边 ${e.from}-${e.to}（权 ${e.w}）：两端不在同一集合，不成环 → 选入并合并集合（已选 ${s.mstEdges.length} 条，总权 ${total}）`, 1)
      if (s.mstEdges.length === GRAPH_NODES.length - 1) break
    } else {
      push(`边 ${e.from}-${e.to}（权 ${e.w}）：两端已连通，加入会成环 → 跳过`, 2)
    }
  }
  s.activeEdge = undefined; s.current = undefined
  push(`最小生成树完成：${s.mstEdges.length} 条边，总权 ${total}（与 Prim 结果一致，总权相同）`, 3)
  return frames
}

/** 拓扑排序：Kahn 算法（入度为 0 先出） */
export function topoFrames(): StepFrame<GraphSnap>[] {
  const adj = adjacency(true)
  const s = baseSnap(true)
  for (const n of GRAPH_NODES) s.indegree[n.id] = 0
  for (const e of TOPO_EDGES) s.indegree[e.to]++
  const q = GRAPH_NODES.filter((n) => s.indegree[n.id] === 0).map((n) => n.id)
  const frames: StepFrame<GraphSnap>[] = []
  const push = (d: string, codeLine: number) => {
    s.frontier = [...q]
    frames.push({ data: snap(s), description: d, codeLine, active: s.current ? [nodeIndex(s.current)] : [], done: s.visited.map(nodeIndex) })
  }
  push(`统计入度：${GRAPH_NODES.map((n) => `${n.id}:${s.indegree[n.id]}`).join(' ')}；入度 0 的 [${q.join(', ')}] 入队`, 0)
  while (q.length) {
    const u = q.shift()!
    s.current = u; s.visited.push(u)
    push(`取出入度 0 的 ${u} 放入拓扑序（${s.visited.join(' → ')}），删除它的出边`, 1)
    for (const { to } of adj.get(u)!) {
      s.indegree[to]--; s.activeEdge = edgeKey(u, to)
      if (s.indegree[to] === 0) { q.push(to); push(`${to} 入度降为 0 → 入队，队列 [${q.join(', ')}]`, 2) }
      else push(`${to} 入度降为 ${s.indegree[to]}，还不能出`, 2)
    }
    s.activeEdge = undefined
  }
  s.current = undefined
  push(s.visited.length === GRAPH_NODES.length
    ? `拓扑序完成：${s.visited.join(' → ')}，每条边都从前指向后`
    : `只排出 ${s.visited.length} 个节点，剩余节点成环 —— 图中有环则无拓扑序`, 3)
  return frames
}
