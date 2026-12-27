/**
 * 核心引擎契约 —— 所有专题共用，勿改签名。
 *
 * 每个算法都是纯函数：输入 → StepFrame[]（一帧 = 一步）。
 * 页面只负责把 frame.data 画出来，播放控制全部交给 Player 组件。
 */
export interface StepFrame<T = unknown> {
  /** 本帧的数据快照（数组 / 树 / 表格等，由各专题自行定义） */
  data: T
  /** 本帧的中文讲解，显示在播放器下方 */
  description: string
  /** 对应伪代码行号（0 起），用于高亮；不传则不高亮 */
  codeLine?: number
  /** 当前正在操作的元素下标（主高亮） */
  active?: number[]
  /** 正在比较 / 参照的元素下标（次高亮） */
  compare?: number[]
  /** 已确定完成的元素下标（完成色） */
  done?: number[]
  /** 计数器，如 { 比较: 12, 交换: 5 }，原样显示 */
  counters?: Record<string, number>
}
