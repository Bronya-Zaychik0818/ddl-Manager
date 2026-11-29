// C 模块提示音：Web Audio 合成的"清脆双叮"，无需外部音频文件
let ctx: AudioContext | null = null

function getCtx(): AudioContext | null {
  if (typeof window === 'undefined') return null
  try {
    if (!ctx) ctx = new window.AudioContext()
    if (ctx.state === 'suspended') void ctx.resume()
    return ctx
  } catch {
    return null
  }
}

function tone(freq: number, delay: number, dur: number, vol: number): void {
  const c = getCtx()
  if (!c) return
  const o = c.createOscillator()
  const g = c.createGain()
  o.type = 'sine'
  const t0 = c.currentTime + delay
  o.frequency.setValueAtTime(freq, t0)
  g.gain.setValueAtTime(0.0001, t0)
  g.gain.exponentialRampToValueAtTime(vol, t0 + 0.012)
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur)
  o.connect(g)
  g.connect(c.destination)
  o.start(t0)
  o.stop(t0 + dur + 0.05)
}

/** 播放"叮～咚"提示音：开始专注、专注完成时各调用一次 */
export function playChime(): void {
  tone(1046.5, 0, 0.55, 0.35) // C6 叮
  tone(783.99, 0.22, 0.75, 0.3) // G5 咚
}
