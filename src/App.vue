<script setup lang="ts">
/**
 * 应用外壳：左侧导航 + 手动 hash 路由（#/sorting 等），不引 vue-router。
 * 导航按 L1 入门 / L2 进阶 / L3 深入实战三层分组，顺序由 pages/registry.ts 决定；
 * 每组下方标注预计时长，页头显示当前专题所属层级。
 */
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { LEVELS, pages } from './pages/registry'

function idFromHash(): string {
  const id = location.hash.replace(/^#\/?/, '')
  return pages.some((p) => p.id === id) ? id : pages[0].id
}

const currentId = ref(idFromHash())
const current = computed(() => pages.find((p) => p.id === currentId.value) ?? pages[0])

/** 按 group 聚合导航，保持注册顺序 */
const groups = computed(() =>
  LEVELS.map((meta) => ({
    name: meta.group,
    duration: meta.duration,
    pass: meta.pass,
    items: pages.filter((p) => p.level === meta.level),
  })),
)
const currentLevel = computed(() => LEVELS.find((l) => l.level === current.value.level)!)

function onHashChange() {
  currentId.value = idFromHash()
  window.scrollTo({ top: 0 })
}
onMounted(() => window.addEventListener('hashchange', onHashChange))
onBeforeUnmount(() => window.removeEventListener('hashchange', onHashChange))
</script>

<template>
  <div class="layout">
    <aside class="sidebar">
      <p class="logo">算法可视化实验室</p>
      <p class="logo-sub">Vue3 · 手写 SVG · 单步动画</p>
      <nav>
        <template v-for="g in groups" :key="g.name">
          <div class="nav-group" :title="`过关标准：${g.pass}`">{{ g.name }}</div>
          <div class="nav-group-sub">{{ g.duration }}</div>
          <a
            v-for="p in g.items"
            :key="p.id"
            class="nav-item"
            :class="{ active: p.id === currentId }"
            :href="`#/${p.id}`"
          >{{ p.title }}</a>
        </template>
      </nav>
    </aside>
    <main class="main">
      <div class="page-head">
        <span class="level-badge">{{ currentLevel.group }}</span>
        <h1>{{ current.title }}</h1>
        <span class="page-head-sub">前置：{{ currentLevel.prereq }} · {{ currentLevel.duration }}</span>
      </div>
      <component :is="current.component" :key="current.id" />
    </main>
  </div>
</template>

<style scoped>
.nav-group-sub { color: var(--muted); font-size: 11px; margin: 0 6px 4px; opacity: 0.8; }
.page-head { display: flex; align-items: baseline; flex-wrap: wrap; gap: 10px; margin-bottom: 4px; }
.page-head h1 { margin: 0; }
.level-badge {
  background: var(--accent-dim); color: var(--accent); border: 1px solid var(--accent);
  border-radius: 999px; padding: 1px 12px; font-size: 13px; font-weight: 600; white-space: nowrap;
}
.page-head-sub { color: var(--muted); font-size: 13px; }
</style>
