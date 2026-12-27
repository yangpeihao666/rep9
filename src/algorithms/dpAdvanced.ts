// L3 专题16：DP 优化 —— 背包滚动数组（逆序为何）、状态压缩 DP（旅行商，纯函数生成器）
import type { StepFrame } from '../engine/types'

export interface KnapsackItem {
  name: string
  weight: number
  value: number
}

export const ROLLING_ITEMS: KnapsackItem[] = [
  { name: 'A', weight: 2, value: 3 },
  { name: 'B', weight: 3, value: 4 },
  { name: 'C', weight: 4, value: 5 },
  { name: 'D', weight: 5, value: 6 },
]

export interface RollingSnap {
  dp: number[]
  capacity: number
  items: KnapsackItem[]
  /** 当前处理物品下标，-1 表示初始/收尾 */
  itemIndex: number
  /** 当前更新的容量格 j，-1 表示无 */
  j: number
  /** 来源格 j-weight */
  sourceJ: number
  /** 来源格本轮是否已被更新过（正序时为 true = 同一物品被重复使用） */
  sourceReused: boolean
  direction: 'reverse' | 'forward'
  info: string
}

const snapRolling = (s: RollingSnap): RollingSnap =>
  JSON.parse(JSON.stringify(s)) as RollingSnap

/** 一维滚动背包（纯计算）：reverse = 0/1 背包（每件至多一次），forward = 完全背包（可重复） */
export function rollingKnapsack(
  items: KnapsackItem[],
  capacity: number,
  direction: 'reverse' | 'forward',
): number {
  const dp = Array(capacity + 1).fill(0)
  for (const { weight: w, value: v } of items) {
    if (direction === 'reverse') {
      for (let j = capacity; j >= w; j--) dp[j] = Math.max(dp[j], dp[j - w] + v)
    } else {
      for (let j = w; j <= capacity; j++) dp[j] = Math.max(dp[j], dp[j - w] + v)
    }
  }
  return dp[capacity]
}

/**
 * 滚动数组演示：二维 dp 压成一维后，dp[j-w] 读到的到底是「上一行」还是「本行」，
 * 完全由遍历方向决定——逆序读到旧值（0/1 背包），正序读到新值（物品可重复用）。
 */
export function rollingKnapsackFrames(
  items: KnapsackItem[],
  capacity: number,
  direction: 'reverse' | 'forward',
): StepFrame<RollingSnap>[] {
  const frames: StepFrame<RollingSnap>[] = []
  const dp = Array(capacity + 1).fill(0)
  const push = (
    d: string,
    codeLine: number,
    itemIndex: number,
    j: number,
    sourceJ: number,
    sourceReused: boolean,
  ) =>
    frames.push({
      data: snapRolling({
        dp: [...dp],
        capacity,
        items,
        itemIndex,
        j,
        sourceJ,
        sourceReused,
        direction,
        info:
          direction === 'reverse'
            ? '逆序遍历容量：来源格 dp[j-w] 本轮还没被更新，读到的是「上一行」旧值 → 每件物品至多用一次'
            : '正序遍历容量：来源格 dp[j-w] 本轮已被更新，读到的是「本行」新值 → 同一物品可重复使用（完全背包）',
      }),
      description: d,
      codeLine,
      active: j >= 0 ? [j] : [],
      compare: sourceJ >= 0 ? [sourceJ] : [],
      counters: { 'dp[容量]': dp[capacity] },
    })
  push(
    `一维 dp[j] = 容量 j 时的最大价值，初始全 0。${direction === 'reverse' ? '0/1 背包：容量逆序遍历' : '正序遍历（演示用错方向的后果 / 完全背包）'}`,
    0,
    -1,
    -1,
    -1,
    false,
  )
  items.forEach((item, i) => {
    const { weight: w, value: v } = item
    const js =
      direction === 'reverse'
        ? Array.from({ length: capacity - w + 1 }, (_, k) => capacity - k)
        : Array.from({ length: capacity - w + 1 }, (_, k) => w + k)
    // 本轮已更新过的格子集合，用于标记来源是否被复用
    const updated = new Set<number>()
    for (const j of js) {
      const sourceJ = j - w
      const reused = updated.has(sourceJ)
      const take = dp[sourceJ] + v
      const improved = take > dp[j]
      const old = dp[j]
      if (improved) dp[j] = take
      updated.add(j)
      push(
        `物品 ${item.name}（重 ${w}、值 ${v}）：dp[${j}] 比较「不拿 ${old}」与「拿 = dp[${sourceJ}] + ${v} = ${take}」${reused ? `——注意来源格 dp[${sourceJ}] 本轮刚更新过，等于把 ${item.name} 又用了一次！` : `——来源格 dp[${sourceJ}] 还是上一轮的旧值，${item.name} 只用一次`} → dp[${j}]=${dp[j]}`,
        direction === 'reverse' ? 1 : 2,
        i,
        j,
        sourceJ,
        reused,
      )
    }
  })
  push(
    direction === 'reverse'
      ? `结束：dp[${capacity}] = ${dp[capacity]}，0/1 背包最优值。空间从 O(n·容量) 压到 O(容量)，代价是不能回溯选了哪些物品`
      : `结束：dp[${capacity}] = ${dp[capacity]}，比 0/1 背包最优值更大——因为正序让物品被重复使用，这实际解的是完全背包。方向写错，题目就换了`,
    3,
    -1,
    -1,
    -1,
    false,
  )
  return frames
}

// ---------------------------------------------------------------- 状态压缩 DP：旅行商
export interface TspSnap {
  /** dp[mask][last]，Infinity 表示不可达（页面显示 ∞） */
  dp: number[][]
  n: number
  /** 当前填的格子，-1 表示无 */
  mask: number
  last: number
  /** 转移来源城市，-1 表示无 */
  from: number
  dist: number[][]
  info: string
}

const snapTsp = (s: TspSnap): TspSnap => JSON.parse(JSON.stringify(s)) as TspSnap

/** 旅行商最优回路长度（纯计算，状态压缩 DP，从城市 0 出发并回到 0） */
export function tspOptimal(dist: number[][]): number {
  const n = dist.length
  const full = (1 << n) - 1
  const dp = Array.from({ length: 1 << n }, () => Array(n).fill(Infinity))
  dp[1][0] = 0
  for (let mask = 1; mask <= full; mask++) {
    for (let last = 0; last < n; last++) {
      if (!(mask & (1 << last)) || dp[mask][last] === Infinity) continue
      for (let nxt = 0; nxt < n; nxt++) {
        if (mask & (1 << nxt)) continue
        const nm = mask | (1 << nxt)
        dp[nm][nxt] = Math.min(dp[nm][nxt], dp[mask][last] + dist[last][nxt])
      }
    }
  }
  let ans = Infinity
  for (let last = 1; last < n; last++) ans = Math.min(ans, dp[full][last] + dist[last][0])
  return n <= 1 ? 0 : ans
}

/** 旅行商状态压缩演示：mask 的二进制位表示「已访问集合」，dp[mask][last] 逐格填表 */
export function tspFrames(dist: number[][]): StepFrame<TspSnap>[] {
  const n = dist.length
  const full = (1 << n) - 1
  const dp = Array.from({ length: 1 << n }, () => Array(n).fill(Infinity))
  dp[1][0] = 0
  const frames: StepFrame<TspSnap>[] = []
  const maskStr = (mask: number) => mask.toString(2).padStart(n, '0')
  const push = (d: string, codeLine: number, mask: number, last: number, from: number) =>
    frames.push({
      data: snapTsp({
        dp: dp.map((row) => [...row]),
        n,
        mask,
        last,
        from,
        dist,
        info: `dp[mask][last]：已访问集合为 mask（二进制位）、当前停在城市 last 时的最短路径；共 ${(1 << n) * n} 个状态`,
      }),
      description: d,
      codeLine,
      active: mask >= 0 ? [mask * n + last] : [],
      compare: from >= 0 && mask >= 0 ? [(mask ^ (1 << last)) * n + from] : [],
    })
  push(
    `${n} 个城市，从 0 出发访遍全部再回 0。暴力枚举 ${n - 1}! 条路线；状态压缩把「访问过哪些」编码成 mask 位集，dp[0001][0]=0 起步`,
    0,
    1,
    0,
    -1,
  )
  for (let mask = 1; mask <= full; mask++) {
    for (let last = 0; last < n; last++) {
      if (!(mask & (1 << last)) || dp[mask][last] === Infinity) continue
      // 展示这个格子是怎么由前驱转移得来的（取最优前驱讲解）；起始格已在首帧展示
      if (!(mask === 1 && last === 0)) {
      let bestFrom = -1
      let bestVal = Infinity
      for (let prev = 0; prev < n; prev++) {
        if (prev === last || !(mask & (1 << prev))) continue
        const pm = mask ^ (1 << last)
        const val = dp[pm][prev] + dist[prev][last]
        if (val < bestVal) {
          bestVal = val
          bestFrom = prev
        }
      }
      if (bestFrom >= 0) {
        push(
          `dp[${maskStr(mask)}][${last}] = ${dp[mask][last]}：最优前驱是城市 ${bestFrom}，由 dp[${maskStr(mask ^ (1 << last))}][${bestFrom}]=${dp[mask ^ (1 << last)][bestFrom]} + 距离 ${dist[bestFrom][last]} 转移而来`,
          1,
          mask,
          last,
          bestFrom,
        )
      }
      }
      for (let nxt = 0; nxt < n; nxt++) {
        if (mask & (1 << nxt)) continue
        const nm = mask | (1 << nxt)
        dp[nm][nxt] = Math.min(dp[nm][nxt], dp[mask][last] + dist[last][nxt])
      }
    }
  }
  let ans = Infinity
  let ansLast = -1
  for (let last = 1; last < n; last++) {
    const val = dp[full][last] + dist[last][0]
    if (val < ans) {
      ans = val
      ansLast = last
    }
  }
  push(
    `全集 mask=${maskStr(full)} 填完：从各城市回 0 取最小，dp[${maskStr(full)}][${ansLast}]=${dp[full][ansLast]} + 回程 ${dist[ansLast][0]} = ${ans}，即最优回路。复杂度 O(n²·2ⁿ)，n≤20 左右可用`,
    2,
    full,
    ansLast,
    -1,
  )
  return frames
}

/** 默认旅行商距离矩阵（4 城市，对称） */
export const DEFAULT_TSP_DIST: number[][] = [
  [0, 10, 15, 20],
  [10, 0, 35, 25],
  [15, 35, 0, 30],
  [20, 25, 30, 0],
]
