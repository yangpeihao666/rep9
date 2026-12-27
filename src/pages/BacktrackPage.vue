<script setup lang="ts">
// 专题7：回溯与贪心 —— N 皇后、子集/全排列搜索树、活动选择对照
import { computed, ref } from 'vue'
import Player from '../components/Player.vue'
import type { StepFrame } from '../engine/types'
import {
  activityFrames, nQueensFrames, permutationFrames, subsetFrames,
  type ActivitySnap, type BacktrackSnap, type SearchTreeNode,
} from '../algorithms/backtrack'

type Mode = 'queens' | 'subset' | 'permutation' | 'activity'
const mode = ref<Mode>('queens')
const n = ref(4)
const numsText = ref('1,2,3')

const TITLES: Record<Mode, string> = {
  queens: 'N 皇后', subset: '子集（搜索树）', permutation: '全排列（搜索树）', activity: '活动选择：贪心对照',
}
const PSEUDO: Record<Mode, string[]> = {
  queens: ['逐行放置皇后', '试某列：同列/同对角线 → 剪枝', '无冲突 → 放下，深入下一行', '放满 n 行 → 记录一个解', '撤下皇后，试下一列（回溯）', '搜索完毕'],
  subset: ['对每个元素二选一', '先走「不选」分支', '再走「选」分支', '到叶子收集子集', '共 2^n 个子集'],
  permutation: ['路径 + used 标记', '挑一个未用元素放入', '撤下并恢复标记（回溯）', '路径满收集排列', '共 n! 个排列'],
  activity: ['按结束时间升序排序', '开始 ≥ 上一选中结束 → 选中', '冲突 → 跳过', '贪心个数 = 暴力最优'],
}

const frames = computed<StepFrame<unknown>[]>(() => {
  const nums = numsText.value.split(/[,\s，]+/).map(Number).filter(Number.isFinite).slice(0, 4)
  switch (mode.value) {
    case 'queens': return nQueensFrames(n.value)
    case 'subset': return subsetFrames(nums.length ? nums : [1, 2, 3])
    case 'permutation': return permutationFrames(nums.length ? nums : [1, 2, 3])
    case 'activity': return activityFrames()
  }
})
const asBt = (f: StepFrame<unknown>) => f.data as BacktrackSnap
const asAct = (f: StepFrame<unknown>) => f.data as ActivitySnap

// 搜索树布局：叶子依次定 x，父节点取孩子中点
function treeLayout(tree: SearchTreeNode[]) {
  const children = new Map<number, SearchTreeNode[]>()
  for (const node of tree) {
    if (!children.has(node.parent)) children.set(node.parent, [])
    children.get(node.parent)!.push(node)
  }
  const pos = new Map<number, { x: number; y: number }>()
  let counter = 0
  let maxDepth = 0
  const walk = (node: SearchTreeNode): number => {
    maxDepth = Math.max(maxDepth, node.depth)
    const kids = children.get(node.id) ?? []
    let x: number
    if (!kids.length) x = 40 + counter++ * 64
    else {
      const xs = kids.map(walk)
      x = (xs[0] + xs[xs.length - 1]) / 2
    }
    pos.set(node.id, { x, y: 36 + node.depth * 64 })
    return x
  }
  ;(children.get(-1) ?? []).forEach(walk)
  const edges = tree.filter((t) => t.parent >= 0 && pos.has(t.parent)).map((t) => ({
    x1: pos.get(t.parent)!.x, y1: pos.get(t.parent)!.y, x2: pos.get(t.id)!.x, y2: pos.get(t.id)!.y,
  }))
  return { pos, edges, w: Math.max(560, 80 + counter * 64), h: 84 + maxDepth * 64 }
}

const queenAt = (f: StepFrame<unknown>, r: number, c: number) => asBt(f).board[r] === c
const tryAt = (f: StepFrame<unknown>, r: number, c: number) => {
  const t = asBt(f).tryCell
  return !!t && t[0] === r && t[1] === c
}
const actClass = (f: StepFrame<unknown>, name: string) => {
  const s = asAct(f)
  if (s.current === name) return 'cur'
  if (s.selected.includes(name)) return 'picked'
  if (s.rejected.includes(name)) return 'rejected'
  return ''
}
</script>

<template>
  <div>
    <p class="page-sub">回溯 = DFS 搜索树 + 剪枝 + 撤销选择；贪心 = 每步取局部最优，活动选择里它恰好全局最优。</p>

    <div class="tabs">
      <button v-for="(t, m) in TITLES" :key="m" class="btn" :class="{ active: mode === m }" @click="mode = m as Mode">{{ t }}</button>
    </div>

    <div class="toolbar">
      <label v-if="mode === 'queens'">棋盘大小
        <select v-model.number="n">
          <option :value="4">4 皇后（2 解）</option>
          <option :value="5">5 皇后（10 解）</option>
          <option :value="6">6 皇后（4 解）</option>
        </select>
      </label>
      <label v-if="mode === 'subset' || mode === 'permutation'">元素（≤4 个）
        <input v-model="numsText" type="text" size="14" />
      </label>
      <span class="hint">{{ mode === 'activity' ? '绿=选中，灰=跳过，橙=当前考察' : '♛ 已放皇后，橙框=正在试的位置' }}</span>
    </div>

    <Player :frames="frames" :title="TITLES[mode]" :pseudocode="PSEUDO[mode]">
      <template #default="{ frame }">
        <!-- N 皇后棋盘 -->
        <div v-if="mode === 'queens'" class="board-wrap">
          <div class="board" :style="{ gridTemplateColumns: `repeat(${asBt(frame).n}, 54px)` }">
            <template v-for="r in asBt(frame).n" :key="r">
              <div v-for="c in asBt(frame).n" :key="c" class="square"
                :class="{ dark: (r + c) % 2 === 0, trying: tryAt(frame, r - 1, c - 1) }">
                <span v-if="queenAt(frame, r - 1, c - 1)" class="queen">♛</span>
              </div>
            </template>
          </div>
          <p class="info">已找到 {{ asBt(frame).solutionCount }} 个解
            <span v-if="asBt(frame).results.length">：{{ asBt(frame).results.map((s) => '[' + s + ']').join(' ') }}</span>
          </p>
        </div>

        <!-- 搜索树 -->
        <div v-else-if="mode === 'subset' || mode === 'permutation'">
          <svg :viewBox="`0 0 ${treeLayout(asBt(frame).tree).w} ${treeLayout(asBt(frame).tree).h}`" class="tree-svg">
            <line v-for="(e, i) in treeLayout(asBt(frame).tree).edges" :key="i" v-bind="e" class="edge" />
            <g v-for="node in asBt(frame).tree" :key="node.id">
              <circle :cx="treeLayout(asBt(frame).tree).pos.get(node.id)!.x" :cy="treeLayout(asBt(frame).tree).pos.get(node.id)!.y"
                r="20" class="node-circle" :fill="node.state === 'solution' ? 'var(--done)' : 'var(--panel-2)'" />
              <text :x="treeLayout(asBt(frame).tree).pos.get(node.id)!.x" :y="treeLayout(asBt(frame).tree).pos.get(node.id)!.y + 5" class="node-text">{{ node.label }}</text>
            </g>
          </svg>
          <p class="info">当前路径 [{{ asBt(frame).path.join(', ') }}]；已收集 {{ asBt(frame).results.length }} 个：
            {{ asBt(frame).results.join('；') }}</p>
        </div>

        <!-- 活动选择时间轴 -->
        <div v-else>
          <div v-for="a in asAct(frame).activities" :key="a.name" class="act-row">
            <span class="act-name">{{ a.name }}</span>
            <div class="track">
              <div class="bar" :class="actClass(frame, a.name)"
                :style="{ left: (a.start / 16) * 100 + '%', width: ((a.end - a.start) / 16) * 100 + '%' }">
                {{ a.start }}–{{ a.end }}
              </div>
            </div>
          </div>
          <p class="info">已选 [{{ asAct(frame).selected.join(', ') }}]（{{ asAct(frame).selected.length }} 个）；
            暴力枚举最优 {{ asAct(frame).bruteBest }} 个</p>
        </div>
      </template>
    </Player>

    <h2>复杂度</h2>
    <table class="complexity complexity-table">
      <thead><tr><th>问题</th><th>时间</th><th>空间</th><th>说明</th></tr></thead>
      <tbody>
        <tr><td>N 皇后（全部解）</td><td>约 O(n!)，剪枝后远小于</td><td>O(n)</td><td>位运算优化可大幅加速计数</td></tr>
        <tr><td>子集</td><td>O(n·2ⁿ)</td><td>O(n)</td><td>每个子集复制路径 O(n)</td></tr>
        <tr><td>全排列</td><td>O(n·n!)</td><td>O(n)</td><td>有重复元素需排序+跳过同层重复</td></tr>
        <tr><td>活动选择贪心</td><td>O(n log n)（排序）</td><td>O(1) 额外</td><td>暴力枚举 O(2ⁿ)，贪心最优可交换论证</td></tr>
      </tbody>
    </table>

    <h2>要点</h2>
    <ul class="points">
      <li>回溯模板三件套：做选择 → 递归 → 撤销选择；撤销漏了是第一大 bug 来源。</li>
      <li>剪枝的本质是「提前证明这条分支无解」，皇后的同列/对角线检查就是剪枝。</li>
      <li>子集是二叉决策树、全排列是多叉树；组合问题靠 start 下标防重复，排列靠 used 标记。</li>
      <li>贪心不是万能：活动选择按「结束最早」最优，按「开始最早/时长最短」都可构造反例。</li>
      <li>判断贪心是否成立：找反例，或用交换论证证明局部最优可扩展为全局最优。</li>
    </ul>

    <h2>面试题</h2>
    <details class="card qa"><summary>全排列有重复元素怎么去重？</summary>
      <p>先排序；同层递归中，若 nums[i]==nums[i-1] 且前一个未被使用（说明是同层重复选择），跳过。关键区分「同层」与「同枝」。</p></details>
    <details class="card qa"><summary>组合总和（元素可重复选）与子集的差别？</summary>
      <p>递归时传 start 下标且不 +1 表示可重复选当前元素；剪枝靠排序后「当前元素已使和超限则整层 break」。</p></details>
    <details class="card qa"><summary>分发饼干 / 跳跃游戏为什么能贪心？</summary>
      <p>分发饼干：小饼干先满足小胃口（排序双指针），交换论证成立；跳跃游戏维护「最远可达」单调量，局部推进不丢最优。</p></details>
    <details class="card qa"><summary>回溯和 DP 的边界在哪？</summary>
      <p>子问题重叠且只需最优值/计数 → DP；要枚举全部方案、或状态无法压缩 → 回溯。很多题先回溯写对，再看能否记忆化变 DP。</p></details>
  </div>
</template>

<style scoped>
.board-wrap { display: flex; flex-direction: column; align-items: center; gap: 8px; }
.board { display: grid; border: 2px solid var(--border); border-radius: 6px; overflow: hidden; }
.square { width: 54px; height: 54px; display: flex; align-items: center; justify-content: center; background: var(--panel-2); }
.square.dark { background: var(--panel); }
.square.trying { outline: 3px solid var(--active); outline-offset: -3px; }
.queen { font-size: 34px; color: var(--accent); line-height: 1; }
.info { color: var(--muted); }
.tree-svg { width: 100%; max-height: 420px; }
.edge { stroke: var(--border); stroke-width: 2; }
.node-circle { stroke: var(--border); stroke-width: 1.5; }
.node-text { text-anchor: middle; font-size: 13px; font-weight: 600; fill: var(--text); }
.act-row { display: flex; align-items: center; gap: 10px; margin: 5px 0; }
.act-name { width: 18px; font-weight: 700; }
.track { position: relative; flex: 1; height: 24px; background: var(--panel); border: 1px solid var(--border); border-radius: 6px; }
.bar { position: absolute; top: 2px; height: 18px; border-radius: 4px; background: var(--bar); color: #fff; font-size: 12px; text-align: center; line-height: 18px; min-width: 44px; }
.bar.picked { background: var(--done); color: #111; font-weight: 700; }
.bar.rejected { background: var(--panel-2); color: var(--muted); text-decoration: line-through; }
.bar.cur { background: var(--active); color: #111; font-weight: 700; }
.card { background: var(--panel); border: 1px solid var(--border); border-radius: 10px; padding: 10px 16px; margin-bottom: 8px; }
.qa summary { cursor: pointer; font-weight: 600; }
</style>
