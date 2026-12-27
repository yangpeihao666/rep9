// L2 专题11：并查集 —— 路径压缩 + 按秩合并，森林结构步进（纯函数生成器）
import type { StepFrame } from '../engine/types'

export type UfOp = { type: 'union'; a: number; b: number } | { type: 'find'; a: number }

export interface UfSnap {
  parent: number[]
  rank: number[]
  /** 本帧高亮的查找路径（节点下标序列） */
  path: number[]
  /** 连通分量个数 */
  components: number
  info: string
}

const snap = (s: UfSnap): UfSnap => JSON.parse(JSON.stringify(s)) as UfSnap

/** 并查集（纯计算版，供测试与讲义对照）：路径压缩 + 按秩合并 */
export class DSU {
  parent: number[]
  rank: number[]
  components: number
  constructor(n: number) {
    this.parent = Array.from({ length: n }, (_, i) => i)
    this.rank = Array(n).fill(0)
    this.components = n
  }
  find(x: number): number {
    if (this.parent[x] !== x) this.parent[x] = this.find(this.parent[x]) // 路径压缩
    return this.parent[x]
  }
  /** 合并成功返回 true；已连通返回 false（成环信号） */
  union(a: number, b: number): boolean {
    let ra = this.find(a)
    let rb = this.find(b)
    if (ra === rb) return false
    if (this.rank[ra] < this.rank[rb]) [ra, rb] = [rb, ra] // 矮树挂到高树下
    this.parent[rb] = ra
    if (this.rank[ra] === this.rank[rb]) this.rank[ra]++
    this.components--
    return true
  }
}

/**
 * 并查集步进演示：find 逐跳展示路径、压缩前后对比；union 展示按秩挂接。
 * 内部手动模拟（不用 DSU 类）是为了把每一步都变成一帧。
 */
export function unionFindFrames(n: number, ops: UfOp[]): StepFrame<UfSnap>[] {
  const frames: StepFrame<UfSnap>[] = []
  const parent = Array.from({ length: n }, (_, i) => i)
  const rank = Array(n).fill(0)
  let components = n
  const push = (d: string, codeLine: number, path: number[] = [], done: number[] = []) =>
    frames.push({
      data: snap({
        parent: [...parent],
        rank: [...rank],
        path,
        components,
        info: `parent=[${parent.join(', ')}]，rank=[${rank.join(', ')}]，连通分量 ${components} 个`,
      }),
      description: d,
      codeLine,
      active: path,
      done,
      counters: { 连通分量: components },
    })

  /** 带帧的 find：先逐跳走到根，再把路径上节点直接挂到根（压缩） */
  const findWithFrames = (x: number, why: string): number => {
    const path: number[] = []
    let cur = x
    while (parent[cur] !== cur) {
      path.push(cur)
      cur = parent[cur]
    }
    path.push(cur)
    if (path.length > 1) {
      push(`${why}：find(${x}) 沿 parent 链 ${path.join(' → ')}，根是 ${cur}`, 1, [...path])
      const before = path.slice(0, -1).map((v) => `parent[${v}]=${parent[v]}`).join('，')
      for (const v of path.slice(0, -1)) parent[v] = cur
      if (path.length > 2) {
        push(`路径压缩：${before} 全部改指根 ${cur}，下次 find 一步到位`, 2, [...path], [cur])
      }
    } else {
      push(`${why}：find(${x})，${x} 本身就是根`, 1, [x], [x])
    }
    return cur
  }

  push(`初始：${n} 个节点各自成树，parent[i]=i，rank 全 0`, 0)
  for (const op of ops) {
    if (op.type === 'find') {
      const root = findWithFrames(op.a, `查询节点 ${op.a} 所在集合`)
      push(`find(${op.a}) = ${root}：节点 ${op.a} 属于以 ${root} 为根的集合`, 1, [op.a, root], [root])
      continue
    }
    const ra = findWithFrames(op.a, `union(${op.a}, ${op.b}) 先找 ${op.a} 的根`)
    const rb = findWithFrames(op.b, `再找 ${op.b} 的根`)
    if (ra === rb) {
      push(
        `union(${op.a}, ${op.b})：根同为 ${ra}，已经连通——在判环场景这就是「这条边构成环」的信号，不做合并`,
        3,
        [op.a, op.b],
        [ra],
      )
      continue
    }
    // 按秩合并：rank 小的根挂到 rank 大的根下，等高则新根 rank+1
    const [big, small] = rank[ra] >= rank[rb] ? [ra, rb] : [rb, ra]
    parent[small] = big
    const rankUp = rank[ra] === rank[rb]
    if (rankUp) rank[big]++
    components--
    push(
      `union(${op.a}, ${op.b})：rank[${ra}]=${rank[ra]}、rank[${rb}]=${rank[rb]}，把根 ${small} 挂到根 ${big} 下（矮树挂高树，树高不失控）${rankUp ? `；等高合并，rank[${big}] 升为 ${rank[big]}` : ''}。分量减为 ${components} 个`,
      4,
      [op.a, op.b],
      [big],
    )
  }
  push(
    `结束：${components} 个连通分量。路径压缩 + 按秩合并后，单次操作均摊近乎 O(1)（反阿克曼函数 α(n)）`,
    5,
    [],
    parent.map((p, i) => (p === i ? i : -1)).filter((i) => i >= 0),
  )
  return frames
}

/** 默认演示操作序列：先链式合并造出高树，再 find 展示压缩，最后一次同集合 union 判环 */
export const DEFAULT_UF_OPS: UfOp[] = [
  { type: 'union', a: 0, b: 1 },
  { type: 'union', a: 2, b: 3 },
  { type: 'union', a: 0, b: 2 },
  { type: 'union', a: 4, b: 5 },
  { type: 'union', a: 6, b: 7 },
  { type: 'union', a: 4, b: 6 },
  { type: 'union', a: 1, b: 5 },
  { type: 'find', a: 7 },
  { type: 'union', a: 3, b: 6 },
]
