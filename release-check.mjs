import {readFileSync,readdirSync,statSync} from 'node:fs'
import assert from 'node:assert/strict'
const root='frontend/dist'
assert.equal(process.versions.node.split('.')[0],'24')
const manifest=JSON.parse(readFileSync(root+'/manifest.webmanifest','utf8'))
assert.ok(manifest.icons.length>=2)
for(const file of ['backend/dist/api.js',root+'/index.html',...manifest.icons.map(i=>root+i.src)])
  assert.ok(statSync(file).size>0,file)
const sw=readFileSync(root+'/sw.js','utf8')
assert.doesNotMatch(sw,/__(FILES|BUILD)__/)
for(const file of readdirSync(root+'/assets'))assert.ok(sw.includes('/assets/'+file),file)
for(const file of readdirSync(root,{recursive:true}))assert.doesNotMatch(file,/\.sqlite|\.env|\.pem|\.sha256/i)
console.log('Đạt kiểm tra gói phát hành và tài nguyên PWA')
