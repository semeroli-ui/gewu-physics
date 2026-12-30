/**
 * 物理公式分段与 Unicode → LaTeX 规范化。
 *
 * 优先解析显式 LaTeX（$...$ / $$...$$）；对已有的纯文本公式（v₀²、½gt²、√(gL)、F合 等）
 * 自动识别数学片段并转成 LaTeX，交由 KaTeX 排版。不改写数据库即可全站生效。
 */

export type MathSegment = { type: 'text' | 'math'; value: string; display?: boolean }

const MATH_ASCII = /[A-Za-z0-9 \t=+\-*/^_()[\]{}<>.,:;%!|]/
const MATH_EXTRA = new Set([
  '−', '×', '÷', '·', '≈', '≥', '≤', '≠', '⇒', '→', '√', '°', '′', '±', '≫', '≪', '∝', '∞', '½', '⁻',
  '⁰', '¹', '²', '³', '⁴', '⁵', '⁶', '⁷', '⁸', '⁹',
  '₀', '₁', '₂', '₃', '₄', '₅', '₆', '₇', '₈', '₉', 'ₙ', '₋',
  'θ', 'μ', 'π', 'Δ', 'Ω', 'α', 'β', 'γ', 'ω', 'λ', 'ν', 'Φ', 'φ', 'ε', 'σ', 'η', 'κ', 'ρ', 'τ', 'Σ',
])
const CJK = /[\u3400-\u9fff]/
const DELIM_OR_MATH = /[A-Za-z0-9\s=+\-−×÷·/()[\]{}<>.,:;，。；、：（）≈≥≤≠⇒→√°′%!|⁰¹²³⁴⁵⁶⁷⁸⁹⁻₀₁₂₃₄₅₆₇₈₉ₙ₋]/u

function isMathChar(ch: string): boolean {
  return MATH_ASCII.test(ch) || MATH_EXTRA.has(ch)
}

function isMathCandidate(s: string): boolean {
  if (!s) return false
  // 需要含数学特征，避免把普通英文单词或孤立数字变成公式
  if (/[=≈≥≤≠⇒→√½×÷·^_]/.test(s)) return true
  if (/[⁻⁰¹²³⁴⁵⁶⁷⁸⁹₀₁₂₃₄₅₆₇₈₉ₙ₋θμπΔΩαβγωλνΦφεσηκρτΣ]/u.test(s)) return true
  if (/[A-Za-z]/.test(s) && /\d/.test(s)) return true
  return false
}

export function segmentMath(text: string): MathSegment[] {
  const src = text || ''
  const out: MathSegment[] = []
  let plain: string[] = []
  const flushPlain = () => {
    if (plain.length) {
      out.push({ type: 'text', value: plain.join('') })
      plain = []
    }
  }

  let i = 0
  while (i < src.length) {
    // 显式块级公式 $$...$$
    if (src.startsWith('$$', i)) {
      const end = src.indexOf('$$', i + 2)
      if (end > i + 2) {
        flushPlain()
        out.push({ type: 'math', value: src.slice(i + 2, end).trim(), display: true })
        i = end + 2
        continue
      }
    }
    // 显式行内公式 $...$
    if (src[i] === '$') {
      const end = src.indexOf('$', i + 1)
      if (end > i + 1) {
        flushPlain()
        out.push({ type: 'math', value: src.slice(i + 1, end).trim(), display: false })
        i = end + 1
        continue
      }
    }

    if (isMathChar(src[i])) {
      let j = i
      while (j < src.length) {
        const ch = src[j]
        if (isMathChar(ch)) {
          j++
          continue
        }
        // 中文作变量下标：F合、v临、P额、L相对、t全 ...（紧跟 ASCII 字母、最多 3 字、后接分隔或数学符）
        if (CJK.test(ch) && j > i && /[A-Za-z]/.test(src[j - 1])) {
          let k = j
          while (k < src.length && k - j < 3 && CJK.test(src[k])) k++
          if (k >= src.length || DELIM_OR_MATH.test(src[k])) {
            j = k
            continue
          }
        }
        break
      }
      const candidate = src.slice(i, j).trim()
      if (candidate && isMathCandidate(candidate)) {
        flushPlain()
        out.push({ type: 'math', value: candidate, display: false })
      } else {
        plain.push(src.slice(i, j))
      }
      i = j
      continue
    }

    plain.push(src[i])
    i++
  }
  flushPlain()
  return out
}

const SUP: Record<string, string> = {
  '⁰': '0', '¹': '1', '²': '2', '³': '3', '⁴': '4', '⁵': '5',
  '⁶': '6', '⁷': '7', '⁸': '8', '⁹': '9', '⁻': '-',
}
const SUB: Record<string, string> = {
  '₀': '0', '₁': '1', '₂': '2', '₃': '3', '₄': '4', '₅': '5',
  '₆': '6', '₇': '7', '₈': '8', '₉': '9', 'ₙ': 'n', '₋': '-',
}
// 字母命令统一以 {} 收尾，避免与紧随其后的变量粘连成未知命令（如 ΔT -> \DeltaT）
const SYM: Record<string, string> = {
  '−': '-', '×': '\\times{}', '÷': '\\div{}', '·': '\\cdot{}', '≈': '\\approx{}',
  '≥': '\\ge{}', '≤': '\\le{}', '≠': '\\ne{}', '⇒': '\\Rightarrow{}', '→': '\\to{}',
  '≫': '\\gg{}', '≪': '\\ll{}', '∝': '\\propto{}', '∞': '\\infty{}', '±': '\\pm{}',
  'θ': '\\theta{}', 'μ': '\\mu{}', 'π': '\\pi{}', 'Δ': '\\Delta{}',
  'Ω': '\\Omega{}', 'α': '\\alpha{}', 'β': '\\beta{}', 'γ': '\\gamma{}', 'ω': '\\omega{}',
  'λ': '\\lambda{}', 'ν': '\\nu{}', 'Φ': '\\Phi{}', 'φ': '\\phi{}', 'ε': '\\varepsilon{}',
  'σ': '\\sigma{}', 'η': '\\eta{}', 'κ': '\\kappa{}', 'ρ': '\\rho{}', 'τ': '\\tau{}', 'Σ': '\\Sigma{}',
}

/** 将一段纯文本物理公式规范化为 LaTeX；已含反斜杠命令时只做最小替换 */
export function toLatex(raw: string): string {
  let s = raw.trim()
  if (!s) return ''
  if (s.includes('\\')) {
    // 显式 LaTeX：仅统一 Unicode 减号与乘号，不破坏已有命令
    return s.replace(/[−]/g, '-').replace(/[×]/g, '\\times')
  }

  // 中文变量下标：F合 -> F_{\text{合}}，L相对 -> L_{\text{相对}}
  s = s.replace(/([A-Za-z])([\u3400-\u9fff]{1,3})(?=[A-Za-z0-9\s=+\-−×÷/()²³⁴⁶⁸⁹₀₁₂₃₉ₙ₋·≈≥≤⇒，。；、]|$)/g,
    (_m, v: string, sub: string) => `${v}_{\\text{${sub}}}`)

  // 三角/对数函数名（含 mgsinθ、μmgcosθ 这类与变量紧贴的写法）
  s = s.replace(/(sin|cos|tan|cot)(?=[θμπΔΩαβγωλνΦφ0-9])/g, '\\$1 ')
  s = s.replace(/(?<![A-Za-z\\])(sin|cos|tan|cot|lg|ln|log|lim)(?![A-Za-z])/g, '\\$1 ')
  s = s.replace(/(?<![A-Za-z\\])sinC(?![A-Za-z])/g, '\\sin C')

  // 根号：√(gL) -> \sqrt{gL}，√5gL -> \sqrt{5gL}
  s = s.replace(/√\(([^()]*)\)/g, '\\sqrt{$1}')
  s = s.replace(/√([A-Za-z0-9_²³⁴⁵⁶⁷⁸⁹₀₁₂₃₄₅₆₇₈₉]+)/g, '\\sqrt{$1}')

  // ½ -> \frac{1}{2}
  s = s.replace(/½/g, '\\frac{1}{2}')

  // 连续 Unicode 上标 / 下标
  s = s.replace(/[⁻⁰¹²³⁴⁵⁶⁷⁸⁹]+/g, (m) => `^{${[...m].map((c) => SUP[c] ?? '').join('')}}`)
  s = s.replace(/[₀₁₂₃₄₅₆₇₈₉ₙ₋]+/g, (m) => `_{${[...m].map((c) => SUB[c] ?? '').join('')}}`)

  // 其余符号
  s = [...s].map((c) => SYM[c] ?? c).join('')
  s = s.replace(/%/g, '\\%').replace(/°/g, '^{\\circ}').replace(/′/g, "'")

  // 空格转可控间距，避免 KaTeX 折叠掉
  s = s.replace(/[ \t]+/g, '\\ ')

  return s
}
