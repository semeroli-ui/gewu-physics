import { useEffect, useRef } from 'react'

/**
 * 物理实验演示画布：抛体运动轨迹 + 速度矢量
 * - 纯 canvas 实现，支持 prefers-reduced-motion（静态展示一条轨迹）
 * - 颜色取自 CSS 变量，随浅色 / 暗黑主题切换自动重绘
 */
function readThemeColors() {
  const cs = getComputedStyle(document.documentElement)
  const get = (name: string) => cs.getPropertyValue(name).trim()
  const accent = get('--theme-accent') || '#3ee6c4'
  const hex = accent.replace('#', '')
  const full = hex.length === 3 ? hex.split('').map((c) => c + c).join('') : hex
  const r = parseInt(full.slice(0, 2), 16) || 62
  const g = parseInt(full.slice(2, 4), 16) || 230
  const b = parseInt(full.slice(4, 6), 16) || 196
  return {
    accent,
    accentRgb: `${r}, ${g}, ${b}`,
    soft: get('--theme-canvas-soft') || 'rgba(255,255,255,0.065)',
    vector: get('--theme-canvas-vector') || 'rgba(233,238,243,0.55)',
  }
}

export default function PhysicsCanvas({ className = '' }: { className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = ref.current
    if (!canvas) return
    const rawCtx = canvas.getContext('2d')
    if (!rawCtx) return
    const ctx: CanvasRenderingContext2D = rawCtx

    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const dpr = Math.min(window.devicePixelRatio || 1, 2)
    let w = 0
    let h = 0
    let raf = 0
    let colors = readThemeColors()

    const resize = () => {
      const rect = canvas.getBoundingClientRect()
      w = Math.max(1, rect.width)
      h = Math.max(1, rect.height)
      canvas.width = Math.round(w * dpr)
      canvas.height = Math.round(h * dpr)
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    }
    resize()

    interface P {
      x: number
      y: number
      vx: number
      vy: number
      trail: { x: number; y: number }[]
      t: number
    }
    let p: P = spawn()
    let lastT = 0
    let acc = 0

    function spawn(): P {
      const speed = w * 0.55
      return { x: w * 0.08, y: h * 0.86, vx: speed * 0.55, vy: -h * 1.35, trail: [], t: 0 }
    }

    function step(dt: number) {
      // 以秒为单位的运动学：x = vx t，y = vy0 t + ½ g t²
      p.t += dt
      const g = h * 1.6
      p.x = w * 0.08 + p.vx * p.t
      p.y = h * 0.86 + p.vy * p.t + 0.5 * g * p.t * p.t
      p.trail.push({ x: p.x, y: p.y })
      if (p.trail.length > 160) p.trail.shift()
    }

    function draw() {
      ctx.clearRect(0, 0, w, h)

      // 同心刻度环
      const cx = w * 0.62
      const cy = h * 0.42
      for (let i = 1; i <= 4; i++) {
        ctx.beginPath()
        ctx.arc(cx, cy, Math.min(w, h) * 0.12 * i, 0, Math.PI * 2)
        ctx.strokeStyle = colors.soft
        ctx.lineWidth = 1
        ctx.stroke()
      }

      // 轨迹
      if (p.trail.length > 1) {
        for (let i = 1; i < p.trail.length; i++) {
          const a = i / p.trail.length
          ctx.beginPath()
          ctx.moveTo(p.trail[i - 1].x, p.trail[i - 1].y)
          ctx.lineTo(p.trail[i].x, p.trail[i].y)
          ctx.strokeStyle = `rgba(${colors.accentRgb}, ${0.15 + a * 0.75})`
          ctx.lineWidth = 1 + a * 1.4
          ctx.stroke()
        }
      }

      // 粒子
      ctx.beginPath()
      ctx.arc(p.x, p.y, 5, 0, Math.PI * 2)
      ctx.fillStyle = colors.accent
      ctx.shadowColor = colors.accent
      ctx.shadowBlur = 22
      ctx.fill()
      ctx.shadowBlur = 0

      // 速度矢量
      const vx = p.vx
      const vy = p.vy + h * 1.6 * p.t
      const len = Math.hypot(vx, vy) || 1
      const scale = 46 / len
      ctx.beginPath()
      ctx.moveTo(p.x, p.y)
      ctx.lineTo(p.x + vx * scale, p.y + vy * scale)
      ctx.strokeStyle = colors.vector
      ctx.lineWidth = 1.2
      ctx.stroke()

      // 地面虚线
      ctx.beginPath()
      ctx.setLineDash([3, 6])
      ctx.moveTo(0, h * 0.86)
      ctx.lineTo(w, h * 0.86)
      ctx.strokeStyle = colors.soft
      ctx.lineWidth = 1
      ctx.stroke()
      ctx.setLineDash([])
    }

    function loop(now: number) {
      if (!lastT) lastT = now
      const dt = Math.min((now - lastT) / 1000, 0.05)
      lastT = now
      acc += dt * 0.55
      while (acc > 0.012) {
        step(0.012)
        acc -= 0.012
      }
      if (p.y > h * 0.86 + 2 && p.t > 0.05) {
        p = spawn()
      }
      draw()
      raf = requestAnimationFrame(loop)
    }

    const ro = new ResizeObserver(() => {
      resize()
      // 减少动效模式没有循环帧，尺寸变化（含首次回调）后需要手动重绘
      if (reduce) draw()
    })
    ro.observe(canvas)

    // 主题切换时刷新颜色并重绘
    const mo = new MutationObserver(() => {
      colors = readThemeColors()
      if (reduce) draw()
    })
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] })

    if (reduce) {
      // 静态：画出完整轨迹
      for (let i = 0; i < 80; i++) step(0.012)
      draw()
    } else {
      raf = requestAnimationFrame(loop)
    }

    return () => {
      cancelAnimationFrame(raf)
      ro.disconnect()
      mo.disconnect()
    }
  }, [])

  return <canvas ref={ref} className={className} aria-hidden="true" />
}
