<script setup lang="ts">
// L3 专题18：题型综合训练 —— 分级题单 + 识别信号训练模式（选套路判分）
import { computed, ref } from 'vue'
import {
  PROBLEM_SETS, SIGNAL_QUESTIONS, TEMPLATE_CARDS, scoreSignalQuiz,
} from '../algorithms/training'

const answers = ref<number[]>(Array(SIGNAL_QUESTIONS.length).fill(-1))
const submitted = ref(false)
const score = computed(() => scoreSignalQuiz(answers.value))
const answeredCount = computed(() => answers.value.filter((a) => a >= 0).length)

function pick(qi: number, oi: number) {
  if (submitted.value) return
  answers.value[qi] = oi
}
function reset() {
  answers.value = Array(SIGNAL_QUESTIONS.length).fill(-1)
  submitted.value = false
}
function optionClass(qi: number, oi: number): string {
  if (!submitted.value) return answers.value[qi] === oi ? 'picked' : ''
  if (oi === SIGNAL_QUESTIONS[qi].answer) return 'right'
  if (answers.value[qi] === oi) return 'wrong'
  return ''
}
</script>

<template>
  <div>
    <p class="page-sub">L3 实战 · 题型综合训练：先练「读题 30 秒认信号、定套路」，再按难度刷题单。识别信号训练共 {{ SIGNAL_QUESTIONS.length }} 题，选完点交卷判分；题单每题标注题型与识别信号，可跳转对应演示页复习。</p>

    <h2>识别信号训练</h2>
    <div class="toolbar">
      <span class="hint">已答 {{ answeredCount }} / {{ SIGNAL_QUESTIONS.length }} 题</span>
      <button class="btn active" :disabled="submitted" @click="submitted = true">交卷判分</button>
      <button class="btn" @click="reset">重做</button>
      <strong v-if="submitted" class="score">得分 {{ score }} / {{ SIGNAL_QUESTIONS.length }}{{ score === SIGNAL_QUESTIONS.length ? '，满分——信号识别过关' : score >= SIGNAL_QUESTIONS.length * 0.75 ? '，接近过关，错题回演示页补' : '，先回 L2/L3 演示页再练' }}</strong>
    </div>

    <div v-for="(q, qi) in SIGNAL_QUESTIONS" :key="qi" class="quiz-card">
      <p class="stem"><strong>第 {{ qi + 1 }} 题</strong>：{{ q.stem }}</p>
      <div class="options">
        <button v-for="(opt, oi) in q.options" :key="oi" class="btn option"
          :class="optionClass(qi, oi)" @click="pick(qi, oi)">
          {{ 'ABCD'[oi] }}. {{ opt }}
        </button>
      </div>
      <p v-if="submitted" class="explain">
        {{ answers[qi] === q.answer ? '✓ 答对。' : '✗ 答错。' }}{{ q.explain }}
        <a :href="`#/${q.pageId}`">回演示页 →</a>
      </p>
    </div>

    <h2>套路模板速查</h2>
    <table class="complexity">
      <thead><tr><th>套路</th><th>识别信号</th><th>骨架一句话</th></tr></thead>
      <tbody>
        <tr v-for="t in TEMPLATE_CARDS" :key="t.name">
          <td>{{ t.name }}</td><td>{{ t.signal }}</td><td>{{ t.skeleton }}</td>
        </tr>
      </tbody>
    </table>
    <p class="hint">完整 Java 模板见讲义 docs/18-题型综合训练.md，考前默写一遍骨架。</p>

    <h2>分级题单</h2>
    <template v-for="set in PROBLEM_SETS" :key="set.level">
      <h3>{{ set.level }}（{{ set.problems.length }} 题）</h3>
      <p class="hint">过关标准：{{ set.pass }}</p>
      <table class="complexity">
        <thead><tr><th>题目</th><th>题型</th><th>识别信号</th><th>复习</th></tr></thead>
        <tbody>
          <tr v-for="p in set.problems" :key="p.name">
            <td>{{ p.name }}</td>
            <td>{{ p.type }}</td>
            <td>{{ p.signal }}</td>
            <td><a :href="`#/${p.pageId}`">演示页</a></td>
          </tr>
        </tbody>
      </table>
    </template>

    <h2>训练方法</h2>
    <ul class="points">
      <li>每题先遮住题型列，只看题目与信号自问「套什么」，再对照；认错信号的题记进错题本。</li>
      <li>限时：简单 10 分钟、中等 20 分钟、困难 35 分钟；超时先看信号提示再想 10 分钟，还不行看讲义模板并标记重做。</li>
      <li>写完必做三件事：口述复杂度、构造边界用例（空/单元素/全相同）、说一句最坏情况。</li>
      <li>每周重做识别信号训练一次，目标满分且每题 30 秒内选出；错题对应专题回演示页重播。</li>
    </ul>
  </div>
</template>

<style scoped>
.quiz-card {
  background: var(--panel); border: 1px solid var(--border);
  border-radius: 10px; padding: 12px 16px; margin: 10px 0;
}
.stem { margin: 0 0 10px; }
.options { display: flex; flex-wrap: wrap; gap: 8px; }
.option.picked { background: var(--accent-dim); border-color: var(--accent); color: var(--accent); }
.option.right { background: var(--done); border-color: var(--done); color: #111; font-weight: 600; }
.option.wrong { background: var(--danger); border-color: var(--danger); color: #fff; }
.explain { color: var(--muted); margin: 10px 0 0; }
.score { color: var(--accent); }
</style>
