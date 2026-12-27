/**
 * 线性结构步骤生成器：纯函数 → StepFrame[]。
 * 五个子专题：动态数组扩容、链表增删反转、栈括号匹配、循环队列、哈希表（链地址/开放寻址+rehash）。
 */
import type { StepFrame } from '../engine/types'

// ============================================================ 动态数组
export interface DynArrayData {
  /** 容量槽位，null = 空槽 */
  slots: (number | null)[]
  size: number
  capacity: number
}

/** 依次尾插 values，满了就容量翻倍并搬移（ArrayList 的核心机制） */
export function dynamicArrayDemo(
  values: number[],
  initCapacity = 4,
): StepFrame<DynArrayData>[] {
  const frames: StepFrame<DynArrayData>[] = []
  let capacity = initCapacity
  let slots: (number | null)[] = Array(capacity).fill(null)
  let size = 0
  let moves = 0
  let grows = 0
  const snap = (description: string, opts: Partial<StepFrame<DynArrayData>> = {}) =>
    frames.push({
      data: { slots: [...slots], size, capacity },
      description,
      counters: { 搬移次数: moves, 扩容次数: grows },
      ...opts,
    })

  snap(`初始容量 ${capacity}，size=0。尾插是 O(1)——除非满了。`, { codeLine: 0 })
  for (const v of values) {
    if (size === capacity) {
      const old = slots
      capacity *= 2
      grows++
      slots = Array(capacity).fill(null)
      snap(`满了！扩容：新容量 ${capacity}（翻倍），开始把旧元素逐个搬过去`, {
        compare: old.map((_, i) => i),
        codeLine: 2,
      })
      for (let i = 0; i < size; i++) {
        slots[i] = old[i]
        moves++
        snap(`搬移 ${old[i]} 到新数组下标 ${i}`, { active: [i], codeLine: 3 })
      }
    }
    slots[size] = v
    snap(`尾插 ${v} 到下标 ${size}，size 变为 ${size + 1}`, { active: [size], codeLine: 1 })
    size++
  }
  snap(
    `完成：size=${size}，capacity=${capacity}。总搬移 ${moves} 次——翻倍扩容使尾插摊还 O(1)。`,
    { done: Array.from({ length: size }, (_, i) => i) },
  )
  return frames
}

export const dynArrayPseudocode = [
  'add(v):',
  '  if size < capacity: a[size++] = v',
  '  else: 新数组容量 ×2',
  '        逐个搬移旧元素，再放入 v',
]

// ============================================================ 链表
export interface LinkedListData {
  /** 当前链表逻辑顺序 */
  nodes: number[]
  /** 反转过程中已摘下、正要头插的节点值 */
  detached?: number
  /** 指针标注：下标 → 指针名（如 curr / prev） */
  pointers?: Record<number, string>
}

/**
 * 链表演示脚本：头插建表 → 尾插 → 中间插入 → 删除 → 原地反转。
 * 反转用「逐个摘下头插到新表头」呈现，等价于 prev/curr/next 三指针法。
 */
export function linkedListDemo(): StepFrame<LinkedListData>[] {
  const frames: StepFrame<LinkedListData>[] = []
  let list: number[] = []
  const snap = (description: string, data: Partial<LinkedListData> = {}, opts: Partial<StepFrame<LinkedListData>> = {}) =>
    frames.push({
      data: { nodes: [...list], ...data },
      description,
      ...opts,
    })

  snap('空链表，head = null。节点由「值 + next 指针」组成，内存里不要求连续。', {}, { codeLine: 0 })
  for (const v of [30, 20, 10]) {
    list = [v, ...list]
    snap(`头插 ${v}：新节点 next 指向旧 head，再让 head 指向它。O(1)`, { pointers: { 0: 'head' } }, { active: [0], codeLine: 1 })
  }
  list = [...list, 40]
  snap('尾插 40：没有 tail 指针时要从 head 走到尾，O(n)；维护 tail 指针可降为 O(1)', { pointers: { 0: 'head', [list.length - 1]: 'tail' } }, { active: [list.length - 1], codeLine: 2 })
  list.splice(2, 0, 25)
  snap('在下标 2 处插入 25：先找到前驱 20，改两条指针即可，不搬移其他元素（数组插入要搬移）', { pointers: { 0: 'head' } }, { active: [2], compare: [1], codeLine: 3 })
  const delIdx = list.indexOf(20)
  list.splice(delIdx, 1)
  snap('删除 20：前驱的 next 跳过它直接指向后继，被删节点等 GC 回收。O(1)（已知前驱时）', { pointers: { 0: 'head' } }, { active: [delIdx], codeLine: 4 })

  snap('开始反转：三指针 prev=null、curr=head，逐个把 curr 的 next 掉头指向 prev', { pointers: { 0: 'curr' } }, { codeLine: 5 })
  const original = [...list]
  let reversed: number[] = []
  let rest = [...original]
  while (rest.length > 0) {
    const curr = rest[0]
    rest = rest.slice(1)
    snap(
      `摘下 curr=${curr}（先用 next 保存后继 ${rest[0] ?? 'null'}，否则链表就断了），把它头插到已反转部分`,
      { nodes: [...reversed, ...rest], detached: curr, pointers: rest.length ? { [reversed.length]: 'next' } : {} },
      { codeLine: 6 },
    )
    reversed = [curr, ...reversed]
    list = [...reversed, ...rest]
    snap(
      `已反转部分：[${reversed.join(' → ')}]，待处理：[${rest.join(' → ') || '空'}]`,
      { pointers: { 0: 'prev', ...(rest.length ? { [reversed.length]: 'curr' } : {}) } },
      { done: reversed.map((_, i) => i), codeLine: 6 },
    )
  }
  list = reversed
  snap(`反转完成：[${list.join(' → ')}]。只改指针，O(n) 时间、O(1) 额外空间。`, { pointers: { 0: 'head' } }, { done: list.map((_, i) => i) })
  return frames
}

export const linkedListPseudocode = [
  '节点 = { value, next }，head 指向首节点',
  '头插: node.next=head; head=node',
  '尾插: 走到尾（或用 tail 指针）再挂上',
  '中间插入: 找前驱，改两条 next',
  '删除: 前驱.next = 前驱.next.next',
  '反转: prev=null, curr=head',
  '  while curr: next=curr.next; curr.next=prev; prev=curr; curr=next',
]

// ============================================================ 栈·括号匹配
export interface BracketData {
  input: string
  /** 当前扫描位置；= input.length 表示扫完 */
  pos: number
  stack: string[]
  /** 结论：undefined 进行中，true 匹配，false 不匹配 */
  ok?: boolean
}

const PAIRS: Record<string, string> = { ')': '(', ']': '[', '}': '{' }

/** 括号匹配：左括号入栈，右括号与栈顶配对弹出 */
export function bracketMatchDemo(input: string): StepFrame<BracketData>[] {
  const frames: StepFrame<BracketData>[] = []
  const stack: string[] = []
  let pushes = 0
  let pops = 0
  const snap = (description: string, pos: number, ok?: boolean, codeLine?: number) =>
    frames.push({
      data: { input, pos, stack: [...stack], ok },
      description,
      counters: { 入栈: pushes, 出栈: pops },
      active: pos < input.length ? [pos] : [],
      codeLine,
    })

  snap(`扫描字符串「${input}」：左括号入栈，右括号必须与栈顶配对。`, 0, undefined, 0)
  for (let i = 0; i < input.length; i++) {
    const ch = input[i]
    if ('([{'.includes(ch)) {
      stack.push(ch)
      pushes++
      snap(`「${ch}」是左括号，入栈。栈：[${stack.join(' ')}]`, i, undefined, 1)
    } else if (ch in PAIRS) {
      if (stack.length === 0) {
        snap(`「${ch}」是右括号，但栈已空——没有左括号与它配对，不匹配！`, i, false, 2)
        return frames
      }
      const top = stack[stack.length - 1]
      if (top !== PAIRS[ch]) {
        snap(`「${ch}」需要「${PAIRS[ch]}」，但栈顶是「${top}」，类型对不上，不匹配！`, i, false, 2)
        return frames
      }
      stack.pop()
      pops++
      snap(`「${ch}」与栈顶「${top}」配对，出栈。栈：[${stack.join(' ') || '空'}]`, i, undefined, 3)
    } else {
      snap(`「${ch}」不是括号，跳过。`, i, undefined, 0)
    }
  }
  if (stack.length === 0) {
    snap('扫描结束且栈为空：所有括号完美配对 ✓', input.length, true, 4)
  } else {
    snap(`扫描结束但栈里还剩 [${stack.join(' ')}]：有左括号没被关闭，不匹配！`, input.length, false, 4)
  }
  return frames
}

export const bracketPseudocode = [
  'for ch in input:',
  '  左括号 → 入栈',
  '  右括号 → 栈空或栈顶类型不符则失败',
  '           否则栈顶出栈',
  '结束时栈为空才算匹配',
]

// ============================================================ 循环队列
export interface CircularQueueData {
  slots: (number | null)[]
  head: number
  tail: number
  size: number
  capacity: number
  /** 本帧操作类型，供页面着色 */
  op?: 'enqueue' | 'dequeue' | 'reject'
}

/** 循环队列演示：入队绕回、出队、满拒绝。用 size 区分满/空（不浪费槽位）。 */
export function circularQueueDemo(capacity = 6): StepFrame<CircularQueueData>[] {
  const frames: StepFrame<CircularQueueData>[] = []
  const slots: (number | null)[] = Array(capacity).fill(null)
  let head = 0
  let tail = 0
  let size = 0
  const snap = (description: string, op?: CircularQueueData['op'], activeIdx?: number, codeLine?: number) =>
    frames.push({
      data: { slots: [...slots], head, tail, size, capacity, op },
      description,
      counters: { 元素个数: size },
      active: activeIdx !== undefined ? [activeIdx] : [],
      codeLine,
    })

  const enqueue = (v: number) => {
    if (size === capacity) {
      snap(`队列已满（size=${capacity}），入队 ${v} 被拒绝。扩容或等出队。`, 'reject', tail, 2)
      return
    }
    slots[tail] = v
    const at = tail
    tail = (tail + 1) % capacity
    size++
    snap(`入队 ${v} 放入下标 ${at}，tail 前进到 ${tail}${at === capacity - 1 ? '（绕回数组开头，这就是「循环」）' : ''}`, 'enqueue', at, 1)
  }
  const dequeue = () => {
    if (size === 0) {
      snap('队列为空，出队无元素可取。', 'reject', head, 4)
      return
    }
    const v = slots[head]
    slots[head] = null
    const at = head
    head = (head + 1) % capacity
    size--
    snap(`出队 ${v}（下标 ${at}），head 前进到 ${head}。不用搬移其他元素，O(1)`, 'dequeue', at, 3)
  }

  snap(`容量 ${capacity} 的循环队列：head 指向队首，tail 指向下一个入队位置，取模绕回。`, undefined, undefined, 0)
  enqueue(10); enqueue(20); enqueue(30); enqueue(40)
  dequeue(); dequeue()
  enqueue(50); enqueue(60); enqueue(70); enqueue(80)
  enqueue(90) // 此时已满，演示拒绝
  dequeue(); dequeue()
  enqueue(90)
  snap(`演示结束：队列中依次是 [${Array.from({ length: size }, (_, k) => slots[(head + k) % capacity]).join(', ')}]。head==tail 时靠 size 区分满与空。`, undefined, undefined, 0)
  return frames
}

export const circularQueuePseudocode = [
  '环形数组，head/tail 取模前进',
  '入队: a[tail]=v; tail=(tail+1)%cap; size++',
  '  size==cap 时拒绝（或扩容）',
  '出队: v=a[head]; head=(head+1)%cap; size--',
  '  size==0 时为空',
]

// ============================================================ 哈希表
export interface HashData {
  kind: 'chain' | 'open'
  capacity: number
  size: number
  /** 链地址法：每个桶是一条链表 */
  buckets?: number[][]
  /** 开放寻址：每个槽位一个值或空 */
  slots?: (number | null)[]
  /** 本帧刚放入/探查的桶或槽位下标 */
  at?: number
  /** 本帧探查路径（开放寻址冲突时） */
  probePath?: number[]
}

/** 演示用哈希函数：取模。真实实现会先把 key 搅匀（扰动函数）再取模。 */
export const hashOf = (key: number, capacity: number) => ((key % capacity) + capacity) % capacity

/** 负载因子阈值：超过就 rehash 扩容（Java HashMap 是 0.75） */
export const LOAD_FACTOR_LIMIT = 0.75

/** 链地址法插入 + rehash：冲突的 key 挂在同一桶的链表上 */
export function hashChainDemo(keys: number[], initCapacity = 8): StepFrame<HashData>[] {
  const frames: StepFrame<HashData>[] = []
  let capacity = initCapacity
  let buckets: number[][] = Array.from({ length: capacity }, () => [])
  let size = 0
  let rehashes = 0
  const snap = (description: string, at?: number, codeLine?: number) =>
    frames.push({
      data: { kind: 'chain', capacity, size, buckets: buckets.map((b) => [...b]), at },
      description,
      counters: { 元素个数: size, rehash次数: rehashes },
      active: at !== undefined ? [at] : [],
      codeLine,
    })

  snap(`链地址法：容量 ${capacity} 个桶，hash(key) = key % ${capacity}。冲突就挂链表。`, undefined, 0)
  const insertRaw = (key: number) => buckets[hashOf(key, capacity)].push(key)
  for (const key of keys) {
    if ((size + 1) / capacity > LOAD_FACTOR_LIMIT) {
      const old = buckets.flat()
      capacity *= 2
      rehashes++
      buckets = Array.from({ length: capacity }, () => [])
      snap(`负载因子将超 ${LOAD_FACTOR_LIMIT}，rehash：容量翻倍到 ${capacity}，全部 ${old.length} 个元素按新容量重新散列`, undefined, 3)
      for (const k of old) insertRaw(k)
      snap(`rehash 完成，链表普遍变短：[${buckets.map((b) => b.length).join(', ')}]（各桶长度）`, undefined, 3)
    }
    const at = hashOf(key, capacity)
    const conflict = buckets[at].length > 0
    insertRaw(key)
    size++
    snap(
      conflict
        ? `插入 ${key}：hash=${at}，桶 ${at} 已有 [${buckets[at].slice(0, -1).join(', ')}]，冲突！挂到链表尾部`
        : `插入 ${key}：hash=${at}，桶 ${at} 为空，直接放入`,
      at,
      conflict ? 2 : 1,
    )
  }
  snap(`完成：${size} 个元素，容量 ${capacity}，负载因子 ${(size / capacity).toFixed(2)}。平均查找接近 O(1)。`, undefined, 0)
  return frames
}

/** 开放寻址（线性探测）插入 + rehash：冲突就往后找下一个空槽 */
export function hashOpenDemo(keys: number[], initCapacity = 8): StepFrame<HashData>[] {
  const frames: StepFrame<HashData>[] = []
  let capacity = initCapacity
  let slots: (number | null)[] = Array(capacity).fill(null)
  let size = 0
  let rehashes = 0
  let probes = 0
  const snap = (description: string, at?: number, probePath?: number[], codeLine?: number) =>
    frames.push({
      data: { kind: 'open', capacity, size, slots: [...slots], at, probePath },
      description,
      counters: { 元素个数: size, 总探查: probes, rehash次数: rehashes },
      active: at !== undefined ? [at] : [],
      compare: probePath ?? [],
      codeLine,
    })

  const insertRaw = (key: number): number[] => {
    const path: number[] = []
    let i = hashOf(key, capacity)
    while (slots[i] !== null) {
      path.push(i)
      i = (i + 1) % capacity
    }
    slots[i] = key
    path.push(i)
    return path
  }

  snap(`开放寻址（线性探测）：容量 ${capacity}，hash(key) = key % ${capacity}。冲突就往后挪一格找空位。`, undefined, undefined, 0)
  for (const key of keys) {
    if ((size + 1) / capacity > LOAD_FACTOR_LIMIT) {
      const old = slots.filter((v): v is number => v !== null)
      capacity *= 2
      rehashes++
      slots = Array(capacity).fill(null)
      snap(`负载因子将超 ${LOAD_FACTOR_LIMIT}，rehash：容量翻倍到 ${capacity}，全部 ${old.length} 个元素重新散列（顺便消除聚集）`, undefined, undefined, 3)
      for (const k of old) insertRaw(k)
      snap('rehash 完成，元素重新分散。', undefined, undefined, 3)
    }
    const home = hashOf(key, capacity)
    const path = insertRaw(key)
    probes += path.length
    size++
    snap(
      path.length === 1
        ? `插入 ${key}：hash=${home}，槽位为空，直接放入`
        : `插入 ${key}：hash=${home}，但 [${path.slice(0, -1).join(', ')}] 都被占了，线性探测到槽位 ${path[path.length - 1]} 放入`,
      path[path.length - 1],
      path.slice(0, -1),
      path.length === 1 ? 1 : 2,
    )
  }
  snap(`完成：${size} 个元素，容量 ${capacity}，负载因子 ${(size / capacity).toFixed(2)}。注意删除不能直接置空（会截断探测链），要用墓碑标记。`, undefined, undefined, 0)
  return frames
}

export const hashChainPseudocode = [
  'hash(key) = key % capacity',
  '桶为空 → 直接放入',
  '桶非空 → 挂到链表（冲突）',
  '负载因子 > 0.75 → 容量×2，全部 rehash',
]
export const hashOpenPseudocode = [
  'hash(key) = key % capacity',
  '槽位为空 → 直接放入',
  '槽位被占 → 线性探测 (i+1)%capacity',
  '负载因子 > 0.75 → 容量×2，全部 rehash',
]
