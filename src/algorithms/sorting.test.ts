import { describe, expect, it } from 'vitest'
import { sortAlgorithms } from './sorting'

const cases: number[][] = [
  [],
  [1],
  [2, 1],
  [5, 2, 9, 1, 7, 2, 8],
  [1, 2, 3, 4, 5],
  [5, 4, 3, 2, 1],
  [3, 3, 3, 3],
  Array.from({ length: 30 }, (_, i) => (i * 37) % 23),
]

describe('排序步骤生成器', () => {
  for (const algo of sortAlgorithms) {
    it(`${algo.name}：末帧有序且为原数组的排列`, () => {
      for (const input of cases) {
        const frames = algo.fn(input)
        expect(frames.length).toBeGreaterThan(0)
        const last = frames[frames.length - 1].data
        const expected = [...input].sort((x, y) => x - y)
        expect(last).toEqual(expected)
        // 每一帧都是原数组的排列（不丢元素、不造元素）。
        // 例外：归并从辅助数组写回时，主数组中间帧会暂时出现重复值，这是真实过程。
        for (const f of frames) {
          if (algo.id !== 'merge') {
            expect([...f.data].sort((x, y) => x - y)).toEqual(expected)
          } else {
            expect(f.data.length).toBe(input.length)
          }
          expect(f.description.length).toBeGreaterThan(0)
          expect(f.counters).toHaveProperty('比较')
          expect(f.counters).toHaveProperty('交换')
        }
      }
    })

    it(`${algo.name}：不修改输入数组，codeLine 不越界`, () => {
      const input = [4, 1, 3, 2]
      const frames = algo.fn(input)
      expect(input).toEqual([4, 1, 3, 2])
      for (const f of frames) {
        if (f.codeLine !== undefined) {
          expect(f.codeLine).toBeGreaterThanOrEqual(0)
          expect(f.codeLine).toBeLessThan(algo.pseudocode.length)
        }
        for (const i of [...(f.active ?? []), ...(f.compare ?? []), ...(f.done ?? [])]) {
          expect(i).toBeGreaterThanOrEqual(0)
          expect(i).toBeLessThan(input.length)
        }
      }
    })
  }

  it('冒泡对已有序数组提前结束，比较次数 = n-1', () => {
    const bubble = sortAlgorithms.find((a) => a.id === 'bubble')!
    const frames = bubble.fn([1, 2, 3, 4, 5])
    expect(frames[frames.length - 1].counters?.['比较']).toBe(4)
    expect(frames[frames.length - 1].counters?.['交换']).toBe(0)
  })
})
