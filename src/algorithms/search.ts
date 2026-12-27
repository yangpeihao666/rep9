/**
 * 查找算法步骤生成器：纯函数 (arr, target) => StepFrame<SearchData>[]。
 * 约定：除线性查找外，arr 必须已升序（页面负责保证）。
 * 帧里 active=当前探查位置，compare=当前搜索区间 [lo, hi]，done=命中位置。
 */
import type { StepFrame } from '../engine/types'

export interface SearchData {
  arr: number[]
  target: number
  /** 当前搜索区间（含端点）；-1 表示区间已空 */
  lo: number
  hi: number
  /** 本帧探查的下标，未探查为 -1 */
  probe: number
  /** 命中下标；-1 未命中/未结束，结束帧用它表示结果 */
  found: number
}

export type SearchFrame = StepFrame<SearchData>
export type SearchFn = (arr: number[], target: number) => SearchFrame[]

export interface SearchMeta {
  id: string
  name: string
  fn: SearchFn
  pseudocode: string[]
  complexity: [string, string, string, string, string]
  points: string[]
  /** 是否要求数组有序 */
  needsSorted: boolean
}

class Recorder {
  frames: SearchFrame[] = []
  probes = 0
  constructor(
    private arr: number[],
    private target: number,
  ) {}
  push(
    description: string,
    d: Partial<SearchData> & { lo: number; hi: number },
    opts: Partial<SearchFrame> = {},
  ) {
    const data: SearchData = {
      arr: [...this.arr],
      target: this.target,
      probe: -1,
      found: -1,
      ...d,
    }
    const inRange: number[] = []
    for (let i = Math.max(0, data.lo); i <= Math.min(this.arr.length - 1, data.hi); i++) {
      if (i !== data.probe) inRange.push(i)
    }
    this.frames.push({
      data,
      description,
      counters: { 探查次数: this.probes },
      active: data.probe >= 0 ? [data.probe] : [],
      compare: inRange,
      done: data.found >= 0 ? [data.found] : [],
      ...opts,
    })
  }
}

const rangeDesc = (lo: number, hi: number) => `搜索区间 [${lo}, ${hi}]`

// ---------------------------------------------------------------- 线性
export const linearSearch: SearchFn = (arr, target) => {
  const r = new Recorder(arr, target)
  r.push(`线性查找：从头逐个比对，找 ${target}。不要求数组有序。`, { lo: 0, hi: arr.length - 1 }, { codeLine: 0 })
  for (let i = 0; i < arr.length; i++) {
    r.probes++
    if (arr[i] === target) {
      r.push(`下标 ${i} 的值 ${arr[i]} 等于目标，命中！`, { lo: i, hi: arr.length - 1, probe: i, found: i }, { codeLine: 2 })
      return r.frames
    }
    r.push(`下标 ${i} 的值 ${arr[i]} ≠ ${target}，继续向后`, { lo: i, hi: arr.length - 1, probe: i }, { codeLine: 1 })
  }
  r.push(`扫完整个数组都没有 ${target}，未找到。`, { lo: arr.length, hi: arr.length - 1 }, { codeLine: 3 })
  return r.frames
}

// ---------------------------------------------------------------- 二分（任意命中）
function binaryCore(arr: number[], target: number, mode: 'any' | 'left' | 'right'): SearchFrame[] {
  const r = new Recorder(arr, target)
  const name = mode === 'any' ? '二分查找' : mode === 'left' ? '二分查找（左边界）' : '二分查找（右边界）'
  const goal =
    mode === 'any'
      ? '命中任意一个即可返回'
      : mode === 'left'
        ? '找第一个 ≥ 目标的位置（lower_bound），有重复时取最左'
        : '找最后一个 ≤ 目标的位置（upper_bound - 1），有重复时取最右'
  r.push(`${name}：数组已升序。${goal}。每探查一次，区间缩小一半。`, { lo: 0, hi: arr.length - 1 }, { codeLine: 0 })
  let lo = 0
  let hi = arr.length - 1
  let ans = -1
  while (lo <= hi) {
    const mid = lo + Math.floor((hi - lo) / 2) // 防 (lo+hi) 溢出的写法
    r.probes++
    if (arr[mid] === target) {
      ans = mid
      if (mode === 'any') {
        r.push(`${rangeDesc(lo, hi)}，mid=${mid}，a[mid]=${arr[mid]} 等于目标，命中！`, { lo, hi, probe: mid, found: mid }, { codeLine: 2 })
        return r.frames
      }
      if (mode === 'left') {
        r.push(`${rangeDesc(lo, hi)}，mid=${mid} 命中，但左边可能还有，记下答案后继续向左收缩`, { lo, hi, probe: mid, found: ans }, { codeLine: 2 })
        hi = mid - 1
      } else {
        r.push(`${rangeDesc(lo, hi)}，mid=${mid} 命中，但右边可能还有，记下答案后继续向右收缩`, { lo, hi, probe: mid, found: ans }, { codeLine: 2 })
        lo = mid + 1
      }
    } else if (arr[mid] < target) {
      r.push(`${rangeDesc(lo, hi)}，mid=${mid}，a[mid]=${arr[mid]} < ${target}，目标只可能在右半边`, { lo, hi, probe: mid, found: ans }, { codeLine: 3 })
      lo = mid + 1
    } else {
      r.push(`${rangeDesc(lo, hi)}，mid=${mid}，a[mid]=${arr[mid]} > ${target}，目标只可能在左半边`, { lo, hi, probe: mid, found: ans }, { codeLine: 4 })
      hi = mid - 1
    }
  }
  if (ans >= 0) {
    r.push(`区间已空，${mode === 'left' ? '最左' : '最右'}的 ${target} 在下标 ${ans}。`, { lo, hi, found: ans }, { codeLine: 5 })
  } else {
    r.push(`区间已空（lo=${lo} > hi=${hi}），数组中没有 ${target}。它本应插入在下标 ${lo} 处。`, { lo, hi }, { codeLine: 5 })
  }
  return r.frames
}

export const binarySearch: SearchFn = (arr, target) => binaryCore(arr, target, 'any')
export const binarySearchLeft: SearchFn = (arr, target) => binaryCore(arr, target, 'left')
export const binarySearchRight: SearchFn = (arr, target) => binaryCore(arr, target, 'right')

// ---------------------------------------------------------------- 插值
export const interpolationSearch: SearchFn = (arr, target) => {
  const r = new Recorder(arr, target)
  r.push(`插值查找：按数值比例估算位置，像查字典时按字母估页码。数据均匀分布时极快。`, { lo: 0, hi: arr.length - 1 }, { codeLine: 0 })
  let lo = 0
  let hi = arr.length - 1
  while (lo <= hi && target >= arr[lo] && target <= arr[hi]) {
    // 区间内值全相等时避免除零
    const pos =
      arr[hi] === arr[lo]
        ? lo
        : lo + Math.floor(((target - arr[lo]) / (arr[hi] - arr[lo])) * (hi - lo))
    r.probes++
    if (arr[pos] === target) {
      r.push(`${rangeDesc(lo, hi)}，按比例估算 pos=${pos}，a[pos]=${arr[pos]}，命中！`, { lo, hi, probe: pos, found: pos }, { codeLine: 2 })
      return r.frames
    }
    if (arr[pos] < target) {
      r.push(`${rangeDesc(lo, hi)}，估算 pos=${pos}，a[pos]=${arr[pos]} < ${target}，估低了，向右收缩`, { lo, hi, probe: pos }, { codeLine: 3 })
      lo = pos + 1
    } else {
      r.push(`${rangeDesc(lo, hi)}，估算 pos=${pos}，a[pos]=${arr[pos]} > ${target}，估高了，向左收缩`, { lo, hi, probe: pos }, { codeLine: 4 })
      hi = pos - 1
    }
  }
  r.push(`目标 ${target} 不在剩余区间的值域内，未找到。`, { lo, hi }, { codeLine: 5 })
  return r.frames
}

// ---------------------------------------------------------------- 注册表
export const searchAlgorithms: SearchMeta[] = [
  {
    id: 'linear',
    name: '线性查找',
    fn: linearSearch,
    needsSorted: false,
    pseudocode: [
      'for i = 0 .. n-1:',
      '  if a[i] ≠ target: 继续',
      '  if a[i] = target: 返回 i',
      '扫完未命中，返回 -1',
    ],
    complexity: ['O(n)', 'O(1)', 'O(n)', 'O(1)', '—'],
    points: [
      '不要求有序，链表等只能顺序访问的结构也只能用它。',
      '平均探查 n/2 次；n 小或只查一次时，排序成本不划算，就用它。',
    ],
  },
  {
    id: 'binary',
    name: '二分查找',
    fn: binarySearch,
    needsSorted: true,
    pseudocode: [
      'lo=0, hi=n-1',
      'while lo ≤ hi: mid = lo + (hi-lo)/2',
      '  a[mid]=target → 返回 mid',
      '  a[mid]<target → lo = mid+1',
      '  a[mid]>target → hi = mid-1',
      '区间空 → 未找到',
    ],
    complexity: ['O(log n)', 'O(1)', 'O(log n)', 'O(1)', '—'],
    points: [
      '前提是有序 + 随机访问（数组）；链表二分没有意义（找 mid 本身 O(n)）。',
      'mid 写 lo+(hi-lo)/2 防整数溢出，这是经典面试点。',
      '10 亿个元素也只需约 30 次探查。',
    ],
  },
  {
    id: 'binary-left',
    name: '二分·左边界',
    fn: binarySearchLeft,
    needsSorted: true,
    pseudocode: [
      'lo=0, hi=n-1, ans=-1',
      'while lo ≤ hi: mid = lo + (hi-lo)/2',
      '  a[mid]=target → ans=mid, hi=mid-1（继续向左）',
      '  a[mid]<target → lo = mid+1',
      '  a[mid]>target → hi = mid-1',
      '返回 ans',
    ],
    complexity: ['O(log n)', 'O(log n)', 'O(log n)', 'O(1)', '—'],
    points: [
      '有重复元素时找第一个出现位置，等价于 lower_bound。',
      '关键区别：命中不返回，而是记下答案继续向左收缩。',
      '未命中时 lo 是插入点（保持有序应插入的位置）。',
    ],
  },
  {
    id: 'binary-right',
    name: '二分·右边界',
    fn: binarySearchRight,
    needsSorted: true,
    pseudocode: [
      'lo=0, hi=n-1, ans=-1',
      'while lo ≤ hi: mid = lo + (hi-lo)/2',
      '  a[mid]=target → ans=mid, lo=mid+1（继续向右）',
      '  a[mid]<target → lo = mid+1',
      '  a[mid]>target → hi = mid-1',
      '返回 ans',
    ],
    complexity: ['O(log n)', 'O(log n)', 'O(log n)', 'O(1)', '—'],
    points: [
      '有重复元素时找最后一个出现位置，等价于 upper_bound-1。',
      '左右边界都求出来，重复元素个数 = 右-左+1，仍是 O(log n)。',
      '「在有序数组中统计某数出现次数」就是这道题。',
    ],
  },
  {
    id: 'interpolation',
    name: '插值查找',
    fn: interpolationSearch,
    needsSorted: true,
    pseudocode: [
      'lo=0, hi=n-1',
      'pos = lo + (target-a[lo])/(a[hi]-a[lo]) × (hi-lo)',
      '  a[pos]=target → 返回 pos',
      '  a[pos]<target → lo = pos+1',
      '  a[pos]>target → hi = pos-1',
      '超出值域 → 未找到',
    ],
    complexity: ['O(log log n)（均匀时）', 'O(1)', 'O(n)（分布极偏）', 'O(1)', '—'],
    points: [
      '用数值比例代替对半分：数据均匀分布（如学号、时间戳）时接近 O(log log n)。',
      '分布极偏（如指数增长）会退化到 O(n)；实际系统常与二分混合兜底。',
      '注意除零（区间内值全相等）与越界防护。',
    ],
  },
]
