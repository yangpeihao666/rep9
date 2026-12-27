<script setup lang="ts">
// 专题8：字符串匹配 —— KMP next 构建与双行对齐匹配
import { computed, ref } from 'vue'
import Player from '../components/Player.vue'
import type { StepFrame } from '../engine/types'
import { computeNext, kmpBuildFrames, kmpSearchFrames, type KmpSnap } from '../algorithms/string'

type Mode = 'build' | 'search'
const mode = ref<Mode>('search')
const text = ref('abababaca')
const pattern = ref('ababaca')

const TITLES: Record<Mode, string> = { build: '构建 next 数组', search: 'KMP 匹配过程' }
const PSEUDO: Record<Mode, string[]> = {
  build: ['next[0]=0，j=0', '失配：j=next[j-1] 回退', '相等：j++，next[i]=j', 'j=0 且不等：next[i]=0', '构建完成 O(m)'],
  search: ['i 扫文本，j=已匹配长度', '失配：j=next[j-1]，i 不回退', '相等：i、j 同步前进', 'j=m：记录位置，j=next[j-1] 继续', '结束 O(n+m)'],
}
const PRESETS = [
  { label: '经典：abababaca / ababaca', text: 'abababaca', pattern: 'ababaca' },
  { label: '重叠匹配：aaaaa / aaa', text: 'aaaaa', pattern: 'aaa' },
  { label: '中文：我爱北京天安门 / 北京', text: '我爱北京天安门', pattern: '北京' },
  { label: '无匹配：hello world / xyz', text: 'hello world', pattern: 'xyz' },
]

const cleanText = computed(() => text.value.slice(0, 24))
const cleanPattern = computed(() => pattern.value.slice(0, 12))
const frames = computed<StepFrame<unknown>[]>(() =>
  mode.value === 'build'
    ? kmpBuildFrames(cleanPattern.value || 'a')
    : kmpSearchFrames(cleanText.value || 'a', cleanPattern.value || 'a'),
)
const asKmp = (f: StepFrame<unknown>) => f.data as KmpSnap

// 文本行每个字符的样式
const textClass = (f: StepFrame<unknown>, idx: number) => {
  const s = asKmp(f)
  if (s.matches.some((m) => idx >= m && idx < m + s.pattern.length)) return 'matched'
  if (idx === s.i) return 'cur'
  if (idx >= s.offset && idx < s.i) return 'ok'
  return ''
}
// 模式行（已按 offset 缩进）每个字符的样式
const patClass = (f: StepFrame<unknown>, idx: number) => {
  const s = asKmp(f)
  if (idx === s.j && s.j < s.pattern.length) return 'cur'
  if (idx < s.j) return 'ok'
  return ''
}
</script>

<template>
  <div>
    <p class="page-sub">KMP 的核心：失配时文本指针 i 永不回退，靠 next 数组告诉模式串「该滑多远」。</p>

    <div class="tabs">
      <button v-for="(t, m) in TITLES" :key="m" class="btn" :class="{ active: mode === m }" @click="mode = m as Mode">{{ t }}</button>
    </div>

    <div class="toolbar">
      <label>文本（≤24 字）<input v-model="text" type="text" maxlength="24" size="20" /></label>
      <label>模式串（≤12 字）<input v-model="pattern" type="text" maxlength="12" size="14" /></label>
      <select @change="(e) => { const p = PRESETS[Number((e.target as HTMLSelectElement).value)]; text = p.text; pattern = p.pattern }">
        <option v-for="(p, i) in PRESETS" :key="i" :value="i">{{ p.label }}</option>
      </select>
      <span class="hint">绿=已匹配前缀，橙=正在比较，亮绿=已找到的匹配</span>
    </div>

    <Player :frames="frames" :title="TITLES[mode]" :pseudocode="PSEUDO[mode]">
      <template #default="{ frame }">
        <div class="align-wrap">
          <!-- 文本行（构建阶段显示模式串自身） -->
          <div class="row">
            <span class="row-label">{{ mode === 'build' ? '模式串' : '文本' }}</span>
            <span v-for="(ch, i) in asKmp(frame).text.split('')" :key="i" class="ch" :class="textClass(frame, i)">
              {{ ch }}<small>{{ i }}</small>
            </span>
          </div>
          <!-- 模式行：按 offset 缩进对齐 -->
          <div class="row">
            <span class="row-label">模式串</span>
            <span v-for="k in asKmp(frame).offset" :key="'pad' + k" class="ch pad"></span>
            <span v-for="(ch, i) in asKmp(frame).pattern.split('')" :key="i" class="ch" :class="patClass(frame, i)">
              {{ ch }}<small>{{ i }}</small>
            </span>
          </div>
          <!-- next 数组行 -->
          <div class="row">
            <span class="row-label">next</span>
            <span v-for="k in asKmp(frame).offset" :key="'pad2' + k" class="ch pad"></span>
            <span v-for="(v, i) in asKmp(frame).next" :key="i" class="ch next-cell"
              :class="{ cur: mode === 'build' && i === asKmp(frame).i }">
              {{ v ?? '·' }}<small>{{ i }}</small>
            </span>
          </div>
          <p class="info">
            i={{ asKmp(frame).i }}，j（已匹配长度）={{ asKmp(frame).j }}，模式串偏移={{ asKmp(frame).offset }}
            <span v-if="asKmp(frame).matches.length">；已找到位置 [{{ asKmp(frame).matches.join(', ') }}]</span>
          </p>
        </div>
      </template>
    </Player>

    <p class="hint">当前模式串 "{{ cleanPattern }}" 的 next = [{{ computeNext(cleanPattern).join(', ') }}]：
      next[k] 表示模式串前 k+1 个字符的最长相等真前后缀长度。</p>

    <h2>复杂度</h2>
    <table class="complexity complexity-table">
      <thead><tr><th>算法</th><th>预处理</th><th>匹配</th><th>最坏场景</th></tr></thead>
      <tbody>
        <tr><td>朴素匹配</td><td>—</td><td>O(n·m)</td><td>text=aaaa…ab，pattern=aaab</td></tr>
        <tr><td>KMP</td><td>O(m) 建 next</td><td>O(n+m)</td><td>无退化，i 只走一遍</td></tr>
        <tr><td>Boyer-Moore</td><td>O(m+字母表)</td><td>平均 O(n/m)</td><td>实际文本搜索最快（grep 系）</td></tr>
        <tr><td>Rabin-Karp</td><td>O(m)</td><td>平均 O(n+m)</td><td>哈希碰撞退化；适合多模式</td></tr>
      </tbody>
    </table>

    <h2>要点</h2>
    <ul class="points">
      <li>next 数组的含义：已匹配部分中「最长相等真前后缀」——失配后这段不用重比，直接复用。</li>
      <li>构建 next 就是「模式串与自身做 KMP」，代码与匹配阶段几乎同构，这是理解 KMP 的钥匙。</li>
      <li>不同教材 next 定义差一位（有的整体右移、首项 -1），面试先声明自己用的是 π 函数定义。</li>
      <li>找全部匹配（含重叠）：匹配成功后 j 回退到 next[m-1] 继续，而不是清零。</li>
    </ul>

    <h2>面试题</h2>
    <details class="card qa"><summary>手算 "ababaca" 的 next 数组？</summary>
      <p>逐位求最长相等真前后缀：a→0，ab→0，aba→1（"a"），abab→2（"ab"），ababa→3（"aba"），ababac→0，ababaca→1。结果 [0,0,1,2,3,0,1]，可在上方构建模式逐步验证。</p></details>
    <details class="card qa"><summary>判断字符串是否由重复子串构成，怎么用 next？</summary>
      <p>设 n 为长度、k=next[n-1]，若 k&gt;0 且 n % (n-k) == 0，则由长度 n-k 的子串重复构成。原理：最小周期 = n - 最长相等前后缀。</p></details>
    <details class="card qa"><summary>Java 中 String.indexOf 用什么算法？</summary>
      <p>JDK 实现是朴素匹配的优化版（先找首字符再逐字比），并非 KMP；一般文本够快，构造的恶意输入可退化到 O(n·m)。</p></details>
    <details class="card qa"><summary>多模式串匹配（如敏感词过滤）用什么？</summary>
      <p>AC 自动机 = Trie + 失配指针（KMP 的 next 思想推广到树上），一次扫描找全部模式串，O(n + 匹配总数)。</p></details>
  </div>
</template>

<style scoped>
.align-wrap { overflow-x: auto; padding: 6px 0; }
.row { display: flex; align-items: stretch; gap: 3px; margin: 5px 0; }
.row-label { width: 52px; flex: 0 0 52px; color: var(--muted); font-size: 13px; display: flex; align-items: center; }
.ch {
  width: 34px; flex: 0 0 34px; padding: 5px 0 2px; text-align: center;
  border: 1px solid var(--border); border-radius: 6px; background: var(--panel);
  font-family: ui-monospace, Menlo, monospace; font-size: 16px; font-weight: 700;
  display: flex; flex-direction: column; line-height: 1.25;
}
.ch small { font-size: 10px; font-weight: 400; color: var(--muted); }
.ch.pad { border-color: transparent; background: transparent; }
.ch.ok { background: var(--accent-dim); border-color: var(--accent); }
.ch.cur { background: var(--active); color: #111; border-color: var(--active); }
.ch.cur small { color: #444; }
.ch.matched { background: var(--done); color: #111; border-color: var(--done); }
.ch.matched small { color: #333; }
.next-cell { font-size: 14px; color: var(--accent); }
.info { color: var(--muted); margin: 8px 0 0; }
.card { background: var(--panel); border: 1px solid var(--border); border-radius: 10px; padding: 10px 16px; margin-bottom: 8px; }
.qa summary { cursor: pointer; font-weight: 600; }
</style>
