/**
 * 排序算法步骤生成器：纯函数 (arr) => StepFrame<number[]>[]。
 * 每帧 data 是数组快照，active=正在操作，compare=正在比较，done=已就位。
 * counters 统一为 { 比较, 交换 }（归并的「交换」计的是写入次数，描述里会说明）。
 */
import type { StepFrame } from '../engine/types'

export type SortFrame = StepFrame<number[]>
export type SortFn = (arr: number[]) => SortFrame[]

export interface SortMeta {
  id: string
  name: string
  fn: SortFn
  pseudocode: string[]
  /** [平均, 最好, 最坏, 空间, 稳定性] */
  complexity: [string, string, string, string, string]
  points: string[]
}

/** 帧收集器：统一快照与计数器拷贝，避免各算法重复样板 */
class Recorder {
  frames: SortFrame[] = []
  compares = 0
  swaps = 0
  constructor(private a: number[]) {}
  push(description: string, opts: Partial<SortFrame> = {}) {
    this.frames.push({
      data: [...this.a],
      description,
      counters: { 比较: this.compares, 交换: this.swaps },
      ...opts,
    })
  }
  swap(i: number, j: number) {
    ;[this.a[i], this.a[j]] = [this.a[j], this.a[i]]
    this.swaps++
  }
  finish(name: string) {
    this.push(`${name}完成：数组已有序。共比较 ${this.compares} 次、交换 ${this.swaps} 次。`, {
      done: this.a.map((_, i) => i),
      codeLine: undefined,
    })
    return this.frames
  }
}

const range = (from: number, to: number) =>
  Array.from({ length: Math.max(0, to - from) }, (_, k) => from + k)

// ---------------------------------------------------------------- 冒泡
export const bubbleSort: SortFn = (input) => {
  const a = [...input]
  const r = new Recorder(a)
  r.push('冒泡排序：相邻两两比较，大的往右冒，每轮把最大值送到末尾。', { codeLine: 0 })
  for (let end = a.length - 1; end > 0; end--) {
    let swapped = false
    for (let i = 0; i < end; i++) {
      r.compares++
      if (a[i] > a[i + 1]) {
        r.swap(i, i + 1)
        swapped = true
        r.push(`${a[i + 1]} > ${a[i]}，交换`, {
          active: [i, i + 1],
          done: range(end + 1, a.length),
          codeLine: 2,
        })
      } else {
        r.push(`${a[i]} ≤ ${a[i + 1]}，不交换`, {
          compare: [i, i + 1],
          done: range(end + 1, a.length),
          codeLine: 1,
        })
      }
    }
    if (!swapped) {
      r.push('本轮没有发生交换，说明已经有序，提前结束。', { codeLine: 3 })
      break
    }
  }
  return r.finish('冒泡排序')
}

// ---------------------------------------------------------------- 选择
export const selectionSort: SortFn = (input) => {
  const a = [...input]
  const r = new Recorder(a)
  r.push('选择排序：每轮在未排序区找最小值，与未排序区第一个交换。', { codeLine: 0 })
  for (let i = 0; i < a.length - 1; i++) {
    let min = i
    for (let j = i + 1; j < a.length; j++) {
      r.compares++
      if (a[j] < a[min]) min = j
      r.push(`扫描未排序区：当前最小是下标 ${min} 的 ${a[min]}`, {
        compare: [j],
        active: [min],
        done: range(0, i),
        codeLine: 1,
      })
    }
    if (min !== i) {
      const v = a[min]
      r.swap(i, min)
      r.push(`把最小值 ${v} 换到下标 ${i}，它就位了`, {
        active: [i],
        done: range(0, i + 1),
        codeLine: 2,
      })
    } else {
      r.push(`下标 ${i} 本来就是最小值，直接就位`, { done: range(0, i + 1), codeLine: 2 })
    }
  }
  return r.finish('选择排序')
}

// ---------------------------------------------------------------- 插入
export const insertionSort: SortFn = (input) => {
  const a = [...input]
  const r = new Recorder(a)
  r.push('插入排序：像理扑克牌，把每张新牌插入左侧已排序区的合适位置。', { codeLine: 0 })
  for (let i = 1; i < a.length; i++) {
    let j = i
    while (j > 0) {
      r.compares++
      if (a[j - 1] > a[j]) {
        r.swap(j - 1, j)
        r.push(`${a[j]} 比左邻 ${a[j - 1]} 小，左移一位`, {
          active: [j - 1],
          done: range(0, j - 1),
          codeLine: 2,
        })
        j--
      } else {
        r.push(`${a[j]} ≥ 左邻 ${a[j - 1]}，插入位置确定`, {
          compare: [j - 1, j],
          done: range(0, i),
          codeLine: 1,
        })
        break
      }
    }
  }
  return r.finish('插入排序')
}

// ---------------------------------------------------------------- 希尔
export const shellSort: SortFn = (input) => {
  const a = [...input]
  const r = new Recorder(a)
  r.push('希尔排序：先按大间隔分组插入排序，让元素大步移动；间隔逐步缩小到 1。', { codeLine: 0 })
  for (let gap = Math.floor(a.length / 2); gap >= 1; gap = Math.floor(gap / 2)) {
    r.push(`当前间隔 gap = ${gap}，对 ${gap} 个子序列分别做插入排序`, { codeLine: 0 })
    for (let i = gap; i < a.length; i++) {
      let j = i
      while (j >= gap) {
        r.compares++
        if (a[j - gap] > a[j]) {
          r.swap(j - gap, j)
          r.push(`gap=${gap}：${a[j]} 比 ${a[j - gap]} 小，跨 ${gap} 格左移`, {
            active: [j - gap, j],
            codeLine: 2,
          })
          j -= gap
        } else {
          r.push(`gap=${gap}：${a[j]} ≥ ${a[j - gap]}，本组位置确定`, {
            compare: [j - gap, j],
            codeLine: 1,
          })
          break
        }
      }
    }
  }
  return r.finish('希尔排序')
}

// ---------------------------------------------------------------- 归并
export const mergeSort: SortFn = (input) => {
  const a = [...input]
  const r = new Recorder(a)
  r.push('归并排序：先递归对半拆分，再把两个有序段合并。计数器「交换」在这里计写入次数。', {
    codeLine: 0,
  })
  const doneSet = new Set<number>()
  function merge(lo: number, mid: number, hi: number) {
    // 合并 [lo, mid) 与 [mid, hi)
    const left = a.slice(lo, mid)
    const right = a.slice(mid, hi)
    let i = 0
    let j = 0
    let k = lo
    while (i < left.length && j < right.length) {
      r.compares++
      const takeLeft = left[i] <= right[j] // ≤ 保证稳定性
      const v = takeLeft ? left[i++] : right[j++]
      a[k] = v
      r.swaps++
      r.push(
        `合并 [${lo},${hi})：比较左段 ${left[i - (takeLeft ? 1 : 0)]} 与右段 ${right[j - (takeLeft ? 0 : 1)]}，取较小者 ${v} 写入下标 ${k}`,
        { active: [k], compare: range(lo, hi).filter((x) => x !== k), codeLine: 2 },
      )
      k++
    }
    while (i < left.length) {
      a[k] = left[i++]
      r.swaps++
      r.push(`右段已空，左段剩余 ${a[k]} 直接写入下标 ${k}`, { active: [k], codeLine: 3 })
      k++
    }
    while (j < right.length) {
      a[k] = right[j++]
      r.swaps++
      r.push(`左段已空，右段剩余 ${a[k]} 直接写入下标 ${k}`, { active: [k], codeLine: 3 })
      k++
    }
    if (lo === 0 && hi === a.length) for (let x = lo; x < hi; x++) doneSet.add(x)
  }
  function sort(lo: number, hi: number) {
    if (hi - lo <= 1) return
    const mid = lo + Math.floor((hi - lo) / 2)
    r.push(`拆分 [${lo}, ${hi}) → [${lo}, ${mid}) 与 [${mid}, ${hi})`, {
      compare: range(lo, hi),
      codeLine: 1,
    })
    sort(lo, mid)
    sort(mid, hi)
    merge(lo, mid, hi)
  }
  sort(0, a.length)
  return r.finish('归并排序')
}

// ---------------------------------------------------------------- 快速
export const quickSort: SortFn = (input) => {
  const a = [...input]
  const r = new Recorder(a)
  const doneSet = new Set<number>()
  r.push('快速排序：选基准 pivot 分区，小的放左边、大的放右边，再递归处理两侧。', { codeLine: 0 })
  function partition(lo: number, hi: number): number {
    // Lomuto 分区，基准取末元素
    const pivot = a[hi]
    r.push(`区间 [${lo}, ${hi}] 选末元素 ${pivot} 为基准`, {
      active: [hi],
      compare: range(lo, hi),
      done: [...doneSet],
      codeLine: 1,
    })
    let i = lo // [lo, i) 都是 < pivot
    for (let j = lo; j < hi; j++) {
      r.compares++
      if (a[j] < pivot) {
        if (i !== j) {
          r.swap(i, j)
          r.push(`${a[i]} < 基准 ${pivot}，换到左侧区下标 ${i}`, {
            active: [i, j],
            compare: [hi],
            done: [...doneSet],
            codeLine: 3,
          })
        } else {
          r.push(`${a[j]} < 基准 ${pivot}，已在左侧区`, {
            compare: [j, hi],
            done: [...doneSet],
            codeLine: 2,
          })
        }
        i++
      } else {
        r.push(`${a[j]} ≥ 基准 ${pivot}，留在右侧`, {
          compare: [j, hi],
          done: [...doneSet],
          codeLine: 2,
        })
      }
    }
    if (i !== hi) r.swap(i, hi)
    doneSet.add(i)
    r.push(`基准 ${pivot} 归位到下标 ${i}，左侧都比它小、右侧都不比它小`, {
      active: [i],
      done: [...doneSet],
      codeLine: 4,
    })
    return i
  }
  function sort(lo: number, hi: number) {
    if (lo > hi) return
    if (lo === hi) {
      doneSet.add(lo)
      return
    }
    const p = partition(lo, hi)
    sort(lo, p - 1)
    sort(p + 1, hi)
  }
  sort(0, a.length - 1)
  return r.finish('快速排序')
}

// ---------------------------------------------------------------- 堆
export const heapSort: SortFn = (input) => {
  const a = [...input]
  const r = new Recorder(a)
  const n = a.length
  r.push('堆排序：先建大顶堆（父 ≥ 子），再反复把堆顶最大值换到末尾并下沉修复。', { codeLine: 0 })

  function siftDown(start: number, size: number) {
    let i = start
    for (;;) {
      const l = 2 * i + 1
      const rr = 2 * i + 2
      let max = i
      if (l < size) {
        r.compares++
        if (a[l] > a[max]) max = l
      }
      if (rr < size) {
        r.compares++
        if (a[rr] > a[max]) max = rr
      }
      if (max === i) {
        r.push(`下标 ${i} 的 ${a[i]} 不小于孩子，下沉结束`, {
          compare: [i, l, rr].filter((x) => x < size),
          done: range(size, n),
          codeLine: 2,
        })
        return
      }
      r.swap(i, max)
      r.push(`孩子 ${a[i]} 比父 ${a[max]} 大，交换下沉`, {
        active: [i, max],
        done: range(size, n),
        codeLine: 3,
      })
      i = max
    }
  }

  for (let i = Math.floor(n / 2) - 1; i >= 0; i--) {
    r.push(`建堆：从最后一个父节点下标 ${i} 开始下沉`, { active: [i], codeLine: 1 })
    siftDown(i, n)
  }
  r.push(`大顶堆建成，堆顶 ${a[0]} 是最大值`, { active: [0], codeLine: 1 })
  for (let end = n - 1; end > 0; end--) {
    r.swap(0, end)
    r.push(`堆顶最大值 ${a[end]} 换到下标 ${end} 就位`, {
      active: [end],
      done: range(end, n),
      codeLine: 4,
    })
    siftDown(0, end)
  }
  return r.finish('堆排序')
}

// ---------------------------------------------------------------- 注册表
export const sortAlgorithms: SortMeta[] = [
  {
    id: 'bubble',
    name: '冒泡排序',
    fn: bubbleSort,
    pseudocode: [
      'for end = n-1 downto 1:',
      '  for i = 0 .. end-1: 比较 a[i] 与 a[i+1]',
      '    if a[i] > a[i+1]: 交换',
      '  本轮无交换则提前结束',
    ],
    complexity: ['O(n²)', 'O(n)', 'O(n²)', 'O(1)', '稳定'],
    points: [
      '每轮把当前最大值「冒」到未排序区末尾，末尾绿色区逐步扩大。',
      '加「本轮无交换提前结束」后，近乎有序时接近 O(n)。',
      '交换次数等于逆序对数；只交换相邻元素，所以稳定。',
    ],
  },
  {
    id: 'selection',
    name: '选择排序',
    fn: selectionSort,
    pseudocode: [
      'for i = 0 .. n-2:',
      '  在 [i, n) 中扫描找最小值下标 min',
      '  交换 a[i] 与 a[min]',
    ],
    complexity: ['O(n²)', 'O(n²)', 'O(n²)', 'O(1)', '不稳定'],
    points: [
      '比较次数恒为 n(n-1)/2，与数据是否有序无关。',
      '交换最多 n-1 次，是交换最省的 O(n²) 排序——写代价高时有价值。',
      '跨距离交换会打乱相等元素相对顺序，所以不稳定。',
    ],
  },
  {
    id: 'insertion',
    name: '插入排序',
    fn: insertionSort,
    pseudocode: [
      'for i = 1 .. n-1:  (a[i] 是待插入的牌)',
      '  while j>0 且 a[j-1] > a[j]:',
      '    左移一位，j--',
    ],
    complexity: ['O(n²)', 'O(n)', 'O(n²)', 'O(1)', '稳定'],
    points: [
      '近乎有序时极快（每个元素只比较 1 次），是 TimSort 等混合排序的收尾手段。',
      '小规模（n<~30）常数最小，实际库排序里经常内嵌它。',
      '在线算法：来一个元素插一个，不必等全部数据到齐。',
    ],
  },
  {
    id: 'shell',
    name: '希尔排序',
    fn: shellSort,
    pseudocode: [
      'for gap = n/2; gap >= 1; gap /= 2:',
      '  对每个 gap 子序列做插入排序',
      '    跨 gap 比较、交换',
    ],
    complexity: ['O(n^1.3) 左右', 'O(n log n)', 'O(n²)（折半间隔）', 'O(1)', '不稳定'],
    points: [
      '插入排序的改进：大间隔先把元素大步送到大致位置，最后一轮 gap=1 时已近乎有序。',
      '复杂度取决于间隔序列，折半序列最坏 O(n²)，Hibbard/Sedgewick 序列更好。',
      '原地、实现简单，嵌入式/小内存场景仍在用。',
    ],
  },
  {
    id: 'merge',
    name: '归并排序',
    fn: mergeSort,
    pseudocode: [
      'mergeSort(lo, hi):',
      '  mid = (lo+hi)/2，递归排序左右半',
      '  合并：双指针取较小者写入',
      '  一侧耗尽后另一侧直接写入',
    ],
    complexity: ['O(n log n)', 'O(n log n)', 'O(n log n)', 'O(n)', '稳定'],
    points: [
      '分治：拆分 O(log n) 层，每层合并总代价 O(n)，所以恒为 O(n log n)。',
      '合并时取左段的 ≤ 保证稳定性；代价是 O(n) 辅助空间。',
      '适合外部排序（大文件分块合并）和链表排序（无需随机访问）。',
    ],
  },
  {
    id: 'quick',
    name: '快速排序',
    fn: quickSort,
    pseudocode: [
      'quickSort(lo, hi):',
      '  pivot = a[hi]  (选基准)',
      '  扫描 [lo, hi)：小于 pivot 的',
      '    换到左侧区',
      '  pivot 归位，递归两侧',
    ],
    complexity: ['O(n log n)', 'O(n log n)', 'O(n²)', 'O(log n)', '不稳定'],
    points: [
      '分区后基准一次就位，左右子问题独立递归；平均常数最小，实际最快。',
      '基准选得差（如已有序取末元素）退化为 O(n²)；随机/三数取中可避免。',
      '原地分区只需递归栈 O(log n)；Java Arrays.sort 基本类型用双轴快排。',
    ],
  },
  {
    id: 'heap',
    name: '堆排序',
    fn: heapSort,
    pseudocode: [
      '建大顶堆（父 ≥ 子）',
      '  从 n/2-1 向前逐个下沉',
      '  下沉：与较大孩子比较',
      '    孩子更大则交换，继续下沉',
      '堆顶最大值换到末尾就位，堆缩小后重新下沉',
    ],
    complexity: ['O(n log n)', 'O(n log n)', 'O(n log n)', 'O(1)', '不稳定'],
    points: [
      '数组即完全二叉树：下标 i 的孩子是 2i+1、2i+2，无需指针。',
      '建堆是 O(n) 不是 O(n log n)——越靠下的节点下沉距离越短。',
      '最坏也是 O(n log n) 且原地，但缓存不友好，实际通常慢于快排。',
      '「取前 K 大」不必全排：维护大小为 K 的小顶堆，O(n log K)。',
    ],
  },
]
