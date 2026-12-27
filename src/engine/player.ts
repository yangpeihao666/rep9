/**
 * 纯逻辑播放状态机 —— 不依赖 Vue / DOM，可直接单测。
 * Player.vue 只是它的视图层：定时器到点调用 tick()，按钮调用 next/prev/seek。
 */

/** 可选速度倍率（1x = 每秒 2 帧，见 BASE_INTERVAL_MS） */
export const SPEEDS = [0.25, 0.5, 1, 2, 4, 8] as const
export type Speed = (typeof SPEEDS)[number]

/** 1x 速度下每帧间隔（毫秒） */
export const BASE_INTERVAL_MS = 500

export interface PlayerState {
  /** 总帧数 */
  total: number
  /** 当前帧下标，范围 [0, total-1]；total=0 时为 0 */
  index: number
  /** 是否正在播放 */
  playing: boolean
  /** 速度倍率 */
  speed: Speed
}

export interface Player {
  readonly state: PlayerState
  readonly isFirst: boolean
  readonly isLast: boolean
  /** 进度 0~1 */
  readonly progress: number
  /** 当前速度下每帧间隔（毫秒），供视图层设定时器 */
  readonly intervalMs: number
  play(): void
  pause(): void
  toggle(): void
  /** 前进一帧；到末尾返回 false 且不移动 */
  next(): boolean
  /** 后退一帧；到开头返回 false 且不移动 */
  prev(): boolean
  /** 跳到指定帧，越界自动钳制 */
  seek(index: number): void
  /** 定时器回调：播放中则前进一帧，到末尾自动暂停；返回是否发生了移动 */
  tick(): boolean
  setSpeed(speed: Speed): void
  /** 换了一组帧（换算法 / 换数据）时调用：回到第 0 帧并暂停 */
  reset(total: number): void
}

export function createPlayer(total: number): Player {
  const state: PlayerState = {
    total: Math.max(0, Math.floor(total)),
    index: 0,
    playing: false,
    speed: 1,
  }
  const clamp = (i: number) =>
    state.total === 0 ? 0 : Math.min(state.total - 1, Math.max(0, Math.floor(i)))

  const player: Player = {
    state,
    get isFirst() {
      return state.index <= 0
    },
    get isLast() {
      return state.total === 0 || state.index >= state.total - 1
    },
    get progress() {
      return state.total <= 1 ? 1 : state.index / (state.total - 1)
    },
    get intervalMs() {
      return BASE_INTERVAL_MS / state.speed
    },
    play() {
      if (state.total === 0) return
      // 已在末尾时按播放 = 从头重播
      if (player.isLast) state.index = 0
      state.playing = true
    },
    pause() {
      state.playing = false
    },
    toggle() {
      if (state.playing) player.pause()
      else player.play()
    },
    next() {
      if (player.isLast) return false
      state.index += 1
      return true
    },
    prev() {
      if (player.isFirst) return false
      state.index -= 1
      return true
    },
    seek(index: number) {
      state.index = clamp(index)
    },
    tick() {
      if (!state.playing) return false
      const moved = player.next()
      if (player.isLast) state.playing = false
      return moved
    },
    setSpeed(speed: Speed) {
      state.speed = speed
    },
    reset(newTotal: number) {
      state.total = Math.max(0, Math.floor(newTotal))
      state.index = 0
      state.playing = false
    },
  }
  return player
}
