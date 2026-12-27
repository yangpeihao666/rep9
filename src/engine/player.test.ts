import { describe, expect, it } from 'vitest'
import { createPlayer, BASE_INTERVAL_MS } from './player'

describe('播放状态机', () => {
  it('初始状态：第 0 帧、暂停、1x', () => {
    const p = createPlayer(10)
    expect(p.state).toMatchObject({ total: 10, index: 0, playing: false, speed: 1 })
    expect(p.isFirst).toBe(true)
    expect(p.isLast).toBe(false)
    expect(p.progress).toBe(0)
  })

  it('next/prev 步进且在两端停住', () => {
    const p = createPlayer(3)
    expect(p.prev()).toBe(false)
    expect(p.next()).toBe(true)
    expect(p.next()).toBe(true)
    expect(p.isLast).toBe(true)
    expect(p.next()).toBe(false)
    expect(p.state.index).toBe(2)
    expect(p.prev()).toBe(true)
    expect(p.state.index).toBe(1)
  })

  it('seek 越界钳制', () => {
    const p = createPlayer(5)
    p.seek(99)
    expect(p.state.index).toBe(4)
    p.seek(-3)
    expect(p.state.index).toBe(0)
    p.seek(2.7)
    expect(p.state.index).toBe(2)
  })

  it('tick 只在播放时推进，到末尾自动暂停', () => {
    const p = createPlayer(3)
    expect(p.tick()).toBe(false) // 未播放
    p.play()
    expect(p.tick()).toBe(true)
    expect(p.state.index).toBe(1)
    expect(p.tick()).toBe(true)
    expect(p.state.index).toBe(2)
    expect(p.state.playing).toBe(false) // 到末尾自动停
    expect(p.tick()).toBe(false)
  })

  it('末尾按播放 = 从头重播；toggle 切换', () => {
    const p = createPlayer(3)
    p.seek(2)
    p.play()
    expect(p.state.index).toBe(0)
    expect(p.state.playing).toBe(true)
    p.toggle()
    expect(p.state.playing).toBe(false)
    p.toggle()
    expect(p.state.playing).toBe(true)
  })

  it('速度影响 intervalMs', () => {
    const p = createPlayer(10)
    expect(p.intervalMs).toBe(BASE_INTERVAL_MS)
    p.setSpeed(4)
    expect(p.intervalMs).toBe(BASE_INTERVAL_MS / 4)
    p.setSpeed(0.5)
    expect(p.intervalMs).toBe(BASE_INTERVAL_MS * 2)
  })

  it('reset 换帧组：回第 0 帧并暂停', () => {
    const p = createPlayer(10)
    p.seek(7)
    p.play()
    p.reset(4)
    expect(p.state).toMatchObject({ total: 4, index: 0, playing: false })
  })

  it('空帧组不崩溃', () => {
    const p = createPlayer(0)
    p.play()
    expect(p.state.playing).toBe(false)
    expect(p.next()).toBe(false)
    expect(p.tick()).toBe(false)
    expect(p.progress).toBe(1)
  })
})
