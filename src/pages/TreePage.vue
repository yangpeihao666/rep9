<script setup lang="ts">
// 专题4：树 —— BST 增删查 / 四遍历 / AVL 旋转 / 堆双视图 / Trie
import { computed, ref } from 'vue'
import Player from '../components/Player.vue'
import type { StepFrame } from '../engine/types'
import {
  avlInsertFrames, bstDeleteFrames, bstInsertFrames, bstSearchFrames,
  heapArrayToTree, heapDeleteFrames, heapInsertFrames, traversalFrames,
  trieInsertFrames, TRAVERSAL_NAMES,
  type HeapSnap, type TNode, type TraversalOrder, type TreeSnap, type TrieNodeSnap, type TrieSnap,
} from '../algorithms/tree'

type Mode = 'insert' | 'search' | 'delete' | 'traversal' | 'avl' | 'heap-insert' | 'heap-delete' | 'trie'
const mode = ref<Mode>('insert')
const valuesText = ref('8,3,10,1,6,14,4,7,13')
const target = ref(6)
const order = ref<TraversalOrder>('in')
const avlPreset = ref('seq')
const AVL_PRESETS: Record<string, { label: string; values: number[] }> = {
  seq: { label: '顺序插入 1..7（BST 会退化成链）', values: [1, 2, 3, 4, 5, 6, 7] },
  ll: { label: 'LL 型：30,20,10', values: [30, 20, 10] },
  rr: { label: 'RR 型：10,20,30', values: [10, 20, 30] },
  lr: { label: 'LR 型：30,10,20', values: [30, 10, 20] },
  rl: { label: 'RL 型：10,30,20', values: [10, 30, 20] },
  mixed: { label: '混合：50,30,70,20,40,60,80,10,25', values: [50, 30, 70, 20, 40, 60, 80, 10, 25] },
}
const trieWords = ref('cat,car,card,dog,do')

const values = computed(() =>
  valuesText.value.split(/[,\s，]+/).map(Number).filter((v) => Number.isFinite(v)).slice(0, 15),
)

const PSEUDO: Record<Mode, string[]> = {
  insert: ['root = 空', '第一个值作根', '与当前节点比较：小→左，大→右', '走到空位就挂上新节点', '中序遍历必然升序'],
  search: ['cur = root', 'cur.value == target → 找到', 'target 更小去左、更大去右', 'cur 为空 → 不存在'],
  delete: ['先定位目标节点', '沿比较路径向下找', '叶子摘掉 / 单孩子顶替 / 双孩子用后继替换', '后继 = 右子树最小值，抄值后删后继', '删除后中序仍有序'],
  traversal: ['前序：根→左→右', '中序：左→根→右（BST 得升序）', '后序：左→右→根', '层序：队列 BFS 逐层'],
  avl: ['按 BST 规则插入', '回溯更新高度、算平衡因子', 'LL：右旋', 'RR：左旋', 'LR：先左旋孩子再右旋', 'RL：先右旋孩子再左旋', '树高锁在 O(log n)'],
  'heap-insert': ['堆 = 数组存的完全二叉树', '新元素放数组尾部', '与父节点比较（上浮）', '比父大就交换，继续上浮', '堆顶即最大值'],
  'heap-delete': ['堆顶是最大值', '尾元素顶替堆顶', '与较大的孩子比较（下沉）', '比孩子小就交换，继续下沉', '逐个取出得降序（堆排序）'],
  trie: ['根节点为空字符', '逐字符沿边走', '没有边就新建节点', '词尾打标记', '查询 O(词长)'],
}
const TITLES: Record<Mode, string> = {
  insert: 'BST 插入', search: 'BST 查找', delete: 'BST 删除', traversal: '四种遍历',
  avl: 'AVL 平衡二叉树', 'heap-insert': '最大堆插入（上浮）', 'heap-delete': '最大堆删除堆顶（下沉）', trie: 'Trie 字典树',
}

const frames = computed<StepFrame<unknown>[]>(() => {
  const v = values.value.length ? values.value : [8, 3, 10]
  switch (mode.value) {
    case 'insert': return bstInsertFrames(v)
    case 'search': return bstSearchFrames(v, target.value)
    case 'delete': return bstDeleteFrames(v, target.value)
    case 'traversal': return traversalFrames(v, order.value)
    case 'avl': return avlInsertFrames(AVL_PRESETS[avlPreset.value].values)
    case 'heap-insert': return heapInsertFrames(v.slice(0, 12))
    case 'heap-delete': return heapDeleteFrames(v.slice(0, 12))
    case 'trie': return trieInsertFrames(trieWords.value.split(/[,\s，]+/).filter(Boolean).slice(0, 8).map((w) => w.slice(0, 8)))
  }
})

// ---- SVG 树布局：中序定 x、深度定 y ----
interface Placed { node: TNode; x: number; y: number }
function layout(root: TNode | null): { nodes: Placed[]; edges: { x1: number; y1: number; x2: number; y2: number }[]; w: number; h: number } {
  const nodes: Placed[] = []
  const pos = new Map<number, Placed>()
  let counter = 0
  let maxDepth = 0
  const walk = (n: TNode | null, depth: number) => {
    if (!n) return
    walk(n.left, depth + 1)
    const p = { node: n, x: 44 + counter++ * 58, y: 40 + depth * 66 }
    nodes.push(p); pos.set(n.id, p)
    maxDepth = Math.max(maxDepth, depth)
    walk(n.right, depth + 1)
  }
  walk(root, 0)
  const edges: { x1: number; y1: number; x2: number; y2: number }[] = []
  for (const p of nodes) {
    for (const child of [p.node.left, p.node.right]) {
      if (child) { const c = pos.get(child.id)!; edges.push({ x1: p.x, y1: p.y, x2: c.x, y2: c.y }) }
    }
  }
  return { nodes, edges, w: Math.max(560, 88 + counter * 58), h: 90 + maxDepth * 66 }
}

function trieLayout(root: TrieNodeSnap) {
  const nodes: { node: TrieNodeSnap; x: number; y: number }[] = []
  const pos = new Map<number, { x: number; y: number }>()
  let counter = 0
  let maxDepth = 0
  const walk = (n: TrieNodeSnap, depth: number): number => {
    maxDepth = Math.max(maxDepth, depth)
    let x: number
    if (!n.children.length) x = 44 + counter++ * 52
    else {
      const xs = n.children.map((c) => walk(c, depth + 1))
      x = (xs[0] + xs[xs.length - 1]) / 2
    }
    const p = { node: n, x, y: 40 + depth * 62 }
    nodes.push(p); pos.set(n.id, p)
    return x
  }
  walk(root, 0)
  const edges: { x1: number; y1: number; x2: number; y2: number }[] = []
  const collect = (n: TrieNodeSnap) => {
    const p = pos.get(n.id)!
    for (const c of n.children) { const cp = pos.get(c.id)!; edges.push({ x1: p.x, y1: p.y, x2: cp.x, y2: cp.y }); collect(c) }
  }
  collect(root)
  return { nodes, edges, w: Math.max(560, 88 + counter * 52), h: 90 + maxDepth * 62 }
}

const asTree = (f: StepFrame<unknown>) => f.data as TreeSnap
const asHeap = (f: StepFrame<unknown>) => f.data as HeapSnap
const asTrie = (f: StepFrame<unknown>) => f.data as TrieSnap
const fill = (f: StepFrame<unknown>, id: number) =>
  f.active?.includes(id) ? 'var(--active)' : f.compare?.includes(id) ? 'var(--compare)' : f.done?.includes(id) ? 'var(--done)' : 'var(--panel-2)'
</script>

<template>
  <div>
    <p class="page-sub">二叉搜索树靠「左小右大」把查找压到树高；AVL 用旋转把树高锁在 log n；堆用数组存完全二叉树。</p>

    <div class="tabs">
      <button v-for="(t, m) in TITLES" :key="m" class="btn" :class="{ active: mode === m }" @click="mode = m as Mode">{{ t }}</button>
    </div>

    <div class="toolbar">
      <label v-if="mode !== 'avl' && mode !== 'trie'">插入序列
        <input v-model="valuesText" type="text" size="26" />
      </label>
      <label v-if="mode === 'search' || mode === 'delete'">目标值
        <input v-model.number="target" type="number" style="width: 70px" />
      </label>
      <label v-if="mode === 'traversal'">遍历方式
        <select v-model="order">
          <option v-for="(name, o) in TRAVERSAL_NAMES" :key="o" :value="o">{{ name }}</option>
        </select>
      </label>
      <label v-if="mode === 'avl'">演示序列
        <select v-model="avlPreset">
          <option v-for="(p, k) in AVL_PRESETS" :key="k" :value="k">{{ p.label }}</option>
        </select>
      </label>
      <label v-if="mode === 'trie'">单词（逗号分隔）
        <input v-model="trieWords" type="text" size="26" />
      </label>
      <span class="hint">橙=当前操作，紫=比较中，绿=已完成</span>
    </div>

    <Player :frames="frames" :title="TITLES[mode]" :pseudocode="PSEUDO[mode]">
      <template #default="{ frame }">
        <!-- 堆：数组 + 树双视图 -->
        <div v-if="mode === 'heap-insert' || mode === 'heap-delete'">
          <div class="array-row">
            <div v-for="(v, i) in asHeap(frame).array" :key="i" class="cell"
              :style="{ background: fill(frame, i), color: fill(frame, i) === 'var(--panel-2)' ? 'var(--text)' : '#111' }">
              <span>{{ v }}</span><small>[{{ i }}]</small>
            </div>
            <span v-if="!asHeap(frame).array.length" class="hint">（空堆）</span>
          </div>
          <svg :viewBox="`0 0 ${layout(heapArrayToTree(asHeap(frame).array)).w} ${layout(heapArrayToTree(asHeap(frame).array)).h}`" class="tree-svg">
            <line v-for="(e, i) in layout(heapArrayToTree(asHeap(frame).array)).edges" :key="i" v-bind="e" class="edge" />
            <g v-for="p in layout(heapArrayToTree(asHeap(frame).array)).nodes" :key="p.node.id">
              <circle :cx="p.x" :cy="p.y" r="21" :fill="fill(frame, p.node.id)" class="node-circle" />
              <text :x="p.x" :y="p.y + 5" class="node-text">{{ p.node.value }}</text>
            </g>
          </svg>
        </div>
        <!-- Trie -->
        <div v-else-if="mode === 'trie'">
          <svg :viewBox="`0 0 ${trieLayout(asTrie(frame).root).w} ${trieLayout(asTrie(frame).root).h}`" class="tree-svg">
            <line v-for="(e, i) in trieLayout(asTrie(frame).root).edges" :key="i" v-bind="e" class="edge" />
            <g v-for="p in trieLayout(asTrie(frame).root).nodes" :key="p.node.id">
              <circle :cx="p.x" :cy="p.y" r="19" :fill="fill(frame, p.node.id)" class="node-circle" />
              <text :x="p.x" :y="p.y + 5" class="node-text">{{ p.node.char }}{{ p.node.end ? '●' : '' }}</text>
            </g>
          </svg>
        </div>
        <!-- 普通二叉树 -->
        <div v-else>
          <svg :viewBox="`0 0 ${layout(asTree(frame).root).w} ${layout(asTree(frame).root).h}`" class="tree-svg">
            <line v-for="(e, i) in layout(asTree(frame).root).edges" :key="i" v-bind="e" class="edge" />
            <g v-for="p in layout(asTree(frame).root).nodes" :key="p.node.id">
              <circle :cx="p.x" :cy="p.y" r="21" :fill="fill(frame, p.node.id)" class="node-circle" />
              <text :x="p.x" :y="p.y + 5" class="node-text">{{ p.node.label ?? p.node.value }}</text>
              <text v-if="mode === 'avl' && p.node.height" :x="p.x + 24" :y="p.y - 12" class="height-text">h={{ p.node.height }}</text>
            </g>
          </svg>
          <p v-if="asTree(frame).visited.length" class="seq">访问序列：{{ asTree(frame).visited.join(' → ') }}</p>
        </div>
      </template>
    </Player>

    <h2>复杂度</h2>
    <table class="complexity complexity-table">
      <thead><tr><th>结构 / 操作</th><th>平均</th><th>最坏</th><th>空间</th><th>说明</th></tr></thead>
      <tbody>
        <tr><td>BST 查/插/删</td><td>O(log n)</td><td>O(n)（退化成链）</td><td>O(n)</td><td>顺序插入即退化，所以要平衡树</td></tr>
        <tr><td>AVL 查/插/删</td><td>O(log n)</td><td>O(log n)</td><td>O(n)</td><td>旋转维护高度差 ≤1；红黑树是工程折中</td></tr>
        <tr><td>四种遍历</td><td colspan="2">O(n)</td><td>O(h) 递归栈 / 层序 O(n)</td><td>中序得升序；后序适合删树/求值</td></tr>
        <tr><td>堆 插入 / 删堆顶</td><td colspan="2">O(log n)</td><td>O(1) 额外</td><td>取最值 O(1)；建堆可 O(n)（自底下沉）</td></tr>
        <tr><td>Trie 查词/前缀</td><td colspan="2">O(词长)</td><td>O(总字符数)</td><td>与词库大小无关，适合自动补全</td></tr>
      </tbody>
    </table>

    <h2>要点</h2>
    <ul class="points">
      <li>BST 的全部操作都是「沿一条路径走」，代价 = 树高；平衡的本质是保证树高 O(log n)。</li>
      <li>删除双孩子节点：用中序后继（右子树最小）或前驱替换，二选一保持有序性。</li>
      <li>AVL 四旋转只需记住判型：失衡节点平衡因子符号 + 插入位置在孩子的哪侧（LL/RR 单旋，LR/RL 双旋）。</li>
      <li>堆不保证整体有序，只保证父 ≥ 子；数组下标算父子关系是面试默写点。</li>
      <li>Java 的 <code>TreeMap</code> 是红黑树，<code>PriorityQueue</code> 是二叉堆——与本页结构一一对应。</li>
    </ul>

    <h2>面试题</h2>
    <details class="card qa"><summary>验证一棵树是不是 BST，为什么不能只比父子？</summary>
      <p>只比父子会漏掉祖先约束（如根 10、右孩子 15、15 的左孩子 6）。正确做法：中序遍历看是否严格递增，或递归时传递 (min, max) 区间。</p></details>
    <details class="card qa"><summary>AVL 和红黑树怎么选？</summary>
      <p>AVL 更严格平衡、查找更快但插入旋转多；红黑树插入删除调整少，工程中更常用（TreeMap、Linux 内核）。读多写少选 AVL，通用选红黑。</p></details>
    <details class="card qa"><summary>Top-K 问题为什么用堆？用大顶堆还是小顶堆？</summary>
      <p>求最大的 K 个用大小为 K 的小顶堆：堆顶是当前 K 个里最小的，新元素比堆顶大才替换，复杂度 O(n log K)，且能处理数据流。</p></details>
    <details class="card qa"><summary>如何由前序+中序重建二叉树？</summary>
      <p>前序第一个是根，在中序里定位根可切分左右子树，递归处理；用哈希表存中序下标可做到 O(n)。前序+后序无法唯一确定（无中序分界）。</p></details>
  </div>
</template>

<style scoped>
.tree-svg { width: 100%; max-height: 420px; }
.edge { stroke: var(--border); stroke-width: 2; }
.node-circle { stroke: var(--border); stroke-width: 1.5; }
.node-text { text-anchor: middle; font-size: 15px; font-weight: 600; fill: var(--text); }
.height-text { font-size: 11px; fill: var(--muted); }
.seq { color: var(--accent); font-weight: 600; }
.array-row { display: flex; flex-wrap: wrap; gap: 6px; margin-bottom: 8px; }
.cell { min-width: 52px; padding: 6px 4px; border: 1px solid var(--border); border-radius: 8px; text-align: center; display: flex; flex-direction: column; font-weight: 700; }
.cell small { font-weight: 400; opacity: 0.75; }
.card { background: var(--panel); border: 1px solid var(--border); border-radius: 10px; padding: 10px 16px; margin-bottom: 8px; }
.qa summary { cursor: pointer; font-weight: 600; }
</style>
