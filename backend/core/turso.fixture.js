// Turso giả cho phần kiểm thử: nói cùng giao thức HTTP nhưng chạy trên node:sqlite, ở luồng riêng.
const { createServer } = require('node:http')
const { DatabaseSync } = require('node:sqlite')
const { randomUUID } = require('node:crypto')
const { Worker, isMainThread, parentPort, workerData } = require('node:worker_threads')
const { mkdtempSync, rmSync } = require('node:fs')
const { tmpdir } = require('node:os')
const { join } = require('node:path')

if (isMainThread) {
  module.exports = async () => {
    const folder = mkdtempSync(join(tmpdir(), 'turso-'))
    const worker = new Worker(__filename, { workerData: { fakeTurso: folder } })
    worker.unref()
    const port = await new Promise((done, fail) => { worker.once('message', done); worker.once('error', fail) })
    return {
      url: 'http://127.0.0.1:' + port,
      async stop() { await worker.terminate(); rmSync(folder, { recursive: true, force: true }) }
    }
  }
} else if (workerData?.fakeTurso) {
  const streams = new Map()
  const encode = v => v === null ? { type: 'null' } : typeof v === 'string' ? { type: 'text', value: v }
    : typeof v === 'bigint' ? { type: 'integer', value: String(v) } : typeof v === 'number' ? { type: 'float', value: v }
    : { type: 'blob', base64: Buffer.from(v).toString('base64') }
  const decode = a => a.type === 'null' ? null : a.type === 'integer' ? BigInt(a.value) : a.type === 'blob' ? Buffer.from(a.base64, 'base64') : a.value
  function run(db, { type, sql, stmt }) {
    if (type === 'sequence') { db.exec(sql); return { type } }
    const marks = stmt.sql.replace(/'[^']*'/g, '').match(/\?\d*/g) || []
    const slots = marks.reduce((n, mark) => mark === '?' ? n + 1 : Math.max(n, Number(mark.slice(1))), 0)
    // Turso thật báo lỗi khi số giá trị không khớp, còn node:sqlite thì bỏ qua.
    if (!stmt.named_args && slots !== (stmt.args || []).length) throw new Error(`Cần ${slots} giá trị nhưng nhận ${(stmt.args || []).length}: ${stmt.sql}`)
    const query = db.prepare(stmt.sql)
    query.setReadBigInts(true)
    const args = stmt.named_args ? [Object.fromEntries(stmt.named_args.map(a => [a.name, decode(a.value)]))] : (stmt.args || []).map(decode), cols = query.columns()
    if (!cols.length) {
      const { changes, lastInsertRowid } = query.run(...args)
      return { type, result: { cols: [], rows: [], affected_row_count: Number(changes), last_insert_rowid: String(lastInsertRowid) } }
    }
    const rows = query.all(...args).map(row => cols.map(col => encode(row[col.name])))
    return { type, result: { cols: cols.map(({ name }) => ({ name })), rows, affected_row_count: 0, last_insert_rowid: null } }
  }
  createServer(async (req, res) => {
    let body = ''
    for await (const part of req) body += part
    const { baton, requests } = JSON.parse(body)
    const file = join(workerData.fakeTurso, req.url.split('/')[1].replace(/\W/g, '') + '.sqlite')
    let db = streams.get(baton)
    if (baton && !db) return res.writeHead(400).end('stream expired')
    streams.delete(baton)
    db ||= new DatabaseSync(file, { timeout: 0 })
    let open = true
    const results = requests.map(request => {
      if (request.type === 'close') { db.close(); open = false; return { type: 'ok', response: { type: 'close' } } }
      try { return { type: 'ok', response: run(db, request) } } catch (error) {
        return { type: 'error', error: { message: error.message, code: error.errcode === 5 ? 'SQLITE_BUSY' : null } }
      }
    })
    const next = open ? randomUUID() : null
    if (open) streams.set(next, db)
    res.writeHead(200, { 'Content-Type': 'application/json' }).end(JSON.stringify({ baton: next, base_url: null, results }))
  }).listen(0, '127.0.0.1', function () { parentPort.postMessage(this.address().port) })
}
