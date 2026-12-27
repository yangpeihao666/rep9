import { describe, expect, it } from 'vitest'
import {
  dynamicArrayDemo,
  linkedListDemo,
  bracketMatchDemo,
  circularQueueDemo,
  hashChainDemo,
  hashOpenDemo,
  hashOf,
} from './linear'

describe('动态数组扩容', () => {
  it('尾插 11 个（初始容量 4）：扩容 2 次，最终容量 16，内容完整', () => {
    const values = [10, 20, 30, 40, 50, 60, 70, 80, 90, 100, 110]
    const frames = dynamicArrayDemo(values, 4)
    const last = frames[frames.length - 1]
    expect(last.data.capacity).toBe(16)
    expect(last.data.size).toBe(11)
    expect(last.data.slots.slice(0, 11)).toEqual(values)
    expect(last.counters?.['扩容次数']).toBe(2)
    // 搬移 4 + 8 = 12 次
    expect(last.counters?.['搬移次数']).toBe(12)
  })

  it('不超容量时不扩容', () => {
    const frames = dynamicArrayDemo([1, 2, 3], 4)
    expect(frames[frames.length - 1].counters?.['扩容次数']).toBe(0)
  })
})

describe('链表增删反转', () => {
  it('最终顺序为增删后反转的结果', () => {
    const frames = linkedListDemo()
    // 头插 30,20,10 → [10,20,30]；尾插 40；下标2插25 → [10,20,25,30,40]；
    // 删 20 → [10,25,30,40]；反转 → [40,30,25,10]
    expect(frames[frames.length - 1].data.nodes).toEqual([40, 30, 25, 10])
  })
})

describe('栈括号匹配', () => {
  const ok = (s: string) => {
    const fs = bracketMatchDemo(s)
    return fs[fs.length - 1].data.ok
  }
  it('匹配与不匹配判定', () => {
    expect(ok('{[()]}')).toBe(true)
    expect(ok('a(b[c]d)e')).toBe(true)
    expect(ok('([)]')).toBe(false)
    expect(ok('((()')).toBe(false)
    expect(ok('())')).toBe(false)
    expect(ok('')).toBe(true)
  })
})

describe('循环队列', () => {
  it('绕回、满拒绝、最终内容正确', () => {
    const frames = circularQueueDemo(6)
    // 出现过拒绝帧
    expect(frames.some((f) => f.data.op === 'reject')).toBe(true)
    // 出现过 tail 绕回（入队到末槽后 tail=0）
    expect(frames.some((f) => f.data.tail === 0 && f.data.size > 0)).toBe(true)
    const last = frames[frames.length - 1].data
    const content = Array.from(
      { length: last.size },
      (_, k) => last.slots[(last.head + k) % last.capacity],
    )
    expect(content).toEqual([50, 60, 70, 80, 90])
  })
})

describe('哈希表·链地址法', () => {
  const keys = [5, 13, 21, 8, 16, 3, 11, 27, 19, 35, 42, 50]

  it('冲突挂链：5、13、21 对 8 取模同桶', () => {
    expect(hashOf(5, 8)).toBe(hashOf(13, 8))
    expect(hashOf(13, 8)).toBe(hashOf(21, 8))
    const frames = hashChainDemo([5, 13, 21], 8)
    const last = frames[frames.length - 1].data
    expect(last.buckets?.[5]).toEqual([5, 13, 21])
  })

  it('超负载因子触发 rehash，最终元素一个不少', () => {
    const frames = hashChainDemo(keys, 8)
    const last = frames[frames.length - 1]
    expect(last.counters?.['rehash次数']).toBeGreaterThanOrEqual(1)
    expect(last.data.capacity).toBeGreaterThan(8)
    expect(last.data.size).toBe(keys.length)
    const all = (last.data.buckets ?? []).flat().sort((a, b) => a - b)
    expect(all).toEqual([...keys].sort((a, b) => a - b))
    // 每个元素都在它 hash 对应的桶里
    last.data.buckets?.forEach((bucket, i) => {
      for (const k of bucket) expect(hashOf(k, last.data.capacity)).toBe(i)
    })
  })
})

describe('哈希表·开放寻址', () => {
  const keys = [5, 13, 21, 8, 16, 3, 11, 27, 19, 35, 42, 50]

  it('冲突线性探测：同 hash 的元素依次后移', () => {
    const frames = hashOpenDemo([5, 13, 21], 8)
    const last = frames[frames.length - 1].data
    expect(last.slots?.slice(5, 8)).toEqual([5, 13, 21])
  })

  it('rehash 后元素完整且可按探测链找到', () => {
    const frames = hashOpenDemo(keys, 8)
    const last = frames[frames.length - 1]
    expect(last.counters?.['rehash次数']).toBeGreaterThanOrEqual(1)
    expect(last.data.size).toBe(keys.length)
    const slots = last.data.slots ?? []
    expect(slots.filter((v) => v !== null).sort((a, b) => (a as number) - (b as number))).toEqual(
      [...keys].sort((a, b) => a - b),
    )
    // 模拟查找：从 hash 位出发线性探测，必须能找到每个 key（中间无空槽截断）
    for (const k of keys) {
      let i = hashOf(k, last.data.capacity)
      let found = false
      for (let step = 0; step < last.data.capacity; step++) {
        if (slots[i] === k) {
          found = true
          break
        }
        if (slots[i] === null) break
        i = (i + 1) % last.data.capacity
      }
      expect(found).toBe(true)
    }
  })
})
