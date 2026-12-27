<script setup lang="ts">
/**
 * 通用播放器：所有专题共用。
 * 用法：
 *   <Player :frames="frames" title="冒泡排序" :pseudocode="code">
 *     <template #default="{ frame, index }"> …把 frame.data 画出来… </template>
 *   </Player>
 * 键盘：← 后退 / → 前进 / 空格 播放暂停（播放器聚焦时生效，点击播放器任意处即可聚焦）。
 */
import { computed, onBeforeUnmount, reactive, ref, watch } from 'vue'
import type { StepFrame } from '../engine/types'
import { createPlayer, SPEEDS, type Speed } from '../engine/player'

const props = defineProps<{
  frames: StepFrame<any>[]
  title: string
  pseudocode?: string[]
}>()

const player = createPlayer(props.frames.length)
// 把纯逻辑状态机镜像进 reactive，视图随之更新
const state = reactive({ ...player.state })
function sync() {
  Object.assign(state, player.state)
}

const frame = computed<StepFrame<any> | undefined>(() => props.frames[state.index])
const isFirst = computed(() => state.index <= 0)
const isLast = computed(() => props.frames.length === 0 || state.index >= props.frames.length - 1)

// frames 变化（换算法 / 换数据）→ 回到第 0 帧
watch(
  () => props.frames,
  (f) => {
    player.reset(f.length)
    sync()
    restartTimer()
  },
)

// ---- 定时器：playing 时按 intervalMs 推进 ----
let timer: ReturnType<typeof setInterval> | undefined
function restartTimer() {
  if (timer) clearInterval(timer)
  timer = undefined
  if (state.playing) {
    timer = setInterval(() => {
      player.tick()
      sync()
      if (!state.playing) restartTimer()
    }, player.intervalMs)
  }
}
onBeforeUnmount(() => timer && clearInterval(timer))

function toggle() {
  player.toggle()
  sync()
  restartTimer()
}
function step(dir: 1 | -1) {
  player.pause()
  if (dir === 1) player.next()
  else player.prev()
  sync()
  restartTimer()
}
function onSeek(e: Event) {
  player.seek(Number((e.target as HTMLInputElement).value))
  sync()
}
function onSpeed(e: Event) {
  player.setSpeed(Number((e.target as HTMLSelectElement).value) as Speed)
  sync()
  restartTimer()
}

// ---- 键盘步进 ----
const root = ref<HTMLElement>()
function onKeydown(e: KeyboardEvent) {
  if (e.key === 'ArrowRight') {
    e.preventDefault()
    step(1)
  } else if (e.key === 'ArrowLeft') {
    e.preventDefault()
    step(-1)
  } else if (e.key === ' ') {
    // 避免空格触发聚焦按钮的默认点击
    if ((e.target as HTMLElement)?.tagName !== 'BUTTON') {
      e.preventDefault()
      toggle()
    }
  }
}
</script>

<template>
  <section ref="root" class="player" tabindex="0" @keydown="onKeydown">
    <header class="player-head">
      <h3>{{ title }}</h3>
      <span class="player-pos">
        第 {{ frames.length === 0 ? 0 : state.index + 1 }} / {{ frames.length }} 步
      </span>
    </header>

    <div class="player-stage">
      <slot v-if="frame" :frame="frame" :index="state.index" />
      <p v-else class="player-empty">暂无步骤</p>
    </div>

    <p class="player-desc">{{ frame?.description ?? '' }}</p>

    <div v-if="frame?.counters" class="player-counters">
      <span v-for="(v, k) in frame.counters" :key="k" class="counter-chip">
        {{ k }} <strong>{{ v }}</strong>
      </span>
    </div>

    <ol v-if="pseudocode?.length" class="pseudocode">
      <li
        v-for="(line, i) in pseudocode"
        :key="i"
        :class="{ hl: frame?.codeLine === i }"
      >{{ line }}</li>
    </ol>

    <div class="player-controls">
      <button type="button" :disabled="isFirst" title="回到开头" @click="player.seek(0); sync()">⏮</button>
      <button type="button" :disabled="isFirst" title="上一步 (←)" @click="step(-1)">◀ 上一步</button>
      <button type="button" class="primary" :disabled="frames.length === 0" title="播放/暂停 (空格)" @click="toggle">
        {{ state.playing ? '⏸ 暂停' : '▶ 播放' }}
      </button>
      <button type="button" :disabled="isLast" title="下一步 (→)" @click="step(1)">下一步 ▶</button>
      <button type="button" :disabled="isLast" title="跳到结尾" @click="player.seek(frames.length - 1); sync()">⏭</button>
      <input
        class="seek"
        type="range"
        min="0"
        :max="Math.max(0, frames.length - 1)"
        :value="state.index"
        :disabled="frames.length === 0"
        aria-label="进度"
        @input="onSeek"
      />
      <label class="speed">
        速度
        <select :value="state.speed" @change="onSpeed">
          <option v-for="s in SPEEDS" :key="s" :value="s">{{ s }}x</option>
        </select>
      </label>
    </div>
  </section>
</template>

<style scoped>
.player {
  background: var(--panel);
  border: 1px solid var(--border);
  border-radius: 12px;
  padding: 16px 18px;
  outline: none;
}
.player:focus-visible {
  border-color: var(--accent);
}
.player-head {
  display: flex;
  justify-content: space-between;
  align-items: baseline;
  gap: 12px;
}
.player-head h3 {
  margin: 0;
  font-size: 17px;
}
.player-pos {
  color: var(--muted);
  font-size: 13px;
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}
.player-stage {
  margin: 12px 0 4px;
  min-height: 120px;
}
.player-empty {
  color: var(--muted);
  text-align: center;
  padding: 40px 0;
}
.player-desc {
  min-height: 1.6em;
  margin: 8px 0;
  color: var(--text);
  font-size: 15px;
}
.player-counters {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin: 6px 0 10px;
}
.counter-chip {
  background: var(--panel-2);
  border: 1px solid var(--border);
  border-radius: 999px;
  padding: 2px 12px;
  font-size: 13px;
  color: var(--muted);
}
.counter-chip strong {
  color: var(--accent);
  font-variant-numeric: tabular-nums;
}
.pseudocode {
  margin: 8px 0 12px;
  padding: 10px 14px 10px 40px;
  background: var(--code-bg);
  border: 1px solid var(--border);
  border-radius: 8px;
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  font-size: 13px;
  line-height: 1.7;
  color: var(--muted);
  overflow-x: auto;
  white-space: pre;
}
.pseudocode li {
  padding: 0 6px;
  border-radius: 4px;
}
.pseudocode li.hl {
  background: var(--accent-dim);
  color: var(--text);
}
.player-controls {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
}
.player-controls button {
  background: var(--panel-2);
  color: var(--text);
  border: 1px solid var(--border);
  border-radius: 8px;
  padding: 7px 14px;
  font-size: 14px;
  cursor: pointer;
}
.player-controls button:hover:not(:disabled) {
  border-color: var(--accent);
}
.player-controls button:disabled {
  opacity: 0.4;
  cursor: not-allowed;
}
.player-controls button.primary {
  background: var(--accent);
  border-color: var(--accent);
  color: #0b1020;
  font-weight: 600;
  min-width: 96px;
}
.seek {
  flex: 1 1 160px;
  accent-color: var(--accent);
}
.speed {
  color: var(--muted);
  font-size: 13px;
  display: flex;
  align-items: center;
  gap: 6px;
}
.speed select {
  background: var(--panel-2);
  color: var(--text);
  border: 1px solid var(--border);
  border-radius: 6px;
  padding: 5px 6px;
}
</style>
