<script setup lang="ts">
// 专题6：动态规划 —— 斐波那契记忆化、0-1 背包、LCS、LIS
import { computed, ref } from 'vue'
import Player from '../components/Player.vue'
import type { StepFrame } from '../engine/types'
import {
  DEFAULT_ITEMS, fibFrames, knapsackFrames, lcsFrames, lisFrames, type DpSnap,
} from '../algorithms/dp'

type Mode = 'fib' | 'knapsack' | 'lcs' | 'lis'
const mode = ref<Mode>('knapsack')
const fibN = ref(8)
const capacity = ref(8)
const lcsA = ref('ABCBDAB')
const lcsB = ref('BDCABA')
const lisText = ref('10,9,2,5,3,7,101,18')

const TITLES: Record<Mode, string> = {
  fib: '斐波那契记忆化', knapsack: '0-1 背包', lcs: 'LCS 最长公共子序列', lis: 'LIS 最长递增子序列',
}
const PSEUDO: Record<Mode, string[]> = {
  fib: ['fib(n)：先查 memo', '命中直接返回', 'n<2 返回 n', '递归 fib(n-1)+fib(n-2)', '结果存 memo 再返回', '每状态只算一次 O(n)'],
  knapsack: ['dp[0][*]=0', '装不下：dp[i][c]=dp[i-1][c]', '装得下：max(不拿, 拿)', '答案 dp[n][容量]', '回溯：与上一行不同说明选了', '得到选品清单'],
  lcs: ['首行首列为 0', '字符相同：左上+1', '不同：max(上, 左)', '答案在右下角', '回溯还原一条 LCS', '完成'],
  lis: ['dp[i]=1（只含自己）', '考察 arr[i]，向左扫描', 'arr[j]<arr[i] 则 dp[i]=max(dp[i],dp[j]+1)', '答案 = max(dp)，回溯还原'],
}

const frames = computed<StepFrame<unknown>[]>(() => {
  switch (mode.value) {
    case 'fib': return fibFrames(Math.min(12, Math.max(1, fibN.value)))
    case 'knapsack': return knapsackFrames(DEFAULT_ITEMS, Math.min(12, Math.max(1, capacity.value)))
    case 'lcs': return lcsFrames(lcsA.value.slice(0, 8) || 'A', lcsB.value.slice(0, 8) || 'B')
    case 'lis': {
      const arr = lisText.value.split(/[,\s，]+/).map(Number).filter(Number.isFinite).slice(0, 10)
      return lisFrames(arr.length >= 2 ? arr : [3, 1, 2])
    }
  }
})
const asDp = (f: StepFrame<unknown>) => f.data as DpSnap
const cellClass = (f: StepFrame<unknown>, i: number, j: number) => {
  const s = asDp(f)
  if (s.current && s.current[0] === i && s.current[1] === j) return 'cur'
  if (s.sources.some(([a, b]) => a === i && b === j)) return 'src'
  return ''
}
</script>

<template>
  <div>
    <p class="page-sub">DP = 把大问题拆成重叠子问题，每格只算一次。先定义状态，再写转移，最后定初值与答案位置。</p>

    <div class="tabs">
      <button v-for="(t, m) in TITLES" :key="m" class="btn" :class="{ active: mode === m }" @click="mode = m as Mode">{{ t }}</button>
    </div>

    <div class="toolbar">
      <label v-if="mode === 'fib'">n = {{ fibN }}
        <input v-model.number="fibN" type="range" min="2" max="12" />
      </label>
      <label v-if="mode === 'knapsack'">背包容量 = {{ capacity }}
        <input v-model.number="capacity" type="range" min="1" max="12" />
        <span class="hint">物品：{{ DEFAULT_ITEMS.map((i) => `${i.name}(重${i.weight}/值${i.value})`).join('、') }}</span>
      </label>
      <template v-if="mode === 'lcs'">
        <label>串 A <input v-model="lcsA" type="text" maxlength="8" size="10" /></label>
        <label>串 B <input v-model="lcsB" type="text" maxlength="8" size="10" /></label>
      </template>
      <label v-if="mode === 'lis'">数组
        <input v-model="lisText" type="text" size="26" />
      </label>
      <span class="hint">橙=当前格，紫=来源格</span>
    </div>

    <Player :frames="frames" :title="TITLES[mode]" :pseudocode="PSEUDO[mode]">
      <template #default="{ frame }">
        <div v-if="mode === 'fib' && asDp(frame).stack.length" class="stack-row">
          调用栈：<span v-for="(k, i) in asDp(frame).stack" :key="i" class="chip">f({{ k }})</span>
        </div>
        <div v-if="mode === 'lis'" class="stack-row">
          数组：<span v-for="(v, i) in asDp(frame).array" :key="i" class="chip" :class="{ picked: asDp(frame).chosen.includes(i) }">{{ v }}</span>
        </div>
        <div class="table-wrap">
          <table class="dp-table">
            <thead>
              <tr><th></th><th v-for="(c, j) in asDp(frame).colLabels" :key="j">{{ c }}</th></tr>
            </thead>
            <tbody>
              <tr v-for="(row, i) in asDp(frame).table" :key="i">
                <th>{{ asDp(frame).rowLabels[i] }}</th>
                <td v-for="(v, j) in row" :key="j" :class="cellClass(frame, i, j)">{{ v ?? '·' }}</td>
              </tr>
            </tbody>
          </table>
        </div>
        <p v-if="asDp(frame).result" class="result">{{ asDp(frame).result }}</p>
      </template>
    </Player>

    <h2>复杂度</h2>
    <table class="complexity complexity-table">
      <thead><tr><th>问题</th><th>时间</th><th>空间</th><th>可优化</th></tr></thead>
      <tbody>
        <tr><td>斐波那契记忆化</td><td>O(n)</td><td>O(n)</td><td>滚动变量 O(1)；矩阵快速幂 O(log n)</td></tr>
        <tr><td>0-1 背包</td><td>O(n·容量)</td><td>O(n·容量)</td><td>一维滚动数组 O(容量)，容量倒序遍历</td></tr>
        <tr><td>LCS</td><td>O(m·n)</td><td>O(m·n)</td><td>只求长度可滚动到 O(min(m,n))</td></tr>
        <tr><td>LIS</td><td>O(n²)</td><td>O(n)</td><td>tails + 二分 O(n log n)</td></tr>
      </tbody>
    </table>

    <h2>要点</h2>
    <ul class="points">
      <li>DP 三问：状态是什么、转移从哪来、答案在哪格。答不出状态定义，代码必错。</li>
      <li>记忆化递归（自顶向下）与填表（自底向上）是同一件事的两种顺序，面试先写递归+ memo 最稳。</li>
      <li>背包一维优化时容量必须倒序：正序会让同一物品被重复拿（那是完全背包）。</li>
      <li>只求最优值可压缩空间；要还原方案（选了哪些）就保留全表回溯，或额外记录决策。</li>
      <li>背包是伪多项式：复杂度随容量数值而非输入位数增长，容量极大时不能用。</li>
    </ul>

    <h2>面试题</h2>
    <details class="card qa"><summary>0-1 背包和完全背包代码差在哪？</summary>
      <p>二维写法几乎一样；一维滚动时 0-1 背包容量倒序（防重复拿），完全背包容量正序（允许重复拿）。</p></details>
    <details class="card qa"><summary>爬楼梯、打家劫舍、最大子数组和的共同套路？</summary>
      <p>都是「dp[i] 依赖前几个状态」的线性 DP：先写状态定义（以 i 结尾 / 到 i 为止），转移取 max/求和，滚动变量压缩到 O(1)。</p></details>
    <details class="card qa"><summary>LIS 的 O(n log n) 写法中 tails 数组是什么？</summary>
      <p>tails[k] = 长度为 k+1 的递增子序列的最小可能结尾值；它本身单调递增，可二分定位。注意 tails 不是一条真实的 LIS，还原方案需另记前驱。</p></details>
    <details class="card qa"><summary>编辑距离和 LCS 的关系？</summary>
      <p>同属双串 DP：dp[i][j] 对齐两串前缀。编辑距离允许增/删/改三操作取 min+1，LCS 只在字符相等时 +1、否则取 max。模板一致，转移不同。</p></details>
  </div>
</template>

<style scoped>
.table-wrap { overflow-x: auto; }
.dp-table { border-collapse: collapse; margin: 6px 0; font-size: 14px; }
.dp-table th, .dp-table td { border: 1px solid var(--border); padding: 7px 11px; text-align: center; min-width: 44px; }
.dp-table th { background: var(--panel-2); color: var(--muted); font-weight: 600; white-space: nowrap; }
.dp-table td { background: var(--panel); font-variant-numeric: tabular-nums; }
.dp-table td.cur { background: var(--active); color: #111; font-weight: 800; }
.dp-table td.src { background: var(--compare); color: #111; font-weight: 700; }
.stack-row { margin: 4px 0 8px; color: var(--muted); display: flex; flex-wrap: wrap; gap: 6px; align-items: center; }
.chip { background: var(--panel-2); border: 1px solid var(--border); border-radius: 999px; padding: 2px 11px; color: var(--text); font-weight: 600; }
.chip.picked { background: var(--done); color: #111; border-color: var(--done); }
.result { color: var(--done); font-weight: 700; }
.card { background: var(--panel); border: 1px solid var(--border); border-radius: 10px; padding: 10px 16px; margin-bottom: 8px; }
.qa summary { cursor: pointer; font-weight: 600; }
</style>
