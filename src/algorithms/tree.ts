// 专题4：树结构 —— BST / 遍历 / AVL / 堆 / Trie 的步骤生成器（纯函数）
import type { StepFrame } from '../engine/types'

/** 二叉树节点快照（可直接渲染，label 优先于 value 显示） */
export interface TNode {
  id: number
  value: number
  label?: string
  height?: number
  left: TNode | null
  right: TNode | null
}

export interface TreeSnap {
  root: TNode | null
  visited: number[] // 已访问节点的值序列（遍历用）
  note?: string
}

export interface HeapSnap {
  array: number[]
}

export interface TrieNodeSnap {
  id: number
  char: string
  end: boolean
  children: TrieNodeSnap[]
}
export interface TrieSnap {
  root: TrieNodeSnap
  word: string
}

const clone = <T,>(v: T): T => JSON.parse(JSON.stringify(v)) as T
let nextId = 1
const mk = (value: number): TNode => ({ id: nextId++, value, left: null, right: null, height: 1 })

/** 由插入序列构建 BST（不产生帧，供测试/复用） */
export function buildBST(values: number[]): TNode | null {
  nextId = 1
  let root: TNode | null = null
  for (const v of values) {
    if (!root) { root = mk(v); continue }
    let cur = root
    for (;;) {
      if (v === cur.value) break
      if (v < cur.value) { if (!cur.left) { cur.left = mk(v); break } cur = cur.left }
      else { if (!cur.right) { cur.right = mk(v); break } cur = cur.right }
    }
  }
  return root
}

export function inorderValues(root: TNode | null): number[] {
  if (!root) return []
  return [...inorderValues(root.left), root.value, ...inorderValues(root.right)]
}

const frame = (root: TNode | null, description: string, extra: Partial<StepFrame<TreeSnap>> = {}, visited: number[] = []): StepFrame<TreeSnap> => ({
  data: { root: clone(root), visited: [...visited] },
  description,
  ...extra,
})

/** BST 逐个插入 */
export function bstInsertFrames(values: number[]): StepFrame<TreeSnap>[] {
  nextId = 1
  const frames: StepFrame<TreeSnap>[] = []
  let root: TNode | null = null
  frames.push(frame(root, '空树，依次插入：' + values.join(', '), { codeLine: 0 }))
  for (const v of values) {
    if (!root) {
      root = mk(v)
      frames.push(frame(root, `${v} 成为根节点`, { active: [root.id], codeLine: 1 }))
      continue
    }
    let cur = root
    for (;;) {
      frames.push(frame(root, `插入 ${v}：与 ${cur.value} 比较，${v < cur.value ? '更小 → 去左子树' : v > cur.value ? '更大 → 去右子树' : '已存在，跳过'}`, { compare: [cur.id], codeLine: 2 }))
      if (v === cur.value) break
      if (v < cur.value) {
        if (!cur.left) { cur.left = mk(v); frames.push(frame(root, `${v} 挂到 ${cur.value} 的左孩子`, { active: [cur.left.id], codeLine: 3 })); break }
        cur = cur.left
      } else {
        if (!cur.right) { cur.right = mk(v); frames.push(frame(root, `${v} 挂到 ${cur.value} 的右孩子`, { active: [cur.right.id], codeLine: 3 })); break }
        cur = cur.right
      }
    }
  }
  frames.push(frame(root, '插入完成：中序遍历必然有序 ' + inorderValues(root).join(' < '), { codeLine: 4 }))
  return frames
}

/** BST 查找 */
export function bstSearchFrames(values: number[], target: number): StepFrame<TreeSnap>[] {
  const root = buildBST(values)
  const frames: StepFrame<TreeSnap>[] = [frame(root, `在 BST 中查找 ${target}，从根开始`, { codeLine: 0 })]
  let cur = root
  const path: number[] = []
  while (cur) {
    path.push(cur.id)
    if (target === cur.value) {
      frames.push(frame(root, `找到 ${target}！路径长度 ${path.length}，即树高量级 O(h)`, { active: [cur.id], done: path.slice(0, -1), codeLine: 1 }))
      return frames
    }
    frames.push(frame(root, `${target} ${target < cur.value ? '<' : '>'} ${cur.value} → 去${target < cur.value ? '左' : '右'}子树，另一半直接排除`, { compare: [cur.id], done: path.slice(0, -1), codeLine: 2 }))
    cur = target < cur.value ? cur.left : cur.right
  }
  frames.push(frame(root, `走到空节点，${target} 不存在`, { done: path, codeLine: 3 }))
  return frames
}

/** BST 删除：叶子 / 单孩子 / 双孩子（后继替换） */
export function bstDeleteFrames(values: number[], target: number): StepFrame<TreeSnap>[] {
  let root = buildBST(values)
  const frames: StepFrame<TreeSnap>[] = [frame(root, `删除 ${target}：先定位节点`, { codeLine: 0 })]
  // 定位
  let cur = root
  while (cur && cur.value !== target) {
    frames.push(frame(root, `${target} ${target < cur.value ? '<' : '>'} ${cur.value} → 向${target < cur.value ? '左' : '右'}找`, { compare: [cur.id], codeLine: 1 }))
    cur = target < cur.value ? cur.left : cur.right
  }
  if (!cur) { frames.push(frame(root, `${target} 不存在，无需删除`, { codeLine: 1 })); return frames }
  const kind = !cur.left && !cur.right ? '叶子节点：直接摘掉' : cur.left && cur.right ? '双孩子：用右子树最小值（中序后继）替换，再删后继' : '单孩子：孩子顶替它的位置'
  frames.push(frame(root, `找到 ${target}，${kind}`, { active: [cur.id], codeLine: 2 }))
  const del = (node: TNode | null, v: number): TNode | null => {
    if (!node) return null
    if (v < node.value) node.left = del(node.left, v)
    else if (v > node.value) node.right = del(node.right, v)
    else {
      if (!node.left) return node.right
      if (!node.right) return node.left
      let succ = node.right
      while (succ.left) succ = succ.left
      frames.push(frame(root, `后继是 ${succ.value}（右子树最左），把值抄到 ${target} 处`, { active: [succ.id], compare: [node.id], codeLine: 3 }))
      node.value = succ.value
      node.right = del(node.right, succ.value)
    }
    return node
  }
  root = del(root, target)
  frames.push(frame(root, `删除完成，中序仍有序：${inorderValues(root).join(' < ')}`, { codeLine: 4 }))
  return frames
}

export type TraversalOrder = 'pre' | 'in' | 'post' | 'level'
export const TRAVERSAL_NAMES: Record<TraversalOrder, string> = { pre: '前序（根左右）', in: '中序（左根右）', post: '后序（左右根）', level: '层序（BFS）' }

/** 四种遍历 */
export function traversalFrames(values: number[], order: TraversalOrder): StepFrame<TreeSnap>[] {
  const root = buildBST(values)
  const frames: StepFrame<TreeSnap>[] = []
  const visited: number[] = []
  const doneIds: number[] = []
  const visit = (n: TNode) => {
    visited.push(n.value); doneIds.push(n.id)
    frames.push(frame(root, `访问 ${n.value}，序列：${visited.join(' → ')}`, { active: [n.id], done: [...doneIds] }, visited))
  }
  frames.push(frame(root, `${TRAVERSAL_NAMES[order]}遍历开始`, {}, visited))
  if (order === 'level') {
    const q: TNode[] = root ? [root] : []
    while (q.length) {
      const n = q.shift()!
      frames.push(frame(root, `队列取出 ${n.value}，其孩子入队；队列：[${q.map((x) => x.value).join(', ')}]`, { compare: [n.id], done: [...doneIds] }, visited))
      visit(n)
      if (n.left) q.push(n.left)
      if (n.right) q.push(n.right)
    }
  } else {
    const walk = (n: TNode | null) => {
      if (!n) return
      if (order === 'pre') visit(n)
      walk(n.left)
      if (order === 'in') visit(n)
      walk(n.right)
      if (order === 'post') visit(n)
    }
    walk(root)
  }
  frames.push(frame(root, `完成：${visited.join(' → ')}${order === 'in' ? '（BST 中序 = 升序，这是面试常考点）' : ''}`, { done: [...doneIds] }, visited))
  return frames
}

// ---------- AVL ----------
const h = (n: TNode | null) => n?.height ?? 0
const upd = (n: TNode) => { n.height = 1 + Math.max(h(n.left), h(n.right)) }
const bf = (n: TNode | null) => (n ? h(n.left) - h(n.right) : 0)
export function isBalanced(root: TNode | null): boolean {
  if (!root) return true
  return Math.abs(bf(root)) <= 1 && isBalanced(root.left) && isBalanced(root.right)
}
export function treeHeight(root: TNode | null): number { return root ? 1 + Math.max(treeHeight(root.left), treeHeight(root.right)) : 0 }

function rotateRight(y: TNode): TNode {
  const x = y.left!; const t = x.right
  x.right = y; y.left = t; upd(y); upd(x); return x
}
function rotateLeft(x: TNode): TNode {
  const y = x.right!; const t = y.left
  y.left = x; x.right = t; upd(x); upd(y); return y
}

/** AVL 插入（自动触发 LL/RR/LR/RL 四种旋转），返回最终根（供测试） */
export function buildAVL(values: number[]): TNode | null {
  return avlInsertFrames(values).at(-1)?.data.root ?? null
}

export function avlInsertFrames(values: number[]): StepFrame<TreeSnap>[] {
  nextId = 1
  const frames: StepFrame<TreeSnap>[] = [frame(null, 'AVL：每节点左右子树高度差 ≤ 1，插入后自底向上检查平衡因子', { codeLine: 0 })]
  const insert = (node: TNode | null, v: number): TNode => {
    if (!node) return mk(v)
    if (v < node.value) node.left = insert(node.left, v)
    else if (v > node.value) node.right = insert(node.right, v)
    else return node
    upd(node)
    const b = bf(node)
    if (b > 1 && node.left && v < node.left.value) {
      frames.push(frame(currentRoot, `节点 ${node.value} 平衡因子 +2，插入在其左孩子的左子树 → LL 型，右旋`, { active: [node.id], codeLine: 2 }))
      return rotateRight(node)
    }
    if (b < -1 && node.right && v > node.right.value) {
      frames.push(frame(currentRoot, `节点 ${node.value} 平衡因子 -2，插入在其右孩子的右子树 → RR 型，左旋`, { active: [node.id], codeLine: 3 }))
      return rotateLeft(node)
    }
    if (b > 1 && node.left && v > node.left.value) {
      frames.push(frame(currentRoot, `节点 ${node.value} 平衡因子 +2，插入在其左孩子的右子树 → LR 型，先左旋孩子再右旋`, { active: [node.id], codeLine: 4 }))
      node.left = rotateLeft(node.left); return rotateRight(node)
    }
    if (b < -1 && node.right && v < node.right.value) {
      frames.push(frame(currentRoot, `节点 ${node.value} 平衡因子 -2，插入在其右孩子的左子树 → RL 型，先右旋孩子再左旋`, { active: [node.id], codeLine: 5 }))
      node.right = rotateRight(node.right); return rotateLeft(node)
    }
    return node
  }
  let currentRoot: TNode | null = null
  for (const v of values) {
    currentRoot = insert(currentRoot, v)
    frames.push(frame(currentRoot, `插入 ${v} 后（树高 ${treeHeight(currentRoot)}，${isBalanced(currentRoot) ? '平衡 ✓' : '不平衡'}）`, { codeLine: 1 }))
  }
  frames.push(frame(currentRoot, `完成：中序 ${inorderValues(currentRoot).join(' < ')}，树高被锁在 O(log n)`, { codeLine: 6 }))
  return frames
}

// ---------- 最大堆（数组存储） ----------
export function isMaxHeap(a: number[]): boolean {
  return a.every((v, i) => {
    const l = 2 * i + 1, r = l + 1
    return (l >= a.length || a[l] <= v) && (r >= a.length || a[r] <= v)
  })
}

const heapFrame = (a: number[], description: string, extra: Partial<StepFrame<HeapSnap>> = {}): StepFrame<HeapSnap> => ({
  data: { array: [...a] }, description, ...extra,
})

function siftUp(a: number[], i: number, frames: StepFrame<HeapSnap>[]) {
  while (i > 0) {
    const p = (i - 1) >> 1
    frames.push(heapFrame(a, `上浮：a[${i}]=${a[i]} 与父 a[${p}]=${a[p]} 比较`, { compare: [i, p], codeLine: 2 }))
    if (a[i] <= a[p]) break
    ;[a[i], a[p]] = [a[p], a[i]]
    frames.push(heapFrame(a, `交换，${a[p]} 上浮到下标 ${p}`, { active: [p], codeLine: 3 }))
    i = p
  }
}
function siftDown(a: number[], i: number, frames: StepFrame<HeapSnap>[]) {
  for (;;) {
    const l = 2 * i + 1, r = l + 1
    let big = i
    if (l < a.length && a[l] > a[big]) big = l
    if (r < a.length && a[r] > a[big]) big = r
    frames.push(heapFrame(a, `下沉：a[${i}]=${a[i]} 与孩子 ${[l, r].filter((x) => x < a.length).map((x) => `a[${x}]=${a[x]}`).join('、') || '（无）'} 比较`, { compare: [i, l, r].filter((x) => x < a.length), codeLine: 2 }))
    if (big === i) break
    ;[a[i], a[big]] = [a[big], a[i]]
    frames.push(heapFrame(a, `与较大的孩子交换，${a[i]} 升到下标 ${i}`, { active: [big], codeLine: 3 }))
    i = big
  }
}

/** 堆插入：尾部追加 + 上浮 */
export function heapInsertFrames(values: number[]): StepFrame<HeapSnap>[] {
  const a: number[] = []
  const frames = [heapFrame(a, '最大堆用数组存完全二叉树：下标 i 的孩子是 2i+1、2i+2，父是 (i-1)/2', { codeLine: 0 })]
  for (const v of values) {
    a.push(v)
    frames.push(heapFrame(a, `${v} 先放到数组尾部（下标 ${a.length - 1}），保持完全二叉树形状`, { active: [a.length - 1], codeLine: 1 }))
    siftUp(a, a.length - 1, frames)
  }
  frames.push(heapFrame(a, `建堆完成，堆顶 ${a[0]} 是最大值，取最值 O(1)`, { active: [0], codeLine: 4 }))
  return frames
}

/** 堆删除堆顶：尾元素顶替 + 下沉，连续删出降序序列 */
export function heapDeleteFrames(values: number[]): StepFrame<HeapSnap>[] {
  const a: number[] = []
  const sink: StepFrame<HeapSnap>[] = []
  for (const v of values) { a.push(v); siftUp(a, a.length - 1, sink) }
  const frames = [heapFrame(a, `已建最大堆 [${a.join(', ')}]，开始逐个删除堆顶（堆排序的取出阶段）`, { codeLine: 0 })]
  const out: number[] = []
  while (a.length) {
    const top = a[0]
    const last = a.pop()!
    out.push(top)
    if (a.length) {
      a[0] = last
      frames.push(heapFrame(a, `取出最大值 ${top}（已输出 ${out.join(' > ')}），尾元素 ${last} 顶替堆顶`, { active: [0], codeLine: 1 }))
      siftDown(a, 0, frames)
    } else {
      frames.push(heapFrame(a, `取出最后一个 ${top}，输出序列 ${out.join(' > ')} 为降序`, { codeLine: 4 }))
    }
  }
  return frames
}

/** 把堆数组转成 TNode 供树视图渲染（id = 下标） */
export function heapArrayToTree(a: number[]): TNode | null {
  const build = (i: number): TNode | null =>
    i >= a.length ? null : { id: i, value: a[i], left: build(2 * i + 1), right: build(2 * i + 2) }
  return build(0)
}

// ---------- Trie（字典树，可选演示） ----------
export function trieInsertFrames(words: string[]): StepFrame<TrieSnap>[] {
  let id = 0
  const root: TrieNodeSnap = { id: id++, char: '·', end: false, children: [] }
  const frames: StepFrame<TrieSnap>[] = []
  const push = (word: string, description: string, active: number[]) =>
    frames.push({ data: { root: clone(root), word }, description, active })
  push('', 'Trie：每条边是一个字符，公共前缀只存一份，词尾打标记', [])
  for (const w of words) {
    let cur = root
    const path = [cur.id]
    for (const ch of w) {
      let nxt = cur.children.find((c) => c.char === ch)
      if (!nxt) {
        nxt = { id: id++, char: ch, end: false, children: [] }
        cur.children.push(nxt)
        path.push(nxt.id)
        push(w, `插入 "${w}"：新建节点 '${ch}'`, [...path])
      } else {
        path.push(nxt.id)
        push(w, `插入 "${w}"：复用已有前缀节点 '${ch}'（省空间的关键）`, [...path])
      }
      cur = nxt
    }
    cur.end = true
    push(w, `"${w}" 插入完成，词尾节点打标记 ●`, [...path])
  }
  push('', `全部完成：查询任意词/前缀都是 O(词长)，与词库大小无关`, [])
  return frames
}
