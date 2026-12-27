// L2 专题13：二分答案 —— 判定函数单调性、答案空间收缩（切绳子 / 分巧克力，纯函数生成器）
import type { StepFrame } from '../engine/types'

export interface BinaryAnswerSnap {
  /** 答案空间上界（格子画 1..domainMax） */
  domainMax: number
  lo: number
  hi: number
  /** 本帧试探的 mid，-1 表示无 */
  mid: number
  /** mid 是否可行，null 表示未判定 */
  ok: boolean | null
  /** 当前已确认可行的最大答案 */
  best: number
  /** 判定过程明细（如每根绳子能切几段） */
  detail: string
}

const snap = (s: BinaryAnswerSnap): BinaryAnswerSnap =>
  JSON.parse(JSON.stringify(s)) as BinaryAnswerSnap

interface CheckResult {
  ok: boolean
  detail: string
}

/**
 * 二分答案通用引擎：check(x) 单调（x 越小越容易可行）时，
 * 求最大的可行 x。lo/hi 是答案空间，每帧展示一次判定与收缩。
 */
function binaryAnswerFrames(
  domainMax: number,
  check: (x: number) => CheckResult,
  intro: string,
): StepFrame<BinaryAnswerSnap>[] {
  const frames: StepFrame<BinaryAnswerSnap>[] = []
  let lo = 1
  let hi = domainMax
  let best = 0
  const push = (
    d: string,
    codeLine: number,
    mid: number,
    ok: boolean | null,
    detail: string,
  ) =>
    frames.push({
      data: snap({ domainMax, lo, hi, mid, ok, best, detail }),
      description: d,
      codeLine,
      active: mid > 0 ? [mid] : [],
      done: best > 0 ? [best] : [],
      counters: { 答案空间: Math.max(0, hi - lo + 1), 当前最优: best },
    })
  push(intro, 0, -1, null, '')
  while (lo <= hi) {
    const mid = lo + Math.floor((hi - lo) / 2)
    const { ok, detail } = check(mid)
    if (ok) {
      push(
        `试探 mid=${mid}：${detail} → 可行。记录 best=${mid}，答案空间收缩到 [${mid + 1}, ${hi}] 继续找更大的`,
        2,
        mid,
        true,
        detail,
      )
      best = mid
      lo = mid + 1
    } else {
      push(
        `试探 mid=${mid}：${detail} → 不可行。由单调性，更大的答案也不可行，收缩到 [${lo}, ${mid - 1}]`,
        3,
        mid,
        false,
        detail,
      )
      hi = mid - 1
    }
  }
  push(
    best > 0
      ? `答案空间耗尽：最大可行值 = ${best}。判定 O(n)、二分 O(log 答案域)，总复杂度 O(n log Max)`
      : '答案空间耗尽：连最小的 1 都不可行，无解',
    4,
    -1,
    null,
    '',
  )
  return frames
}

/** 切绳子判定：每段长 x 时能切出的段数 */
export function ropePieces(ropes: number[], x: number): number {
  return ropes.reduce((sum, len) => sum + Math.floor(len / x), 0)
}

/** 切绳子（纯计算）：把绳子切成至少 k 段，求最大段长（整数），无解返回 0 */
export function ropeCutAnswer(ropes: number[], k: number): number {
  let lo = 1
  let hi = Math.max(...ropes, 0)
  let best = 0
  while (lo <= hi) {
    const mid = lo + Math.floor((hi - lo) / 2)
    if (ropePieces(ropes, mid) >= k) {
      best = mid
      lo = mid + 1
    } else hi = mid - 1
  }
  return best
}

/** 切绳子演示 */
export function ropeCutFrames(ropes: number[], k: number): StepFrame<BinaryAnswerSnap>[] {
  const domainMax = Math.max(...ropes, 1)
  return binaryAnswerFrames(
    domainMax,
    (x) => {
      const per = ropes.map((len) => Math.floor(len / x))
      const total = per.reduce((a, b) => a + b, 0)
      return {
        ok: total >= k,
        detail: `段长 ${x} 时各绳可切 [${per.join(', ')}] 段，共 ${total} 段（需要 ≥ ${k}）`,
      }
    },
    `绳子长 [${ropes.join(', ')}]，要切出至少 ${k} 段等长绳子、段长尽量大。段长越小段数越多——可行性对段长单调，于是对答案二分，check(x) 只做一次计数`,
  )
}

/** 分巧克力判定：边长 x 的正方形能从每块巧克力切出几块 */
export function chocolatePieces(pieces: [number, number][], x: number): number {
  return pieces.reduce(
    (sum, [h, w]) => sum + Math.floor(h / x) * Math.floor(w / x),
    0,
  )
}

/** 分巧克力（纯计算）：切出至少 k 块边长相同的正方形，求最大边长，无解返回 0 */
export function chocolateAnswer(pieces: [number, number][], k: number): number {
  let lo = 1
  let hi = Math.max(...pieces.flat(), 0)
  let best = 0
  while (lo <= hi) {
    const mid = lo + Math.floor((hi - lo) / 2)
    if (chocolatePieces(pieces, mid) >= k) {
      best = mid
      lo = mid + 1
    } else hi = mid - 1
  }
  return best
}

/** 分巧克力演示：判定函数换成二维计数，二分骨架不变 */
export function chocolateFrames(
  pieces: [number, number][],
  k: number,
): StepFrame<BinaryAnswerSnap>[] {
  const domainMax = Math.max(...pieces.flat(), 1)
  return binaryAnswerFrames(
    domainMax,
    (x) => {
      const per = pieces.map(([h, w]) => Math.floor(h / x) * Math.floor(w / x))
      const total = per.reduce((a, b) => a + b, 0)
      return {
        ok: total >= k,
        detail: `边长 ${x} 时各块可切 [${per.join(', ')}] 块，共 ${total} 块（需要 ≥ ${k}）`,
      }
    },
    `巧克力尺寸 ${pieces.map(([h, w]) => `${h}×${w}`).join('、')}，要切出至少 ${k} 块等边长正方形。判定换成二维计数 floor(h/x)*floor(w/x)，二分骨架与切绳子完全相同`,
  )
}
