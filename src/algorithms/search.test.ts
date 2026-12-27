import { describe, expect, it } from 'vitest'
import {
  linearSearch,
  binarySearch,
  binarySearchLeft,
  binarySearchRight,
  interpolationSearch,
  type SearchFrame,
} from './search'

const last = (fs: SearchFrame[]) => fs[fs.length - 1]
const sorted = [1, 3, 5, 5, 5, 8, 13, 21]

describe('线性查找', () => {
  it('命中返回首个下标，未命中 found=-1', () => {
    expect(last(linearSearch([9, 4, 7, 4], 4)).data.found).toBe(1)
    expect(last(linearSearch([9, 4, 7], 100)).data.found).toBe(-1)
    expect(last(linearSearch([], 1)).data.found).toBe(-1)
  })
})

describe('二分查找', () => {
  it('命中任意一个等值下标', () => {
    const f = last(binarySearch(sorted, 5))
    expect(sorted[f.data.found]).toBe(5)
    expect(last(binarySearch(sorted, 1)).data.found).toBe(0)
    expect(last(binarySearch(sorted, 21)).data.found).toBe(7)
  })

  it('未命中：found=-1 且 lo 是插入点', () => {
    const f = last(binarySearch(sorted, 6))
    expect(f.data.found).toBe(-1)
    expect(f.data.lo).toBe(5) // 6 应插在 5,5,5 之后、8 之前
    expect(last(binarySearch(sorted, 0)).data.lo).toBe(0)
    expect(last(binarySearch(sorted, 99)).data.lo).toBe(8)
  })

  it('探查次数 ≤ log2(n)+1', () => {
    const big = Array.from({ length: 1000 }, (_, i) => i * 2)
    const f = last(binarySearch(big, 1998))
    expect(f.counters?.['探查次数']).toBeLessThanOrEqual(11)
  })
})

describe('二分左右边界', () => {
  it('重复值取最左 / 最右', () => {
    expect(last(binarySearchLeft(sorted, 5)).data.found).toBe(2)
    expect(last(binarySearchRight(sorted, 5)).data.found).toBe(4)
  })

  it('无重复时左右一致', () => {
    expect(last(binarySearchLeft(sorted, 8)).data.found).toBe(5)
    expect(last(binarySearchRight(sorted, 8)).data.found).toBe(5)
  })

  it('未命中 found=-1；全相等数组边界为两端', () => {
    expect(last(binarySearchLeft(sorted, 6)).data.found).toBe(-1)
    expect(last(binarySearchRight(sorted, 6)).data.found).toBe(-1)
    expect(last(binarySearchLeft([7, 7, 7], 7)).data.found).toBe(0)
    expect(last(binarySearchRight([7, 7, 7], 7)).data.found).toBe(2)
  })

  it('空数组不崩溃', () => {
    expect(last(binarySearchLeft([], 1)).data.found).toBe(-1)
    expect(last(binarySearchRight([], 1)).data.found).toBe(-1)
  })
})

describe('插值查找', () => {
  it('均匀分布命中与未命中', () => {
    const uniform = Array.from({ length: 20 }, (_, i) => i * 10)
    expect(last(interpolationSearch(uniform, 130)).data.found).toBe(13)
    expect(last(interpolationSearch(uniform, 135)).data.found).toBe(-1)
    expect(last(interpolationSearch(uniform, -5)).data.found).toBe(-1)
    expect(last(interpolationSearch(uniform, 999)).data.found).toBe(-1)
  })

  it('全相等数组不除零', () => {
    expect(interpolationSearch([4, 4, 4], 4).length).toBeGreaterThan(0)
    expect(last(interpolationSearch([4, 4, 4], 4)).data.found).toBe(0)
    expect(last(interpolationSearch([4, 4, 4], 9)).data.found).toBe(-1)
  })
})
