import { defineConfig } from 'vite'
import { createRequire } from 'node:module'
import { createHash } from 'node:crypto'
import { readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'

// Ghi danh sách tệp của bản build vào sw.js để trình duyệt biết có bản mới.
function fillServiceWorker() {
  let out
  return {
    name: 'choi-vui-service-worker',
    apply: 'build',
    configResolved(config) { out = join(config.root, config.build.outDir) },
    writeBundle() {
      const path = join(out, 'sw.js')
      const files = readdirSync(join(out, 'assets')).sort().map(name => '/assets/' + name)
      const code = readFileSync(path, 'utf8')
      const build = createHash('sha256').update(code + readFileSync(join(out, 'index.html')) + files).digest('hex').slice(0, 12)
      writeFileSync(path, code.replace("'__BUILD__'", JSON.stringify(build)).replace("['__FILES__']", JSON.stringify(files)))
    }
  }
}

const proxy = {
  '/api': {
    target: process.env.API_TARGET || 'http://127.0.0.1:3001',
    rewrite: path => path.slice(4)
  }
}
export default defineConfig({
  resolve:{alias:[{find:/^three$/,replacement:join(dirname(createRequire(import.meta.url).resolve('three')),'../src/Three.js').replaceAll('\\','/')}]},
  build:{rolldownOptions:{output:{codeSplitting:{groups:[
    {name:'react-runtime',test:/node_modules[\\/](react|react-dom|scheduler)[\\/]/},
    {name:'game-covers',test:/games[\\/][^\\/]+[\\/]Cover\.jsx$/},
    {name:'three-core',test:/three[\\/]src[\\/](math|core|materials|textures|constants|utils|objects|cameras|geometries|scenes|lights)[.\\/]/},
    {name:'three-render',test:/three[\\/]src[\\/]renderers[\\/]/}
  ]}}}},
  plugins: [fillServiceWorker()],
  server: { host: 'localhost', port: 3319, strictPort: true, proxy },
  preview: { proxy }
})
