import { Hono } from 'hono'
import type { AppEnv, KnowledgePointRow, QuestionRow } from '../types'
import { requireAuth } from '../lib/session'

const study = new Hono<AppEnv>()

study.use('*', requireAuth)

function shapeQuestion(q: QuestionRow) {
  let options: string[] = []
  let answer: number[] = []
  try {
    options = JSON.parse(q.options)
  } catch {
    options = []
  }
  try {
    answer = JSON.parse(q.answer)
  } catch {
    answer = []
  }
  return {
    id: q.id,
    kpId: q.kp_id,
    type: q.type,
    stem: q.stem,
    options,
    answer,
    explanation: q.explanation,
    difficulty: q.difficulty,
  }
}

// 知识点列表：附带题目数量与本用户练习统计
study.get('/knowledge-points', async (c) => {
  const user = c.get('user')
  const kps = await c.env.DB.prepare(
    `SELECT k.*,
       (SELECT COUNT(*) FROM questions q WHERE q.kp_id = k.id) AS question_count,
       (SELECT COUNT(*) FROM practice_logs l WHERE l.user_id = ? AND l.question_id IN (SELECT id FROM questions q2 WHERE q2.kp_id = k.id)) AS answered,
       (SELECT COUNT(*) FROM practice_logs l WHERE l.user_id = ? AND l.correct = 1 AND l.question_id IN (SELECT id FROM questions q2 WHERE q2.kp_id = k.id)) AS correct
     FROM knowledge_points k
     ORDER BY k.sort_order ASC, k.id ASC`,
  )
    .bind(user.id, user.id)
    .all<KnowledgePointRow & { question_count: number; answered: number; correct: number }>()
  return c.json({
    items: (kps.results ?? []).map((k) => ({
      id: k.id,
      name: k.name,
      chapter: k.chapter,
      summary: k.summary,
      formula: k.formula,
      sortOrder: k.sort_order,
      questionCount: k.question_count ?? 0,
      answered: k.answered ?? 0,
      correct: k.correct ?? 0,
    })),
  })
})

// 按知识点取题
study.get('/questions', async (c) => {
  const kp = c.req.query('kp')
  const rows = kp
    ? await c.env.DB.prepare('SELECT * FROM questions WHERE kp_id = ? ORDER BY id ASC').bind(Number(kp)).all<QuestionRow>()
    : await c.env.DB.prepare('SELECT * FROM questions ORDER BY id ASC').all<QuestionRow>()
  return c.json({ items: (rows.results ?? []).map(shapeQuestion) })
})

// 提交一条作答记录
study.post('/practice', async (c) => {
  const user = c.get('user')
  let body: { questionId?: number; correct?: boolean }
  try {
    body = await c.req.json()
  } catch {
    return c.json({ error: '请求格式错误' }, 400)
  }
  if (!body.questionId || typeof body.correct !== 'boolean') return c.json({ error: '参数不完整' }, 400)

  const q = await c.env.DB.prepare('SELECT id FROM questions WHERE id = ?').bind(body.questionId).first()
  if (!q) return c.json({ error: '题目不存在' }, 404)

  await c.env.DB.prepare('INSERT INTO practice_logs (user_id, question_id, correct, created_at) VALUES (?, ?, ?, ?)')
    .bind(user.id, body.questionId, body.correct ? 1 : 0, new Date().toISOString())
    .run()
  return c.json({ ok: true })
})

// 个人汇总统计
study.get('/stats', async (c) => {
  const user = c.get('user')
  const total = await c.env.DB.prepare('SELECT COUNT(*) AS c FROM practice_logs WHERE user_id = ?')
    .bind(user.id)
    .first<{ c: number }>()
  const correct = await c.env.DB.prepare('SELECT COUNT(*) AS c FROM practice_logs WHERE user_id = ? AND correct = 1')
    .bind(user.id)
    .first<{ c: number }>()
  const byKp = await c.env.DB.prepare(
    `SELECT k.id AS kpId, k.name AS name, COUNT(l.id) AS answered, SUM(l.correct) AS correct
     FROM knowledge_points k
     LEFT JOIN questions q ON q.kp_id = k.id
     LEFT JOIN practice_logs l ON l.question_id = q.id AND l.user_id = ?
     GROUP BY k.id, k.name, k.sort_order
     ORDER BY k.sort_order ASC, k.id ASC`,
  )
    .bind(user.id)
    .all<{ kpId: number; name: string; answered: number; correct: number }>()

  const t = total?.c ?? 0
  const cr = correct?.c ?? 0
  return c.json({
    total: t,
    correct: cr,
    accuracy: t > 0 ? Math.round((cr / t) * 100) : 0,
    byKp: byKp.results ?? [],
  })
})

export default study
