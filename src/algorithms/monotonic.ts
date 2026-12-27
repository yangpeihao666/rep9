// L2 专题10：单调栈 / 单调队列 —— 下一个更大元素、滑动窗口最大值（纯函数生成器）
import type { StepFrame } from '../engine/types'

export interface MonoSnap {
  values: number[]
  /** 栈/队列中保存的下标（从底/队头到顶/队尾），其对应值保持单调 */
  stack: number[]
  /** 已结算的结果（null = 未结算） */
  result: (number | null)[]
  /** 当前扫描下标，-1 表示收尾帧 */
  current: number
  /** 滑动窗口 [l, r]，单调栈模式为 null */
  window: [number, number] | null
  info: string
}

const snap = (s: MonoSnap): MonoSnap => JSON.parse(JSON.stringify(s)) as MonoSnap

/** 下一个更大元素（纯计算）：result[i] = 右边第一个比 nums[i] 大的值，没有为 -1 */
export function nextGreater(nums: number[]): number[] {
  const res = Array(nums.length).fill(-1)
  const stack: number[] = [] // 存下标，对应值严格递减
  for (let i = 0; i < nums.length; i++) {
    while (stack.length && nums[stack[stack.length - 1]] < nums[i]) {
      res[stack.pop()!] = nums[i]
    }
    stack.push(i)
  }
  return res
}

/** 单调栈演示：维护递减栈，新元素比栈顶大就弹栈结算——被弹者的「下一个更大」就是它 */
export function nextGreaterFrames(nums: number[]): StepFrame<MonoSnap>[] {
  const frames: StepFrame<MonoSnap>[] = []
  const result: (number | null)[] = Array(nums.length).fill(null)
  const stack: number[] = []
  const push = (d: string, codeLine: number, current: number, active: number[] = []) =>
    frames.push({
      data: snap({
        values: nums,
        stack: [...stack],
        result: [...result],
        current,
        window: null,
        info: `栈内下标 [${stack.join(', ')}]，对应值 [${stack.map((i) => nums[i]).join(', ')}]（单调不增，相等不弹）`,
      }),
      description: d,
      codeLine,
      active,
      compare: [...stack],
      done: result.map((v, i) => (v !== null ? i : -1)).filter((i) => i >= 0),
      counters: { 已结算: result.filter((v) => v !== null).length },
    })
  push('维护一个单调栈（存下标）：栈里是「还没等到更大元素」的下标，值从底到顶单调不增（相等不弹，找严格更大）', 0, -1)
  for (let i = 0; i < nums.length; i++) {
    while (stack.length && nums[stack[stack.length - 1]] < nums[i]) {
      const j = stack.pop()!
      result[j] = nums[i]
      push(
        `nums[${i}]=${nums[i]} 比栈顶 nums[${j}]=${nums[j]} 大 → 弹出 ${j} 并结算：它的下一个更大元素就是 ${nums[i]}`,
        2,
        i,
        [i, j],
      )
    }
    stack.push(i)
    push(
      stack.length > 1
        ? `nums[${i}]=${nums[i]} 不比新栈顶大，压栈等待。栈内保持单调不增：[${stack.map((k) => nums[k]).join(', ')}]`
        : `nums[${i}]=${nums[i]} 压栈，等待右边第一个更大的元素`,
      3,
      i,
      [i],
    )
  }
  while (stack.length) {
    const j = stack.pop()!
    result[j] = -1
  }
  push(
    `扫描结束：栈中剩余下标右边没有更大元素，结算为 -1。结果 [${result.join(', ')}]。每个元素入栈出栈各一次，O(n)`,
    4,
    -1,
  )
  return frames
}

/** 滑动窗口最大值（纯计算）：窗口大小 k，返回每个窗口的最大值 */
export function slidingWindowMax(nums: number[], k: number): number[] {
  if (!nums.length || k <= 0) return []
  const deque: number[] = [] // 存下标，对应值递减，队头即窗口最大值
  const res: number[] = []
  for (let i = 0; i < nums.length; i++) {
    if (deque.length && deque[0] <= i - k) deque.shift()
    while (deque.length && nums[deque[deque.length - 1]] <= nums[i]) deque.pop()
    deque.push(i)
    if (i >= k - 1) res.push(nums[deque[0]])
  }
  return res
}

/** 单调队列演示：双端队列维护递减，队头永远是当前窗口最大值 */
export function slidingWindowMaxFrames(nums: number[], k: number): StepFrame<MonoSnap>[] {
  const frames: StepFrame<MonoSnap>[] = []
  const result: (number | null)[] = []
  const deque: number[] = []
  const push = (d: string, codeLine: number, current: number) =>
    frames.push({
      data: snap({
        values: nums,
        stack: [...deque],
        result: [...result],
        current,
        window: current >= 0 ? [Math.max(0, current - k + 1), current] : null,
        info: `队列下标 [${deque.join(', ')}]，对应值 [${deque.map((i) => nums[i]).join(', ')}]（递减，队头=最大值）`,
      }),
      description: d,
      codeLine,
      active: current >= 0 ? [current] : [],
      compare: [...deque],
      done: deque.length ? [deque[0]] : [],
      counters: { 已输出窗口数: result.length },
    })
  push(`窗口大小 k=${k}。双端队列存下标、值保持递减：队头就是窗口最大值，不用每窗重扫`, 0, -1)
  for (let i = 0; i < nums.length; i++) {
    if (deque.length && deque[0] <= i - k) {
      const out = deque.shift()!
      push(`队头下标 ${out} 已滑出窗口（窗口左界 ${i - k + 1}），从队头移除`, 1, i)
    }
    while (deque.length && nums[deque[deque.length - 1]] <= nums[i]) {
      const j = deque.pop()!
      push(
        `nums[${i}]=${nums[i]} ≥ 队尾 nums[${j}]=${nums[j]}：${nums[j]} 更小且过期更早，永远不可能当最大值，踢出队尾`,
        2,
        i,
      )
    }
    deque.push(i)
    if (i >= k - 1) {
      result.push(nums[deque[0]])
      push(
        `nums[${i}]=${nums[i]} 入队尾。窗口 [${i - k + 1}, ${i}] 最大值 = 队头 nums[${deque[0]}]=${nums[deque[0]]}，输出`,
        3,
        i,
      )
    } else {
      push(`nums[${i}]=${nums[i]} 入队尾，窗口还没凑满 ${k} 个，继续扩张`, 3, i)
    }
  }
  push(
    `结束：各窗口最大值 [${result.join(', ')}]。每个下标入队出队各一次，O(n)（暴力每窗扫描是 O(nk)）`,
    4,
    -1,
  )
  return frames
}
