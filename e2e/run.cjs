// Chạy các kịch bản e2e, mặc định lần lượt từng cái cho máy đỡ lag.
//   node e2e/run.cjs                  mọi kịch bản
//   node e2e/run.cjs farm town        vài kịch bản
//   JOBS=3 node e2e/run.cjs           chạy song song 3 cái
// Nhật ký nằm ở E2E_LOG (mặc định thư mục tạm). Kịch bản lỗi được chạy lại một lần.
const { spawn } = require('node:child_process')
const fs = require('node:fs'), os = require('node:os'), path = require('node:path')

const logs = process.env.E2E_LOG || path.join(os.tmpdir(), 'choivui-e2e')
fs.mkdirSync(logs, { recursive: true })
const names = process.argv.length > 2 ? process.argv.slice(2)
  : fs.readdirSync(__dirname).filter(f => f.endsWith('.e2e.cjs')).map(f => f.slice(0, -8))

const jobs = Math.max(1, Number(process.env.JOBS) || 1)

function run(name, env) {
  return new Promise(done => {
    const out = fs.openSync(path.join(logs, name + '.log'), 'w'), started = Date.now()
    const child = spawn(process.execPath, [path.join(__dirname, name + '.e2e.cjs')],
      { cwd: path.join(__dirname, '..'), env, stdio: ['ignore', out, out] })
    const timer = setTimeout(() => child.kill(), 400000)
    child.on('exit', code => {
      clearTimeout(timer); fs.closeSync(out)
      done({ name, ok: code === 0, seconds: Math.round((Date.now() - started) / 1000) })
    })
  })
}

async function main() {
  const env = { ...process.env, DB_PATH: ':memory:', TURSO_DATABASE_URL: '', VERCEL: '' }
  Object.assign(process.env, env)
  const { server } = await import('../serve.mjs')
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve))
  env.BASE = 'http://127.0.0.1:' + server.address().port

  console.log(`${names.length} kịch bản · ${jobs} luồng`)
  const queue = [...names], failed = []
  let total = 0
  await Promise.all(Array.from({ length: jobs }, async () => {
    while (queue.length) {
      const result = await run(queue.shift(), env)
      if (!result.ok) failed.push(result.name)
      console.log(`${result.ok ? 'đạt' : 'LỖI'} ${++total}/${names.length} ${result.name} ${result.seconds}s`)
    }
  }))

  const broken = []
  if (failed.length) console.log(`Chạy lại: ${failed.join(' ')}`)
  for (const name of failed) {
    const result = await run(name, env)
    if (!result.ok) broken.push(name)
    console.log(`${result.ok ? 'đạt' : 'LỖI'} (chạy lại) ${name} ${result.seconds}s`)
  }
  console.log(`XONG: ${names.length - broken.length}/${names.length} đạt${broken.length ? ' · lỗi: ' + broken.join(' ') : ''}\nNhật ký: ${logs}`)
  process.exit(broken.length ? 1 : 0)
}
main()
