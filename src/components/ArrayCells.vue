<script setup lang="ts">
/**
 * 通用格子行：L2/L3 各专题共用的数组/字符串渲染。
 * 每格可带状态色（active/compare/done/window/dim/danger）与下方指针标注。
 */
export interface Cell {
  label: string | number
  /** 格子内小字（如下标） */
  sub?: string
  state?: 'active' | 'compare' | 'done' | 'window' | 'dim' | 'danger' | ''
  /** 格子下方指针名（如 lo / left / slow），多个用 / 连接 */
  pointer?: string
}
defineProps<{ cells: Cell[]; rowLabel?: string }>()
</script>

<template>
  <div class="cells-row">
    <span v-if="rowLabel" class="row-label">{{ rowLabel }}</span>
    <span v-for="(c, i) in cells" :key="i" class="cell-wrap">
      <span class="cell" :class="c.state">
        {{ c.label }}<small v-if="c.sub !== undefined">{{ c.sub }}</small>
      </span>
      <span class="pointer">{{ c.pointer ?? '' }}</span>
    </span>
  </div>
</template>

<style scoped>
.cells-row { display: flex; align-items: flex-start; gap: 3px; margin: 5px 0; overflow-x: auto; padding-bottom: 2px; }
.row-label { width: 64px; flex: 0 0 64px; color: var(--muted); font-size: 13px; padding-top: 8px; }
.cell-wrap { display: flex; flex-direction: column; align-items: center; flex: 0 0 auto; }
.cell {
  min-width: 38px; padding: 5px 4px 2px; text-align: center;
  border: 1px solid var(--border); border-radius: 6px; background: var(--panel);
  font-family: ui-monospace, Menlo, monospace; font-size: 15px; font-weight: 700;
  display: flex; flex-direction: column; line-height: 1.25;
}
.cell small { font-size: 10px; font-weight: 400; color: var(--muted); }
.cell.window { background: var(--accent-dim); border-color: var(--accent); }
.cell.compare { background: var(--compare); color: #111; border-color: var(--compare); }
.cell.compare small { color: #333; }
.cell.active { background: var(--active); color: #111; border-color: var(--active); }
.cell.active small { color: #444; }
.cell.done { background: var(--done); color: #111; border-color: var(--done); }
.cell.done small { color: #333; }
.cell.danger { background: var(--danger); color: #fff; border-color: var(--danger); }
.cell.dim { opacity: 0.35; }
.pointer { font-size: 11px; color: var(--accent); min-height: 1.2em; font-family: ui-monospace, Menlo, monospace; }
</style>
