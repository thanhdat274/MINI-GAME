// Lists the words players reported as missing, most requested first: npm run reports
const {existsSync,readFileSync} = require('node:fs')
const {DatabaseSync} = require('node:sqlite')
const file = process.env.DB_PATH || __dirname+'/../../../players.sqlite'
const remote = process.env.TURSO_DATABASE_URL
if (!remote && !existsSync(file)) return console.log('Chưa có dữ liệu.')
const {dictionary} = require('../../../frontend/src/games/words/rules.mjs')
const db = remote ? require('../../core/db').open() : new DatabaseSync(file,{readOnly:true})
const table = db.prepare("SELECT 1 FROM sqlite_master WHERE name='chain_reports'").get()
const known = dictionary(readFileSync(__dirname+'/../../../frontend/src/games/words/words.txt','utf8')).words
const rows = !table ? [] : db.prepare('SELECT language,word,count(*) AS votes FROM chain_reports GROUP BY language,word ORDER BY votes DESC,word').all()
  .filter(r=>r.language!=='vi' || !known.has(r.word))
if (!rows.length) console.log('Chưa có từ nào được báo thiếu.')
for (const r of rows) console.log(String(r.votes).padStart(4)+'  '+r.language+'  '+r.word)
console.log('\nTừ tiếng Việt hợp lệ: thêm vào frontend/src/games/words/everyday.txt rồi chạy build-list.mjs.')
