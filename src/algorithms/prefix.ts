// L2 专题12：前缀和与差分 —— 区间和 O(1) 查询、差分区间加还原（纯函数生成器）
import type { StepFrame } from '../engine/types'

export interface PrefixSnap {
  a: number[]
  /** 前缀和数组（长 n+1，prefix[0]=0），未算出的位置为 null；差分模式下是还原结果 */
  prefix: (number | null)[]
  /** 差分数组（长 n+1），前缀和模式为 null */
  diff: (number | null)[] | null
  /** 当前查询/操作区间 [l, r]（原数组下标） */
  range: [number, number] | null
  info: string
}

const snap = (s: PrefixSnap): PrefixSnap => JSON.parse(JSON.stringify(s)) as PrefixSnap

/** 构建前缀和（纯计算）：prefix[i] = a[0..i-1] 之和，prefix[0]=0 哨兵免特判 */
export function buildPrefix(a: number[]): number[] {
  const prefix = [0]
  for (const v of a) prefix.push(prefix[prefix.length - 1] + v)
  return prefix
}

/** 区间和 [l, r]（含两端）O(1)：prefix[r+1] - prefix[l] */
export function rangeSum(prefix: number[], l: number, r: number): number {
  return prefix[r + 1] - prefix[l]
}

/** 前缀和演示：先逐格构建，再逐个回答区间查询 */
export function prefixSumFrames(
  a: number[],
  queries: [number, number][],
): StepFrame<PrefixSnap>[] {
  const frames: StepFrame<PrefixSnap>[] = []
  const prefix: (number | null)[] = Array(a.length + 1).fill(null)
  prefix[0] = 0
  const push = (
    d: string,
    codeLine: number,
    active: number[] = [],
    range: [number, number] | null = null,
    compare: number[] = [],
  ) =>
    frames.push({
      data: snap({
        a,
        prefix: [...prefix],
        diff: null,
        range,
        info: `prefix[i] = 前 i 个元素之和（prefix[0]=0 是哨兵，查询不用特判 l=0）`,
      }),
      description: d,
      codeLine,
      active,
      compare,
    })
  push('prefix[0]=0 作为哨兵：这样区间 [0, r] 也能统一用 prefix[r+1]-prefix[0] 回答', 0, [0])
  for (let i = 0; i < a.length; i++) {
    prefix[i + 1] = prefix[i]! + a[i]
    push(`prefix[${i + 1}] = prefix[${i}] + a[${i}] = ${prefix[i]} + ${a[i]} = ${prefix[i + 1]}`, 1, [i + 1], null, [i])
  }
  const full = prefix as number[]
  for (const [l, r] of queries) {
    const ans = rangeSum(full, l, r)
    push(
      `查询区间 [${l}, ${r}] 的和 = prefix[${r + 1}] - prefix[${l}] = ${full[r + 1]} - ${full[l]} = ${ans}，一次减法 O(1)（暴力逐个加是 O(n)）`,
      2,
      [r + 1, l],
      [l, r],
    )
  }
  push('预处理 O(n)、每次查询 O(1)。代价：原数组一改，前缀和全部失效——频繁修改要换树状数组/线段树（L3）', 3)
  return frames
}

/** 差分区间加（纯计算）：对 a 的每个 [l, r] += v，返回结果数组 */
export function applyRangeAdds(
  a: number[],
  ops: [number, number, number][],
): number[] {
  const diff = Array(a.length + 1).fill(0)
  for (let i = 0; i < a.length; i++) diff[i] = a[i] - (i ? a[i - 1] : 0)
  for (const [l, r, v] of ops) {
    diff[l] += v
    diff[r + 1] -= v
  }
  const res: number[] = []
  let cur = 0
  for (let i = 0; i < a.length; i++) {
    cur += diff[i]
    res.push(cur)
  }
  return res
}

/** 差分演示：区间加只动 diff 两端，最后一次前缀扫描还原全数组 */
export function diffFrames(
  a: number[],
  ops: [number, number, number][],
): StepFrame<PrefixSnap>[] {
  const frames: StepFrame<PrefixSnap>[] = []
  const n = a.length
  const diff: (number | null)[] = Array(n + 1).fill(null)
  const restored: (number | null)[] = Array(n + 1).fill(null)
  const push = (
    d: string,
    codeLine: number,
    active: number[] = [],
    range: [number, number] | null = null,
  ) =>
    frames.push({
      data: snap({
        a,
        prefix: [...restored],
        diff: [...diff],
        range,
        info: 'diff[i] = a[i] - a[i-1]；对 diff 做前缀和即还原 a（差分与前缀和互为逆运算）',
      }),
      description: d,
      codeLine,
      active,
    })
  for (let i = 0; i < n; i++) diff[i] = a[i] - (i ? a[i - 1] : 0)
  diff[n] = 0
  push(`先由原数组求差分：diff = [${diff.slice(0, n).join(', ')}]（diff[0]=a[0]）`, 0)
  for (const [l, r, v] of ops) {
    diff[l] = diff[l]! + v
    diff[r + 1] = diff[r + 1]! - v
    push(
      `区间 [${l}, ${r}] 每个元素 +${v}：只需 diff[${l}] += ${v}、diff[${r + 1}] -= ${v}，O(1)！（逐个改是 O(n)）`,
      1,
      [l, r + 1],
      [l, r],
    )
  }
  let cur = 0
  for (let i = 0; i < n; i++) {
    cur += diff[i]!
    restored[i] = cur
    push(
      `还原扫描：a[${i}] = 前一项 + diff[${i}] = ${i ? restored[i - 1] : 0} + ${diff[i]} = ${cur}${a[i] !== cur ? `（原值 ${a[i]}）` : ''}`,
      2,
      [i],
    )
  }
  push(
    `还原完成：[${restored.slice(0, n).join(', ')}]。多次区间加 + 最后统一还原，差分把每次操作压到 O(1)`,
    3,
    [],
    [0, n - 1],
  )
  return frames
}
