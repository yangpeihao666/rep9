// L2 专题9-13 生成器单测：纯计算结果 + 帧快照不变量
import { describe, expect, it } from 'vitest'
import {
  cycleFrames, findCycleEntry, longestUniqueFrames, longestUniqueLength,
  minWindow, minWindowFrames, twoSumSorted, twoSumSortedFrames,
} from './pointers'
import {
  nextGreater, nextGreaterFrames, slidingWindowMax, slidingWindowMaxFrames,
} from './monotonic'
import { DEFAULT_UF_OPS, DSU, unionFindFrames } from './unionfind'
import {
  applyRangeAdds, buildPrefix, diffFrames, prefixSumFrames, rangeSum,
} from './prefix'
import {
  chocolateAnswer, chocolateFrames, ropeCutAnswer, ropeCutFrames, ropePieces,
} from './binaryAnswer'

describe('专题9 双指针与滑动窗口', () => {
  it('对撞指针：命中/未命中，帧中窗口只收缩', () => {
    expect(twoSumSorted([1, 3, 4, 5, 7, 10, 12], 9)).toEqual([2, 3])
    expect(twoSumSorted([1, 2, 3], 100)).toBeNull()
    const frames = twoSumSortedFrames([1, 3, 4, 5, 7, 10, 12], 9)
    const widths = frames.map((f) => f.data.window![1] - f.data.window![0])
    for (let i = 1; i < widths.length; i++) expect(widths[i]).toBeLessThanOrEqual(widths[i - 1])
    expect(frames.at(-1)!.done).toEqual([2, 3])
  })

  it('快慢指针判环：入口正确，无环返回 -1', () => {
    expect(findCycleEntry([1, 2, 3, 4, 2])).toBe(2)
    expect(findCycleEntry([1, 2, 0])).toBe(0)
    expect(findCycleEntry([1, 2, 3, null])).toBe(-1)
    expect(findCycleEntry([0])).toBe(0)
    const frames = cycleFrames([1, 2, 3, 4, 2])
    expect(frames.at(-1)!.done).toEqual([2])
    expect(cycleFrames([1, 2, null]).at(-1)!.description).toContain('无环')
  })

  it('最长无重复子串：经典用例与帧内窗口无重复', () => {
    expect(longestUniqueLength('abcabcbb')).toBe(3)
    expect(longestUniqueLength('bbbbb')).toBe(1)
    expect(longestUniqueLength('pwwkew')).toBe(3)
    expect(longestUniqueLength('')).toBe(0)
    for (const f of longestUniqueFrames('abcabcbb')) {
      const [l, r] = f.data.window!
      const win = 'abcabcbb'.slice(l, r + 1)
      expect(new Set(win).size).toBe(win.length)
    }
  })

  it('最小覆盖子串：经典用例、无解、重复需求', () => {
    expect(minWindow('ADOBECODEBANC', 'ABC')).toBe('BANC')
    expect(minWindow('a', 'aa')).toBe('')
    expect(minWindow('aa', 'aa')).toBe('aa')
    const frames = minWindowFrames('ADOBECODEBANC', 'ABC')
    expect(frames.at(-1)!.data.best).toEqual([9, 12])
  })
})

describe('专题10 单调栈与单调队列', () => {
  it('下一个更大元素：递增/递减/混合，帧内栈保持递减', () => {
    expect(nextGreater([2, 1, 2, 4, 3])).toEqual([4, 2, 4, -1, -1])
    expect(nextGreater([1, 2, 3])).toEqual([2, 3, -1])
    expect(nextGreater([3, 2, 1])).toEqual([-1, -1, -1])
    const nums = [2, 1, 2, 4, 3, 5]
    for (const f of nextGreaterFrames(nums)) {
      const vals = f.data.stack.map((i) => nums[i])
      for (let i = 1; i < vals.length; i++) expect(vals[i]).toBeLessThanOrEqual(vals[i - 1]) // 相等不弹：单调不增
    }
    expect(nextGreaterFrames(nums).at(-1)!.data.result).toEqual(nextGreater(nums))
  })

  it('滑动窗口最大值：经典用例与队列递减不变量', () => {
    expect(slidingWindowMax([1, 3, -1, -3, 5, 3, 6, 7], 3)).toEqual([3, 3, 5, 5, 6, 7])
    expect(slidingWindowMax([5, 4, 3], 1)).toEqual([5, 4, 3])
    expect(slidingWindowMax([], 3)).toEqual([])
    const nums = [1, 3, -1, -3, 5, 3, 6, 7]
    for (const f of slidingWindowMaxFrames(nums, 3)) {
      const vals = f.data.stack.map((i) => nums[i])
      for (let i = 1; i < vals.length; i++) expect(vals[i]).toBeLessThan(vals[i - 1])
    }
    expect(slidingWindowMaxFrames(nums, 3).at(-1)!.data.result).toEqual(slidingWindowMax(nums, 3))
  })
})

describe('专题11 并查集', () => {
  it('DSU：合并、分量计数、重复合并返回 false', () => {
    const dsu = new DSU(5)
    expect(dsu.union(0, 1)).toBe(true)
    expect(dsu.union(1, 2)).toBe(true)
    expect(dsu.union(0, 2)).toBe(false) // 已连通 = 成环信号
    expect(dsu.components).toBe(3)
    expect(dsu.find(0)).toBe(dsu.find(2))
    expect(dsu.find(3)).not.toBe(dsu.find(0))
  })

  it('帧序列：最终分量与 DSU 一致，路径压缩后 find 一步到根', () => {
    const frames = unionFindFrames(8, DEFAULT_UF_OPS)
    const last = frames.at(-1)!.data
    const dsu = new DSU(8)
    for (const op of DEFAULT_UF_OPS) if (op.type === 'union') dsu.union(op.a, op.b)
    expect(last.components).toBe(dsu.components)
    // find(7) 帧之后 parent[7] 应直指根
    const findFrame = frames.find((f) => f.description.includes('find(7) ='))
    expect(findFrame).toBeDefined()
    const p = findFrame!.data.parent
    expect(p[p[7]]).toBe(p[7])
    expect(frames.some((f) => f.description.includes('已经连通'))).toBe(true)
  })
})

describe('专题12 前缀和与差分', () => {
  it('前缀和：区间查询与暴力一致', () => {
    const a = [3, 1, 4, 1, 5, 9, 2, 6]
    const prefix = buildPrefix(a)
    for (let l = 0; l < a.length; l++)
      for (let r = l; r < a.length; r++)
        expect(rangeSum(prefix, l, r)).toBe(a.slice(l, r + 1).reduce((x, y) => x + y, 0))
    const frames = prefixSumFrames(a, [[1, 4]])
    expect(frames.at(-2)!.description).toContain('= 11')
  })

  it('差分：区间加还原与逐个修改一致', () => {
    const a = [3, 1, 4, 1, 5, 9, 2, 6]
    const ops: [number, number, number][] = [[1, 4, 10], [0, 2, 5], [5, 7, -3]]
    const expected = [...a]
    for (const [l, r, v] of ops) for (let i = l; i <= r; i++) expected[i] += v
    expect(applyRangeAdds(a, ops)).toEqual(expected)
    const frames = diffFrames(a, ops)
    expect(frames.at(-1)!.data.prefix.slice(0, a.length)).toEqual(expected)
  })
})

describe('专题13 二分答案', () => {
  it('切绳子：答案满足判定且再大一格不可行', () => {
    const ropes = [8, 5, 3]
    const ans = ropeCutAnswer(ropes, 6)
    expect(ans).toBe(2)
    expect(ropePieces(ropes, ans)).toBeGreaterThanOrEqual(6)
    expect(ropePieces(ropes, ans + 1)).toBeLessThan(6)
    expect(ropeCutAnswer([1], 5)).toBe(0) // 无解
    const frames = ropeCutFrames(ropes, 6)
    expect(frames.at(-1)!.data.best).toBe(ans)
    // 答案空间单调收缩：lo 不减、hi 不增
    for (let i = 1; i < frames.length; i++) {
      expect(frames[i].data.lo).toBeGreaterThanOrEqual(frames[i - 1].data.lo)
      expect(frames[i].data.hi).toBeLessThanOrEqual(frames[i - 1].data.hi)
    }
  })

  it('分巧克力：与暴力枚举一致', () => {
    const pieces: [number, number][] = [[6, 5], [5, 6], [4, 4]]
    const brute = (k: number) => {
      for (let x = 6; x >= 1; x--) {
        const total = pieces.reduce((s, [h, w]) => s + Math.floor(h / x) * Math.floor(w / x), 0)
        if (total >= k) return x
      }
      return 0
    }
    for (const k of [1, 4, 6, 10, 20]) expect(chocolateAnswer(pieces, k)).toBe(brute(k))
    expect(chocolateFrames(pieces, 6).at(-1)!.data.best).toBe(chocolateAnswer(pieces, 6))
  })
})
