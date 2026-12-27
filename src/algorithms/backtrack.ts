// 专题7：回溯与贪心 —— N 皇后、子集/全排列搜索树、活动选择（纯函数生成器）
import type { StepFrame } from '../engine/types'

export interface SearchTreeNode {
  id: number
  label: string
  parent: number
  depth: number
  state: 'open' | 'pruned' | 'solution'
}

export interface BacktrackSnap {
  n: number
  board: number[] // N 皇后：每行皇后所在列，-1 未放
  tryCell?: [number, number]
  path: number[] // 子集/排列当前路径
  results: string[]
  tree: SearchTreeNode[]
  solutionCount: number
}

const snap = (s: BacktrackSnap): BacktrackSnap => JSON.parse(JSON.stringify(s)) as BacktrackSnap
const base = (n: number): BacktrackSnap => ({ n, board: Array(n).fill(-1), path: [], results: [], tree: [], solutionCount: 0 })

/** N 皇后解的个数（纯计数，供测试） */
export function countQueens(n: number): number {
  const board = Array(n).fill(-1)
  let count = 0
  const ok = (r: number, c: number) => {
    for (let i = 0; i < r; i++) if (board[i] === c || Math.abs(board[i] - c) === r - i) return false
    return true
  }
  const dfs = (r: number) => {
    if (r === n) { count++; return }
    for (let c = 0; c < n; c++) if (ok(r, c)) { board[r] = c; dfs(r + 1); board[r] = -1 }
  }
  dfs(0)
  return count
}

/** N 皇后回溯过程：逐行试放，冲突剪枝，找到全部解（帧数封顶防爆） */
export function nQueensFrames(n: number): StepFrame<BacktrackSnap>[] {
  const s = base(n)
  const frames: StepFrame<BacktrackSnap>[] = []
  const MAX = 900
  const push = (d: string, codeLine: number, force = false) => {
    if (force || frames.length < MAX) frames.push({ data: snap(s), description: d, codeLine, counters: { 已找到解: s.solutionCount } })
  }
  const conflict = (r: number, c: number): string | null => {
    for (let i = 0; i < r; i++) {
      if (s.board[i] === c) return `与第 ${i + 1} 行同列`
      if (Math.abs(s.board[i] - c) === r - i) return `与第 ${i + 1} 行同对角线`
    }
    return null
  }
  push(`${n} 皇后：逐行放皇后，每行试遍各列，冲突就剪枝回溯${n > 5 ? '（n=6 帧数较多，省略冲突试探帧，只看放下/回溯/解）' : ''}`, 0)
  const dfs = (r: number) => {
    if (r === n) {
      s.solutionCount++
      s.results.push(s.board.map((c) => c + 1).join(','))
      push(`🎉 第 ${s.solutionCount} 个解：各行列号 [${s.board.map((c) => c + 1).join(', ')}]，继续回溯找下一个`, 3)
      return
    }
    for (let c = 0; c < n; c++) {
      s.tryCell = [r, c]
      const why = conflict(r, c)
      if (why) {
        if (n <= 5) push(`第 ${r + 1} 行试列 ${c + 1}：${why} → 剪枝，不深入`, 1)
      } else {
        s.board[r] = c
        push(`第 ${r + 1} 行放列 ${c + 1}，无冲突 → 深入下一行`, 2)
        dfs(r + 1)
        s.board[r] = -1
        s.tryCell = [r, c]
        push(`回溯：第 ${r + 1} 行撤下皇后，试下一列`, 4)
      }
    }
  }
  dfs(0)
  s.tryCell = undefined
  push(`搜索完毕：${n} 皇后共 ${s.solutionCount} 个解`, 5, true)
  return frames
}

/** 子集：每个元素选/不选的二叉搜索树 */
export function subsetFrames(nums: number[]): StepFrame<BacktrackSnap>[] {
  const s = base(nums.length)
  const frames: StepFrame<BacktrackSnap>[] = []
  let id = 0
  const push = (d: string, codeLine: number) =>
    frames.push({ data: snap(s), description: d, codeLine, counters: { 已收集子集: s.results.length } })
  push(`子集：对 [${nums.join(', ')}] 每个元素做「选 / 不选」二选一，搜索树共 2^${nums.length} 个叶子`, 0)
  const dfs = (i: number, parent: number) => {
    const node: SearchTreeNode = { id: id++, label: i === 0 ? '∅' : `{${s.path.join(',')}}`, parent, depth: i, state: 'open' }
    s.tree.push(node)
    if (i === nums.length) {
      node.state = 'solution'
      s.results.push(`{${s.path.join(', ')}}`)
      push(`到达叶子，收集子集 {${s.path.join(', ')}}（第 ${s.results.length} 个）`, 3)
      return
    }
    push(`考察 ${nums[i]}：先走「不选」分支`, 1)
    dfs(i + 1, node.id)
    s.path.push(nums[i])
    push(`回溯后走「选 ${nums[i]}」分支，路径 {${s.path.join(', ')}}`, 2)
    dfs(i + 1, node.id)
    s.path.pop()
  }
  dfs(0, -1)
  push(`完成：共 ${s.results.length} 个子集`, 4)
  return frames
}

/** 全排列：每层从剩余元素里挑一个 */
export function permutationFrames(nums: number[]): StepFrame<BacktrackSnap>[] {
  const s = base(nums.length)
  const used = Array(nums.length).fill(false)
  const frames: StepFrame<BacktrackSnap>[] = []
  let id = 0
  const push = (d: string, codeLine: number) =>
    frames.push({ data: snap(s), description: d, codeLine, counters: { 已收集排列: s.results.length } })
  push(`全排列 [${nums.join(', ')}]：每层从未用元素中挑一个放进路径，n! 个叶子`, 0)
  const dfs = (parent: number) => {
    const node: SearchTreeNode = { id: id++, label: s.path.length ? s.path.join('') : '∅', parent, depth: s.path.length, state: 'open' }
    s.tree.push(node)
    if (s.path.length === nums.length) {
      node.state = 'solution'
      s.results.push(s.path.join(' '))
      push(`路径满：收集排列 [${s.path.join(', ')}]（第 ${s.results.length} 个）`, 3)
      return
    }
    for (let i = 0; i < nums.length; i++) {
      if (used[i]) continue
      used[i] = true; s.path.push(nums[i])
      push(`选 ${nums[i]} 放入路径 [${s.path.join(', ')}]，深入`, 1)
      dfs(node.id)
      s.path.pop(); used[i] = false
      push(`回溯：撤下 ${nums[i]}，恢复可用标记`, 2)
    }
  }
  dfs(-1)
  push(`完成：共 ${s.results.length} 个排列`, 4)
  return frames
}

// ---------- 活动选择：贪心 vs 暴力对照 ----------
export interface Activity { name: string; start: number; end: number }
export const ACTIVITIES: Activity[] = [
  { name: 'A', start: 1, end: 4 }, { name: 'B', start: 3, end: 5 }, { name: 'C', start: 0, end: 6 },
  { name: 'D', start: 5, end: 7 }, { name: 'E', start: 3, end: 9 }, { name: 'F', start: 5, end: 9 },
  { name: 'G', start: 6, end: 10 }, { name: 'H', start: 8, end: 11 }, { name: 'I', start: 8, end: 12 },
  { name: 'J', start: 2, end: 14 }, { name: 'K', start: 12, end: 16 },
]

export interface ActivitySnap {
  activities: Activity[] // 已按结束时间排序
  selected: string[]
  current?: string
  rejected: string[]
  bruteBest: number // 暴力枚举的最优个数（对照）
}

export function greedyActivities(list: Activity[] = ACTIVITIES): string[] {
  const sorted = [...list].sort((a, b) => a.end - b.end)
  const picked: string[] = []
  let lastEnd = -Infinity
  for (const a of sorted) if (a.start >= lastEnd) { picked.push(a.name); lastEnd = a.end }
  return picked
}

function bruteBestCount(list: Activity[]): number {
  let best = 0
  const n = list.length
  for (let mask = 0; mask < 1 << n; mask++) {
    const chosen = list.filter((_, i) => mask & (1 << i)).sort((a, b) => a.start - b.start)
    let ok = true
    for (let i = 1; i < chosen.length; i++) if (chosen[i].start < chosen[i - 1].end) { ok = false; break }
    if (ok) best = Math.max(best, chosen.length)
  }
  return best
}

/** 活动选择贪心过程（按结束时间最早优先） */
export function activityFrames(list: Activity[] = ACTIVITIES): StepFrame<ActivitySnap>[] {
  const sorted = [...list].sort((a, b) => a.end - b.end)
  const brute = bruteBestCount(list)
  const s: ActivitySnap = { activities: sorted, selected: [], rejected: [], bruteBest: brute }
  const frames: StepFrame<ActivitySnap>[] = []
  const push = (d: string, codeLine: number) =>
    frames.push({ data: JSON.parse(JSON.stringify(s)) as ActivitySnap, description: d, codeLine })
  push(`活动选择：先按结束时间升序排（关键！结束越早，留给后面的时间越多）`, 0)
  let lastEnd = -Infinity
  for (const a of sorted) {
    s.current = a.name
    if (a.start >= lastEnd) {
      s.selected.push(a.name)
      push(`活动 ${a.name}（${a.start}–${a.end}）开始 ≥ 上一选中结束 ${lastEnd === -Infinity ? '—' : lastEnd} → 选中`, 1)
      lastEnd = a.end
    } else {
      s.rejected.push(a.name)
      push(`活动 ${a.name}（${a.start}–${a.end}）与已选活动冲突（开始 ${a.start} < ${lastEnd}）→ 跳过`, 2)
    }
  }
  s.current = undefined
  push(`贪心选了 ${s.selected.length} 个 [${s.selected.join(', ')}]；暴力枚举 2^${list.length} 种组合的最优也是 ${brute} 个 —— 贪心在此问题上最优（交换论证可证）`, 3)
  return frames
}
