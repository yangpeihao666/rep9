import { defineAsyncComponent, type Component } from 'vue'

/**
 * 页面注册表：左侧导航与 hash 路由（#/id）都由它驱动。
 * 三层结构：L1 入门（原八专题）→ L2 进阶 → L3 深入/实战。
 * 新增专题 = 在对应层数组里加一项，组件用 defineAsyncComponent 懒加载。
 */
export type Level = 'L1' | 'L2' | 'L3'

export interface LevelMeta {
  level: Level
  /** 导航分组名 */
  group: string
  /** 前置要求 */
  prereq: string
  /** 预计时长 */
  duration: string
  /** 过关标准 */
  pass: string
}

export const LEVELS: LevelMeta[] = [
  {
    level: 'L1',
    group: 'L1 入门',
    prereq: 'Java 基础语法与集合（ArrayList/HashMap）',
    duration: '约 4 周（学习路线 D1~D28）',
    pass: '八专题核心代码默写过关，面试问答能口述，简单题 10 分钟内定套路',
  },
  {
    level: 'L2',
    group: 'L2 进阶',
    prereq: 'L1 过关（尤其排序/查找/线性结构/图基础）',
    duration: '约 2 周（学习路线 D29~D42）',
    pass: '双指针/窗口/单调结构/并查集/前缀差分/二分答案模板默写，中等题 20 分钟独立写完',
  },
  {
    level: 'L3',
    group: 'L3 深入/实战',
    prereq: 'L2 过关 + L1 的树/DP/KMP',
    duration: '约 2 周（学习路线 D43~D56）',
    pass: '线段树/树状数组/AC 自动机/状压 DP 能讲清原理，识别信号训练满分，困难题 35 分钟有完整思路',
  },
]

export interface PageEntry {
  /** 路由 id，hash 形如 #/sorting */
  id: string
  /** 导航与页头标题 */
  title: string
  /** 所属层级 */
  level: Level
  /** 导航分组名（由层级决定） */
  group: string
  component: Component
}

const groupOf = (level: Level) => LEVELS.find((l) => l.level === level)!.group
const page = (
  id: string,
  title: string,
  level: Level,
  load: () => Promise<Component>,
): PageEntry => ({
  id,
  title,
  level,
  group: groupOf(level),
  component: defineAsyncComponent(load),
})

export const pages: PageEntry[] = [
  // ---- L1 入门：原八专题归位 ----
  page('sorting', '排序算法', 'L1', () => import('./SortingPage.vue')),
  page('search', '查找算法', 'L1', () => import('./SearchPage.vue')),
  page('linear', '线性结构', 'L1', () => import('./LinearPage.vue')),
  page('tree', '树与二叉搜索树', 'L1', () => import('./TreePage.vue')),
  page('graph', '图算法', 'L1', () => import('./GraphPage.vue')),
  page('dp', '动态规划', 'L1', () => import('./DpPage.vue')),
  page('backtrack', '回溯与贪心', 'L1', () => import('./BacktrackPage.vue')),
  page('string', '字符串 KMP', 'L1', () => import('./StringPage.vue')),
  // ---- L2 进阶 ----
  page('pointers', '双指针与滑动窗口', 'L2', () => import('./PointersPage.vue')),
  page('monotonic', '单调栈与单调队列', 'L2', () => import('./MonotonicPage.vue')),
  page('union-find', '并查集', 'L2', () => import('./UnionFindPage.vue')),
  page('prefix', '前缀和与差分', 'L2', () => import('./PrefixPage.vue')),
  page('binary-answer', '二分答案', 'L2', () => import('./BinaryAnswerPage.vue')),
  // ---- L3 深入/实战 ----
  page('segment-tree', '线段树与树状数组', 'L3', () => import('./SegmentTreePage.vue')),
  page('ac-automaton', 'AC 自动机', 'L3', () => import('./AcAutomatonPage.vue')),
  page('dp-advanced', 'DP 优化', 'L3', () => import('./DpAdvancedPage.vue')),
  page('graph-advanced', '图进阶', 'L3', () => import('./GraphAdvancedPage.vue')),
  page('training', '题型综合训练', 'L3', () => import('./TrainingPage.vue')),
]
