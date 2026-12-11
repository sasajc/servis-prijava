import { test } from 'node:test'
import assert from 'node:assert/strict'
import { obavijestiServis } from '../lib/notifications.ts'

process.env.TELEGRAM_BOT_TOKEN = 'test'
process.env.TELEGRAM_CHAT_ID = '1'
process.env.RESEND_API_KEY = 're_test'

const prijava = {
  id: '1', created_at: '2026-01-01T10:00:00Z', slika_storage_path: null,
  poduzece: '<b>x</b>', tip_sistema: 'T', serijski_broj: 'SN1', sn_poslan: 'SN1', uredaj_opis_rucno: null,
  ime_operatera: 'A', prezime_operatera: 'B', email: 'a@b.hr', telefon: '1',
  opis_problema: '<a href="http://evil">klik</a>', zeljeno_vrijeme: null,
}

async function run(telegramOk, mailOk) {
  let html = ''
  globalThis.fetch = async (url, init) => {
    if (String(url).includes('telegram')) return Response.json({ ok: telegramOk })
    html = JSON.parse(init.body).html
    return mailOk
      ? Response.json({ id: 'm1' })
      : Response.json({ name: 'application_error', message: 'down' }, { status: 500 })
  }
  return { ok: await obavijestiServis(null, prijava), html }
}

test('reports failure only when both channels fail', async () => {
  assert.equal((await run(true, true)).ok, true)
  assert.equal((await run(false, true)).ok, true)
  assert.equal((await run(true, false)).ok, true)
  assert.equal((await run(false, false)).ok, false)
})

test('service e-mail escapes user input', async () => {
  const { html } = await run(true, true)
  assert.ok(!html.includes('<a href="http://evil"'))
  assert.ok(!html.includes('<b>x</b>'))
})
