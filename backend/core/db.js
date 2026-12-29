// Ở nhà dữ liệu nằm trong một tệp SQLite. Trên Vercel không có ổ đĩa bền nên dùng Turso, một SQLite qua mạng.
// Lớp Remote giữ đúng cách gọi đồng bộ của node:sqlite để mọi trò chạy chung một mã.
const { DatabaseSync } = require('node:sqlite')
const { MessageChannel, Worker, isMainThread, receiveMessageOnPort, workerData } = require('node:worker_threads')

if (!isMainThread && workerData?.tursoPort) {
  const { tursoPort: port, flag } = workerData
  port.on('message', async ({ url, token, body }) => {
    let reply
    try {
      const res = await fetch(url, {
        method: 'POST', body, signal: AbortSignal.timeout(8000),
        headers: { 'Content-Type': 'application/json', ...token && { Authorization: 'Bearer ' + token } }
      })
      reply = res.ok ? { data: await res.json() } : { error: 'Turso trả lời ' + res.status }
    } catch (error) { reply = { error: 'Không nối được Turso: ' + (error.cause?.code || error.name), offline: true } }
    port.postMessage(reply)
    Atomics.store(flag, 0, 1)
    Atomics.notify(flag, 0)
  })
}

// Mỗi tiến trình dùng một luồng phụ để gọi mạng, luồng chính đứng chờ.
let line
function call(message) {
  if (!line) {
    const { port1, port2 } = new MessageChannel()
    const flag = new Int32Array(new SharedArrayBuffer(4))
    const worker = new Worker(__filename, { workerData: { tursoPort: port2, flag }, transferList: [port2] })
    worker.unref()
    port1.unref()
    line = { port: port1, flag, worker }
  }
  const { port, flag, worker } = line
  Atomics.store(flag, 0, 0)
  port.postMessage(message)
  const late = Atomics.wait(flag, 0, 0, 12000) === 'timed-out'
  const reply = late ? null : receiveMessageOnPort(port)?.message
  if (reply) return reply
  // Bỏ luồng cũ để câu trả lời đến muộn không lẫn vào lần gọi sau.
  line = null
  worker.terminate()
  return { error: 'Turso không trả lời', offline: true }
}

// node:sqlite gắn mọi số dạng thực, nên ở đây cũng vậy để phép chia và so sánh cho cùng kết quả.
function encode(value) {
  if (value === null) return { type: 'null' }
  if (typeof value === 'number' && Number.isFinite(value)) return { type: 'float', value }
  if (typeof value === 'bigint') return { type: 'integer', value: String(value) }
  if (typeof value === 'string') return { type: 'text', value }
  if (ArrayBuffer.isView(value)) return { type: 'blob', base64: Buffer.from(value.buffer, value.byteOffset, value.byteLength).toString('base64') }
  throw new TypeError('Giá trị không lưu được vào cơ sở dữ liệu.')
}
// Tham số đi theo thứ tự (?), hoặc theo tên ($board) khi truyền vào một đối tượng.
function bind(values) {
  const [named] = values
  if (named === null || typeof named !== 'object' || ArrayBuffer.isView(named)) return { args: values.map(encode) }
  return { named_args: Object.entries(named).map(([name, value]) => ({ name, value: encode(value) })) }
}
function decode(cell) {
  if (cell.type === 'integer') return Number(cell.value)
  if (cell.type === 'blob') return new Uint8Array(Buffer.from(cell.base64, 'base64'))
  return cell.type === 'null' ? null : cell.value
}

class Remote {
  constructor(url, token) {
    this.home = url.replace(/^(libsql|turso):/, 'https:').replace(/\/$/, '')
    this.token = token
    this.views = new Map()
    this.reset()
  }

  reset() {
    this.open = false
    this.baton = null
    this.base = this.home
  }

  // Ngoài giao dịch, mỗi lần gọi là một kết nối riêng. Trong giao dịch, baton nối các lần gọi lại với nhau.
  send(request, { retry = false, last = !this.open } = {}) {
    const requests = last ? [request, { type: 'close' }] : [request]
    const message = { url: this.base + '/v2/pipeline', token: this.token, body: JSON.stringify({ baton: this.baton, requests }) }
    let reply = call(message)
    // Kết nối cũ có thể đã chết khi Vercel tạm dừng máy. Chỉ gọi lại những việc làm hai lần vẫn vô hại.
    if (reply.offline && retry && !this.baton) reply = call(message)
    if (reply.error) throw new Error(reply.error)
    this.baton = last ? null : reply.data.baton
    this.base = !last && reply.data.base_url?.replace(/\/$/, '') || this.home
    const [result] = reply.data.results
    if (result.type === 'error') throw Object.assign(new Error(result.error.message), { code: result.error.code })
    return result.response.result
  }

  exec(sql) {
    const text = sql.replace(/PRAGMA busy_timeout=\d+;?/i, '').trim()
    if (/^BEGIN\b[^;]*$/i.test(text)) return this.begin(text)
    if (/^(COMMIT|ROLLBACK)$/i.test(text)) return this.end(text)
    // Bảng nhìn tạm chỉ sống trong một kết nối, nên ghép thẳng vào từng câu hỏi.
    const view = text.match(/^CREATE TEMP VIEW IF NOT EXISTS (\w+)\s*(\([^)]*\))?\s*AS\s+([\s\S]+?);?$/i)
    if (view) return void this.views.set(view[1], `${view[1]}${view[2] || ''} AS (${view[3]})`)
    if (/TEMP VIEW/i.test(text)) throw new Error('Bảng nhìn tạm phải nằm trong một lệnh exec riêng.')
    if (text) this.send({ type: 'sequence', sql: text }, { retry: /^CREATE TABLE IF NOT EXISTS/i.test(text) })
  }

  begin(sql) {
    if (this.open) throw new Error('Giao dịch trước chưa kết thúc.')
    const stop = Date.now() + 3000
    for (;;) {
      this.open = true
      try { return void this.send({ type: 'execute', stmt: { sql } }, { retry: true }) } catch (error) {
        this.reset()
        if (!/BUSY|locked/i.test(error.code + error.message) || Date.now() > stop) throw error
        Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 40)
      }
    }
  }

  end(sql) {
    if (!this.open) throw new Error('Không có giao dịch nào đang mở.')
    const undo = /^ROLLBACK/i.test(sql)
    try { if (this.baton) this.send({ type: 'execute', stmt: { sql } }, { last: true }); else if (!undo) throw new Error('Giao dịch đã bị hủy.') }
    // Mất kết nối thì Turso tự hủy giao dịch; đừng che mất lỗi ban đầu.
    catch (error) { if (!undo) throw error }
    finally { this.reset() }
  }

  prepare(source) {
    let sql
    const query = (values, rows) => {
      // Trong giao dịch mà mất baton nghĩa là Turso đã đóng kết nối: không được ghi lẻ ra ngoài.
      if (this.open && !this.baton) throw new Error('Giao dịch đã bị hủy.')
      sql ||= this.withViews(source)
      return this.send({ type: 'execute', stmt: { sql, ...bind(values), want_rows: rows } }, { retry: /^\s*SELECT\b/i.test(source) })
    }
    const all = (...values) => {
      const { cols, rows } = query(values, true)
      return rows.map(row => {
        const item = Object.create(null)
        cols.forEach((col, i) => { item[col.name] = decode(row[i]) })
        return item
      })
    }
    return {
      all,
      get: (...values) => all(...values)[0],
      run(...values) {
        const { affected_row_count: changes, last_insert_rowid: id } = query(values, false)
        return { changes, lastInsertRowid: Number(id ?? 0) }
      }
    }
  }

  withViews(sql) {
    // Bảng nhìn có thể dùng bảng nhìn tạo trước nó, nên xét từ cuối lên và tìm cả trong những bảng đã chọn.
    const used = []
    for (const [name, body] of [...this.views].reverse())
      if (new RegExp(`\\b${name}\\b`).test([sql, ...used].join(' '))) used.unshift(body)
    if (!used.length) return sql
    const list = used.join(', ')
    return /^\s*WITH\s/i.test(sql) ? sql.replace(/^\s*WITH\s+/i, () => `WITH ${list}, `) : `WITH ${list} ${sql}`
  }

  close() { this.reset() }
}

module.exports = {
  Remote,
  open() {
    const { TURSO_DATABASE_URL: url, TURSO_AUTH_TOKEN: token } = process.env
    if (url) return new Remote(url, token)
    // Tệp trên Vercel mất sau mỗi lần nghỉ, thà báo lỗi còn hơn làm mất tài khoản của người chơi.
    if (process.env.VERCEL) throw new Error('Thiếu TURSO_DATABASE_URL và TURSO_AUTH_TOKEN trong phần cài đặt của Vercel.')
    const db = new DatabaseSync(process.env.DB_PATH || __dirname + '/../../players.sqlite')
    // WAL: đọc không phải chờ ghi và mỗi lần ghi nhẹ hơn. Chờ tối đa 3 giây khi tệp đang bận.
    db.exec('PRAGMA busy_timeout=3000; PRAGMA journal_mode=WAL; PRAGMA synchronous=NORMAL')
    return db
  }
}
