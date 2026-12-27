// L3 专题14：线段树与树状数组 —— 建树/区间查询/单点更新路径、lowbit 跳跃（纯函数生成器）
import type { StepFrame } from '../engine/types'

/** 线段树快照：tree 用堆式下标（根=1，孩子 2i / 2i+1），null 表示未建/无此节点 */
export interface SegSnap {
  a: number[]
  tree: (number | null)[]
  /** 当前访问的节点下标序列（路径高亮） */
  path: number[]
  /** 完全落在查询区间内、直接取值的节点 */
  taken: number[]
  /** 查询/更新区间（原数组下标），无则 null */
  range: [number, number] | null
  info: string
}

const snapSeg = (s: SegSnap): SegSnap => JSON.parse(JSON.stringify(s)) as SegSnap

/** 线段树（纯计算版，供测试）：区间和查询 + 单点更新 */
export class SegTree {
  tree: number[]
  n: number
  constructor(a: number[]) {
    this.n = a.length
    this.tree = Array(4 * Math.max(1, this.n)).fill(0)
    if (this.n) this.build(1, 0, this.n - 1, a)
  }
  private build(node: number, l: number, r: number, a: number[]) {
    if (l === r) {
      this.tree[node] = a[l]
      return
    }
    const mid = (l + r) >> 1
    this.build(node * 2, l, mid, a)
    this.build(node * 2 + 1, mid + 1, r, a)
    this.tree[node] = this.tree[node * 2] + this.tree[node * 2 + 1]
  }
  query(ql: number, qr: number): number {
    return this.queryRec(1, 0, this.n - 1, ql, qr)
  }
  private queryRec(node: number, l: number, r: number, ql: number, qr: number): number {
    if (ql <= l && r <= qr) return this.tree[node]
    const mid = (l + r) >> 1
    let sum = 0
    if (ql <= mid) sum += this.queryRec(node * 2, l, mid, ql, qr)
    if (qr > mid) sum += this.queryRec(node * 2 + 1, mid + 1, r, ql, qr)
    return sum
  }
  update(idx: number, val: number) {
    this.updateRec(1, 0, this.n - 1, idx, val)
  }
  private updateRec(node: number, l: number, r: number, idx: number, val: number) {
    if (l === r) {
      this.tree[node] = val
      return
    }
    const mid = (l + r) >> 1
    if (idx <= mid) this.updateRec(node * 2, l, mid, idx, val)
    else this.updateRec(node * 2 + 1, mid + 1, r, idx, val)
    this.tree[node] = this.tree[node * 2] + this.tree[node * 2 + 1]
  }
}

/** 建树演示：后序填节点，父节点 = 左右孩子之和 */
export function segBuildFrames(a: number[]): StepFrame<SegSnap>[] {
  const frames: StepFrame<SegSnap>[] = []
  const tree: (number | null)[] = Array(4 * Math.max(1, a.length)).fill(null)
  const push = (d: string, codeLine: number, path: number[] = []) =>
    frames.push({
      data: snapSeg({
        a,
        tree: [...tree],
        path,
        taken: [],
        range: null,
        info: '节点下标按堆式编号：根=1，左孩子 2i，右孩子 2i+1；节点值 = 所辖区间之和',
      }),
      description: d,
      codeLine,
      active: path,
    })
  push(`对数组 [${a.join(', ')}] 建线段树：每个节点管一段区间，叶子是单个元素`, 0)
  const build = (node: number, l: number, r: number) => {
    if (l === r) {
      tree[node] = a[l]
      push(`叶子节点 ${node} 管区间 [${l}, ${r}]，值 = a[${l}] = ${a[l]}`, 1, [node])
      return
    }
    const mid = (l + r) >> 1
    build(node * 2, l, mid)
    build(node * 2 + 1, mid + 1, r)
    tree[node] = tree[node * 2]! + tree[node * 2 + 1]!
    push(
      `节点 ${node} 管 [${l}, ${r}] = 左孩子 ${tree[node * 2]} + 右孩子 ${tree[node * 2 + 1]} = ${tree[node]}（后序汇总）`,
      2,
      [node, node * 2, node * 2 + 1],
    )
  }
  if (a.length) build(1, 0, a.length - 1)
  push(`建树完成：根节点值 ${tree[1]} = 全数组之和。建树 O(n)，空间 O(4n)`, 3, [1])
  return frames
}

/** 区间查询演示：完全覆盖的节点直接取值，部分重叠才下钻 */
export function segQueryFrames(
  a: number[],
  ql: number,
  qr: number,
): StepFrame<SegSnap>[] {
  const frames: StepFrame<SegSnap>[] = []
  const seg = new SegTree(a)
  const taken: number[] = []
  let sum = 0
  const push = (d: string, codeLine: number, path: number[] = []) =>
    frames.push({
      data: snapSeg({
        a,
        tree: seg.tree.map((v, i) => (i === 0 ? null : v)),
        path,
        taken: [...taken],
        range: [ql, qr],
        info: `查询 [${ql}, ${qr}]，已累加 ${sum}`,
      }),
      description: d,
      codeLine,
      active: path,
      done: [...taken],
      counters: { 已累加: sum },
    })
  push(`查询区间 [${ql}, ${qr}] 的和：从根出发，节点区间被完全覆盖就直接取值、不再下钻`, 0, [1])
  const query = (node: number, l: number, r: number) => {
    if (ql <= l && r <= qr) {
      taken.push(node)
      sum += seg.tree[node]
      push(
        `节点 ${node} 的区间 [${l}, ${r}] 完全落在查询内 → 直接取 ${seg.tree[node]}，累加为 ${sum}（整段子树不用再看）`,
        1,
        [node],
      )
      return
    }
    const mid = (l + r) >> 1
    push(
      `节点 ${node} 的区间 [${l}, ${r}] 与查询部分重叠 → 下钻到孩子（中点 ${mid}）`,
      2,
      [node],
    )
    if (ql <= mid) query(node * 2, l, mid)
    if (qr > mid) query(node * 2 + 1, mid + 1, r)
  }
  if (a.length) query(1, 0, a.length - 1)
  push(
    `查询完成：[${ql}, ${qr}] 之和 = ${sum}，只访问了 O(log n) 个节点（绿=直接取值的节点，至多 2·log n 个）`,
    3,
    [],
  )
  return frames
}

/** 单点更新演示：改叶子，沿路径回溯重算祖先 */
export function segUpdateFrames(
  a: number[],
  idx: number,
  val: number,
): StepFrame<SegSnap>[] {
  const frames: StepFrame<SegSnap>[] = []
  const seg = new SegTree(a)
  const newA = [...a]
  const push = (d: string, codeLine: number, path: number[] = []) =>
    frames.push({
      data: snapSeg({
        a: [...newA],
        tree: seg.tree.map((v, i) => (i === 0 ? null : v)),
        path,
        taken: [],
        range: [idx, idx],
        info: `把 a[${idx}] 从 ${a[idx]} 改为 ${val}，只重算叶子到根这一条路径`,
      }),
      description: d,
      codeLine,
      active: path,
    })
  push(`单点更新：a[${idx}] ${a[idx]} → ${val}。先沿区间二分定位到叶子`, 0, [1])
  const path: number[] = []
  const update = (node: number, l: number, r: number) => {
    path.push(node)
    if (l === r) {
      seg.tree[node] = val
      newA[idx] = val
      push(`到达叶子节点 ${node}（区间 [${l}, ${r}]），值改为 ${val}`, 1, [...path])
      return
    }
    const mid = (l + r) >> 1
    if (idx <= mid) update(node * 2, l, mid)
    else update(node * 2 + 1, mid + 1, r)
    seg.tree[node] = seg.tree[node * 2] + seg.tree[node * 2 + 1]
    push(
      `回溯到节点 ${node}（区间 [${l}, ${r}]）：重算 = 左 ${seg.tree[node * 2]} + 右 ${seg.tree[node * 2 + 1]} = ${seg.tree[node]}`,
      2,
      [node],
    )
    path.pop()
  }
  if (a.length) update(1, 0, a.length - 1)
  push(`更新完成：只动了 O(log n) 个节点，根值变为 ${seg.tree[1]}。这就是线段树胜过前缀和的地方——改得起`, 3, [1])
  return frames
}

// ---------------------------------------------------------------- 树状数组（Fenwick）
export interface BitSnap {
  a: number[]
  /** bit 数组 1 下标，bit[0] 不用（null） */
  bit: (number | null)[]
  /** 本帧跳跃访问的 bit 下标序列 */
  jumps: number[]
  info: string
}

const snapBit = (s: BitSnap): BitSnap => JSON.parse(JSON.stringify(s)) as BitSnap

/** lowbit：x 二进制最低位的 1 所代表的值 */
export function lowbit(x: number): number {
  return x & -x
}

/** 树状数组（纯计算版，供测试）：单点加 + 前缀和查询 */
export class BIT {
  bit: number[]
  n: number
  constructor(n: number) {
    this.n = n
    this.bit = Array(n + 1).fill(0)
  }
  /** a[idx] += delta（idx 为 0 下标） */
  add(idx: number, delta: number) {
    for (let i = idx + 1; i <= this.n; i += lowbit(i)) this.bit[i] += delta
  }
  /** 前缀和 a[0..idx] */
  prefixSum(idx: number): number {
    let sum = 0
    for (let i = idx + 1; i > 0; i -= lowbit(i)) sum += this.bit[i]
    return sum
  }
  rangeSum(l: number, r: number): number {
    return this.prefixSum(r) - (l ? this.prefixSum(l - 1) : 0)
  }
}

/** 树状数组演示：逐个 add 建树，再做前缀查询与一次单点加，展示 lowbit 跳跃 */
export function bitFrames(
  a: number[],
  queryIdx: number,
  addIdx: number,
  addDelta: number,
): StepFrame<BitSnap>[] {
  const frames: StepFrame<BitSnap>[] = []
  const bit = new BIT(a.length)
  const curA = [...a]
  const push = (d: string, codeLine: number, jumps: number[] = [], sum?: number) =>
    frames.push({
      data: snapBit({
        a: [...curA],
        bit: bit.bit.map((v, i) => (i === 0 ? null : v)),
        jumps,
        info: 'bit[i] 管辖 (i-lowbit(i), i] 这一段（1 下标）；add 向上跳、查询向下跳',
      }),
      description: d,
      codeLine,
      active: jumps,
      counters: sum !== undefined ? { 前缀和: sum } : undefined,
    })
  push(`树状数组：bit[i] 存一段长度为 lowbit(i) 的区间和。逐个 add 把 [${a.join(', ')}] 建进去`, 0)
  a.forEach((v, idx) => {
    const jumps: number[] = []
    for (let i = idx + 1; i <= a.length; i += lowbit(i)) jumps.push(i)
    bit.add(idx, v)
    push(
      `add(${idx}, ${v})：i 从 ${idx + 1} 起每次 i += lowbit(i)，跳过 bit 下标 [${jumps.join(' → ')}] 并累加`,
      1,
      jumps,
    )
  })
  const doQuery = (idx: number, label: string) => {
    const jumps: number[] = []
    let sum = 0
    for (let i = idx + 1; i > 0; i -= lowbit(i)) {
      jumps.push(i)
      sum += bit.bit[i]
    }
    push(
      `${label}：前缀和 a[0..${idx}]，i 从 ${idx + 1} 起每次 i -= lowbit(i)，跳过 [${jumps.join(' → ')}]，bit 值相加 = ${sum}`,
      2,
      jumps,
      sum,
    )
    return sum
  }
  doQuery(queryIdx, '查询')
  const jumps: number[] = []
  for (let i = addIdx + 1; i <= a.length; i += lowbit(i)) jumps.push(i)
  bit.add(addIdx, addDelta)
  curA[addIdx] += addDelta
  push(
    `单点加：a[${addIdx}] += ${addDelta}，向上跳 [${jumps.join(' → ')}] 更新所有管辖它的 bit 格子，O(log n)`,
    1,
    jumps,
  )
  doQuery(queryIdx, '更新后复查')
  push('树状数组代码只有几行、常数小；但只支持前缀可减的运算（求和），区间最值/区间修改要上线段树', 3)
  return frames
}
