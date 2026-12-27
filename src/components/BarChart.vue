<script setup lang="ts">
/** 柱状图（SVG 手写）：排序等专题共用。颜色：橙=操作中，紫=比较中，绿=已就位。 */
import { computed } from 'vue'

const props = defineProps<{
  data: number[]
  active?: number[]
  compare?: number[]
  done?: number[]
}>()

const SLOT = 30
const H = 210
const width = computed(() => Math.max(1, props.data.length) * SLOT)
const max = computed(() => Math.max(1, ...props.data))

function color(i: number): string {
  if (props.done?.includes(i)) return 'var(--done)'
  if (props.active?.includes(i)) return 'var(--active)'
  if (props.compare?.includes(i)) return 'var(--compare)'
  return 'var(--bar)'
}
function barH(v: number): number {
  return Math.max(3, (v / max.value) * (H - 28))
}
</script>

<template>
  <svg
    class="bars"
    :viewBox="`0 0 ${width} ${H}`"
    role="img"
    aria-label="数组柱状图"
  >
    <g v-for="(v, i) in data" :key="i">
      <rect
        :x="i * SLOT + 3"
        :y="H - 20 - barH(v)"
        :width="SLOT - 6"
        :height="barH(v)"
        rx="3"
        :fill="color(i)"
      />
      <text
        v-if="data.length <= 32"
        :x="i * SLOT + SLOT / 2"
        :y="H - 5"
        text-anchor="middle"
        class="bar-label"
      >{{ v }}</text>
    </g>
  </svg>
</template>

<style scoped>
.bars {
  width: 100%;
  height: auto;
  max-height: 260px;
  display: block;
}
.bar-label {
  fill: var(--muted);
  font-size: 11px;
  font-variant-numeric: tabular-nums;
}
</style>
