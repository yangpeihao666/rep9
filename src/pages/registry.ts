import { defineAsyncComponent, type Component } from 'vue'

/**
 * 页面注册表：左侧导航与 hash 路由（#/id）都由它驱动。
 * 新增专题 = 在数组里加一项，组件用 defineAsyncComponent 懒加载。
 */
export interface PageEntry {
  /** 路由 id，hash 形如 #/sorting */
  id: string
  /** 导航与页头标题 */
  title: string
  /** 导航分组名 */
  group: string
  component: Component
}

export const pages: PageEntry[] = [
  {
    id: 'sorting',
    title: '排序算法',
    group: '基础专题',
    component: defineAsyncComponent(() => import('./SortingPage.vue')),
  },
  {
    id: 'search',
    title: '查找算法',
    group: '基础专题',
    component: defineAsyncComponent(() => import('./SearchPage.vue')),
  },
  {
    id: 'linear',
    title: '线性结构',
    group: '基础专题',
    component: defineAsyncComponent(() => import('./LinearPage.vue')),
  },
  {
    id: 'tree',
    title: '树与二叉搜索树',
    group: '进阶专题',
    component: defineAsyncComponent(() => import('./TreePage.vue')),
  },
  {
    id: 'graph',
    title: '图算法',
    group: '进阶专题',
    component: defineAsyncComponent(() => import('./GraphPage.vue')),
  },
  {
    id: 'dp',
    title: '动态规划',
    group: '进阶专题',
    component: defineAsyncComponent(() => import('./DpPage.vue')),
  },
  {
    id: 'backtrack',
    title: '回溯与贪心',
    group: '进阶专题',
    component: defineAsyncComponent(() => import('./BacktrackPage.vue')),
  },
  {
    id: 'string',
    title: '字符串 KMP',
    group: '进阶专题',
    component: defineAsyncComponent(() => import('./StringPage.vue')),
  },
]
