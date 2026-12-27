// L2 专题9：双指针与滑动窗口 —— 对撞指针 / 快慢指针判环 / 滑动窗口（纯函数生成器）
import type { StepFrame } from '../engine/types'

/** 通用快照：cells 是要画的一行格子，pointers 是格子下方标注的指针名 */
export interface PointerSnap {
  cells: string[]
  /** 窗口 [left, right]（含两端），无窗口时为 null */
  window: [number, number] | null
  /** 最优窗口（绿色定格） */
  best: [number, number] | null
  pointers: { index: number; label: string }[]
  info: string
}

const snap = (s: PointerSnap): PointerSnap => JSON.parse(JSON.stringify(s)) as PointerSnap

// ---------------------------------------------------------------- 对撞指针
/** 有序数组两数之和（纯计算）：返回下标对，找不到返回 null */
export function twoSumSorted(nums: number[], target: number): [number, number] | null {
  let lo = 0
  let hi = nums.length - 1
  while (lo < hi) {
    const sum = nums[lo] + nums[hi]
    if (sum === target) return [lo, hi]
    if (sum < target) lo++
    else hi--
  }
  return null
}

/** 对撞指针演示：nums 必须升序。sum 偏小只能右移 lo、偏大只能左移 hi，每步排除一整行/列 */
export function twoSumSortedFrames(nums: number[], target: number): StepFrame<PointerSnap>[] {
  const frames: StepFrame<PointerSnap>[] = []
  let lo = 0
  let hi = nums.length - 1
  const push = (d: string, codeLine: number, done: number[] = []) =>
    frames.push({
      data: snap({
        cells: nums.map(String),
        window: [lo, hi],
        best: done.length ? [done[0], done[1]] : null,
        pointers: [
          { index: lo, label: 'lo' },
          { index: hi, label: 'hi' },
        ],
        info: `target=${target}，当前和=${nums[lo] + nums[hi]}`,
      }),
      description: d,
      codeLine,
      active: [lo, hi],
      done,
      counters: { 候选区间长度: hi - lo + 1 },
    })
  if (nums.length < 2) {
    push('数组长度不足 2，无从配对', 0)
    return frames
  }
  push(`lo 指向最小值 ${nums[lo]}，hi 指向最大值 ${nums[hi]}，两端向中间夹`, 0)
  while (lo < hi) {
    const sum = nums[lo] + nums[hi]
    if (sum === target) {
      push(`${nums[lo]} + ${nums[hi]} = ${target}，命中！下标 [${lo}, ${hi}]。全程每步排除一个端点，O(n)`, 2, [lo, hi])
      return frames
    }
    if (sum < target) {
      push(`${nums[lo]} + ${nums[hi]} = ${sum} < ${target}：lo 再配谁都只会更小，lo 右移排除它`, 3)
      lo++
    } else {
      push(`${nums[lo]} + ${nums[hi]} = ${sum} > ${target}：hi 再配谁都只会更大，hi 左移排除它`, 4)
      hi--
    }
  }
  push('lo 与 hi 相遇仍未命中：不存在满足条件的数对', 5)
  return frames
}

// ---------------------------------------------------------------- 快慢指针判环
/** 链表用 next 数组表示：next[i] 是节点 i 的后继下标，null 表示尾。返回环入口下标，无环返回 -1 */
export function findCycleEntry(next: (number | null)[]): number {
  let slow: number | null = 0
  let fast: number | null = 0
  while (fast !== null && next[fast] !== null) {
    slow = next[slow!]
    fast = next[next[fast]!]
    if (slow === fast) {
      // 相遇后一指针回起点，同速前进，相遇点即入口（Floyd 判环定理）
      let p: number | null = 0
      while (p !== slow) {
        p = next[p!]
        slow = next[slow!]
      }
      return p!
    }
  }
  return -1
}

/** 快慢指针演示：阶段一快 2 步慢 1 步找相遇点，阶段二同速找环入口 */
export function cycleFrames(next: (number | null)[]): StepFrame<PointerSnap>[] {
  const frames: StepFrame<PointerSnap>[] = []
  const cells = next.map((v, i) => `${i}→${v ?? '∅'}`)
  const push = (
    d: string,
    codeLine: number,
    slow: number | null,
    fast: number | null,
    done: number[] = [],
  ) =>
    frames.push({
      data: snap({
        cells,
        window: null,
        best: done.length ? [done[0], done[0]] : null,
        pointers: [
          ...(slow !== null ? [{ index: slow, label: 'slow' }] : []),
          ...(fast !== null ? [{ index: fast, label: 'fast' }] : []),
        ],
        info: '格子内容 = 节点编号 → 后继编号',
      }),
      description: d,
      codeLine,
      active: [slow, fast].filter((v): v is number => v !== null),
      done,
    })
  if (!next.length) {
    push('空链表，无环', 0, null, null)
    return frames
  }
  let slow: number | null = 0
  let fast: number | null = 0
  push('slow 与 fast 都从头节点 0 出发：slow 每步走 1，fast 每步走 2', 0, slow, fast)
  let meet: number | null = null
  while (fast !== null && next[fast] !== null) {
    slow = next[slow!]
    fast = next[next[fast]!]
    if (slow === fast) {
      meet = slow
      push(`slow 与 fast 在节点 ${meet} 相遇 → 必有环（无环时 fast 早已到尾）。进入阶段二找入口`, 2, slow, fast)
      break
    }
    push(`slow 走到 ${slow}，fast 走到 ${fast}：有环则 fast 每轮追近 slow 一步，必相遇`, 1, slow, fast)
  }
  if (meet === null) {
    push('fast 到达链表尾（∅）：无环，结束', 5, slow, fast)
    return frames
  }
  // 阶段二：p 从头出发，与 slow 同速，相遇处即环入口
  let p: number | null = 0
  push(`阶段二：指针 p 回到头节点 0，与 slow（在相遇点 ${meet}）同速前进`, 3, slow, p)
  while (p !== slow) {
    p = next[p!]
    slow = next[slow!]
    push(`p→${p}，slow→${slow}：头到入口的距离 = 相遇点绕环到入口的距离，故同速必在入口相遇`, 4, slow, p)
  }
  push(`p 与 slow 在节点 ${p} 相遇：这就是环入口。O(n) 时间、O(1) 空间，不用哈希表`, 4, slow, p, [p!])
  return frames
}

// ---------------------------------------------------------------- 滑动窗口：最长无重复子串
/** 最长无重复字符子串长度（纯计算） */
export function longestUniqueLength(s: string): number {
  const last = new Map<string, number>()
  let left = 0
  let best = 0
  for (let right = 0; right < s.length; right++) {
    const prev = last.get(s[right])
    if (prev !== undefined && prev >= left) left = prev + 1
    last.set(s[right], right)
    best = Math.max(best, right - left + 1)
  }
  return best
}

/** 滑动窗口演示：right 扩张入窗，出现重复就把 left 跳到重复字符之后 */
export function longestUniqueFrames(s: string): StepFrame<PointerSnap>[] {
  const frames: StepFrame<PointerSnap>[] = []
  const last = new Map<string, number>()
  let left = 0
  let best: [number, number] | null = null
  const push = (d: string, codeLine: number, right: number) =>
    frames.push({
      data: snap({
        cells: s.split(''),
        window: [left, right],
        best,
        pointers: [
          { index: left, label: 'left' },
          { index: right, label: 'right' },
        ],
        info: `当前窗口 "${s.slice(left, right + 1)}" 长 ${right - left + 1}；最优长 ${best ? best[1] - best[0] + 1 : 0}`,
      }),
      description: d,
      codeLine,
      active: [right],
      compare: [left],
      counters: { 最优长度: best ? best[1] - best[0] + 1 : 0 },
    })
  if (!s) {
    frames.push({
      data: { cells: [], window: null, best: null, pointers: [], info: '' },
      description: '空串，答案 0',
      codeLine: 0,
    })
    return frames
  }
  for (let right = 0; right < s.length; right++) {
    const ch = s[right]
    const prev = last.get(ch)
    if (prev !== undefined && prev >= left) {
      const oldLeft = left
      left = prev + 1
      if (!best || right - left + 1 > best[1] - best[0] + 1) best = [left, right]
      push(
        `right 扩到 '${ch}'（下标 ${right}），与窗口内下标 ${prev} 的 '${ch}' 重复 → left 从 ${oldLeft} 跳到 ${left}，把旧 '${ch}' 挤出窗口`,
        2,
        right,
      )
    } else {
      if (!best || right - left + 1 > best[1] - best[0] + 1) best = [left, right]
      push(`right 扩到 '${ch}'（下标 ${right}），窗口内无重复，窗口长 ${right - left + 1}`, 1, right)
    }
    last.set(ch, right)
  }
  const lastFrame = frames[frames.length - 1]
  frames.push({
    ...lastFrame,
    description: `结束：最长无重复子串 "${best ? s.slice(best[0], best[1] + 1) : ''}"，长 ${best ? best[1] - best[0] + 1 : 0}。left/right 各走一遍，O(n)`,
    codeLine: 4,
    done: best ? Array.from({ length: best[1] - best[0] + 1 }, (_, k) => best![0] + k) : [],
  })
  return frames
}

// ---------------------------------------------------------------- 滑动窗口：最小覆盖子串（简化版）
/** 最小覆盖子串（纯计算，简化版：t 中字符可重复，按计数覆盖） */
export function minWindow(s: string, t: string): string {
  if (!s || !t) return ''
  const need = new Map<string, number>()
  for (const c of t) need.set(c, (need.get(c) ?? 0) + 1)
  const window = new Map<string, number>()
  let formed = 0 // 已凑齐的字符种类数
  let left = 0
  let best: [number, number] | null = null
  for (let right = 0; right < s.length; right++) {
    const c = s[right]
    if (need.has(c)) {
      window.set(c, (window.get(c) ?? 0) + 1)
      if (window.get(c) === need.get(c)) formed++
    }
    while (formed === need.size) {
      if (!best || right - left < best[1] - best[0]) best = [left, right]
      const lc = s[left]
      if (need.has(lc)) {
        if (window.get(lc) === need.get(lc)) formed--
        window.set(lc, window.get(lc)! - 1)
      }
      left++
    }
  }
  return best ? s.slice(best[0], best[1] + 1) : ''
}

/** 最小覆盖子串演示：right 扩张凑齐需求 → left 收缩求最短（收缩到刚不满足为止） */
export function minWindowFrames(s: string, t: string): StepFrame<PointerSnap>[] {
  const frames: StepFrame<PointerSnap>[] = []
  const need = new Map<string, number>()
  for (const c of t) need.set(c, (need.get(c) ?? 0) + 1)
  const window = new Map<string, number>()
  let formed = 0
  let left = 0
  let best: [number, number] | null = null
  const needStr = () =>
    [...need.entries()].map(([c, n]) => `${c}:${window.get(c) ?? 0}/${n}`).join(' ')
  const push = (d: string, codeLine: number, right: number) =>
    frames.push({
      data: snap({
        cells: s.split(''),
        window: [left, right],
        best,
        pointers: [
          { index: left, label: 'left' },
          { index: right, label: 'right' },
        ],
        info: `需求覆盖 ${needStr()}；已凑齐种类 ${formed}/${need.size}`,
      }),
      description: d,
      codeLine,
      active: [right],
      compare: [left],
      counters: { 最优长度: best ? best[1] - best[0] + 1 : 0 },
    })
  if (!s || !t) {
    frames.push({
      data: { cells: s.split(''), window: null, best: null, pointers: [], info: '' },
      description: 's 或 t 为空，无覆盖子串',
      codeLine: 0,
    })
    return frames
  }
  for (let right = 0; right < s.length; right++) {
    const c = s[right]
    if (need.has(c)) {
      window.set(c, (window.get(c) ?? 0) + 1)
      if (window.get(c) === need.get(c)) formed++
    }
    push(
      formed === need.size
        ? `right 扩到 '${c}'（下标 ${right}）：需求全部凑齐，开始收缩 left 求最短`
        : `right 扩到 '${c}'（下标 ${right}）：尚未凑齐（${formed}/${need.size} 种），继续扩张`,
      1,
      right,
    )
    while (formed === need.size) {
      if (!best || right - left < best[1] - best[0]) best = [left, right]
      const lc = s[left]
      const willBreak = need.has(lc) && window.get(lc) === need.get(lc)
      push(
        `窗口 "${s.slice(left, right + 1)}" 满足覆盖（长 ${right - left + 1}），记录候选；尝试把 left 的 '${lc}' 移出${willBreak ? '——移出后不再满足，收缩停止' : ''}`,
        2,
        right,
      )
      if (need.has(lc)) {
        if (willBreak) formed--
        window.set(lc, window.get(lc)! - 1)
      }
      left++
    }
  }
  const lastFrame = frames[frames.length - 1]
  frames.push({
    ...lastFrame,
    data: snap({ ...lastFrame.data, window: best, pointers: [] }),
    description: best
      ? `结束：最小覆盖子串 "${s.slice(best[0], best[1] + 1)}"（下标 ${best[0]}~${best[1]}）。求最短的口诀：收缩到刚不满足之前记录`
      : `结束：s 中凑不齐 t 的全部字符，无覆盖子串`,
    codeLine: 4,
    done: best ? Array.from({ length: best[1] - best[0] + 1 }, (_, k) => best![0] + k) : [],
  })
  return frames
}
