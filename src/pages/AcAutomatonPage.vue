<script setup lang="ts">
// L3 专题15：AC 自动机 —— Trie + fail 指针构建、多模式匹配扫描高亮
import { computed, ref } from 'vue'
import Player from '../components/Player.vue'
import ArrayCells, { type Cell } from '../components/ArrayCells.vue'
import type { StepFrame } from '../engine/types'
import { acFrames, nodeString, type AcNode, type AcSnap } from '../algorithms/acAutomaton'

const patternsText = ref('he,she,his,hers')
const text = ref('ushers')
const PSEUDO = [
  '模式串插入 Trie，词尾打标记',
  'BFS 逐层建 fail：根的孩子 fail→根',
  'fail = 沿父 fail 链找同字符边',
  '扫描：有边走边，无边沿 fail 跳',
  '沿 fail 链收集全部命中',
  'O(文本长 + 命中数)',
]

const patterns = computed(() =>
  patternsText.value.split(/[,，\s]+/).filter(Boolean).slice(0, 6).map((p) => p.slice(0, 8)),
)
const frames = computed<StepFrame<unknown>[]>(() =>
  acFrames(patterns.value.length ? patterns.value : ['he'], text.value.slice(0, 16) || 'a'),
)
const asSnap = (f: StepFrame<unknown>) => f.data as AcSnap

// Trie 布局：叶子定 x、父节点取孩子中点；fail 用虚线弧线表示
function layout(nodes: AcNode[]) {
  const placed = new Map<number, { x: number; y: number }>()
  let counter = 0
  let maxDepth = 0
  const walk = (id: number): number => {
    const node = nodes[id]
    maxDepth = Math.max(maxDepth, node.depth)
    const childIds = Object.values(node.children)
    let x: number
    if (!childIds.length) x = 44 + counter++ * 66
    else {
      const xs = childIds.map(walk)
      x = (xs[0] + xs[xs.length - 1]) / 2
    }
    placed.set(id, { x, y: 40 + node.depth * 64 })
    return x
  }
  walk(0)
  const treeEdges = nodes
    .filter((nd) => nd.parent >= 0)
    .map((nd) => ({
      x1: placed.get(nd.parent)!.x, y1: placed.get(nd.parent)!.y,
      x2: placed.get(nd.id)!.x, y2: placed.get(nd.id)!.y, char: nd.char,
    }))
  const failEdges = nodes
    .filter((nd) => nd.id > 0 && nd.fail >= 0)
    .map((nd) => ({
      x1: placed.get(nd.id)!.x, y1: placed.get(nd.id)!.y,
      x2: placed.get(nd.fail)!.x, y2: placed.get(nd.fail)!.y, id: nd.id,
    }))
  return {
    nodes: nodes.map((nd) => ({ ...nd, ...placed.get(nd.id)! })),
    treeEdges,
    failEdges,
    w: Math.max(600, 88 + counter * 66),
    h: 92 + maxDepth * 64,
  }
}
function fill(f: StepFrame<unknown>, id: number): string {
  const s = asSnap(f)
  if (id === s.current) return 'var(--active)'
  if (f.active?.includes(id)) return 'var(--compare)'
  return 'var(--panel-2)'
}
function textCells(f: StepFrame<unknown>): Cell[] {
  const s = asSnap(f)
  const hitEnds = new Set(s.hits.map((h) => h.pos))
  return s.text.split('').map((ch, i) => ({
    label: ch,
    sub: String(i),
    state: (i === s.scanIndex ? 'active' : hitEnds.has(i) ? 'done' : i < s.scanIndex ? 'window' : '') as Cell['state'],
    pointer: hitEnds.has(i) ? '命中尾' : '',
  }))
}
</script>

<template>
  <div>
    <p class="page-sub">L3 深入 · AC 自动机：KMP 的失配回退推广到 Trie 上，一次扫描找全部模式串。实线=Trie 边（标字符），虚线=fail 指针，橙=当前节点，紫=本步相关节点，节点下小字=对应串。</p>

    <div class="toolbar">
      <label>模式串（逗号分隔，≤6 个）<input v-model="patternsText" type="text" size="24" /></label>
      <label>文本（≤16）<input v-model="text" type="text" maxlength="16" size="16" /></label>
      <span class="hint">经典例：he/she/his/hers 扫 ushers，she 命中时经 fail 链同时命中 he</span>
    </div>

    <Player :frames="frames" title="AC 自动机：构建 fail + 多模式扫描" :pseudocode="PSEUDO">
      <template #default="{ frame }">
        <svg :viewBox="`0 0 ${layout(asSnap(frame).nodes).w} ${layout(asSnap(frame).nodes).h}`" class="ac">
          <defs>
            <marker id="ac-arrow" markerWidth="7" markerHeight="7" refX="6" refY="2.5" orient="auto">
              <path d="M0,0 L6,2.5 L0,5 Z" fill="var(--compare)" />
            </marker>
          </defs>
          <line v-for="(e, i) in layout(asSnap(frame).nodes).treeEdges" :key="'t' + i"
            :x1="e.x1" :y1="e.y1" :x2="e.x2" :y2="e.y2" stroke="var(--muted)" stroke-width="1.4" />
          <text v-for="(e, i) in layout(asSnap(frame).nodes).treeEdges" :key="'c' + i"
            :x="(e.x1 + e.x2) / 2 + 6" :y="(e.y1 + e.y2) / 2" class="edge-char">{{ e.char }}</text>
          <path v-for="e in layout(asSnap(frame).nodes).failEdges" :key="'f' + e.id"
            :d="`M ${e.x1} ${e.y1} Q ${(e.x1 + e.x2) / 2} ${Math.min(e.y1, e.y2) - 34} ${e.x2} ${e.y2}`"
            fill="none" stroke="var(--compare)" stroke-width="1.2" stroke-dasharray="4 3" marker-end="url(#ac-arrow)" opacity="0.75" />
          <g v-for="nd in layout(asSnap(frame).nodes).nodes" :key="nd.id">
            <circle :cx="nd.x" :cy="nd.y" r="17" :fill="fill(frame, nd.id)"
              :stroke="nd.outputs.length ? 'var(--done)' : 'var(--border)'" :stroke-width="nd.outputs.length ? 3 : 1.5" />
            <text :x="nd.x" :y="nd.y + 5" text-anchor="middle" class="node-text">{{ nd.id }}</text>
            <text :x="nd.x" :y="nd.y + 30" text-anchor="middle" class="node-str">{{ nodeString(asSnap(frame).nodes, nd.id) || '根' }}</text>
          </g>
        </svg>
        <ArrayCells v-if="asSnap(frame).phase === 'scan'" :cells="textCells(frame)" row-label="文本" />
        <p class="info">{{ asSnap(frame).info }}（绿圈=模式串结尾节点）</p>
      </template>
    </Player>

    <h2>复杂度</h2>
    <table class="complexity">
      <thead><tr><th>环节</th><th>复杂度</th><th>说明</th></tr></thead>
      <tbody>
        <tr><td>插入建 Trie</td><td>O(模式串总长)</td><td>公共前缀共享节点</td></tr>
        <tr><td>BFS 建 fail</td><td>O(节点数 × 字母表)</td><td>朴素沿链查找；优化版补全转移表 O(节点数)</td></tr>
        <tr><td>扫描文本</td><td>O(文本长 + 命中数)</td><td>文本指针不回退；命中沿 fail 链收集</td></tr>
        <tr><td>逐个 KMP 对照</td><td>O(模式串数 × 文本长)</td><td>关键词上千时不可接受</td></tr>
      </tbody>
    </table>

    <h2>要点</h2>
    <ul class="points">
      <li>fail 指针就是 KMP 的 next 推广到树：当前串失配时跳到最长真后缀对应的节点，已匹配信息不浪费。</li>
      <li>建 fail 必须 BFS：子节点的 fail 依赖父节点的 fail，逐层保证用到的 fail 已算好。</li>
      <li>命中收集要沿 fail 链走：she 命中时其后缀 he 也命中，漏走链是最常见的 bug；优化是预存 output link。</li>
      <li>应用：敏感词过滤、病毒特征码、日志多关键词告警——模式串集合固定、文本流式到达的场景。</li>
    </ul>

    <h2>面试题</h2>
    <details class="qa"><summary>AC 自动机与 KMP 的关系？</summary>
      <div>KMP 是单模式串的失配回退（next 数组）；AC 自动机把多个模式串建 Trie，fail 指针是 next 在树上的推广，扫描时沿 fail 跳转收集命中。</div></details>
    <details class="qa"><summary>为什么建 fail 要 BFS 而不是 DFS？</summary>
      <div>节点 v 的 fail 由父节点 u 的 fail 链推导，要求 u 的 fail 已确定。BFS 按深度逐层，父层先于子层完成；DFS 可能用到未算好的 fail。</div></details>
    <details class="qa"><summary>敏感词过滤系统怎么设计？</summary>
      <div>词库建 AC 自动机常驻内存，请求文本一次扫描 O(n+命中)；词库更新时重建并原子切换引用。注意变体绕过（谐音/插入符号）是产品层问题，算法层只保证精确匹配。</div></details>
    <details class="qa"><summary>扫描时沿 fail 跳转会不会退化？</summary>
      <div>均摊 O(n)：每次跳转深度严格减小，每读一字符深度至多 +1，总跳转次数 O(n)。补全转移表（自动机化）可做到严格 O(1) 每字符。</div></details>
  </div>
</template>

<style scoped>
.ac { width: 100%; max-height: 380px; }
.node-text { fill: var(--text); font-size: 13px; font-weight: 700; font-family: ui-monospace, Menlo, monospace; }
.node-str { fill: var(--muted); font-size: 10px; font-family: ui-monospace, Menlo, monospace; }
.edge-char { fill: var(--accent); font-size: 13px; font-weight: 700; font-family: ui-monospace, Menlo, monospace; }
.info { color: var(--muted); margin: 8px 0 0; }
</style>
