// L3 专题17：图进阶 —— Floyd 全源最短路、拓扑判环、二分图染色（纯函数生成器）
import type { StepFrame } from '../engine/types'

export const INF = Infinity

/** Floyd 全源最短路（纯计算）：dist 为邻接矩阵，无边填 Infinity，对角 0 */
export function floyd(dist: number[][]): number[][] {
  const n = dist.length
  const d = dist.map((row) => [...row])
  for (let k = 0; k < n; k++)
    for (let i = 0; i < n; i++)
      for (let j = 0; j < n; j++)
        if (d[i][k] + d[k][j] < d[i][j]) d[i][j] = d[i][k] + d[k][j]
  return d
}

export interface FloydSnap {
  /** 距离矩阵快照，null 表示 ∞（不可达） */
  dist: (number | null)[][]
  /** 当前允许作中转的节点 k，-1 表示初始/收尾 */
  k: number
  /** 本帧更新的格子 [i, j]，无则 null */
  cell: [number, number] | null
  info: string
}

const snapFloyd = (s: FloydSnap): FloydSnap =>
  JSON.parse(JSON.stringify(s, (_k, v) => (v === Infinity ? null : v))) as FloydSnap

/** Floyd 演示：k 逐个放行中转点，每轮只展示真正被改小的格子（null 表示 ∞） */
export function floydFrames(dist: number[][]): StepFrame<FloydSnap>[] {
  const n = dist.length
  const d = dist.map((row) => [...row])
  const frames: StepFrame<FloydSnap>[] = []
  const fmt = (v: number) => (v === Infinity ? '∞' : String(v))
  const push = (desc: string, codeLine: number, k: number, cell: [number, number] | null) =>
    frames.push({
      data: snapFloyd({
        dist: d,
        k,
        cell,
        info: 'dist[i][j] = 当前已知的 i→j 最短距离；每轮允许一个新节点 k 作中转',
      }),
      description: desc,
      codeLine,
      active: cell ? [cell[0] * n + cell[1]] : [],
      compare: cell && k >= 0 ? [cell[0] * n + k, k * n + cell[1]] : [],
    })
  push('初始矩阵 = 直达边权（无边为 ∞，对角 0）。Floyd 的核心：依次允许每个节点作中转点', 0, -1, null)
  for (let k = 0; k < n; k++) {
    push(
      `第 ${k + 1} 轮：允许节点 ${k} 作中转。对所有 i、j 比较 dist[i][j] 与 dist[i][${k}] + dist[${k}][j]（k 必须在最外层循环！）`,
      1,
      k,
      null,
    )
    for (let i = 0; i < n; i++) {
      for (let j = 0; j < n; j++) {
        if (d[i][k] + d[k][j] < d[i][j]) {
          const old = d[i][j]
          d[i][j] = d[i][k] + d[k][j]
          push(
            `dist[${i}][${j}]：经 ${k} 中转 = ${fmt(d[i][k])} + ${fmt(d[k][j])} = ${d[i][j]} < 原值 ${fmt(old)}，更新`,
            2,
            k,
            [i, j],
          )
        }
      }
    }
  }
  push(
    '全部节点都放行过中转：矩阵即全源最短路。O(n³)，n≤400 左右可用；可处理负权边（但不能有负环）',
    3,
    -1,
    null,
  )
  return frames
}

// ---------------------------------------------------------------- 拓扑判环 / 二分图（共用图快照）
export interface GraphAdvSnap {
  n: number
  edges: [number, number][]
  /** 节点状态：拓扑中 0=未处理 1=在队列 2=已排出 3=环上剩余；二分图中 0/1=两种颜色，-1=未染色，2=冲突 */
  state: number[]
  indegree: number[] | null
  queue: number[]
  order: number[]
  info: string
}

const snapGraph = (s: GraphAdvSnap): GraphAdvSnap =>
  JSON.parse(JSON.stringify(s)) as GraphAdvSnap

/** 拓扑排序（纯计算，Kahn 入度法）：有环返回 null */
export function topoSort(n: number, edges: [number, number][]): number[] | null {
  const indeg = Array(n).fill(0)
  const adj: number[][] = Array.from({ length: n }, () => [])
  for (const [u, v] of edges) {
    adj[u].push(v)
    indeg[v]++
  }
  const queue = indeg.map((d, i) => (d === 0 ? i : -1)).filter((i) => i >= 0)
  const order: number[] = []
  while (queue.length) {
    const u = queue.shift()!
    order.push(u)
    for (const v of adj[u]) if (--indeg[v] === 0) queue.push(v)
  }
  return order.length === n ? order : null
}

/** 拓扑判环演示：入度为 0 的节点依次排出，排不完的剩余节点就在环上 */
export function topoCycleFrames(
  n: number,
  edges: [number, number][],
): StepFrame<GraphAdvSnap>[] {
  const frames: StepFrame<GraphAdvSnap>[] = []
  const indeg = Array(n).fill(0)
  const adj: number[][] = Array.from({ length: n }, () => [])
  for (const [u, v] of edges) {
    adj[u].push(v)
    indeg[v]++
  }
  const state = Array(n).fill(0)
  const queue: number[] = []
  const order: number[] = []
  const push = (d: string, codeLine: number, active: number[] = []) =>
    frames.push({
      data: snapGraph({
        n,
        edges,
        state: [...state],
        indegree: [...indeg],
        queue: [...queue],
        order: [...order],
        info: `入度 [${indeg.join(', ')}]；已排出顺序 [${order.join(' → ') || '无'}]`,
      }),
      description: d,
      codeLine,
      active,
      done: [...order],
      counters: { 已排出: order.length },
    })
  for (let i = 0; i < n; i++)
    if (indeg[i] === 0) {
      queue.push(i)
      state[i] = 1
    }
  push(
    `统计入度：[${indeg.join(', ')}]。入度为 0 的节点 [${queue.join(', ') || '无'}] 没有前置依赖，先入队`,
    0,
    [...queue],
  )
  while (queue.length) {
    const u = queue.shift()!
    state[u] = 2
    order.push(u)
    const freed: number[] = []
    for (const v of adj[u]) {
      indeg[v]--
      if (indeg[v] === 0) {
        queue.push(v)
        state[v] = 1
        freed.push(v)
      }
    }
    push(
      `排出节点 ${u}（第 ${order.length} 个），其后继入度各减 1${freed.length ? `；节点 ${freed.join('、')} 入度归零，入队` : ''}`,
      1,
      [u, ...freed],
    )
  }
  if (order.length === n) {
    push(`全部 ${n} 个节点排出：无环，拓扑序 [${order.join(' → ')}]（课程表/任务调度可按此序执行）`, 2)
  } else {
    const left = state.map((s, i) => (s !== 2 ? i : -1)).filter((i) => i >= 0)
    for (const i of left) state[i] = 3
    push(
      `队列已空但还剩节点 [${left.join(', ')}] 排不出：它们入度永远不归零 → 图中存在环（课程表无解、依赖成环）。排不完即判环，不用额外 DFS`,
      3,
      left,
    )
  }
  return frames
}

/** 二分图判定（纯计算，BFS 染色）：无向图，edges 按无向处理 */
export function isBipartite(n: number, edges: [number, number][]): boolean {
  const adj: number[][] = Array.from({ length: n }, () => [])
  for (const [u, v] of edges) {
    adj[u].push(v)
    adj[v].push(u)
  }
  const color = Array(n).fill(-1)
  for (let s = 0; s < n; s++) {
    if (color[s] !== -1) continue
    color[s] = 0
    const queue = [s]
    while (queue.length) {
      const u = queue.shift()!
      for (const v of adj[u]) {
        if (color[v] === -1) {
          color[v] = color[u] ^ 1
          queue.push(v)
        } else if (color[v] === color[u]) return false
      }
    }
  }
  return true
}

/** 二分图染色演示：相邻节点必须异色，同色相邻即出现奇环、判定失败 */
export function bipartiteFrames(
  n: number,
  edges: [number, number][],
): StepFrame<GraphAdvSnap>[] {
  const frames: StepFrame<GraphAdvSnap>[] = []
  const adj: number[][] = Array.from({ length: n }, () => [])
  for (const [u, v] of edges) {
    adj[u].push(v)
    adj[v].push(u)
  }
  const color = Array(n).fill(-1)
  const queue: number[] = []
  const push = (d: string, codeLine: number, active: number[] = []) =>
    frames.push({
      data: snapGraph({
        n,
        edges,
        state: [...color],
        indegree: null,
        queue: [...queue],
        order: [],
        info: '两种颜色交替染色：相邻节点必须异色；出现同色相邻 = 存在奇环，不是二分图',
      }),
      description: d,
      codeLine,
      active,
      counters: { 已染色: color.filter((c) => c >= 0 && c <= 1).length },
    })
  push('二分图判定：尝试用两种颜色染色，使每条边的两端异色（等价于图中无奇环）', 0)
  let conflict: [number, number] | null = null
  outer: for (let s = 0; s < n; s++) {
    if (color[s] !== -1) continue
    color[s] = 0
    queue.push(s)
    push(`连通块起点节点 ${s} 染颜色 A，入队 BFS 扩散`, 1, [s])
    while (queue.length) {
      const u = queue.shift()!
      for (const v of adj[u]) {
        if (color[v] === -1) {
          color[v] = color[u] ^ 1
          queue.push(v)
          push(
            `节点 ${u}（色${color[u] === 0 ? 'A' : 'B'}）的邻居 ${v} 未染色 → 染相反色 ${color[v] === 0 ? 'A' : 'B'}，入队`,
            2,
            [u, v],
          )
        } else if (color[v] === color[u]) {
          conflict = [u, v]
          color[v] = 2
          push(
            `冲突：边 ${u}-${v} 两端同为色${color[u] === 0 ? 'A' : 'B'}！说明存在奇环，不是二分图`,
            3,
            [u, v],
          )
          break outer
        }
      }
    }
  }
  if (!conflict) {
    const a = color.map((c, i) => (c === 0 ? i : -1)).filter((i) => i >= 0)
    const b = color.map((c, i) => (c === 1 ? i : -1)).filter((i) => i >= 0)
    push(
      `染色完成无冲突：是二分图，左部 [${a.join(', ')}]、右部 [${b.join(', ')}]。应用：任务分配、可能的二分法分组判定`,
      4,
      [...a, ...b],
    )
  }
  return frames
}

/** 默认演示数据 */
export const DEFAULT_FLOYD_DIST: number[][] = [
  [0, 3, INF, 7],
  [8, 0, 2, INF],
  [5, INF, 0, 1],
  [2, INF, INF, 0],
]
export const TOPO_DAG: { n: number; edges: [number, number][] } = {
  n: 6,
  edges: [[0, 1], [0, 2], [1, 3], [2, 3], [3, 4], [2, 5]],
}
export const TOPO_CYCLE: { n: number; edges: [number, number][] } = {
  n: 6,
  edges: [[0, 1], [1, 2], [2, 0], [2, 3], [3, 4], [5, 4]],
}
export const BIPARTITE_OK: { n: number; edges: [number, number][] } = {
  n: 6,
  edges: [[0, 1], [0, 3], [1, 2], [2, 3], [3, 4], [4, 5], [5, 2]],
}
export const BIPARTITE_ODD: { n: number; edges: [number, number][] } = {
  n: 5,
  edges: [[0, 1], [1, 2], [2, 0], [2, 3], [3, 4]],
}
