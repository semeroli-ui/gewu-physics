import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  ArrowClockwise,
  ArrowRight,
  CheckCircle,
  SignOut,
  XCircle,
} from '@phosphor-icons/react'
import Logo from '../components/Logo'
import ChangePassword from '../components/ChangePassword'
import { apiGet, apiPost } from '../lib/api'
import { useAuth } from '../lib/auth'

interface Kp {
  id: number
  name: string
  chapter: string
  summary: string
  formula: string
  questionCount: number
  answered: number
  correct: number
}
interface Q {
  id: number
  kpId: number
  type: 'single' | 'multiple' | 'judge'
  stem: string
  options: string[]
  answer: number[]
  explanation: string
  difficulty: number
}

const TYPE_LABEL: Record<Q['type'], string> = { single: '单选', multiple: '多选', judge: '判断' }

function isCorrect(q: Q, selected: number[]) {
  if (selected.length !== q.answer.length) return false
  return selected.every((i) => q.answer.includes(i))
}

export default function Practice() {
  const { user, logout } = useAuth()
  const nav = useNavigate()
  const [kps, setKps] = useState<Kp[] | null>(null)
  const [activeId, setActiveId] = useState<number | null>(null)
  const [questions, setQuestions] = useState<Q[] | null>(null)
  const [qIndex, setQIndex] = useState(0)
  const [selected, setSelected] = useState<number[]>([])
  const [submitted, setSubmitted] = useState(false)
  const [correct, setCorrect] = useState(false)
  const [finished, setFinished] = useState(false)
  const [session, setSession] = useState({ answered: 0, correct: 0 })
  const [showPwd, setShowPwd] = useState(false)
  const [err, setErr] = useState('')

  const loadKps = useCallback(async () => {
    try {
      const res = await apiGet<{ items: Kp[] }>('/api/knowledge-points')
      setKps(res.items)
      setActiveId((prev) => prev ?? res.items[0]?.id ?? null)
    } catch (e) {
      setErr(e instanceof Error ? e.message : '加载知识点失败')
    }
  }, [])

  useEffect(() => {
    void loadKps()
  }, [loadKps])

  useEffect(() => {
    if (activeId == null) return
    let alive = true
    setQuestions(null)
    setQIndex(0)
    setSelected([])
    setSubmitted(false)
    setFinished(false)
    setSession({ answered: 0, correct: 0 })
    apiGet<{ items: Q[] }>(`/api/questions?kp=${activeId}`)
      .then((r) => alive && setQuestions(r.items))
      .catch((e) => alive && setErr(e instanceof Error ? e.message : '加载题目失败'))
    return () => {
      alive = false
    }
  }, [activeId])

  const activeKp = useMemo(() => kps?.find((k) => k.id === activeId) ?? null, [kps, activeId])
  const q = questions?.[qIndex] ?? null

  function toggle(i: number) {
    if (submitted || !q) return
    if (q.type === 'multiple') {
      setSelected((prev) => (prev.includes(i) ? prev.filter((x) => x !== i) : [...prev, i]))
    } else {
      setSelected([i])
    }
  }

  async function submit() {
    if (!q || selected.length === 0 || submitted) return
    const ok = isCorrect(q, selected)
    setCorrect(ok)
    setSubmitted(true)
    setSession((s) => ({ answered: s.answered + 1, correct: s.correct + (ok ? 1 : 0) }))
    try {
      await apiPost('/api/practice', { questionId: q.id, correct: ok })
    } catch {
      // 记录失败不阻断刷题
    }
  }

  function next() {
    if (!questions) return
    if (qIndex + 1 >= questions.length) {
      setFinished(true)
      void loadKps()
      return
    }
    setQIndex(qIndex + 1)
    setSelected([])
    setSubmitted(false)
  }

  function restart() {
    setQIndex(0)
    setSelected([])
    setSubmitted(false)
    setFinished(false)
    setSession({ answered: 0, correct: 0 })
  }

  async function onLogout() {
    await logout()
    nav('/')
  }

  // 按章节分组
  const groups = useMemo(() => {
    const map = new Map<string, Kp[]>()
    for (const k of kps ?? []) {
      const arr = map.get(k.chapter) ?? []
      arr.push(k)
      map.set(k.chapter, arr)
    }
    return Array.from(map.entries())
  }, [kps])

  return (
    <div className="min-h-[100dvh] bg-ink text-fg">
      {/* 顶栏 */}
      <header className="sticky top-0 z-40 border-b border-line bg-ink/90 backdrop-blur-md">
        <div className="mx-auto flex h-14 max-w-7xl items-center justify-between px-4 md:px-8">
          <Link to="/" className="flex items-center gap-2.5">
            <Logo size={26} />
            <span className="text-sm font-semibold tracking-wide">格物 · 题库</span>
          </Link>
          <div className="flex items-center gap-4 text-sm">
            {user?.role === 'admin' && (
              <Link to="/admin" className="hidden text-accent transition hover:text-fg sm:inline">
                管理后台
              </Link>
            )}
            <button onClick={() => setShowPwd(true)} className="hidden text-dim transition hover:text-fg sm:inline">
              修改密码
            </button>
            <span className="font-mono text-xs text-dim">{user?.username}</span>
            <button onClick={onLogout} className="inline-flex items-center gap-1 text-dim transition hover:text-fg">
              <SignOut size={15} /> 退出
            </button>
          </div>
        </div>
      </header>

      <div className="mx-auto grid max-w-7xl grid-cols-1 gap-6 px-4 py-6 md:px-8 lg:grid-cols-[300px_1fr]">
        {/* 左侧知识点 */}
        <aside className="lg:sticky lg:top-20 lg:self-start">
          <div className="panel p-4">
            <div className="mb-3 flex items-center justify-between">
              <span className="font-mono text-[11px] tracking-[0.18em] text-dim uppercase">KNOWLEDGE POINTS</span>
              <span className="font-mono text-[11px] text-dim">{kps?.length ?? 0}</span>
            </div>
            {!kps && (
              <div className="space-y-2">
                {Array.from({ length: 6 }).map((_, i) => (
                  <div key={i} className="skeleton h-9 w-full" />
                ))}
              </div>
            )}
            <div className="space-y-4">
              {groups.map(([chapter, items]) => (
                <div key={chapter}>
                  <div className="mb-1.5 text-[11px] text-dim">{chapter}</div>
                  <ul className="space-y-1">
                    {items.map((k) => {
                      const active = k.id === activeId
                      const pct = k.questionCount ? Math.min(100, Math.round((k.answered / k.questionCount) * 100)) : 0
                      return (
                        <li key={k.id}>
                          <button
                            onClick={() => setActiveId(k.id)}
                            className={`w-full border px-3 py-2 text-left transition ${
                              active
                                ? 'border-accent/60 bg-accent/10 text-fg'
                                : 'border-transparent text-fg/80 hover:border-line2 hover:bg-panel2'
                            }`}
                          >
                            <div className="flex items-center justify-between text-sm">
                              <span className="truncate">{k.name}</span>
                              <span className="ml-2 shrink-0 font-mono text-[11px] text-dim">
                                {k.answered}/{k.questionCount}
                              </span>
                            </div>
                            <div className="mt-1.5 h-[3px] w-full bg-line">
                              <div className="h-full bg-accent/80" style={{ width: `${pct}%` }} />
                            </div>
                          </button>
                        </li>
                      )
                    })}
                  </ul>
                </div>
              ))}
            </div>
          </div>
        </aside>

        {/* 主区域 */}
        <main>
          {err && (
            <div className="mb-4 border border-[#ff6b6b]/40 bg-[#ff6b6b]/10 px-4 py-3 text-sm text-[#ff9c9c]">
              {err}
            </div>
          )}

          {activeKp && (
            <div className="panel mb-4 p-5 md:p-6">
              <div className="flex flex-wrap items-center gap-2">
                <span className="border border-line2 px-2 py-0.5 font-mono text-[10px] tracking-widest text-dim uppercase">
                  {activeKp.chapter}
                </span>
                <h1 className="text-xl font-semibold tracking-tight md:text-2xl">{activeKp.name}</h1>
              </div>
              <p className="mt-2 text-sm text-dim">{activeKp.summary}</p>
              {activeKp.formula && (
                <div className="mt-4 border border-line bg-ink px-4 py-3 font-mono text-sm text-accent">
                  {activeKp.formula}
                </div>
              )}
            </div>
          )}

          {/* 题目区 */}
          {!questions && (
            <div className="panel space-y-4 p-6">
              <div className="skeleton h-4 w-24" />
              <div className="skeleton h-6 w-3/4" />
              <div className="skeleton h-11 w-full" />
              <div className="skeleton h-11 w-full" />
              <div className="skeleton h-11 w-full" />
            </div>
          )}

          {questions && questions.length === 0 && (
            <div className="panel p-10 text-center">
              <p className="text-sm text-dim">这个知识点还没有题目，去练练别的吧。</p>
            </div>
          )}

          {questions && questions.length > 0 && finished && (
            <div className="panel p-8 text-center">
              <div className="font-mono text-[11px] tracking-[0.2em] text-accent uppercase">ROUND COMPLETE</div>
              <h2 className="mt-3 text-2xl font-semibold">本轮完成</h2>
              <p className="mt-2 text-sm text-dim">
                作答 {session.answered} 题，答对 {session.correct} 题，正确率{' '}
                <span className="font-mono text-accent">
                  {session.answered ? Math.round((session.correct / session.answered) * 100) : 0}%
                </span>
              </p>
              <div className="mt-7 flex flex-wrap justify-center gap-3">
                <button onClick={restart} className="press inline-flex items-center gap-2 bg-accent px-5 py-2.5 text-sm font-semibold text-ink">
                  <ArrowClockwise size={16} /> 再来一轮
                </button>
              </div>
            </div>
          )}

          {questions && q && !finished && (
            <div className="panel p-5 md:p-7">
              <div className="flex items-center justify-between text-xs text-dim">
                <div className="flex items-center gap-2">
                  <span className="border border-line2 px-2 py-0.5 font-mono text-[11px] text-fg">
                    {TYPE_LABEL[q.type]}
                  </span>
                  <span>难度</span>
                  <span className="flex gap-[3px]">
                    {[1, 2, 3].map((d) => (
                      <span
                        key={d}
                        className={`h-[10px] w-[10px] ${d <= q.difficulty ? 'bg-accent' : 'bg-line2'}`}
                      />
                    ))}
                  </span>
                </div>
                <span className="font-mono">
                  {qIndex + 1} / {questions.length}
                </span>
              </div>

              <div className="mt-2 h-[3px] w-full bg-line">
                <div
                  className="h-full bg-accent transition-all"
                  style={{ width: `${Math.round(((qIndex + (submitted ? 1 : 0)) / questions.length) * 100)}%` }}
                />
              </div>

              <h2 className="mt-5 text-lg leading-relaxed font-medium md:text-xl">{q.stem}</h2>

              <div className="mt-5 space-y-2.5">
                {q.options.map((opt, i) => {
                  const picked = selected.includes(i)
                  const isAns = q.answer.includes(i)
                  let cls = 'border-line2 bg-ink text-fg hover:border-accent/50'
                  if (submitted) {
                    if (isAns) cls = 'border-accent bg-accent/10 text-fg'
                    else if (picked) cls = 'border-[#ff6b6b]/70 bg-[#ff6b6b]/10 text-[#ffd0d0]'
                    else cls = 'border-line bg-ink text-dim'
                  } else if (picked) {
                    cls = 'border-accent bg-accent/10 text-fg'
                  }
                  return (
                    <button
                      key={i}
                      type="button"
                      disabled={submitted}
                      onClick={() => toggle(i)}
                      className={`press flex w-full items-start gap-3 border px-4 py-3 text-left text-sm transition ${cls} ${
                        submitted ? 'cursor-default' : ''
                      }`}
                    >
                      <span className="font-mono text-xs leading-6 text-dim">{String.fromCharCode(65 + i)}</span>
                      <span className="leading-6">{opt}</span>
                      {submitted && isAns && <CheckCircle size={18} className="ml-auto mt-1 shrink-0 text-accent" />}
                      {submitted && picked && !isAns && (
                        <XCircle size={18} className="ml-auto mt-1 shrink-0 text-[#ff6b6b]" />
                      )}
                    </button>
                  )
                })}
              </div>

              {q.type === 'multiple' && !submitted && (
                <p className="mt-3 text-xs text-dim">多选题：选出所有正确选项后提交</p>
              )}

              {submitted && (
                <div
                  className={`mt-5 border px-4 py-3 text-sm ${
                    correct
                      ? 'border-accent/50 bg-accent/10 text-accent'
                      : 'border-[#ff6b6b]/50 bg-[#ff6b6b]/10 text-[#ff9c9c]'
                  }`}
                >
                  {correct
                    ? '回答正确。'
                    : `回答错误。正确答案：${q.answer.map((i) => String.fromCharCode(65 + i)).join('、')}`}
                </div>
              )}

              {submitted && q.explanation && (
                <div className="mt-3 border border-line bg-ink p-4">
                  <div className="font-mono text-[11px] tracking-[0.18em] text-dim uppercase">解析</div>
                  <p className="mt-2 text-sm leading-relaxed text-fg/85">{q.explanation}</p>
                </div>
              )}

              <div className="mt-6 flex items-center justify-end gap-3">
                {!submitted ? (
                  <button
                    onClick={submit}
                    disabled={selected.length === 0}
                    className="press inline-flex items-center gap-2 bg-accent px-6 py-2.5 text-sm font-semibold text-ink transition hover:bg-[#62efd3] disabled:cursor-not-allowed disabled:bg-line2 disabled:text-dim"
                  >
                    提交答案
                  </button>
                ) : (
                  <button
                    onClick={next}
                    className="press inline-flex items-center gap-2 bg-accent px-6 py-2.5 text-sm font-semibold text-ink transition hover:bg-[#62efd3]"
                  >
                    {qIndex + 1 >= questions.length ? '查看本轮结果' : '下一题'} <ArrowRight size={16} weight="bold" />
                  </button>
                )}
              </div>
            </div>
          )}
        </main>
      </div>

      {showPwd && <ChangePassword onClose={() => setShowPwd(false)} />}
    </div>
  )
}
