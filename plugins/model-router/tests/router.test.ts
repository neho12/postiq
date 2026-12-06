import { expect, test } from 'claude-code/testing'

import { classifyByRules } from '../hooks/register'

test('rules sort prompts into tiers', () => {
  expect(classifyByRules('what does this regex do?')).toBe('haiku')
  expect(classifyByRules('תרגם את ההודעה לאנגלית')).toBe('haiku')
  expect(classifyByRules('refactor the auth module across the services')).toBe('main')
  expect(classifyByRules('תבנה לי מערכת התחברות')).toBe('main')
  expect(classifyByRules('')).toBe('main')
})

async function runStep($: any, on: any, text: string, index: number, model: string) {
  const store = new Map<string, unknown>([['mode', 'heuristic']])
  on('store.get', (_: unknown, e: any) => ({ value: store.get(e.key) }))
  on('store.set', (_: unknown, e: any) => { store.set(e.key, e.value); return { value: undefined } })
  on('ui.status', () => ({ value: undefined }))
  on('turn.start', (_: unknown, e: any) => ({ turnId: e.turnId }))
  let sent = ''
  on('turn.step', async function* (_: unknown, e: any) {
    sent = e.model
    return { turnId: e.turnId, index: e.index, answer: 'ok', toolUses: [] }
  })
  await $.turn.start({ text, turnId: 't1' })
  const s = $.turn.step({ turnId: 't1', index, model, messageCount: 1 })
  for await (const _ of s) { /* drain */ }
  await s.result
  return sent
}

test('a simple prompt goes to haiku', async ($, on) => {
  expect(await runStep($, on, 'what is a closure?', 0, 'claude-opus-5-5')).toBe('haiku')
})

test('a complex prompt stays on the main model', async ($, on) => {
  expect(await runStep($, on, 'design the architecture for billing', 0, 'claude-opus-5-5')).toBe('claude-opus-5-5')
})

test('a long cheap turn escalates back to main', async ($, on) => {
  expect(await runStep($, on, 'what is a closure?', 6, 'claude-opus-5-5')).toBe('claude-opus-5-5')
})
