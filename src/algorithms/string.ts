// 专题8：字符串匹配 —— KMP next 数组构建与匹配过程（纯函数生成器）
import type { StepFrame } from '../engine/types'

export interface KmpSnap {
  text: string
  pattern: string
  next: (number | null)[] // next[i] = pattern[0..i] 的最长相等真前后缀长度（π 函数）
  i: number // 文本指针（构建阶段为模式串指针）
  j: number // 已匹配长度
  offset: number // 模式串对齐到文本的起始位置 = i - j
  matches: number[]
  phase: 'build' | 'search'
}

const snap = (s: KmpSnap): KmpSnap => JSON.parse(JSON.stringify(s)) as KmpSnap

/** 计算 π（next）数组：next[i] = pattern[0..i] 最长相等真前后缀长度 */
export function computeNext(pattern: string): number[] {
  const next = Array(pattern.length).fill(0)
  let j = 0
  for (let i = 1; i < pattern.length; i++) {
    while (j > 0 && pattern[i] !== pattern[j]) j = next[j - 1]
    if (pattern[i] === pattern[j]) j++
    next[i] = j
  }
  return next
}

/** KMP 全部匹配位置（纯计算，供测试） */
export function kmpSearch(text: string, pattern: string): number[] {
  if (!pattern) return []
  const next = computeNext(pattern)
  const res: number[] = []
  let j = 0
  for (let i = 0; i < text.length; i++) {
    while (j > 0 && text[i] !== pattern[j]) j = next[j - 1]
    if (text[i] === pattern[j]) j++
    if (j === pattern.length) { res.push(i - j + 1); j = next[j - 1] }
  }
  return res
}

/** next 数组构建过程（模式串与自身匹配） */
export function kmpBuildFrames(pattern: string): StepFrame<KmpSnap>[] {
  const s: KmpSnap = {
    text: pattern, pattern, next: Array(pattern.length).fill(null),
    i: 0, j: 0, offset: 0, matches: [], phase: 'build',
  }
  const frames: StepFrame<KmpSnap>[] = []
  const push = (d: string, codeLine: number) => {
    s.offset = s.i - s.j
    frames.push({ data: snap(s), description: d, codeLine, active: [s.i], compare: [s.j] })
  }
  if (!pattern) return frames
  s.next[0] = 0
  push(`next[0]=0（单字符没有真前后缀）。j 表示当前已匹配的前缀长度`, 0)
  let j = 0
  for (let i = 1; i < pattern.length; i++) {
    s.i = i; s.j = j
    while (j > 0 && pattern[i] !== pattern[j]) {
      push(`pattern[${i}]='${pattern[i]}' ≠ pattern[${j}]='${pattern[j]}' → j 回退到 next[${j - 1}]=${s.next[j - 1]}（不回退 i）`, 1)
      j = s.next[j - 1]!
      s.j = j
    }
    if (pattern[i] === pattern[j]) {
      j++
      s.j = j
      push(`pattern[${i}]='${pattern[i]}' = pattern[${j - 1}] → 前缀长度 +1，next[${i}]=${j}`, 2)
    } else {
      push(`pattern[${i}]='${pattern[i]}' ≠ pattern[0]='${pattern[0]}'，next[${i}]=0`, 3)
    }
    s.next[i] = j
  }
  s.i = pattern.length - 1; s.j = j
  push(`构建完成：next = [${s.next.join(', ')}]。失配时模式串滑动量 = 已匹配长度 - next[已匹配-1]`, 4)
  return frames
}

/** KMP 匹配过程（双行对齐） */
export function kmpSearchFrames(text: string, pattern: string): StepFrame<KmpSnap>[] {
  const next = computeNext(pattern)
  const s: KmpSnap = {
    text, pattern, next: [...next], i: 0, j: 0, offset: 0, matches: [], phase: 'search',
  }
  const frames: StepFrame<KmpSnap>[] = []
  const push = (d: string, codeLine: number) => {
    s.offset = s.i - s.j
    frames.push({
      data: snap(s), description: d, codeLine,
      active: [s.i], compare: [s.offset + s.j], done: s.matches.flatMap((m) => Array.from({ length: pattern.length }, (_, k) => m + k)),
      counters: { 已匹配数: s.matches.length },
    })
  }
  if (!text || !pattern) {
    push('文本或模式串为空', 0)
    return frames
  }
  push(`开始匹配：i 扫文本永不回退，j 是已匹配长度；next=[${next.join(', ')}]`, 0)
  let j = 0
  for (let i = 0; i < text.length; i++) {
    s.i = i; s.j = j
    while (j > 0 && text[i] !== pattern[j]) {
      push(`text[${i}]='${text[i]}' ≠ pattern[${j}]='${pattern[j]}' 失配 → j 回退到 next[${j - 1}]=${next[j - 1]}，模式串右滑 ${j - next[j - 1]} 格，i 不动（朴素算法要 i 回退重比）`, 1)
      j = next[j - 1]
      s.j = j
    }
    if (text[i] === pattern[j]) {
      j++
      s.j = j
      if (j === pattern.length) {
        const at = i - j + 1
        s.matches.push(at)
        push(`text[${i}]='${text[i]}' 匹配满 ${j} 个字符 → 在位置 ${at} 找到一次！j 回退到 next[${j - 1}]=${next[j - 1]} 继续找重叠匹配`, 3)
        j = next[j - 1]
        s.j = j
      } else {
        push(`text[${i}]='${text[i]}' = pattern[${j - 1}]，已匹配 ${j} 个字符，i、j 同步前进`, 2)
      }
    } else {
      push(`text[${i}]='${text[i]}' ≠ pattern[0]='${pattern[0]}'，模式串整体右移一格`, 2)
    }
  }
  s.i = text.length - 1; s.j = j
  push(s.matches.length
    ? `匹配结束：共 ${s.matches.length} 处，位置 [${s.matches.join(', ')}]；i 只走了一遍，O(n+m)`
    : `匹配结束：未找到 "${pattern}"；i 只走了一遍，O(n+m)`, 4)
  return frames
}
