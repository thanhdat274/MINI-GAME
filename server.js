const http = require('node:http')
const fs = require('node:fs')
const {DatabaseSync} = require('node:sqlite')
const {randomBytes, scrypt, timingSafeEqual} = require('node:crypto')
const derive = require('node:util').promisify(scrypt)
const db = new DatabaseSync(__dirname + '/players.sqlite')
db.exec('CREATE TABLE IF NOT EXISTS users(id TEXT PRIMARY KEY,name TEXT,salt TEXT,hash BLOB)')
const sessions = new Map()
const port = Number(process.env.PORT || 3000)
const files = {'/':'index.html','/index.html':'index.html','/app.js':'app.js','/player.js':'player.js'}
http.createServer(async (req,res)=>{
  const send = (data,status=200)=>{
    res.writeHead(status,{'Content-Type':'application/json','Cache-Control':'no-store'})
    res.end(JSON.stringify(data))
  }
  try {
    const file = Object.hasOwn(files,req.url) && files[req.url]
    if(file){
      res.setHeader('Content-Type',(file.endsWith('js')?'text/javascript':'text/html')+'; charset=utf-8')
      return res.end(fs.readFileSync(__dirname+'/'+file))
    }
    const sid = req.headers.cookie?.match(/(?:^|; *)cv=([a-f0-9]+)/)?.[1]
    if(req.url==='/me') return send({name:sessions.get(sid)})
    if(req.method!=='POST'||req.headers['content-type']!=='application/json'||!['/login','/register','/logout'].includes(req.url)) return send({},404)
    if(req.url==='/logout'){
      sessions.delete(sid)
      res.setHeader('Set-Cookie','cv=; HttpOnly; SameSite=Strict; Path=/; Max-Age=0')
      return send({})
    }
    let body=''
    req.setEncoding('utf8')
    for await(const chunk of req){
      body+=chunk
      if(body.length>2048) return send({},413)
    }
    const {name,password}=JSON.parse(body)
    if(typeof name!=='string'||name.trim().length<3||name.length>20||typeof password!=='string'||password.length<8||password.length>128)
      return send({error:'Tên cần 3–20 ký tự và mật khẩu cần ít nhất 8 ký tự.'},400)
    const id=name.trim().normalize().toLowerCase()
    const user=db.prepare('SELECT * FROM users WHERE id=?').get(id)
    const salt=user?.salt || randomBytes(16).toString('hex')
    const hash=await derive(password,salt,64,{N:32768,maxmem:67108864})
    if(req.url==='/register'){
      if(!db.prepare('INSERT OR IGNORE INTO users VALUES(?,?,?,?)').run(id,name.trim(),salt,hash).changes)
        return send({error:'Tên này đã được sử dụng.'},409)
    }else if(!user||!timingSafeEqual(hash,user.hash)) return send({error:'Tên đăng nhập hoặc mật khẩu chưa đúng.'},401)
    sessions.delete(sid)
    const token=randomBytes(32).toString('hex')
    const display=user?.name || name.trim()
    sessions.set(token,display)
    setTimeout(()=>sessions.delete(token),86400000).unref()
    res.setHeader('Set-Cookie','cv='+token+'; HttpOnly; SameSite=Strict; Path=/; Max-Age=86400')
    send({name:display})
  }catch{send({error:'Không xử lý được yêu cầu.'},400)}
}).listen(port,'127.0.0.1',()=>console.log('http://127.0.0.1:'+port))
