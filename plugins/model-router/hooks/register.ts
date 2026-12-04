import type { EngineInterface, Register } from 'claude-code'

// Which model a turn runs on. 'main' leaves the session's own model alone.
export type Tier = 'haiku' | 'sonnet' | 'main'
export type Mode = 'auto' | 'heuristic' | 'off'
type Stats = { haiku: number; sonnet: number; main: number; escalated: number }

// A cheap turn that keeps calling tools past this many requests was not
// simple after all: its remaining requests go back to the main model.
const MAX_CHEAP_STEPS: Record<Exclude<Tier, 'main'>, number> = {
  haiku: 4,
  sonnet: 10,
}

const COMPLEX =
  /\b(refactor|architect|design|implement|build|migrat|debug|investigat|optimi[sz]e|security|audit|review|plan|rewrite|multi[- ]?file|end[- ]to[- ]end|performance|race condition|deadlock)\w*|ארכיטקטור|תכנ[ןנ]|תבנה|לבנות|בנה|ממש|רפקטור|דבג|באג|חקור|אבטח|ביקורת|מיגרצי|שכתב|אופטימיז/i
const SIMPLE =
  /^(hi|hey|hello|thanks|thank you|ok|okay|yes|no|sure|go on|continue)\b|^(what|who|where|when|which|how do i|how to|is there|does|can you (show|list|explain|tell))\b|\b(explain|translate|summari[sz]e|rename|typo|spelling|format|list|show|print|what does|meaning of|convert|commit message)\b|^(היי|שלום|תודה|אוקיי|כן|לא|המשך)|מה זה|מה עושה|תסביר|הסבר|תרגם|סכם|תסכם|שנה שם|שגיאת כתיב|הצג|תראה לי|רשימה|פרמט/i

const VERDICT = {
  type: 'object',
  properties: { tier: { type: 'string', enum: ['haiku', 'sonnet', 'main'] } },
  required: ['tier'],
  additionalProperties: false,
}

const RUBRIC = `You route a coding assistant's next turn to the cheapest model that will do it well.
haiku: trivial — chit-chat, a factual or "what is/how do I" question, a one-line edit, a rename, a translation, a short summary.
sonnet: moderate — an ordinary bug fix or small feature in one or two files, a focused explanation of code, writing a test.
main: hard — design or architecture, multi-file changes, tricky debugging, security, planning, anything ambiguous or high-stakes.
When unsure, answer main. Reply with JSON only: {"tier":"haiku"|"sonnet"|"main"}.`

/** Rules first; null when the rules cannot tell. */
export function classifyByRules(text: string): Tier | null {
  const t = text.trim()
  if (t === '' || t.startsWith('/')) return 'main'
  if (t.length > 700 || t.includes('```') || t.split('\n').length > 12) return 'main'
  if (COMPLEX.test(t)) return 'main'
  if (SIMPLE.test(t)) return t.length <= 160 ? 'haiku' : 'sonnet'
  if (t.length <= 40) return 'haiku'
  return null
}

async function classify($: EngineInterface, text: string, mode: Mode): Promise<Tier> {
  const byRules = classifyByRules(text)
  if (byRules !== null) return byRules
  if (mode !== 'auto') return 'main'

  const r = await $.model.complete({
    model: 'haiku',
    system: RUBRIC,
    prompt: `The user's message:\n<<<\n${text.slice(0, 4000)}\n>>>`,
    schema: VERDICT,
    effort: 'low',
    maxTokens: 50,
    timeoutMs: 5000,
  })
  if (!r.isAnswered) return 'main'
  try {
    const tier = JSON.parse(r.text).tier
    return tier === 'haiku' || tier === 'sonnet' ? tier : 'main'
  } catch {
    return 'main'
  }
}

// Never "route" to a model that is not cheaper than the one the session uses.
function rank(model: string): number {
  const m = model.toLowerCase()
  if (m.includes('haiku')) return 1
  if (m.includes('sonnet')) return 2
  return 3
}

async function getMode($: EngineInterface): Promise<Mode> {
  const m = await $.store.get('mode')
  return m === 'heuristic' || m === 'off' ? m : 'auto'
}

async function bump($: EngineInterface, key: keyof Stats) {
  const s = ((await $.store.get('stats')) as Stats | undefined) ?? {
    haiku: 0,
    sonnet: 0,
    main: 0,
    escalated: 0,
  }
  await $.store.set('stats', { ...s, [key]: (s[key] ?? 0) + 1 })
}

export const register: Register = on => {
  const routes = new Map<string, Tier>() // turnId -> tier
  const escalated = new Set<string>()

  on('session.start', async ($, e, next) => {
    await $.command.register({
      name: 'route',
      description: 'Model router: /route auto | heuristic | off | stats',
    })
    return next(e)
  })

  on('command.run', { command: 'route' }, async ($, e) => {
    const arg = e.args.trim().toLowerCase()
    if (arg === 'auto' || arg === 'heuristic' || arg === 'off') {
      await $.store.set('mode', arg)
      if (arg === 'off') $.ui.status(undefined)
      return { text: `Model router: ${arg}.` }
    }
    const s = (await $.store.get('stats')) as Stats | undefined
    const mode = await getMode($)
    const lines = [
      `Model router mode: ${mode}`,
      `  auto       rules, then a Haiku classifier for unclear prompts`,
      `  heuristic  rules only (unclear prompts stay on the main model)`,
      `  off        everything on the main model`,
      s
        ? `Turns so far: haiku ${s.haiku}, sonnet ${s.sonnet}, main ${s.main}; escalated back to main ${s.escalated}`
        : 'No turns routed yet.',
    ]
    return { text: lines.join('\n') }
  })

  on('turn.start', async ($, e, next) => {
    if (e.agentId !== undefined) return next(e)
    const mode = await getMode($)
    if (mode === 'off' || e.text.trim() === '') return next(e)

    let tier: Tier = 'main'
    try {
      tier = await classify($, e.text, mode)
    } catch {
      tier = 'main'
    }
    routes.set(e.turnId, tier)
    await bump($, tier)
    $.ui.status(tier === 'main' ? 'router: main model' : `router: ${tier} ↓`)
    return next(e)
  })

  on('turn.step', async function* ($, e, next) {
    const tier = e.agentId === undefined ? routes.get(e.turnId) : undefined
    if (tier === undefined || tier === 'main' || rank(tier) >= rank(e.model)) {
      return yield* next(e)
    }
    if (e.index >= MAX_CHEAP_STEPS[tier]) {
      if (!escalated.has(e.turnId)) {
        escalated.add(e.turnId)
        await bump($, 'escalated')
        $.ui.status(`router: ${tier} → main (long turn)`)
      }
      return yield* next(e)
    }
    return yield* next({ ...e, model: tier })
  })

  on('turn.complete', async ($, e, next) => {
    if (e.agentId === undefined) {
      routes.delete(e.turnId)
      escalated.delete(e.turnId)
    }
    return next(e)
  })
}
