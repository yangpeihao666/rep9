<script setup lang="ts">
// L3 专题16：DP 优化 —— 背包滚动数组逆序/正序对照、状态压缩 DP 旅行商
import { computed, ref } from 'vue'
import Player from '../components/Player.vue'
import ArrayCells, { type Cell } from '../components/ArrayCells.vue'
import type { StepFrame } from '../engine/types'
import {
  DEFAULT_TSP_DIST, ROLLING_ITEMS, rollingKnapsackFrames, tspFrames,
  type RollingSnap, type TspSnap,
} from '../algorithms/dpAdvanced'

type Mode = 'reverse' | 'forward' | 'tsp'
const mode = ref<Mode>('reverse')
const CAPACITY = 10
const TITLES: Record<Mode, string> = {
  reverse: '滚动数组：0/1 背包逆序',
  forward: '滚动数组：正序（变成完全背包）',
  tsp: '状态压缩 DP：旅行商（4 城市）',
}
const PSEUDO: Record<Mode, string[]> = {
  reverse: ['dp[j]=容量 j 最大价值，一维滚动', '每件物品容量逆序：j 从容量到 w', 'dp[j]=max(dp[j], dp[j-w]+v)', '来源格是旧值 → 每件至多一次'],
  forward: ['dp[j]=容量 j 最大价值，一维滚动', '正序：j 从 w 到容量', 'dp[j]=max(dp[j], dp[j-w]+v)', '来源格已更新 → 物品可重复（完全背包）'],
  tsp: ['dp[mask][last]，mask 位集=已访问集合', '枚举前驱 prev 转移填表', '全集后加回程取最小', 'O(n²·2ⁿ)，n≤20'],
}

const frames = computed<StepFrame<unknown>[]>(() => {
  if (mode.value === 'tsp') return tspFrames(DEFAULT_TSP_DIST)
  return rollingKnapsackFrames(ROLLING_ITEMS, CAPACITY, mode.value)
})
const asRolling = (f: StepFrame<unknown>) => f.data as RollingSnap
const asTsp = (f: StepFrame<unknown>) => f.data as TspSnap

function dpCells(f: StepFrame<unknown>): Cell[] {
  const s = asRolling(f)
  return s.dp.map((v, j) => ({
    label: v,
    sub: `容量${j}`,
    state: (j === s.j ? 'active' : j === s.sourceJ ? (s.sourceReused ? 'danger' : 'compare') : '') as Cell['state'],
    pointer: j === s.j ? 'dp[j]' : j === s.sourceJ ? (s.sourceReused ? '来源·已更新!' : '来源·旧值') : '',
  }))
}
const maskLabel = (mask: number, n: number) => mask.toString(2).padStart(n, '0')
function tspCellClass(f: StepFrame<unknown>, mask: number, last: number): string {
  const s = asTsp(f)
  if (mask === s.mask && last === s.last) return 'cur'
  if (s.from >= 0 && mask === (s.mask ^ (1 << s.last)) && last === s.from) return 'from'
  return ''
}
</script>

<template>
  <div>
    <p class="page-sub">L3 深入 · DP 优化：滚动数组把二维表压成一维、遍历方向决定题目类型；状态压缩把集合编码进整数位。物品 A(2,3) B(3,4) C(4,5) D(5,6)，容量 {{ CAPACITY }}。红=来源格本轮已被更新（重复使用警告）。</p>

    <div class="tabs">
      <button v-for="(t, m) in TITLES" :key="m" class="btn" :class="{ active: mode === m }" @click="mode = m as Mode">{{ t }}</button>
    </div>

    <Player :frames="frames" :title="TITLES[mode]" :pseudocode="PSEUDO[mode]">
      <template #default="{ frame }">
        <template v-if="mode !== 'tsp'">
          <ArrayCells :cells="dpCells(frame)" row-label="dp 数组" />
          <p class="info">{{ asRolling(frame).info }}</p>
        </template>
        <template v-else>
          <div class="tsp-wrap">
            <table class="tsp">
              <thead>
                <tr><th>mask \ last</th><th v-for="c in asTsp(frame).n" :key="c">城市 {{ c - 1 }}</th></tr>
              </thead>
              <tbody>
                <tr v-for="(row, mask) in asTsp(frame).dp" :key="mask">
                  <th>{{ maskLabel(mask, asTsp(frame).n) }}</th>
                  <td v-for="(v, last) in row" :key="last" :class="tspCellClass(frame, mask, last)">
                    {{ v === Infinity ? '∞' : v }}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
          <p class="info">{{ asTsp(frame).info }}；距离矩阵 {{ JSON.stringify(DEFAULT_TSP_DIST) }}</p>
        </template>
      </template>
    </Player>

    <h2>复杂度</h2>
    <table class="complexity">
      <thead><tr><th>优化</th><th>优化前</th><th>优化后</th><th>代价</th></tr></thead>
      <tbody>
        <tr><td>滚动数组</td><td>空间 O(n·容量)</td><td>空间 O(容量)</td><td>不能回溯选了哪些物品；方向写错换题</td></tr>
        <tr><td>状态压缩 TSP</td><td>O(n!) 枚举路线</td><td>O(n²·2ⁿ)</td><td>n≤20 左右，内存 2ⁿ·n</td></tr>
        <tr><td>棋盘放置状压</td><td>逐格回溯爆炸</td><td>O(n·2ⁿ) 按行转移</td><td>行内合法状态预处理</td></tr>
      </tbody>
    </table>

    <h2>要点</h2>
    <ul class="points">
      <li>逆序的本质：dp[j-w] 读到的必须是「上一件物品那一行」的旧值。逆序保证来源格本轮还没被改，正序则读到本行新值。</li>
      <li>完全背包正序、0/1 背包逆序、多重背包二进制拆分——三者只差遍历方式，面试必考辨析。</li>
      <li>状压 DP 识别信号：n≤20 + 状态是「集合」+ 需要最优值。mask 的位运算：判含 mask&gt;&gt;i&amp;1，加元素 mask|(1&lt;&lt;i)，去元素 mask^(1&lt;&lt;i)。</li>
      <li>滚动数组还能再压：只依赖前一行/前一个状态时用滚动变量（爬楼梯、打家劫舍 O(1) 空间）。</li>
    </ul>

    <h2>面试题</h2>
    <details class="qa"><summary>0/1 背包一维化为什么必须逆序？正序会怎样？</summary>
      <div>正序时 dp[j-w] 本轮已更新，等于同一物品可重复放入，解的是完全背包。逆序时来源格还是上一轮旧值，每件至多一次。本页两个模式可对照播放。</div></details>
    <details class="qa"><summary>零钱兑换（最少硬币数）为什么正序？</summary>
      <div>硬币可无限使用，是完全背包：正序让 dp[j-coin] 包含已用过该硬币的状态。求方案数（组合）也正序且物品在外层循环。</div></details>
    <details class="qa"><summary>状态压缩 DP 的遍历顺序为什么按 mask 递增？</summary>
      <div>转移从 mask 到 mask|(1&lt;&lt;nxt)，新 mask 数值更大（多一个 1 位），按 mask 递增保证前驱先算好，是拓扑序的一种。</div></details>
    <details class="qa"><summary>棋盘放置（如互不攻击的国王）状压怎么做？</summary>
      <div>按行 DP：每行放法编码成 mask，先筛行内合法（无相邻），转移时检查与上一行 mask 不冲突（不相邻/不对角），dp[row][mask] 累加。</div></details>
  </div>
</template>

<style scoped>
.info { color: var(--muted); margin: 8px 0 0; }
.tsp-wrap { overflow-x: auto; }
table.tsp { border-collapse: collapse; font-family: ui-monospace, Menlo, monospace; font-size: 13.5px; }
table.tsp th, table.tsp td { border: 1px solid var(--border); padding: 5px 12px; text-align: center; }
table.tsp th { background: var(--panel-2); color: var(--muted); }
table.tsp td.cur { background: var(--active); color: #111; font-weight: 700; }
table.tsp td.from { background: var(--compare); color: #111; font-weight: 700; }
</style>
