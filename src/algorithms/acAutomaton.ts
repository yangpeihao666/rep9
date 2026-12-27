// L3 专题15：AC 自动机 —— Trie + fail 指针构建、多模式匹配扫描（纯函数生成器）
import type { StepFrame } from '../engine/types'

export interface AcNode {
  id: number
  /** 从父节点到本节点的字符（根为 ''） */
  char: string
  parent: number
  depth: number
  children: Record<string, number>
  /** fail 指针：当前串的最长真后缀对应的节点，-1 表示尚未构建 */
  fail: number
  /** 在本节点结尾的模式串（经 fail 链继承的在扫描时沿链收集） */
  outputs: string[]
}

export interface AcSnap {
  nodes: AcNode[]
  patterns: string[]
  text: string
  /** 当前所在节点 */
  current: number
  /** 扫描进度：已处理到的文本下标，-1 表示构建阶段 */
  scanIndex: number
  hits: { pos: number; pattern: string }[]
  phase: 'insert' | 'build' | 'scan'
  info: string
}

const clone = (s: AcSnap): AcSnap => JSON.parse(JSON.stringify(s)) as AcSnap

/** 构建 AC 自动机（纯计算）：返回节点数组，fail 已建好 */
export function buildAutomaton(patterns: string[]): AcNode[] {
  const nodes: AcNode[] = [
    { id: 0, char: '', parent: -1, depth: 0, children: {}, fail: 0, outputs: [] },
  ]
  for (const p of patterns) {
    let cur = 0
    for (const ch of p) {
      if (nodes[cur].children[ch] === undefined) {
        const id = nodes.length
        nodes.push({
          id, char: ch, parent: cur, depth: nodes[cur].depth + 1,
          children: {}, fail: -1, outputs: [],
        })
        nodes[cur].children[ch] = id
      }
      cur = nodes[cur].children[ch]
    }
    if (p) nodes[cur].outputs.push(p)
  }
  // BFS 建 fail：根的孩子 fail 指向根；其余沿父 fail 链找同字符边
  const queue: number[] = []
  for (const child of Object.values(nodes[0].children)) {
    nodes[child].fail = 0
    queue.push(child)
  }
  while (queue.length) {
    const u = queue.shift()!
    for (const [ch, v] of Object.entries(nodes[u].children)) {
      let f = nodes[u].fail
      while (f !== 0 && nodes[f].children[ch] === undefined) f = nodes[f].fail
      nodes[v].fail = nodes[f].children[ch] ?? 0
      queue.push(v)
    }
  }
  return nodes
}

/** 多模式匹配（纯计算）：返回全部命中（结束位置下标 + 模式串），含重叠与后缀命中 */
export function acSearch(
  patterns: string[],
  text: string,
): { pos: number; pattern: string }[] {
  const nodes = buildAutomaton(patterns.filter(Boolean))
  const hits: { pos: number; pattern: string }[] = []
  let cur = 0
  for (let i = 0; i < text.length; i++) {
    const ch = text[i]
    while (cur !== 0 && nodes[cur].children[ch] === undefined) cur = nodes[cur].fail
    cur = nodes[cur].children[ch] ?? 0
    // 沿 fail 链收集所有以当前后缀结尾的模式串
    for (let u = cur; u !== 0; u = nodes[u].fail) {
      for (const p of nodes[u].outputs) hits.push({ pos: i, pattern: p })
    }
    for (const p of nodes[0].outputs) hits.push({ pos: i, pattern: p })
  }
  return hits
}

/** 节点对应的字符串（从根到该节点的路径） */
export function nodeString(nodes: AcNode[], id: number): string {
  const chars: string[] = []
  for (let u = id; u > 0; u = nodes[u].parent) chars.push(nodes[u].char)
  return chars.reverse().join('')
}

/**
 * AC 自动机全流程演示：插入模式串 → BFS 建 fail → 扫描文本。
 * 帧数随模式串总长增长，页面侧请限制输入规模。
 */
export function acFrames(patterns: string[], text: string): StepFrame<AcSnap>[] {
  const pats = patterns.filter(Boolean)
  const frames: StepFrame<AcSnap>[] = []
  const nodes: AcNode[] = [
    { id: 0, char: '', parent: -1, depth: 0, children: {}, fail: 0, outputs: [] },
  ]
  const hits: { pos: number; pattern: string }[] = []
  const push = (
    d: string,
    codeLine: number,
    current: number,
    scanIndex: number,
    phase: AcSnap['phase'],
    active: number[] = [],
  ) =>
    frames.push({
      data: clone({
        nodes,
        patterns: pats,
        text,
        current,
        scanIndex,
        hits: [...hits],
        phase,
        info:
          phase === 'scan'
            ? `已命中 ${hits.length} 处：${hits.map((h) => `"${h.pattern}"@${h.pos}`).join('，') || '无'}`
            : '虚线 = fail 指针：失配时跳到「最长真后缀」对应的节点（KMP 的 next 推广到树上）',
      }),
      description: d,
      codeLine,
      active: active.length ? active : [current],
      counters: { 节点数: nodes.length, 已命中: hits.length },
    })

  // 阶段一：插入
  push(`阶段一：把模式串 [${pats.map((p) => `"${p}"`).join(', ')}] 逐个插入 Trie，公共前缀共享节点`, 0, 0, -1, 'insert')
  for (const p of pats) {
    let cur = 0
    for (const ch of p) {
      if (nodes[cur].children[ch] === undefined) {
        const id = nodes.length
        nodes.push({
          id, char: ch, parent: cur, depth: nodes[cur].depth + 1,
          children: {}, fail: -1, outputs: [],
        })
        nodes[cur].children[ch] = id
        push(`插入 "${p}"：新建节点 ${id}（字符 '${ch}'，串 "${nodeString(nodes, id)}"）`, 0, id, -1, 'insert')
      } else {
        push(`插入 "${p}"：字符 '${ch}' 已有边，复用节点 ${nodes[cur].children[ch]}（前缀共享）`, 0, nodes[cur].children[ch], -1, 'insert')
      }
      cur = nodes[cur].children[ch]
    }
    nodes[cur].outputs.push(p)
    push(`模式串 "${p}" 插入完成，在节点 ${cur} 打结尾标记`, 0, cur, -1, 'insert')
  }

  // 阶段二：BFS 建 fail
  push('阶段二：BFS 逐层建 fail 指针。fail[u] = 「u 对应串的最长真后缀」在 Trie 中的节点', 1, 0, -1, 'build')
  const queue: number[] = []
  for (const child of Object.values(nodes[0].children)) {
    nodes[child].fail = 0
    queue.push(child)
    push(`根的孩子节点 ${child}（"${nodeString(nodes, child)}"）单字符无真后缀，fail 指向根 0`, 1, child, -1, 'build', [child, 0])
  }
  while (queue.length) {
    const u = queue.shift()!
    for (const [ch, v] of Object.entries(nodes[u].children)) {
      let f = nodes[u].fail
      const chain = [f]
      while (f !== 0 && nodes[f].children[ch] === undefined) {
        f = nodes[f].fail
        chain.push(f)
      }
      nodes[v].fail = nodes[f].children[ch] ?? 0
      queue.push(v)
      push(
        `节点 ${v}（"${nodeString(nodes, v)}"）：沿父节点 ${u} 的 fail 链 [${chain.join(' → ')}] 找 '${ch}' 边，fail 指向节点 ${nodes[v].fail}（"${nodeString(nodes, nodes[v].fail) || '根'}"）`,
        2,
        v,
        -1,
        'build',
        [v, nodes[v].fail],
      )
    }
  }

  // 阶段三：扫描
  push(`阶段三：扫描文本 "${text}"，自动机逐字符转移；无边就沿 fail 跳，文本指针永不回退`, 3, 0, -1, 'scan')
  let cur = 0
  for (let i = 0; i < text.length; i++) {
    const ch = text[i]
    const hops: number[] = []
    while (cur !== 0 && nodes[cur].children[ch] === undefined) {
      hops.push(cur)
      cur = nodes[cur].fail
    }
    const from = cur
    cur = nodes[cur].children[ch] ?? 0
    const found: string[] = []
    for (let u = cur; u !== 0; u = nodes[u].fail) found.push(...nodes[u].outputs)
    for (const p of found) hits.push({ pos: i, pattern: p })
    push(
      `读入 text[${i}]='${ch}'：${hops.length ? `节点 ${hops.join('、')} 无 '${ch}' 边，沿 fail 跳到 ${from}；` : ''}转移到节点 ${cur}（"${nodeString(nodes, cur) || '根'}"）${found.length ? `，沿 fail 链命中模式串 ${found.map((p) => `"${p}"`).join('、')}（结束于下标 ${i}）` : '，无命中'}`,
      found.length ? 4 : 3,
      cur,
      i,
      'scan',
      [cur, ...hops],
    )
  }
  push(
    `扫描结束：共命中 ${hits.length} 处（${hits.map((h) => `"${h.pattern}" 结束于 ${h.pos}`).join('；') || '无'}）。构建 O(模式串总长)，扫描 O(文本长 + 命中数)`,
    5,
    cur,
    text.length - 1,
    'scan',
  )
  return frames
}
