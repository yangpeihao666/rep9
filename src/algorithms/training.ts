// L3 专题18：题型综合训练 —— 分级题单 + 识别信号训练数据（纯数据与判分逻辑）

export type Difficulty = '简单' | '中等' | '困难'

export interface TrainingProblem {
  name: string
  /** 题型（套路名） */
  type: string
  /** 识别信号：题面里看到什么就该想到这个套路 */
  signal: string
  /** 对应演示页路由 id（#/id） */
  pageId: string
}

export interface ProblemSet {
  level: Difficulty
  /** 过关标准 */
  pass: string
  problems: TrainingProblem[]
}

/** 按难度分级题单：每题标注题型与识别信号，先认信号再想解法 */
export const PROBLEM_SETS: ProblemSet[] = [
  {
    level: '简单',
    pass: '每题 10 分钟内说出套路并写出骨架，边界（空/单元素）不漏',
    problems: [
      { name: '两数之和', type: '哈希', signal: '无序数组找配对 → 一次遍历查补数', pageId: 'linear' },
      { name: '有效的括号', type: '栈', signal: '成对匹配、嵌套结构 → 栈', pageId: 'linear' },
      { name: '反转链表', type: '链表三指针', signal: '原地改指针方向 → prev/cur/next', pageId: 'linear' },
      { name: '搜索插入位置', type: '二分 lowerBound', signal: '有序数组找位置 → 左闭右开二分', pageId: 'search' },
      { name: '二叉树的最大深度', type: 'DFS 递归', signal: '树的属性由子树合成 → 递归返回值', pageId: 'tree' },
      { name: '爬楼梯', type: '线性 DP', signal: '方案数 + 前两步决定 → dp[i]=dp[i-1]+dp[i-2]', pageId: 'dp' },
      { name: '合并两个有序链表', type: '双指针', signal: '两个有序序列合并 → 双指针取小 + dummy 头', pageId: 'pointers' },
      { name: '回文判断（字符串）', type: '对撞指针', signal: '首尾对称比较 → 左右夹逼', pageId: 'pointers' },
    ],
  },
  {
    level: '中等',
    pass: '每题 20 分钟内独立写完并自测 3 个用例，能口述复杂度与最坏情况',
    problems: [
      { name: '三数之和', type: '排序+对撞指针', signal: '找和为定值的组合 → 排序后固定一个、左右夹逼、去重', pageId: 'pointers' },
      { name: '无重复字符的最长子串', type: '滑动窗口', signal: '连续子串 + 最长 + 约束 → 右扩左缩', pageId: 'pointers' },
      { name: '每日温度', type: '单调栈', signal: '每个元素找右边第一个更大 → 递减栈结算', pageId: 'monotonic' },
      { name: '环形链表 II', type: '快慢指针', signal: '链表判环/找入口 → 快慢指针相遇后同速', pageId: 'pointers' },
      { name: '岛屿数量', type: '网格 DFS/BFS', signal: '网格连通块计数 → 染色沉没', pageId: 'graph' },
      { name: '课程表', type: '拓扑判环', signal: '依赖关系能否排完 → 入度法排不完即有环', pageId: 'graph-advanced' },
      { name: '省份数量', type: '并查集', signal: '连通分量个数 + 动态合并 → 并查集', pageId: 'union-find' },
      { name: '零钱兑换', type: '完全背包', signal: '凑金额最少个数、硬币可重复 → 正序一维 DP', pageId: 'dp-advanced' },
      { name: '爱吃香蕉的珂珂', type: '二分答案', signal: '最小可行值 + 可行性单调 → 对答案二分写 check', pageId: 'binary-answer' },
      { name: '和为 K 的子数组', type: '前缀和+哈希', signal: '连续子数组和计数 → 前缀和之差 + 哈希计数', pageId: 'prefix' },
    ],
  },
  {
    level: '困难',
    pass: '每题 35 分钟内给出正确思路与复杂度，代码可有小错但骨架与边界完整',
    problems: [
      { name: '最小覆盖子串', type: '滑动窗口', signal: '连续子串 + 最短 + 覆盖需求 → 凑齐后收缩到刚不满足', pageId: 'pointers' },
      { name: '滑动窗口最大值', type: '单调队列', signal: '固定窗口最值 → 双端队列维护递减', pageId: 'monotonic' },
      { name: '接雨水', type: '单调栈/双指针', signal: '凹槽积水、左右最高 → 单调栈结算或双指针夹逼', pageId: 'monotonic' },
      { name: '合并 K 个升序链表', type: '堆', signal: '多路有序合并 → 最小堆取头', pageId: 'tree' },
      { name: '编辑距离', type: '双串 DP', signal: '两串互相变换最少步数 → dp[i][j] 增删改三选一', pageId: 'dp' },
      { name: 'N 皇后', type: '回溯剪枝', signal: '所有摆法 + 约束 → 回溯 + 列/对角线占用标记', pageId: 'backtrack' },
      { name: '区域和检索（可修改）', type: '树状数组/线段树', signal: '区间查询 + 单点修改交替 → 前缀和失效，上树状数组', pageId: 'segment-tree' },
      { name: '敏感词过滤（多关键词）', type: 'AC 自动机', signal: '多模式串一次扫描 → Trie + fail 指针', pageId: 'ac-automaton' },
    ],
  },
]

export interface SignalQuestion {
  /** 题面特征描述（只给特征，不给题名） */
  stem: string
  options: string[]
  /** 正确选项下标 */
  answer: number
  explain: string
  pageId: string
}

/** 识别信号训练：给题面特征选套路，练的是「读题 30 秒定方向」 */
export const SIGNAL_QUESTIONS: SignalQuestion[] = [
  {
    stem: '有序数组中找两个数使其和等于 target，要求 O(n) 时间、O(1) 空间',
    options: ['哈希表查补数', '对撞指针左右夹逼', '二分查找逐个配对', '滑动窗口'],
    answer: 1,
    explain: '有序 + O(1) 空间是对撞指针的典型信号：和偏小右移 lo、偏大左移 hi，每步排除一个端点。哈希要 O(n) 空间。',
    pageId: 'pointers',
  },
  {
    stem: '求最长连续子串，要求子串内每个字符至多出现一次',
    options: ['动态规划填表', '回溯枚举子串', '滑动窗口右扩左缩', '单调栈'],
    answer: 2,
    explain: '「连续子串 + 最长 + 约束」就是滑动窗口：right 扩张，违反约束就 left 收缩，窗口状态用计数维护。',
    pageId: 'pointers',
  },
  {
    stem: '对每个位置求它右边第一个比它大的元素，n 达 10⁵',
    options: ['单调递减栈', '排序后二分', '双层循环暴力', '优先队列'],
    answer: 0,
    explain: '「右边第一个更大」是单调栈的招牌信号：递减栈存未结算下标，新元素更大时弹栈结算，O(n)。',
    pageId: 'monotonic',
  },
  {
    stem: '固定大小 k 的窗口滑过数组，输出每个窗口的最大值',
    options: ['每个窗口用堆重建', '单调队列（双端队列维护递减）', '线段树区间查询', '排序后取前 k'],
    answer: 1,
    explain: '固定窗口最值用单调队列 O(n)；堆要懒删除 O(n log k)，线段树 O(n log n)，都能做但不是最优信号。',
    pageId: 'monotonic',
  },
  {
    stem: '动态加边，随时询问两个节点是否连通、共有几个连通分量',
    options: ['每次 BFS 全图', '并查集（路径压缩+按秩合并）', 'Floyd 预处理', '拓扑排序'],
    answer: 1,
    explain: '「动态连通 + 分量个数」是并查集主场，近乎 O(1) 每次操作；BFS 每次 O(n+m) 太慢。',
    pageId: 'union-find',
  },
  {
    stem: '静态数组，多次询问任意区间 [l, r] 的元素和，数组不修改',
    options: ['线段树', '树状数组', '前缀和 O(1) 查询', '差分数组'],
    answer: 2,
    explain: '静态 + 区间和 = 前缀和，预处理 O(n) 查询 O(1)；一旦要修改才升级到树状数组/线段树。',
    pageId: 'prefix',
  },
  {
    stem: '多次对区间 [l, r] 整体加一个值，最后统一输出整个数组',
    options: ['差分数组，只改两端', '线段树懒标记', '逐个元素修改', '前缀和'],
    answer: 0,
    explain: '「多次区间加 + 最后还原」是差分信号：diff[l]+=v、diff[r+1]-=v，每次 O(1)。中途要查询才需要线段树。',
    pageId: 'prefix',
  },
  {
    stem: '求满足条件的最小速度/最小容量，且速度越大越容易满足',
    options: ['贪心模拟', '对答案二分 + check 判定', '动态规划', '双指针'],
    answer: 1,
    explain: '「最小可行值 + 可行性单调」是二分答案：把优化问题转成判定问题 check(mid)，二分收缩。',
    pageId: 'binary-answer',
  },
  {
    stem: '区间和查询与单点修改交替出现，各 10⁵ 次',
    options: ['前缀和', '差分数组', '树状数组 / 线段树', '分块打表'],
    answer: 2,
    explain: '查询与修改都频繁时前缀和每次修改 O(n) 失效；树状数组/线段树两者都 O(log n)。',
    pageId: 'segment-tree',
  },
  {
    stem: '文本中同时查找上千个关键词的全部出现位置',
    options: ['对每个关键词跑 KMP', 'AC 自动机一次扫描', '正则表达式 alternation', '滚动哈希逐个比'],
    answer: 1,
    explain: '多模式匹配是 AC 自动机：Trie + fail 指针，O(文本长 + 命中数)；逐个 KMP 是 O(关键词数 × 文本长)。',
    pageId: 'ac-automaton',
  },
  {
    stem: '0/1 背包只求最大价值，容量 10⁴，物品 10³ 件，内存受限',
    options: ['二维 DP 表', '一维滚动数组、容量逆序', '一维滚动数组、容量正序', '回溯 + 剪枝'],
    answer: 1,
    explain: '滚动数组压到 O(容量)；0/1 背包必须逆序，否则来源格被本轮更新、物品被重复使用，变成完全背包。',
    pageId: 'dp-advanced',
  },
  {
    stem: 'n=16 个城市求最短旅行回路，2ⁿ 规模可接受',
    options: ['全排列枚举', '状态压缩 DP（dp[mask][last]）', '贪心最近邻', 'Dijkstra'],
    answer: 1,
    explain: 'n≤20 且集合状态可编码 → 状态压缩 DP，O(n²·2ⁿ)；全排列 O(n!) 在 n=16 不可接受，贪心不保证最优。',
    pageId: 'dp-advanced',
  },
  {
    stem: '判断一组课程的先修关系是否存在循环依赖',
    options: ['并查集判环', '拓扑排序排不完即有环', 'Floyd 查对角线', '二分图染色'],
    answer: 1,
    explain: '有向依赖判环用拓扑（Kahn 入度法）：排不完的剩余节点就在环上。并查集判的是无向环。',
    pageId: 'graph-advanced',
  },
  {
    stem: '把人分成两组，要求每对「不合」的人不在同一组，判断是否可行',
    options: ['并查集分组', '二分图染色判定', '拓扑排序', '最小生成树'],
    answer: 1,
    explain: '「分成两组 + 约束在组间」是二分图信号：BFS 交替染色，同色相邻（奇环）即不可行。',
    pageId: 'graph-advanced',
  },
  {
    stem: 'n=200 的图，求任意两点间最短路，边权可为负但无负环',
    options: ['对每个源点跑 Dijkstra', 'Floyd 三重循环', 'BFS 分层', 'Prim 算法'],
    answer: 1,
    explain: '全源 + n 小 + 负权边 → Floyd O(n³)；Dijkstra 不能处理负权，BFS 只适用于无权图。',
    pageId: 'graph-advanced',
  },
  {
    stem: '链表判断是否有环并找出环入口，要求 O(1) 额外空间',
    options: ['哈希表存访问过的节点', '快慢指针相遇后同速找入口', '反转链表看能否回到头', '递归深度检测'],
    answer: 1,
    explain: 'O(1) 空间判环是快慢指针（Floyd）：相遇证明有环，一指针回起点同速前进，相遇点即入口。',
    pageId: 'pointers',
  },
]

/** 判分：answers 为每题所选下标（-1 表示未答），返回答对题数 */
export function scoreSignalQuiz(answers: number[]): number {
  return SIGNAL_QUESTIONS.reduce(
    (score, q, i) => score + (answers[i] === q.answer ? 1 : 0),
    0,
  )
}

/** 套路 Java 模板速查（页面与讲义共用要点，完整代码见 docs/18-题型综合训练.md） */
export const TEMPLATE_CARDS: { name: string; signal: string; skeleton: string }[] = [
  {
    name: '滑动窗口',
    signal: '连续子串/子数组 + 最长/最短/约束',
    skeleton: 'right 入窗更新计数 → while 不满足 left 出窗 → 更新答案',
  },
  {
    name: '单调栈',
    signal: '每个元素找左/右第一个更大/更小',
    skeleton: '栈存下标保持递减；新元素更大则弹栈结算，再压栈',
  },
  {
    name: '并查集',
    signal: '动态连通、分量个数、无向判环',
    skeleton: 'parent[] + find 路径压缩 + union 按秩合并',
  },
  {
    name: '二分答案',
    signal: '最小/最大可行值 + 可行性单调',
    skeleton: '写 check(mid) 判定 → 可行记录 best 并收缩一侧',
  },
  {
    name: '树状数组',
    signal: '区间和查询 + 单点修改交替',
    skeleton: 'add: i += i&-i 向上跳；sum: i -= i&-i 向下跳',
  },
  {
    name: '状态压缩 DP',
    signal: 'n≤20 + 集合状态（访问过哪些）',
    skeleton: 'dp[mask][last]，枚举未访问的 nxt 转移',
  },
]
