<script setup lang="ts">
/** 专题 3：线性结构。五个子页签：动态数组 / 链表 / 栈 / 循环队列 / 哈希表。 */
import { computed, ref } from 'vue'
import Player from '../components/Player.vue'
import {
  dynamicArrayDemo,
  dynArrayPseudocode,
  linkedListDemo,
  linkedListPseudocode,
  bracketMatchDemo,
  bracketPseudocode,
  circularQueueDemo,
  circularQueuePseudocode,
  hashChainDemo,
  hashOpenDemo,
  hashChainPseudocode,
  hashOpenPseudocode,
} from '../algorithms/linear'

const tab = ref<'array' | 'list' | 'stack' | 'queue' | 'hash'>('array')
const tabs = [
  { id: 'array', name: '动态数组扩容' },
  { id: 'list', name: '链表增删反转' },
  { id: 'stack', name: '栈·括号匹配' },
  { id: 'queue', name: '循环队列' },
  { id: 'hash', name: '哈希表' },
] as const

// ---- 动态数组 ----
const dynValues = ref<number[]>([10, 20, 30, 40, 50, 60, 70, 80, 90, 100, 110])
const dynFrames = computed(() => dynamicArrayDemo(dynValues.value, 4))
function randomDyn() {
  dynValues.value = Array.from({ length: 11 }, () => 5 + Math.floor(Math.random() * 90))
}

// ---- 链表 ----
const listFrames = computed(() => linkedListDemo())

// ---- 栈 ----
const bracketInput = ref('{[()]}')
const bracketFrames = computed(() => bracketMatchDemo(bracketInput.value || '()'))
const bracketPresets = ['{[()]}', '([)]', '((()', 'a(b[c]d)e']

// ---- 循环队列 ----
const queueFrames = computed(() => circularQueueDemo(6))
/** 槽位在圆环上的坐标 */
function ringPos(i: number, cap: number) {
  const angle = (i / cap) * Math.PI * 2 - Math.PI / 2
  return { x: 150 + 105 * Math.cos(angle), y: 150 + 105 * Math.sin(angle) }
}

// ---- 哈希表 ----
const hashKind = ref<'chain' | 'open'>('chain')
// 预置 key 特意制造冲突（对 8 取模多有重复），且数量足够触发 rehash
const hashKeys = ref<number[]>([5, 13, 21, 8, 16, 3, 11, 27, 19, 35, 42, 50])
const hashFrames = computed(() =>
  hashKind.value === 'chain' ? hashChainDemo(hashKeys.value, 8) : hashOpenDemo(hashKeys.value, 8),
)
function randomHashKeys() {
  hashKeys.value = Array.from({ length: 12 }, () => Math.floor(Math.random() * 60))
}

const points: Record<string, string[]> = {
  array: [
    '翻倍扩容的关键：搬移总量是等比级数，n 次尾插总搬移 < 2n，摊还 O(1)。若每次只 +1 扩容，退化为 O(n²)。',
    '随机访问 O(1)（地址 = 基址 + 下标×元素大小），中间插入/删除要搬移，O(n)。',
    'Java ArrayList 默认扩 1.5 倍，Go slice 小时翻倍、大时约 1.25 倍，都是在省内存与少搬移间权衡。',
  ],
  list: [
    '增删只改指针 O(1)（已知位置时），但查找必须从头走 O(n)，且缓存不友好。',
    '反转三指针法：先保存 next 再掉头，顺序错了链表就断。面试手写必考。',
    '快慢指针：判环、找中点、找倒数第 k 个，都是链表经典题。',
  ],
  stack: [
    '栈 = 后进先出（LIFO）。括号匹配、表达式求值、函数调用栈、DFS 都是它。',
    '递归本质是系统帮你维护的栈；递归太深栈溢出时，改显式栈迭代。',
    '单调栈是进阶用法：求「下一个更大元素」一类问题 O(n)。',
  ],
  queue: [
    '普通数组队列出队要整体前移 O(n)；循环队列用取模绕回，入/出队都 O(1)。',
    'head==tail 时分不清满/空：用 size 计数（本演示），或浪费一个槽位约定 (tail+1)%cap==head 为满。',
    '生产者-消费者、任务调度、BFS 的 frontier 都是队列。',
  ],
  hash: [
    '平均 O(1) 的前提：哈希均匀 + 负载因子受控。冲突处理两大流派：链地址（HashMap）与开放寻址（ThreadLocalMap、Python dict 近似）。',
    'rehash 扩容摊还 O(1)，但单次有抖动；Java HashMap 阈值 0.75、容量 2 的幂（用位与代替取模）。',
    '链地址法链表太长时 HashMap 会树化为红黑树（长度 ≥8 且容量 ≥64），防哈希碰撞攻击。',
    '开放寻址删除要用墓碑标记，直接置空会截断后续元素的探测链。',
  ],
}

const qa = [
  {
    q: 'ArrayList 和 LinkedList 怎么选？',
    a: '绝大多数场景 ArrayList：随机访问 O(1)、缓存友好、内存紧凑。LinkedList 理论上中间增删 O(1)，但定位本身 O(n)，实际几乎总是更慢。面试答「看场景」，工程默认 ArrayList。',
  },
  {
    q: '为什么扩容要翻倍而不是加固定值？',
    a: '翻倍时搬移总量构成等比级数，总成本 O(n)，摊还每次 O(1)；固定增量扩容搬移总量 O(n²)。代价是最多浪费一半空间，所以大数组时倍率会调小（如 1.5 / 1.25）。',
  },
  {
    q: '哈希表为什么平均 O(1)，最坏多少？',
    a: '哈希均匀时每桶期望长度 = 负载因子（常数）。最坏全部冲突退化为链表 O(n)；HashMap 树化后最坏 O(log n)。好的哈希函数（扰动）是避免聚集的关键。',
  },
  {
    q: '用两个栈实现队列 / 两个队列实现栈？',
    a: '双栈队列：入队压入栈 A，出队时若 B 空则把 A 全部倒入 B 再弹，摊还 O(1)。双队列栈：入栈直接进， 出栈把 n-1 个元素倒到另一队列，剩最后一个弹出，O(n)。',
  },
  {
    q: '循环队列怎么判断满和空？',
    a: '三种办法：① size 计数（本页做法）；② 浪费一个槽位，(tail+1)%cap==head 为满；③ head/tail 用单调递增计数器，取模定位、差值判满空（无锁队列常用）。',
  },
]
</script>

<template>
  <h1>线性结构</h1>
  <p class="page-sub">数组、链表、栈、队列、哈希表——一切数据结构的砖块。每个子页签都是可单步的动画。</p>

  <div class="tabs">
    <button
      v-for="t in tabs"
      :key="t.id"
      class="btn"
      :class="{ active: tab === t.id }"
      @click="tab = t.id"
    >{{ t.name }}</button>
  </div>

  <!-- 动态数组 -->
  <template v-if="tab === 'array'">
    <div class="toolbar">
      <span class="hint">依次尾插：{{ dynValues.join(', ') }}（初始容量 4）</span>
      <button class="btn" @click="randomDyn">换一组数值</button>
    </div>
    <Player :frames="dynFrames" title="动态数组：尾插与翻倍扩容" :pseudocode="dynArrayPseudocode">
      <template #default="{ frame }">
        <p class="hint">size = {{ frame.data.size }}，capacity = {{ frame.data.capacity }}</p>
        <div class="slots">
          <div
            v-for="(v, i) in frame.data.slots"
            :key="i"
            class="slot"
            :class="{ empty: v === null, active: frame.active?.includes(i) }"
          >
            <span class="slot-val">{{ v ?? '·' }}</span>
            <span class="slot-idx">{{ i }}</span>
          </div>
        </div>
      </template>
    </Player>
  </template>

  <!-- 链表 -->
  <template v-else-if="tab === 'list'">
    <Player :frames="listFrames" title="链表：增删与原地反转" :pseudocode="linkedListPseudocode">
      <template #default="{ frame }">
        <svg
          class="list-svg"
          :viewBox="`0 0 ${Math.max(1, frame.data.nodes.length + (frame.data.detached !== undefined ? 1 : 0)) * 104 + 60} 120`"
          role="img"
          aria-label="链表节点图"
        >
          <!-- 被摘下的节点单独画在最左 -->
          <g v-if="frame.data.detached !== undefined">
            <rect x="2" y="44" width="62" height="40" rx="8" class="node detached" />
            <text x="33" y="69" text-anchor="middle" class="node-text">{{ frame.data.detached }}</text>
            <text x="33" y="34" text-anchor="middle" class="ptr-text">curr（已摘下）</text>
          </g>
          <g
            v-for="(v, i) in frame.data.nodes"
            :key="i"
            :transform="`translate(${(frame.data.detached !== undefined ? 104 : 0) + i * 104}, 0)`"
          >
            <rect
              x="2" y="44" width="62" height="40" rx="8"
              class="node"
              :class="{
                active: frame.active?.includes(i),
                compare: frame.compare?.includes(i),
                done: frame.done?.includes(i),
              }"
            />
            <text x="33" y="69" text-anchor="middle" class="node-text">{{ v }}</text>
            <text v-if="frame.data.pointers?.[i]" x="33" y="34" text-anchor="middle" class="ptr-text">
              {{ frame.data.pointers[i] }}
            </text>
            <!-- next 箭头 -->
            <line x1="64" y1="64" x2="98" y2="64" class="arrow" marker-end="url(#arrowHead)" />
            <text v-if="i === frame.data.nodes.length - 1" x="112" y="69" class="null-text">null</text>
          </g>
          <defs>
            <marker id="arrowHead" markerWidth="8" markerHeight="8" refX="7" refY="3" orient="auto">
              <path d="M0,0 L8,3 L0,6 Z" fill="var(--muted)" />
            </marker>
          </defs>
        </svg>
      </template>
    </Player>
  </template>

  <!-- 栈 -->
  <template v-else-if="tab === 'stack'">
    <div class="toolbar">
      <label>
        输入字符串
        <input v-model="bracketInput" type="text" size="20" placeholder="如 {[()]}" />
      </label>
      <button v-for="p in bracketPresets" :key="p" class="btn" @click="bracketInput = p">{{ p }}</button>
    </div>
    <Player :frames="bracketFrames" title="栈：括号匹配" :pseudocode="bracketPseudocode">
      <template #default="{ frame }">
        <div class="bracket-wrap">
          <div>
            <p class="hint">扫描进度</p>
            <div class="chars">
              <span
                v-for="(ch, i) in frame.data.input.split('')"
                :key="i"
                class="char"
                :class="{ current: i === frame.data.pos, scanned: i < frame.data.pos }"
              >{{ ch }}</span>
            </div>
            <p v-if="frame.data.ok !== undefined" :class="frame.data.ok ? 'ok' : 'error'">
              {{ frame.data.ok ? '✓ 匹配' : '✗ 不匹配' }}
            </p>
          </div>
          <div>
            <p class="hint">栈（顶在上）</p>
            <div class="stack">
              <div v-for="(s, i) in [...frame.data.stack].reverse()" :key="i" class="stack-item" :class="{ top: i === 0 }">
                {{ s }}<span v-if="i === 0" class="hint"> ← 栈顶</span>
              </div>
              <div v-if="frame.data.stack.length === 0" class="stack-item empty">（空）</div>
            </div>
          </div>
        </div>
      </template>
    </Player>
  </template>

  <!-- 循环队列 -->
  <template v-else-if="tab === 'queue'">
    <Player :frames="queueFrames" title="循环队列：入队 / 出队 / 绕回 / 满拒绝" :pseudocode="circularQueuePseudocode">
      <template #default="{ frame }">
        <div class="queue-wrap">
          <svg viewBox="0 0 300 300" class="queue-svg" role="img" aria-label="循环队列环形图">
            <circle cx="150" cy="150" r="105" class="ring" />
            <g v-for="(v, i) in frame.data.slots" :key="i">
              <circle
                :cx="ringPos(i, frame.data.capacity).x"
                :cy="ringPos(i, frame.data.capacity).y"
                r="27"
                class="qslot"
                :class="{ empty: v === null, active: frame.active?.includes(i) }"
              />
              <text
                :x="ringPos(i, frame.data.capacity).x"
                :y="ringPos(i, frame.data.capacity).y + 1"
                text-anchor="middle"
                class="node-text"
              >{{ v ?? '·' }}</text>
              <text
                :x="ringPos(i, frame.data.capacity).x"
                :y="ringPos(i, frame.data.capacity).y + 16"
                text-anchor="middle"
                class="qidx"
              >{{ i }}</text>
            </g>
            <text x="150" y="144" text-anchor="middle" class="qcenter">size={{ frame.data.size }}</text>
            <text x="150" y="164" text-anchor="middle" class="qcenter sub">
              head={{ frame.data.head }} tail={{ frame.data.tail }}
            </text>
          </svg>
          <p class="hint">
            橙色 = 本步操作槽位。head 指向队首，tail 指向下一个入队位置，两者都按 (x+1) % {{ frame.data.capacity }} 前进。
          </p>
        </div>
      </template>
    </Player>
  </template>

  <!-- 哈希表 -->
  <template v-else>
    <div class="toolbar">
      <button class="btn" :class="{ active: hashKind === 'chain' }" @click="hashKind = 'chain'">链地址法</button>
      <button class="btn" :class="{ active: hashKind === 'open' }" @click="hashKind = 'open'">开放寻址（线性探测）</button>
      <span class="hint">依次插入：{{ hashKeys.join(', ') }}（初始容量 8）</span>
      <button class="btn" @click="randomHashKeys">换一组 key</button>
    </div>
    <Player
      :frames="hashFrames"
      :title="hashKind === 'chain' ? '哈希表：链地址法 + rehash' : '哈希表：开放寻址 + rehash'"
      :pseudocode="hashKind === 'chain' ? hashChainPseudocode : hashOpenPseudocode"
    >
      <template #default="{ frame }">
        <p class="hint">
          capacity = {{ frame.data.capacity }}，size = {{ frame.data.size }}，
          负载因子 = {{ (frame.data.size / frame.data.capacity).toFixed(2) }}（阈值 0.75）
        </p>
        <!-- 链地址：每桶一行 -->
        <div v-if="frame.data.kind === 'chain'" class="buckets">
          <div
            v-for="(bucket, i) in frame.data.buckets"
            :key="i"
            class="bucket-row"
            :class="{ active: frame.data.at === i }"
          >
            <span class="bucket-idx">桶 {{ i }}</span>
            <template v-if="bucket.length">
              <template v-for="(v, j) in bucket" :key="j">
                <span v-if="j > 0" class="chain-arrow">→</span>
                <span class="chain-node" :class="{ conflict: bucket.length > 1 }">{{ v }}</span>
              </template>
            </template>
            <span v-else class="hint">（空）</span>
          </div>
        </div>
        <!-- 开放寻址：槽位一行 -->
        <div v-else class="slots">
          <div
            v-for="(v, i) in frame.data.slots"
            :key="i"
            class="slot"
            :class="{
              empty: v === null,
              active: frame.data.at === i,
              probe: frame.data.probePath?.includes(i),
            }"
          >
            <span class="slot-val">{{ v ?? '·' }}</span>
            <span class="slot-idx">{{ i }}</span>
          </div>
        </div>
      </template>
    </Player>
  </template>

  <h2>要点</h2>
  <ul class="points">
    <li v-for="p in points[tab]" :key="p">{{ p }}</li>
  </ul>

  <h2>操作复杂度总表</h2>
  <table class="complexity">
    <thead>
      <tr><th>结构</th><th>随机访问</th><th>查找</th><th>头部增删</th><th>尾部增删</th><th>中间增删</th></tr>
    </thead>
    <tbody>
      <tr><td>动态数组</td><td>O(1)</td><td>O(n)</td><td>O(n)</td><td>摊还 O(1)</td><td>O(n)</td></tr>
      <tr><td>链表</td><td>O(n)</td><td>O(n)</td><td>O(1)</td><td>O(1)（有 tail）</td><td>O(1)（已知位置）</td></tr>
      <tr><td>栈 / 队列</td><td>—</td><td>O(n)</td><td colspan="3">只在端点操作，O(1)</td></tr>
      <tr><td>哈希表</td><td>—</td><td>平均 O(1)</td><td colspan="3">插入/删除平均 O(1)，rehash 摊还 O(1)</td></tr>
    </tbody>
  </table>

  <h2>面试题</h2>
  <details v-for="item in qa" :key="item.q" class="qa">
    <summary>{{ item.q }}</summary>
    <div>{{ item.a }}</div>
  </details>
</template>

<style scoped>
.slots {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  padding: 8px 0;
}
.slot {
  width: 54px;
  padding: 10px 0 6px;
  text-align: center;
  background: var(--panel-2);
  border: 1px solid var(--border);
  border-radius: 8px;
}
.slot-val {
  display: block;
  font-size: 17px;
  font-weight: 600;
  font-variant-numeric: tabular-nums;
}
.slot-idx {
  display: block;
  color: var(--muted);
  font-size: 11px;
}
.slot.empty {
  opacity: 0.45;
  border-style: dashed;
}
.slot.active {
  background: var(--active);
  color: #1a1206;
  border-color: var(--active);
  opacity: 1;
}
.slot.active .slot-idx {
  color: #5c430f;
}
.slot.probe {
  background: var(--compare);
  color: #170b26;
  border-color: var(--compare);
  opacity: 1;
}
.slot.probe .slot-idx {
  color: #3d2560;
}

/* 链表 */
.list-svg {
  width: 100%;
  height: auto;
  max-height: 150px;
}
.node {
  fill: var(--panel-2);
  stroke: var(--border);
  stroke-width: 1.5;
}
.node.active {
  fill: var(--active);
  stroke: var(--active);
}
.node.compare {
  fill: var(--compare);
  stroke: var(--compare);
}
.node.done {
  fill: var(--done);
  stroke: var(--done);
}
.node.detached {
  fill: var(--accent-dim);
  stroke: var(--accent);
  stroke-dasharray: 5 4;
}
.node-text {
  fill: var(--text);
  font-size: 16px;
  font-weight: 600;
}
.ptr-text {
  fill: var(--accent);
  font-size: 12px;
  font-family: ui-monospace, monospace;
}
.null-text {
  fill: var(--muted);
  font-size: 13px;
  font-family: ui-monospace, monospace;
}
.arrow {
  stroke: var(--muted);
  stroke-width: 1.8;
}

/* 栈 */
.bracket-wrap {
  display: grid;
  grid-template-columns: 1fr 220px;
  gap: 24px;
}
.chars {
  display: flex;
  flex-wrap: wrap;
  gap: 5px;
}
.char {
  width: 38px;
  height: 44px;
  display: grid;
  place-items: center;
  background: var(--panel-2);
  border: 1px solid var(--border);
  border-radius: 8px;
  font-size: 19px;
  font-family: ui-monospace, monospace;
}
.char.scanned {
  opacity: 0.4;
}
.char.current {
  background: var(--active);
  color: #1a1206;
  border-color: var(--active);
  font-weight: 700;
}
.stack {
  display: flex;
  flex-direction: column;
  gap: 5px;
  border-left: 3px solid var(--border);
  border-right: 3px solid var(--border);
  border-bottom: 3px solid var(--border);
  border-radius: 0 0 10px 10px;
  padding: 8px;
  min-height: 90px;
  justify-content: flex-end;
}
.stack-item {
  text-align: center;
  background: var(--accent-dim);
  border: 1px solid var(--border);
  border-radius: 6px;
  padding: 6px;
  font-family: ui-monospace, monospace;
  font-size: 17px;
}
.stack-item.top {
  border-color: var(--accent);
}
.stack-item.empty {
  background: none;
  border-style: dashed;
  color: var(--muted);
}
.ok {
  color: var(--done);
  font-weight: 600;
}

/* 循环队列 */
.queue-wrap {
  display: flex;
  align-items: center;
  gap: 20px;
  flex-wrap: wrap;
}
.queue-svg {
  width: 300px;
  max-width: 100%;
  height: auto;
}
.ring {
  fill: none;
  stroke: var(--border);
  stroke-dasharray: 4 5;
}
.qslot {
  fill: var(--panel-2);
  stroke: var(--border);
  stroke-width: 1.5;
}
.qslot.empty {
  opacity: 0.45;
  stroke-dasharray: 4 3;
}
.qslot.active {
  fill: var(--active);
  stroke: var(--active);
  opacity: 1;
}
.qidx {
  fill: var(--muted);
  font-size: 10px;
}
.qcenter {
  fill: var(--text);
  font-size: 15px;
  font-weight: 600;
}
.qcenter.sub {
  fill: var(--muted);
  font-size: 12px;
  font-weight: 400;
  font-family: ui-monospace, monospace;
}

/* 哈希表 */
.buckets {
  display: flex;
  flex-direction: column;
  gap: 5px;
}
.bucket-row {
  display: flex;
  align-items: center;
  gap: 7px;
  padding: 5px 10px;
  border: 1px solid transparent;
  border-radius: 8px;
  min-height: 38px;
}
.bucket-row.active {
  background: var(--accent-dim);
  border-color: var(--accent);
}
.bucket-idx {
  color: var(--muted);
  font-size: 13px;
  width: 44px;
  flex: 0 0 44px;
}
.chain-node {
  background: var(--panel-2);
  border: 1px solid var(--border);
  border-radius: 7px;
  padding: 4px 13px;
  font-weight: 600;
  font-variant-numeric: tabular-nums;
}
.chain-node.conflict {
  border-color: var(--active);
}
.chain-arrow {
  color: var(--muted);
}

@media (max-width: 720px) {
  .bracket-wrap {
    grid-template-columns: 1fr;
  }
}
</style>
