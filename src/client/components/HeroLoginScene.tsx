import { useEffect, useRef, useState, type CSSProperties, type FormEvent } from 'react'
import './hero-scene.css'
import { Link, useNavigate } from 'react-router-dom'
import { ArrowDown, ArrowRight, LockKey, User, WarningCircle } from '@phosphor-icons/react'
import Logo from './Logo'
import { apiPost, type User as ApiUser } from '../lib/api'
import { useAuth } from '../lib/auth'

interface Overview {
  knowledgePoints: { id: number }[]
  questionCount: number
}

interface Props {
  overview: Overview | null
}

/**
 * 落地页页首：济南城市青绿动态场景 + 真实可用的登录卡片
 * - 背景视频循环播放，poster 保证首帧即见
 * - 叠加光点/弧线/呼吸光晕，与视频里的圆环水波呼应
 * - 登录提交复用 /api/auth/login，与 /login 页保持同一套协议校验
 */
export default function HeroLoginScene({ overview }: Props) {
  const { user, setUser, logout } = useAuth()
  const nav = useNavigate()

  const videoRef = useRef<HTMLVideoElement>(null)
  const [videoReady, setVideoReady] = useState(false)
  const [account, setAccount] = useState('')
  const [password, setPassword] = useState('')
  const [agree, setAgree] = useState(false)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  // 通过 fetch 拉取整段视频再交给 <video>：绕开部分 CDN/代理不支持
  // Range 流式请求导致原生视频卡在 readyState=0 的问题；加载期间显示 poster。
  // 同时尊重系统「减少动态效果」偏好。
  useEffect(() => {
    const v = videoRef.current
    if (!v) return
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)')
    let blobUrl = ''
    let cancelled = false

    const sync = () => {
      if (mq.matches) v.pause()
      else void v.play().catch(() => {})
    }

    const load = async () => {
      try {
        const res = await fetch('/jinan-login-bg.mp4')
        if (!res.ok) return
        const blob = await res.blob()
        if (cancelled) return
        blobUrl = URL.createObjectURL(blob)
        v.src = blobUrl
        v.load()
        sync()
      } catch {
        // 拉取失败时保留 poster 静态首帧
      }
    }

    void load()
    mq.addEventListener('change', sync)
    return () => {
      cancelled = true
      mq.removeEventListener('change', sync)
      if (blobUrl) URL.revokeObjectURL(blobUrl)
    }
  }, [])

  async function onSubmit(e: FormEvent) {
    e.preventDefault()
    if (!agree) {
      setError('请先阅读并勾选同意《隐私政策》与《服务条款》')
      return
    }
    setError('')
    setBusy(true)
    try {
      const res = await apiPost<{ user: ApiUser }>('/api/auth/login', { account, password, agree })
      setUser(res.user)
      nav(res.user.role === 'admin' ? '/admin' : '/app', { replace: true })
    } catch (err) {
      setError(err instanceof Error ? err.message : '登录失败，请重试')
    } finally {
      setBusy(false)
    }
  }

  return (
    <section
      className="hero-scene relative flex min-h-[100dvh] items-center overflow-hidden pt-16 max-lg:flex-col max-lg:items-stretch max-lg:justify-start max-lg:pt-0"
      aria-label="格物物理登录"
    >
      {/* 动态背景：济南城市青绿场景 */}
      <div className="hero-scene-media" aria-hidden="true">
        <img className="hero-scene-poster" src="/jinan-login-poster.png" alt="" />
        <video
          ref={videoRef}
          className={`hero-scene-video ${videoReady ? 'is-ready' : ''}`}
          autoPlay
          muted
          loop
          playsInline
          poster="/jinan-login-poster.png"
          onCanPlay={() => {
            setVideoReady(true)
            void videoRef.current?.play().catch(() => {})
          }}
        />
        <div className="hero-scene-veil" />
        <div className="hero-scene-arcs">
          <span className="hsa hsa-1" />
          <span className="hsa hsa-2" />
          <span className="hsa hsa-3" />
        </div>
        <div className="hero-scene-motes">
          {Array.from({ length: 9 }).map((_, i) => (
            <span key={i} className={`hsm hsm-${i + 1}`} />
          ))}
        </div>
      </div>

      <div className="hero-scene-content relative z-10 mx-auto flex w-full max-w-[1600px] flex-col justify-center gap-6 px-5 py-8 max-lg:justify-start md:px-10 lg:h-[calc(100dvh-4rem)] lg:flex-row lg:items-center lg:justify-end lg:px-[7%] lg:py-0">
        {/* 移动端标语：桌面端由底部信息条承担 */}
        <div className="hero-scene-mobile-title lg:hidden">
          <div className="hmt-kicker">PHYSICS · KNOWLEDGE BASE</div>
          <h1 className="hmt-main">格物致知，<span>一题一得</span>。</h1>
          <p className="hmt-sub">按高中物理知识点归类的题库：选一个知识点，逐题作答，即时看解析。</p>
        </div>

        {/* 右侧登录卡片 */}
        <div className="hero-auth-card" role="region" aria-label="登录格物物理">
          {user ? (
            <div className="hac-body">
              <div className="hac-brand hac-stagger" style={{ '--i': 0 } as CSSProperties}>
                <Logo size={20} />
                <span>格物 · 物理知识点题库</span>
              </div>
              <h2 className="hac-title hac-stagger" style={{ '--i': 1 } as CSSProperties}>
                欢迎回来
              </h2>
              <p className="hac-welcome hac-stagger" style={{ '--i': 2 } as CSSProperties}>
                {user.username}，今天继续刷一个知识点吧。
              </p>
              <Link
                to={user.role === 'admin' ? '/admin' : '/app'}
                className="hac-submit hac-stagger hac-entered"
                style={{ '--i': 3 } as CSSProperties}
              >
                进入题库 <ArrowRight size={17} weight="bold" />
              </Link>
              <div className="hac-foot hac-stagger" style={{ '--i': 4 } as CSSProperties}>
                <button type="button" className="hac-link-btn" onClick={() => void logout()}>
                  退出登录
                </button>
              </div>
            </div>
          ) : (
            <form className="hac-body" onSubmit={onSubmit} noValidate>
              <div className="hac-brand hac-stagger" style={{ '--i': 0 } as CSSProperties}>
                <Logo size={20} />
                <span>格物 · 物理知识点题库</span>
              </div>
              <h1 className="hac-title hac-stagger" style={{ '--i': 1 } as CSSProperties}>
                欢迎登录
              </h1>

              <div className="hac-field hac-stagger" style={{ '--i': 2 } as CSSProperties}>
                <label htmlFor="hero-account" className="sr-only">
                  账号（用户名或邮箱）
                </label>
                <User size={18} weight="light" className="hac-icon" />
                <input
                  id="hero-account"
                  name="account"
                  autoComplete="username"
                  className="hac-input"
                  value={account}
                  onChange={(e) => setAccount(e.target.value)}
                  placeholder="请输入用户名或邮箱"
                />
              </div>

              <div className="hac-field hac-stagger" style={{ '--i': 3 } as CSSProperties}>
                <label htmlFor="hero-password" className="sr-only">
                  密码
                </label>
                <LockKey size={18} weight="light" className="hac-icon" />
                <input
                  id="hero-password"
                  name="password"
                  type="password"
                  autoComplete="current-password"
                  className="hac-input"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="请输入密码"
                />
              </div>

              <label className="hac-agree hac-stagger" style={{ '--i': 4 } as CSSProperties}>
                <input
                  type="checkbox"
                  checked={agree}
                  onChange={(e) => setAgree(e.target.checked)}
                  className="hac-checkbox"
                />
                <span>
                  我已阅读并同意
                  <Link to="/privacy" className="hac-terms" onClick={(e) => e.stopPropagation()}>
                    《隐私政策》
                  </Link>
                  与
                  <Link to="/terms" className="hac-terms" onClick={(e) => e.stopPropagation()}>
                    《服务条款》
                  </Link>
                </span>
              </label>

              {error && (
                <div className="hac-error" role="alert">
                  <WarningCircle size={15} />
                  <span>{error}</span>
                </div>
              )}

              <button
                type="submit"
                disabled={busy}
                className="hac-submit hac-stagger"
                style={{ '--i': 5 } as CSSProperties}
              >
                <span className="hac-submit-sheen" aria-hidden="true" />
                {busy ? '登录中…' : '登录'}
              </button>

              <div className="hac-foot hac-stagger" style={{ '--i': 6 } as CSSProperties}>
                还没有账号？{' '}
                <Link to="/register" className="hac-register">
                  立即注册
                </Link>
              </div>
            </form>
          )}
        </div>
      </div>

      {/* 底部轻量信息条：保留原落地页标语、统计与浏览入口 */}
      <div className="hero-scene-bar">
        <div className="hsb-left">
          <span className="hsb-title">格物致知，一题一得</span>
          <span className="hsb-divider" aria-hidden="true" />
          <span className="hsb-desc">按高中物理知识点归类的题库 · 逐题作答 · 即时解析</span>
        </div>
        <div className="hsb-right">
          <span className="hsb-stat">
            <b>{overview?.knowledgePoints?.length ?? '—'}</b> 知识点
          </span>
          <span className="hsb-stat">
            <b>{overview?.questionCount ?? '—'}</b> 题
          </span>
          <a href="#knowledge" className="hsb-more">
            浏览知识点 <ArrowDown size={14} weight="bold" />
          </a>
        </div>
      </div>
    </section>
  )
}
