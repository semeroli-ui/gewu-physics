import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, ArrowUpRight, BookOpenText, ChartBar, Lightning, ShieldCheck } from '@phosphor-icons/react'
import Logo from '../components/Logo'
import PhysicsCanvas from '../components/PhysicsCanvas'
import ThemeToggle from '../components/ThemeToggle'
import { apiGet } from '../lib/api'
import { useAuth } from '../lib/auth'

interface Overview {
  knowledgePoints: { id: number; name: string; chapter: string; formula: string; questionCount: number }[]
  questionCount: number
  userCount: number
}

const btnPrimary =
  'inline-flex items-center justify-center gap-2 bg-accent px-6 py-3 text-sm font-semibold text-on-accent transition hover:bg-accent-hover press'
const btnGhost =
  'inline-flex items-center justify-center gap-2 border border-line2 px-6 py-3 text-sm font-medium text-fg transition hover:border-accent/60 hover:text-accent press'

export default function Landing() {
  const { user } = useAuth()
  const [overview, setOverview] = useState<Overview | null>(null)

  useEffect(() => {
    apiGet<Overview>('/api/public/overview')
      .then(setOverview)
      .catch(() => setOverview(null))
  }, [])

  const startHref = user ? '/app' : '/register'

  return (
    <div className="min-h-[100dvh] bg-ink text-fg">
      {/* 顶部导航：单行，64px */}
      <header className="fixed inset-x-0 top-0 z-50 border-b border-line bg-ink/85 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-5 md:px-8">
          <Link to="/" className="flex items-center gap-2.5">
            <Logo size={30} />
            <span className="text-[15px] font-semibold tracking-wide">格物</span>
            <span className="hidden font-mono text-[10px] tracking-[0.22em] text-dim sm:inline">
              PHYSICS LAB
            </span>
          </Link>
          <nav className="hidden items-center gap-7 text-sm text-dim md:flex">
            <a href="#knowledge" className="transition hover:text-fg">
              知识点
            </a>
            <a href="#how" className="transition hover:text-fg">
              怎么用
            </a>
            <Link to="/privacy" className="transition hover:text-fg">
              隐私政策
            </Link>
          </nav>
          <div className="flex items-center gap-3 sm:gap-4">
            <ThemeToggle />
            {!user && (
              <Link to="/login" className="text-sm text-dim transition hover:text-fg">
                登录
              </Link>
            )}
            <Link to={startHref} className="bg-accent px-4 py-2 text-sm font-semibold text-on-accent transition hover:bg-accent-hover press">
              开始刷题
            </Link>
          </div>
        </div>
      </header>

      {/* Hero：非对称分栏 */}
      <section className="relative flex min-h-[100dvh] items-center overflow-hidden pt-16">
        <div className="lab-grid lab-grid-fade absolute inset-0" aria-hidden="true" />
        <div className="relative mx-auto grid w-full max-w-7xl grid-cols-1 items-center gap-12 px-5 py-14 md:px-8 lg:grid-cols-12 lg:gap-8">
          <div className="lg:col-span-6">
            <div className="mb-5 font-mono text-[11px] tracking-[0.24em] text-accent uppercase">
              PHYSICS · KNOWLEDGE BASE
            </div>
            <h1 className="text-5xl leading-[1.06] font-semibold tracking-tight text-balance md:text-6xl lg:text-7xl">
              格物致知，
              <br />
              <span className="accent-glow text-accent">一题一得</span>。
            </h1>
            <p className="mt-6 max-w-[26rem] text-base leading-relaxed text-dim">
              按高中物理知识点归类的题库：选一个知识点，逐题作答，即时看解析。
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-3">
              <Link to={startHref} className={btnPrimary}>
                开始刷题 <ArrowRight size={16} weight="bold" />
              </Link>
              <a href="#knowledge" className={btnGhost}>
                浏览知识点
              </a>
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="panel relative aspect-[4/3] w-full overflow-hidden lg:aspect-[5/4]">
              <PhysicsCanvas className="absolute inset-0 h-full w-full" />
              <div className="pointer-events-none absolute left-4 top-4 font-mono text-[10px] tracking-[0.2em] text-dim uppercase">
                SIMULATION · PROJECTILE
              </div>
              <div className="absolute inset-x-0 bottom-0 flex items-stretch divide-x divide-line border-t border-line bg-ink/70 backdrop-blur-sm">
                <div className="flex-1 px-4 py-3">
                  <div className="font-mono text-xl leading-none text-fg">{overview?.knowledgePoints?.length ?? '—'}</div>
                  <div className="mt-1 text-[11px] text-dim">知识点</div>
                </div>
                <div className="flex-1 px-4 py-3">
                  <div className="font-mono text-xl leading-none text-fg">{overview?.questionCount ?? '—'}</div>
                  <div className="mt-1 text-[11px] text-dim">题目</div>
                </div>
                <div className="flex-1 px-4 py-3">
                  <div className="font-mono text-xl leading-none text-accent">3</div>
                  <div className="mt-1 text-[11px] text-dim">题型</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Bento 功能网格 */}
      <section className="relative mx-auto max-w-7xl px-5 py-20 md:px-8 md:py-28">
        <div className="grid grid-cols-1 gap-4 md:grid-cols-6">
          <div className="panel md:col-span-4 p-7 md:p-9 md:row-span-2">
            <BookOpenText size={26} weight="light" className="text-accent" />
            <h3 className="mt-6 text-2xl font-semibold tracking-tight md:text-3xl">
              知识点卡片
            </h3>
            <p className="mt-3 max-w-[34ch] text-sm leading-relaxed text-dim">
              每个知识点都有要点摘要与核心公式，先看公式再做题。
            </p>
            <div className="mt-8 space-y-3 font-mono text-sm">
              <div className="border border-line bg-ink px-4 py-3 text-accent">
                v = v₀ + at　·　x = v₀t + ½at²
              </div>
              <div className="border border-line bg-ink px-4 py-3 text-fg/80">
                E = F / q　·　U = Ed
              </div>
              <div className="border border-line bg-ink px-4 py-3 text-fg/80">
                Ek = hν − W₀
              </div>
            </div>
          </div>

          <div className="panel md:col-span-2 p-7">
            <Lightning size={24} weight="light" className="text-accent" />
            <h3 className="mt-5 text-lg font-semibold">即时解析</h3>
            <p className="mt-2 text-sm leading-relaxed text-dim">
              作答后立刻判分，附推导解析，选错也能搞懂。
            </p>
          </div>

          <div className="panel md:col-span-2 p-7">
            <ChartBar size={24} weight="light" className="text-accent" />
            <h3 className="mt-5 text-lg font-semibold">掌握度追踪</h3>
            <p className="mt-2 text-sm leading-relaxed text-dim">
              每个知识点的作答与正确率实时累计。
            </p>
          </div>

          <div className="panel md:col-span-4 p-7 md:p-9">
            <div className="flex items-start justify-between gap-4">
              <div>
                <ShieldCheck size={26} weight="light" className="text-accent" />
                <h3 className="mt-6 text-2xl font-semibold tracking-tight">管理员后台</h3>
                <p className="mt-3 max-w-[36ch] text-sm leading-relaxed text-dim">
                  查看注册信息、重置密码、管理知识点卡片与题库，上传题目配图。
                </p>
              </div>
            </div>
            <div className="mt-6 grid grid-cols-3 gap-2 font-mono text-[11px] text-dim">
              <div className="border border-line bg-ink px-3 py-2">用户</div>
              <div className="border border-line bg-ink px-3 py-2">知识点</div>
              <div className="border border-line bg-ink px-3 py-2">题库 / R2</div>
            </div>
          </div>
        </div>
      </section>

      {/* 知识点地图 */}
      <section id="knowledge" className="scroll-mt-20 border-y border-line bg-panel/40">
        <div className="mx-auto max-w-7xl px-5 py-20 md:px-8 md:py-28">
          <h2 className="text-3xl font-semibold tracking-tight md:text-4xl">知识点地图</h2>
          <p className="mt-3 max-w-[52ch] text-sm leading-relaxed text-dim">
            从力学到近代物理，十个高频模块，按章节顺序排开。
          </p>

          {overview ? (
            <div className="mt-10 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {overview.knowledgePoints.map((k, i) => (
                <div key={k.id} className="panel panel-hover group p-5 transition">
                  <div className="flex items-center justify-between font-mono text-[11px] text-dim">
                    <span className="tracking-[0.12em] uppercase">{k.chapter}</span>
                    <span>{String(i + 1).padStart(2, '0')}</span>
                  </div>
                  <h3 className="mt-3 text-base font-semibold text-fg transition group-hover:text-accent">
                    {k.name}
                  </h3>
                  <div className="mt-3 truncate font-mono text-[11px] leading-relaxed text-accent/80">
                    {k.formula}
                  </div>
                  <div className="mt-4 flex items-center justify-between border-t border-line pt-3 text-[11px] text-dim">
                    <span className="font-mono">{k.questionCount} 题</span>
                    <span className="inline-flex items-center gap-1 text-dim transition group-hover:text-accent">
                      去刷题 <ArrowUpRight size={13} />
                    </span>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="mt-10 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {Array.from({ length: 6 }).map((_, i) => (
                <div key={i} className="panel h-[148px] p-5">
                  <div className="skeleton h-3 w-16" />
                  <div className="skeleton mt-4 h-4 w-32" />
                  <div className="skeleton mt-4 h-3 w-40" />
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* 怎么用：纵向步骤 */}
      <section id="how" className="scroll-mt-20 mx-auto max-w-7xl px-5 py-20 md:px-8 md:py-28">
        <h2 className="text-3xl font-semibold tracking-tight md:text-4xl">三步刷透一个知识点</h2>
        <div className="mt-10 max-w-3xl">
          {[
            {
              n: '01',
              t: '挑一个知识点',
              d: '从力学、电磁学、热学、近代物理里选今天要啃的那一块，卡片上会给出要点与公式。',
            },
            {
              n: '02',
              t: '逐题作答',
              d: '单选、多选、判断三种题型；拿不准就先想一想，提交后立刻判分。',
            },
            {
              n: '03',
              t: '看解析、记薄弱',
              d: '每道题都有推导解析，作答记录会累计成你和这个知识点的掌握度。',
            },
          ].map((s) => (
            <div key={s.n} className="grid grid-cols-[64px_1fr] gap-4 border-t border-line py-6 last:border-b md:grid-cols-[96px_1fr]">
              <div className="font-mono text-2xl text-accent md:text-3xl">{s.n}</div>
              <div>
                <h3 className="text-lg font-semibold md:text-xl">{s.t}</h3>
                <p className="mt-1.5 max-w-[52ch] text-sm leading-relaxed text-dim">{s.d}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* 结尾 CTA */}
      <section className="relative overflow-hidden border-y border-line">
        <div className="lab-grid absolute inset-0 opacity-70" aria-hidden="true" />
        <div className="relative mx-auto max-w-7xl px-5 py-20 text-center md:px-8 md:py-24">
          <h2 className="text-3xl font-semibold tracking-tight text-balance md:text-5xl">
            下一个知识点，刷成肌肉记忆。
          </h2>
          <div className="mt-8">
            <Link to={startHref} className={btnPrimary}>
              开始刷题 <ArrowRight size={16} weight="bold" />
            </Link>
          </div>
        </div>
      </section>

      {/* 页脚 */}
      <footer className="mx-auto max-w-7xl px-5 py-12 md:px-8">
        <div className="flex flex-col gap-8 md:flex-row md:items-start md:justify-between">
          <div>
            <div className="flex items-center gap-2.5">
              <Logo size={26} />
              <span className="text-sm font-semibold">格物 · 物理知识点题库</span>
            </div>
            <p className="mt-3 max-w-[36ch] text-xs leading-relaxed text-dim">
              一个轻量的物理刷题工具，数据存储在 Cloudflare 全球网络。
            </p>
            <p className="mt-2 text-xs text-dim">
              服务联系邮箱：
              <a
                href="mailto:soralabe@foxmail.com"
                className="text-fg/85 underline underline-offset-2 transition hover:text-accent"
              >
                soralabe@foxmail.com
              </a>
            </p>
          </div>
          <div className="flex gap-12 text-sm">
            <div className="space-y-2">
              <div className="text-xs text-dim">产品</div>
              <Link to={startHref} className="block text-fg/85 transition hover:text-accent">
                题库
              </Link>
              <a href="#knowledge" className="block text-fg/85 transition hover:text-accent">
                知识点
              </a>
            </div>
            <div className="space-y-2">
              <div className="text-xs text-dim">法律</div>
              <Link to="/privacy" className="block text-fg/85 transition hover:text-accent">
                隐私政策
              </Link>
              <Link to="/terms" className="block text-fg/85 transition hover:text-accent">
                服务条款
              </Link>
            </div>
            <div className="space-y-2">
              <div className="text-xs text-dim">管理</div>
              <Link to="/admin" className="block text-fg/85 transition hover:text-accent">
                管理员入口
              </Link>
            </div>
          </div>
        </div>
        <div className="mt-10 border-t border-line pt-6 text-xs text-dim">
          © 2026 格物 · 物理知识点题库
        </div>
      </footer>
    </div>
  )
}
