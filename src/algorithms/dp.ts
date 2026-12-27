// 专题6：动态规划 —— 斐波那契记忆化、0-1 背包、LCS、LIS（纯函数生成器）
import type { StepFrame } from '../engine/types'

export interface DpSnap {
  /** 二维表（背包/LCS）；一维问题也用单行表示 */
  table: (number | null)[][]
  rowLabels: string[]
  colLabels: string[]
  current?: [number, number]
  sources: [number, number][]
  /** 斐波那契：递归调用栈；LIS：原数组 */
  stack: number[]
  array: number[]
  chosen: number[] // 背包选中的物品下标 / LIS 选中的位置
  result?: string
}

const snap = (s: DpSnap): DpSnap => JSON.parse(JSON.stringify(s)) as DpSnap
const base = (): DpSnap => ({ table: [], rowLabels: [], colLabels: [], sources: [], stack: [], array: [], chosen: [] })

/** 斐波那契记忆化递归：展示调用栈与 memo 表如何剪掉重复计算 */
export function fibFrames(n: number): StepFrame<DpSnap>[] {
  const s = base()
  const memo: (number | null)[] = Array(n + 1).fill(null)
  s.table = [memo]; s.rowLabels = ['memo']; s.colLabels = memo.map((_, i) => `f(${i})`)
  const frames: StepFrame<DpSnap>[] = []
  let calls = 0
  const push = (d: string, codeLine: number, cur?: number) => {
    s.current = cur === undefined ? undefined : [0, cur]
    s.sources = cur !== undefined && cur >= 2 ? [[0, cur - 1], [0, cur - 2]] : []
    frames.push({ data: snap(s), description: d, codeLine, counters: { 调用次数: calls } })
  }
  const fib = (k: number): number => {
    calls++
    s.stack.push(k)
    if (memo[k] !== null) {
      push(`f(${k}) 命中 memo=${memo[k]}，直接返回 —— 这就是记忆化剪掉的重复计算`, 1, k)
      s.stack.pop(); return memo[k]!
    }
    if (k < 2) {
      memo[k] = k
      push(`f(${k}) 是基准情形 = ${k}，存入 memo`, 2, k)
      s.stack.pop(); return k
    }
    push(`计算 f(${k}) = f(${k - 1}) + f(${k - 2})，先递归 f(${k - 1})（栈深 ${s.stack.length}）`, 3, k)
    const a = fib(k - 1)
    push(`f(${k - 1})=${a} 已得，再算 f(${k - 2})`, 3, k)
    const b = fib(k - 2)
    memo[k] = a + b
    push(`f(${k}) = ${a} + ${b} = ${a + b}，存入 memo 后返回`, 4, k)
    s.stack.pop()
    return a + b
  }
  push(`记忆化递归求 f(${n})：朴素递归是 O(2ⁿ)，加 memo 后每个 f(k) 只真算一次`, 0)
  const ans = fib(n)
  s.result = `f(${n}) = ${ans}`
  push(`完成：f(${n})=${ans}，总调用 ${calls} 次（朴素递归约 ${Math.round(1.618 ** n)} 次量级）`, 5, n)
  return frames
}

export interface KnapsackItem { name: string; weight: number; value: number }
export const DEFAULT_ITEMS: KnapsackItem[] = [
  { name: '书', weight: 1, value: 6 }, { name: '水壶', weight: 2, value: 10 },
  { name: '相机', weight: 3, value: 12 }, { name: '笔记本', weight: 4, value: 15 },
  { name: '无人机', weight: 5, value: 18 },
]

/** 0-1 背包填表 + 回溯选物品 */
export function knapsackFrames(items: KnapsackItem[], capacity: number): StepFrame<DpSnap>[] {
  const n = items.length
  const s = base()
  const dp: (number | null)[][] = Array.from({ length: n + 1 }, () => Array(capacity + 1).fill(null))
  s.table = dp
  s.rowLabels = ['无物品', ...items.map((it) => `${it.name}(重${it.weight},值${it.value})`)]
  s.colLabels = Array.from({ length: capacity + 1 }, (_, c) => `容量${c}`)
  const frames: StepFrame<DpSnap>[] = []
  const push = (d: string, codeLine: number) =>
    frames.push({ data: snap(s), description: d, codeLine })
  for (let c = 0; c <= capacity; c++) dp[0][c] = 0
  s.current = [0, capacity]; s.sources = []
  push('dp[i][c] = 前 i 件物品、容量 c 时的最大价值；第 0 行（无物品）全为 0', 0)
  for (let i = 1; i <= n; i++) {
    const it = items[i - 1]
    for (let c = 0; c <= capacity; c++) {
      s.current = [i, c]
      if (it.weight > c) {
        dp[i][c] = dp[i - 1][c]
        s.sources = [[i - 1, c]]
        push(`dp[${i}][${c}]：「${it.name}」重 ${it.weight} > 容量 ${c}，装不下，只能不拿 = dp[${i - 1}][${c}] = ${dp[i][c]}`, 1)
      } else {
        const skip = dp[i - 1][c]!
        const take = dp[i - 1][c - it.weight]! + it.value
        dp[i][c] = Math.max(skip, take)
        s.sources = [[i - 1, c], [i - 1, c - it.weight]]
        push(`dp[${i}][${c}]：不拿=${skip}，拿「${it.name}」=dp[${i - 1}][${c - it.weight}]+${it.value}=${take} → 取大 = ${dp[i][c]}（${take > skip ? '拿' : '不拿'}）`, 2)
      }
    }
  }
  // 回溯
  let c = capacity
  s.sources = []
  push(`填表完成，最优值 dp[${n}][${capacity}]=${dp[n][capacity]}。从右下角回溯选了哪些物品`, 3)
  for (let i = n; i >= 1; i--) {
    s.current = [i, c]
    if (dp[i][c] !== dp[i - 1][c]) {
      s.chosen.unshift(i - 1)
      push(`dp[${i}][${c}]≠dp[${i - 1}][${c}] → 「${items[i - 1].name}」被选中，容量剩 ${c - items[i - 1].weight}`, 4)
      c -= items[i - 1].weight
    } else {
      push(`dp[${i}][${c}]=dp[${i - 1}][${c}] → 「${items[i - 1].name}」未选，上移一行`, 4)
    }
  }
  s.current = undefined
  s.result = `最优值 ${dp[n][capacity]}，选：${s.chosen.map((i) => items[i].name).join('、') || '无'}`
  push(`回溯完成：${s.result}`, 5)
  return frames
}

export function knapsackOptimal(items: KnapsackItem[], capacity: number): number {
  const last = knapsackFrames(items, capacity).at(-1)!
  return last.data.table[items.length][capacity] as number
}

/** LCS 最长公共子序列填表 + 回溯 */
export function lcsFrames(a: string, b: string): StepFrame<DpSnap>[] {
  const s = base()
  const dp: (number | null)[][] = Array.from({ length: a.length + 1 }, () => Array(b.length + 1).fill(null))
  s.table = dp
  s.rowLabels = ['∅', ...a.split('')]
  s.colLabels = ['∅', ...b.split('')]
  const frames: StepFrame<DpSnap>[] = []
  const push = (d: string, codeLine: number) => frames.push({ data: snap(s), description: d, codeLine })
  for (let i = 0; i <= a.length; i++) dp[i][0] = 0
  for (let j = 0; j <= b.length; j++) dp[0][j] = 0
  s.current = [0, 0]
  push(`dp[i][j] = "${a}" 前 i 个字符与 "${b}" 前 j 个字符的 LCS 长度；首行首列为 0`, 0)
  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) {
      s.current = [i, j]
      if (a[i - 1] === b[j - 1]) {
        dp[i][j] = dp[i - 1][j - 1]! + 1
        s.sources = [[i - 1, j - 1]]
        push(`'${a[i - 1]}' = '${b[j - 1]}' 相同 → dp[${i}][${j}] = 左上 dp[${i - 1}][${j - 1}] + 1 = ${dp[i][j]}`, 1)
      } else {
        dp[i][j] = Math.max(dp[i - 1][j]!, dp[i][j - 1]!)
        s.sources = [[i - 1, j], [i, j - 1]]
        push(`'${a[i - 1]}' ≠ '${b[j - 1]}' → dp[${i}][${j}] = max(上 ${dp[i - 1][j]}, 左 ${dp[i][j - 1]}) = ${dp[i][j]}`, 2)
      }
    }
  }
  // 回溯一条 LCS
  let i = a.length, j = b.length
  const chars: string[] = []
  s.sources = []
  push(`LCS 长度 = ${dp[a.length][b.length]}，从右下角回溯还原一条 LCS`, 3)
  while (i > 0 && j > 0) {
    s.current = [i, j]
    if (a[i - 1] === b[j - 1]) { chars.unshift(a[i - 1]); push(`'${a[i - 1]}' 相同，收入 LCS，斜向左上`, 4); i--; j-- }
    else if (dp[i - 1][j]! >= dp[i][j - 1]!) { push(`向上走（dp[${i - 1}][${j}] 更大或相等）`, 4); i-- }
    else { push(`向左走`, 4); j-- }
  }
  s.current = undefined
  s.result = `LCS = "${chars.join('')}"（长 ${chars.length}）`
  push(`完成：${s.result}`, 5)
  return frames
}

export function lcsLength(a: string, b: string): number {
  return lcsFrames(a, b).at(-1)!.data.table[a.length][b.length] as number
}

/** LIS 最长递增子序列（O(n²) DP 版，讲清状态定义；页面要点里提 O(n log n) 优化） */
export function lisFrames(arr: number[]): StepFrame<DpSnap>[] {
  const s = base()
  const n = arr.length
  const dp: (number | null)[] = Array(n).fill(null)
  const prev: number[] = Array(n).fill(-1)
  s.array = [...arr]
  s.table = [dp]; s.rowLabels = ['dp（以此结尾的 LIS 长）']; s.colLabels = arr.map(String)
  const frames: StepFrame<DpSnap>[] = []
  const push = (d: string, codeLine: number) => frames.push({ data: snap(s), description: d, codeLine })
  push(`dp[i] = 以 arr[i] 结尾的最长递增子序列长度，初值 1（只含自己）`, 0)
  for (let i = 0; i < n; i++) {
    dp[i] = 1
    s.current = [0, i]; s.sources = []
    push(`考察 arr[${i}]=${arr[i]}，dp[${i}] 先置 1，向左找比它小的`, 1)
    for (let j = 0; j < i; j++) {
      s.current = [0, i]; s.sources = [[0, j]]
      if (arr[j] < arr[i] && dp[j]! + 1 > dp[i]!) {
        dp[i] = dp[j]! + 1; prev[i] = j
        push(`arr[${j}]=${arr[j]} < ${arr[i]}，可接在后面：dp[${i}] = dp[${j}]+1 = ${dp[i]}`, 2)
      } else {
        push(`arr[${j}]=${arr[j]} ${arr[j] < arr[i] ? `虽更小，但 dp[${j}]+1 不更优` : '不小于当前值，不能接'}，跳过`, 2)
      }
    }
  }
  let best = 0
  for (let i = 1; i < n; i++) if (dp[i]! > dp[best]!) best = i
  const seq: number[] = []
  for (let k = best; k !== -1; k = prev[k]) seq.unshift(k)
  s.chosen = seq; s.current = [0, best]; s.sources = []
  s.result = `LIS 长 ${dp[best]}：${seq.map((i) => arr[i]).join(' < ')}`
  push(`完成：${s.result}（优化：维护 tails 数组 + 二分可到 O(n log n)）`, 3)
  return frames
}
