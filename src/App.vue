<script setup lang="ts">
/**
 * 应用外壳：左侧导航 + 手动 hash 路由（#/sorting 等），不引 vue-router。
 * 导航分组与顺序完全由 pages/registry.ts 决定。
 */
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { pages } from './pages/registry'

function idFromHash(): string {
  const id = location.hash.replace(/^#\/?/, '')
  return pages.some((p) => p.id === id) ? id : pages[0].id
}

const currentId = ref(idFromHash())
const current = computed(() => pages.find((p) => p.id === currentId.value) ?? pages[0])

/** 按 group 聚合导航，保持注册顺序 */
const groups = computed(() => {
  const map = new Map<string, typeof pages>()
  for (const p of pages) {
    if (!map.has(p.group)) map.set(p.group, [])
    map.get(p.group)!.push(p)
  }
  return [...map.entries()].map(([name, items]) => ({ name, items }))
})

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
          <div class="nav-group">{{ g.name }}</div>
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
      <component :is="current.component" :key="current.id" />
    </main>
  </div>
</template>
