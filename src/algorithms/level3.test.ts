// L3 专题14-18 生成器单测：纯计算结果 + 帧快照不变量 + 训练数据完整性
import { describe, expect, it } from 'vitest'
import {
  BIT, SegTree, bitFrames, lowbit, segBuildFrames, segQueryFrames, segUpdateFrames,
} from './segmentTree'
import { acFrames, acSearch, buildAutomaton, nodeString } from './acAutomaton'
import {
  DEFAULT_TSP_DIST, ROLLING_ITEMS, rollingKnapsack, rollingKnapsackFrames,
  tspFrames, tspOptimal,
} from './dpAdvanced'
import {
  BIPARTITE_ODD, BIPARTITE_OK, DEFAULT_FLOYD_DIST, TOPO_CYCLE, TOPO_DAG,
  bipartiteFrames, floyd, floydFrames, isBipartite, topoCycleFrames, topoSort,
} from './graphAdvanced'
import {
  PROBLEM_SETS, SIGNAL_QUESTIONS, scoreSignalQuiz,
} from './training'

describe('专题14 线段树与树状数组', () => {
  const a = [5, 2, 4, 7, 1, 3, 6, 8]
  it('线段树：区间查询与暴力一致，单点更新后仍正确', () => {
    const seg = new SegTree(a)
    for (let l = 0; l < a.length; l++)
      for (let r = l; r < a.length; r++)
        expect(seg.query(l, r)).toBe(a.slice(l, r + 1).reduce((x, y) => x + y, 0))
    seg.update(3, 10)
    expect(seg.query(0, 7)).toBe(39)
    expect(seg.query(1, 5)).toBe(20)
  })

  it('帧序列：建树根值、查询累加、更新后根值', () => {
    expect(segBuildFrames(a).at(-1)!.data.tree[1]).toBe(36)
    const q = segQueryFrames(a, 1, 5)
    expect(q.at(-1)!.description).toContain('= 17')
    expect(q.at(-1)!.data.taken.length).toBeLessThanOrEqual(6) // O(log n) 个节点
    expect(segUpdateFrames(a, 3, 10).at(-1)!.data.tree[1]).toBe(39)
  })

  it('树状数组：前缀/区间和与暴力一致，lowbit 跳跃帧正确', () => {
    const bit = new BIT(a.length)
    a.forEach((v, i) => bit.add(i, v))
    expect(bit.prefixSum(5)).toBe(22)
    expect(bit.rangeSum(1, 5)).toBe(17)
    bit.add(3, 3)
    expect(bit.prefixSum(5)).toBe(25)
    expect(lowbit(12)).toBe(4)
    expect(lowbit(7)).toBe(1)
    const frames = bitFrames(a, 5, 3, 3)
    const sums = frames.map((f) => f.counters?.['前缀和']).filter((v) => v !== undefined)
    expect(sums).toEqual([22, 25])
  })
})

describe('专题15 AC 自动机', () => {
  it('经典例：ushers 中 he/she/his/hers 命中（含后缀命中）', () => {
    const hits = acSearch(['he', 'she', 'his', 'hers'], 'ushers')
    expect(hits).toContainEqual({ pos: 3, pattern: 'she' })
    expect(hits).toContainEqual({ pos: 3, pattern: 'he' }) // 经 fail 链的后缀命中
    expect(hits).toContainEqual({ pos: 5, pattern: 'hers' })
    expect(hits).toHaveLength(3)
  })

  it('重叠命中与无命中', () => {
    expect(acSearch(['aa'], 'aaaa')).toHaveLength(3)
    expect(acSearch(['xyz'], 'hello')).toEqual([])
    expect(acSearch(['a', 'aa', 'aaa'], 'aaa')).toHaveLength(6)
  })

  it('fail 指针：指向最长真后缀节点', () => {
    const nodes = buildAutomaton(['he', 'she'])
    const she = nodes.findIndex((_, i) => nodeString(nodes, i) === 'she')
    const he = nodes.findIndex((_, i) => nodeString(nodes, i) === 'he')
    expect(nodes[she].fail).toBe(he)
  })

  it('帧序列：三阶段齐全，最终命中与纯计算一致', () => {
    const frames = acFrames(['he', 'she', 'his', 'hers'], 'ushers')
    const phases = new Set(frames.map((f) => f.data.phase))
    expect(phases).toEqual(new Set(['insert', 'build', 'scan']))
    expect(frames.at(-1)!.data.hits).toEqual(acSearch(['he', 'she', 'his', 'hers'], 'ushers'))
  })
})

describe('专题16 DP 优化', () => {
  it('滚动背包：逆序=0/1 最优，正序=完全背包且不小于逆序', () => {
    expect(rollingKnapsack(ROLLING_ITEMS, 10, 'reverse')).toBe(13)
    expect(rollingKnapsack(ROLLING_ITEMS, 10, 'forward')).toBe(15)
    // 与二维 DP 暴力对照
    const dp2 = Array.from({ length: ROLLING_ITEMS.length + 1 }, () => Array(11).fill(0))
    ROLLING_ITEMS.forEach((item, i) => {
      for (let j = 0; j <= 10; j++) {
        dp2[i + 1][j] = dp2[i][j]
        if (j >= item.weight) dp2[i + 1][j] = Math.max(dp2[i + 1][j], dp2[i][j - item.weight] + item.value)
      }
    })
    expect(rollingKnapsack(ROLLING_ITEMS, 10, 'reverse')).toBe(dp2[ROLLING_ITEMS.length][10])
  })

  it('帧不变量：逆序来源格从不被复用，正序出现复用标记', () => {
    const rev = rollingKnapsackFrames(ROLLING_ITEMS, 10, 'reverse')
    expect(rev.every((f) => !f.data.sourceReused)).toBe(true)
    expect(rev.at(-1)!.data.dp[10]).toBe(13)
    const fwd = rollingKnapsackFrames(ROLLING_ITEMS, 10, 'forward')
    expect(fwd.some((f) => f.data.sourceReused)).toBe(true)
    expect(fwd.at(-1)!.data.dp[10]).toBe(15)
  })

  it('旅行商状压：与全排列暴力一致', () => {
    const brute = (dist: number[][]) => {
      const cities = dist.map((_, i) => i).slice(1)
      let best = Infinity
      const permute = (arr: number[], l: number) => {
        if (l === arr.length) {
          let total = dist[0][arr[0]] + dist[arr[arr.length - 1]][0]
          for (let i = 1; i < arr.length; i++) total += dist[arr[i - 1]][arr[i]]
          best = Math.min(best, total)
          return
        }
        for (let i = l; i < arr.length; i++) {
          ;[arr[l], arr[i]] = [arr[i], arr[l]]
          permute(arr, l + 1)
          ;[arr[l], arr[i]] = [arr[i], arr[l]]
        }
      }
      permute(cities, 0)
      return best
    }
    expect(tspOptimal(DEFAULT_TSP_DIST)).toBe(brute(DEFAULT_TSP_DIST))
    expect(tspOptimal(DEFAULT_TSP_DIST)).toBe(80)
    const frames = tspFrames(DEFAULT_TSP_DIST)
    expect(frames.at(-1)!.description).toContain('80')
    // dp 表中已填格子只会变小或保持（帧间单调性抽查最终帧）
    const full = (1 << 4) - 1
    expect(Math.min(...frames.at(-1)!.data.dp[full].slice(1))).toBeLessThan(80)
  })
})

describe('专题17 图进阶', () => {
  it('Floyd：已知全源最短路，帧最终矩阵一致', () => {
    const d = floyd(DEFAULT_FLOYD_DIST)
    expect(d[0]).toEqual([0, 3, 5, 6])
    expect(d[3][1]).toBe(5) // 3→0→1
    const frames = floydFrames(DEFAULT_FLOYD_DIST)
    expect(frames.at(-1)!.data.dist).toEqual(d)
    // 每帧矩阵元素只减小不增大
    for (let t = 1; t < frames.length; t++)
      for (let i = 0; i < 4; i++)
        for (let j = 0; j < 4; j++) {
          const prev = frames[t - 1].data.dist[i][j] ?? Infinity
          const cur = frames[t].data.dist[i][j] ?? Infinity
          expect(cur).toBeLessThanOrEqual(prev)
        }
  })

  it('拓扑判环：DAG 有序且合法，有环返回 null', () => {
    const order = topoSort(TOPO_DAG.n, TOPO_DAG.edges)
    expect(order).not.toBeNull()
    const pos = new Map(order!.map((v, i) => [v, i]))
    for (const [u, v] of TOPO_DAG.edges) expect(pos.get(u)!).toBeLessThan(pos.get(v)!)
    expect(topoSort(TOPO_CYCLE.n, TOPO_CYCLE.edges)).toBeNull()
    const frames = topoCycleFrames(TOPO_CYCLE.n, TOPO_CYCLE.edges)
    expect(frames.at(-1)!.description).toContain('存在环')
    expect(frames.at(-1)!.data.state.map((s, i) => (s === 3 ? i : -1)).filter((i) => i >= 0)).toEqual([0, 1, 2, 3, 4])
  })

  it('二分图染色：偶环可染、奇环冲突', () => {
    expect(isBipartite(BIPARTITE_OK.n, BIPARTITE_OK.edges)).toBe(true)
    expect(isBipartite(BIPARTITE_ODD.n, BIPARTITE_ODD.edges)).toBe(false)
    expect(isBipartite(1, [])).toBe(true)
    const ok = bipartiteFrames(BIPARTITE_OK.n, BIPARTITE_OK.edges)
    const color = ok.at(-1)!.data.state
    for (const [u, v] of BIPARTITE_OK.edges) expect(color[u]).not.toBe(color[v])
    expect(bipartiteFrames(BIPARTITE_ODD.n, BIPARTITE_ODD.edges).at(-1)!.description).toContain('冲突')
  })
})

describe('专题18 题型综合训练数据', () => {
  it('题单：三档齐全，每题有题型/信号/演示页', () => {
    expect(PROBLEM_SETS.map((s) => s.level)).toEqual(['简单', '中等', '困难'])
    for (const set of PROBLEM_SETS) {
      expect(set.problems.length).toBeGreaterThanOrEqual(6)
      expect(set.pass.length).toBeGreaterThan(0)
      for (const p of set.problems) {
        expect(p.name && p.type && p.signal && p.pageId).toBeTruthy()
      }
    }
  })

  it('识别信号题：选项唯一、答案合法、判分正确', () => {
    expect(SIGNAL_QUESTIONS.length).toBeGreaterThanOrEqual(12)
    for (const q of SIGNAL_QUESTIONS) {
      expect(q.options).toHaveLength(4)
      expect(new Set(q.options).size).toBe(4)
      expect(q.answer).toBeGreaterThanOrEqual(0)
      expect(q.answer).toBeLessThan(4)
      expect(q.explain.length).toBeGreaterThan(10)
    }
    const allRight = SIGNAL_QUESTIONS.map((q) => q.answer)
    expect(scoreSignalQuiz(allRight)).toBe(SIGNAL_QUESTIONS.length)
    expect(scoreSignalQuiz(Array(SIGNAL_QUESTIONS.length).fill(-1))).toBe(0)
  })
})
