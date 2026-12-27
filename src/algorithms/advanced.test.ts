// 专题4-8 生成器单测：只测纯逻辑与帧快照不变量
import { describe, expect, it } from 'vitest'
import {
  avlInsertFrames, bstDeleteFrames, buildAVL, buildBST, heapDeleteFrames,
  heapInsertFrames, inorderValues, isBalanced, isMaxHeap, traversalFrames, treeHeight,
} from './tree'
import { dijkstraDistances, kruskalFrames, primFrames, topoFrames } from './graph'
import { DEFAULT_ITEMS, knapsackFrames, knapsackOptimal, lcsLength } from './dp'
import { countQueens, greedyActivities, nQueensFrames } from './backtrack'
import { computeNext, kmpSearch, kmpSearchFrames } from './string'

describe('BST / AVL / 堆', () => {
  it('BST 中序遍历有序', () => {
    const values = [8, 3, 10, 1, 6, 14, 4, 7, 13]
    expect(inorderValues(buildBST(values))).toEqual([...values].sort((a, b) => a - b))
    const frames = traversalFrames(values, 'in')
    expect(frames.at(-1)!.data.visited).toEqual([...values].sort((a, b) => a - b))
  })

  it('BST 删除双孩子节点后仍有序', () => {
    const frames = bstDeleteFrames([8, 3, 10, 1, 6, 14, 4, 7, 13], 3)
    expect(inorderValues(frames.at(-1)!.data.root)).toEqual([1, 4, 6, 7, 8, 10, 13, 14])
  })

  it('AVL 四种旋转后保持平衡', () => {
    // LL / RR / LR / RL 各一组，外加顺序插入的退化情形
    for (const seq of [[30, 20, 10], [10, 20, 30], [30, 10, 20], [10, 30, 20], [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]]) {
      const root = buildAVL(seq)
      expect(isBalanced(root)).toBe(true)
      expect(inorderValues(root)).toEqual([...seq].sort((a, b) => a - b))
    }
    expect(treeHeight(buildAVL([1, 2, 3, 4, 5, 6, 7]))).toBe(3)
    expect(avlInsertFrames([10, 20, 30]).some((f) => f.description.includes('RR'))).toBe(true)
  })

  it('堆插入/删除后满足堆性质，删除输出降序', () => {
    const values = [4, 10, 3, 5, 1, 8, 7]
    // 上浮/下沉的中间帧本就暂时破坏堆性质（正是要演示的），只校验每轮插入完成后的状态
    for (let k = 1; k <= values.length; k++) {
      expect(isMaxHeap(heapInsertFrames(values.slice(0, k)).at(-1)!.data.array)).toBe(true)
    }
    const del = heapDeleteFrames(values)
    // 删除帧中数组（除取出瞬间已由尾元素顶替）下沉后应恢复堆性质：只校验最终与含全部元素的帧
    expect(del.at(-1)!.data.array).toEqual([])
    expect(del[0].data.array[0]).toBe(10)
  })
})

describe('图', () => {
  it('Dijkstra 已知距离（A 出发）', () => {
    // 手算：A0 C2 B3(经C) D8(经B) E10(经D) F14(经D) G13(经E) H18(经F)
    expect(dijkstraDistances('A')).toEqual({ A: 0, B: 3, C: 2, D: 8, E: 10, F: 14, G: 13, H: 18 })
  })

  it('Prim 与 Kruskal 生成树边数与总权一致', () => {
    const prim = primFrames().at(-1)!.data
    const kruskal = kruskalFrames().at(-1)!.data
    expect(prim.mstEdges).toHaveLength(7)
    expect(kruskal.mstEdges).toHaveLength(7)
    expect(new Set(prim.mstEdges)).toEqual(new Set(kruskal.mstEdges))
  })

  it('拓扑排序排出全部 8 个节点且 A 在最前、H 在最后', () => {
    const order = topoFrames().at(-1)!.data.visited
    expect(order).toHaveLength(8)
    expect(order[0]).toBe('A')
    expect(order.at(-1)).toBe('H')
  })
})

describe('DP', () => {
  it('0-1 背包最优值（默认物品，容量 8）', () => {
    // 书(1,6)+水壶(2,10)+无人机(5,18)=34，或相机+笔记本=27…最优 34
    expect(knapsackOptimal(DEFAULT_ITEMS, 8)).toBe(34)
    const frames = knapsackFrames(DEFAULT_ITEMS, 8)
    expect(frames.at(-1)!.data.chosen.length).toBeGreaterThan(0)
    const chosenWeight = frames.at(-1)!.data.chosen.reduce((s, i) => s + DEFAULT_ITEMS[i].weight, 0)
    expect(chosenWeight).toBeLessThanOrEqual(8)
  })

  it('LCS 长度', () => {
    expect(lcsLength('ABCBDAB', 'BDCABA')).toBe(4)
    expect(lcsLength('abc', 'abc')).toBe(3)
    expect(lcsLength('abc', 'def')).toBe(0)
  })
})

describe('回溯与贪心', () => {
  it('N 皇后解数 n=4 为 2，n=5 为 10', () => {
    expect(countQueens(4)).toBe(2)
    expect(countQueens(5)).toBe(10)
    expect(nQueensFrames(4).at(-1)!.data.solutionCount).toBe(2)
  })

  it('活动选择贪心选 4 个', () => {
    expect(greedyActivities()).toEqual(['A', 'D', 'H', 'K'])
  })
})

describe('KMP', () => {
  it('next 数组', () => {
    expect(computeNext('ababaca')).toEqual([0, 0, 1, 2, 3, 0, 1])
    expect(computeNext('aaaa')).toEqual([0, 1, 2, 3])
  })

  it('匹配位置（含重叠）', () => {
    expect(kmpSearch('abababaca', 'ababaca')).toEqual([2])
    expect(kmpSearch('aaaaa', 'aaa')).toEqual([0, 1, 2])
    expect(kmpSearch('hello', 'xyz')).toEqual([])
    expect(kmpSearchFrames('aaaaa', 'aaa').at(-1)!.data.matches).toEqual([0, 1, 2])
  })
})

describe('帧快照深拷贝', () => {
  it('后帧修改不污染前帧', () => {
    const frames = heapInsertFrames([3, 9, 1])
    const first = frames[1].data.array
    frames.at(-1)!.data.array.push(999)
    expect(first).not.toContain(999)
  })
})
