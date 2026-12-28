// Bộ nạp mã của Vercel cấm require() tệp .mjs (ERR_REQUIRE_ESM), nên gộp backend và luật chơi thành một tệp CommonJS.
import { dirname, relative, resolve } from 'node:path'
import { createRequire } from 'node:module'
import { fileURLToPath, pathToFileURL } from 'node:url'

const here = dirname(fileURLToPath(import.meta.url))
const out = resolve(here, 'dist')
// rolldown đi kèm Vite trong frontend.
const vite = createRequire(createRequire(resolve(here, '../frontend/package.json')).resolve('vite'))
const { rolldown } = await import(pathToFileURL(vite.resolve('rolldown')))

const bundle = await rolldown({
  input: resolve(here, 'gate.js'),
  platform: 'node',
  plugins: [{
    name: 'giu-duong-dan',
    // db.js tự chạy lại chính nó trong luồng phụ nên phải là một tệp riêng.
    resolveId: source => /(^|\/)db(\.js)?$/.test(source) ? { id: '../core/db.js', external: true } : null,
    // Tính lại __dirname + '/...' theo chỗ của tệp gộp, không đi vòng qua thư mục không có trên Vercel.
    transform(code, id) {
      if (!id.endsWith('.js')) return null
      return code.replace(/__dirname\s*\+\s*'([^']+)'/g, (_, path) =>
        `__dirname+${JSON.stringify('/' + relative(out, resolve(dirname(id), '.' + path)).replaceAll('\\', '/'))}`)
    }
  }]
})
await bundle.write({ file: resolve(out, 'api.js'), format: 'cjs' })
