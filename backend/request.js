const { randomBytes, randomUUID, scrypt, timingSafeEqual } = require('node:crypto')
const derive = require('node:util').promisify(scrypt)

module.exports = function createHandler(db) {
  const sessions = require('./core/sessions')(db)
  const google = require('./core/google')(db)
  const memory = require('./games/memory/memory')(db)
  const caro = require('./games/caro/caro')(db)
  const ship = require('./games/ship/ship')(db)
  const chain = require('./games/chain/chain')(db)
  const chess = require('./games/chess/chess')(db)
  const xiangqi = require('./games/xiangqi/xiangqi')(db)
  const ludo = require('./games/ludo/ludo')(db)
  const mandarin = require('./games/mandarin/mandarin')(db)
  const typhu = require('./games/typhu/typhu')(db)
  const marbles = require('./games/marbles/marbles')(db)
  const archery = require('./games/archery/archery')(db)
  const snake = require('./games/snake/snake')(db)
  const bomb = require('./games/bomb/bomb')(db)
  const prism = require('./games/prism/prism')(db)
  const tug = require('./games/tug/tug')(db)
  const chicken = require('./games/chicken/chicken')(db)
  // Phần chung đọc bảng của mọi trò nên nạp sau cùng.
  const site = { results: require('./site/results')(db), sudoku: require('./games/sudoku/sudoku')(db), wordshow: require('./games/wordshow/wordshow')(db), daily: require('./site/daily')(db), hub: require('./site/hub')(db), party: require('./site/party')(db), rebus: require('./games/rebus/rebus')(db), lounge: require('./site/lounge')(db) }
  site.arena = require('./site/arena')(db)
  site.profile = require('./site/profile')(db, site.hub)
  const safety=require('./site/safety')(db)
  const admin = require('./site/admin')(db)
  const hall = require('./site/hall')(db) // Đọc bảng của các trò ở trên.
  return async (req, res) => {
    const send = (data, status = 200) => {
      res.writeHead(status, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' })
      res.end(JSON.stringify(data))
    }
    try {
      const sid = req.headers.cookie?.match(/(?:^|; *)cv=([a-f0-9]+)/)?.[1]
      const { name: member, nick, avatar } = sessions.who(sid)
      let guest = req.headers.cookie?.match(/(?:^|; *)cvGuest=([a-f0-9-]{36})(?:;|$)/)?.[1]
      if (!guest && !member && (req.url === '/me' || req.url.startsWith('/ludo/') || req.url.startsWith('/caro/') || req.url.startsWith('/ship/') || req.url.startsWith('/chain/') || req.url.startsWith('/chess/') || /^\/(mandarin|typhu|marbles|archery|results|arena|hub|profile|daily|party|lounge|sudoku|wordshow|snake|rebus|bomb|prism|tug|chicken|xiangqi)\//.test(req.url))) {
        guest = randomUUID()
        res.setHeader('Set-Cookie','cvGuest='+guest+'; HttpOnly; SameSite=Strict; Path=/; Max-Age=31536000')
      }
      if (req.url === '/me') return send({ name: member, ...(admin.isAdmin(member)&&{admin:true}), ...nick && { nick }, ...avatar && { avatar } })
      if (req.method === 'GET' && req.url === '/google') return send(google.info(member))
      if (req.method === 'GET' && req.url.startsWith('/hall/')) return hall(req.url.slice(6),member,send,guest)
      const isMandarin = req.url.startsWith('/mandarin/')
      const isTyphu = req.url.startsWith('/typhu/')
      const isMarbles = req.url.startsWith('/marbles/')
      const isArchery = req.url.startsWith('/archery/')
      const isMemory = req.url.startsWith('/memory/')
      const isCaro = req.url.startsWith('/caro/')
      const isShip = req.url.startsWith('/ship/')
      if (isShip && req.method === 'GET' && req.url.startsWith('/ship/ranking/'))
        return ship('ranking',{mode:req.url.split('/').at(-1)},member,send,guest)
      const isLudo = req.url.startsWith('/ludo/')
      if (isLudo && req.method === 'GET' && req.url.startsWith('/ludo/ranking/'))
        return ludo('ranking',{mode:req.url.split('/').at(-1)},member,send,guest)
      const isChain = req.url.startsWith('/chain/')
      if (isChain && req.method==='GET' && req.url.startsWith('/chain/ranking/')) {
        const [language,mode] = req.url.split('/').slice(3)
        return chain('ranking',{language,mode},member,send,guest)
      }
      if (isCaro && req.method === 'GET' && req.url.startsWith('/caro/ranking/'))
        return caro('ranking',{mode:req.url.split('/').at(-1)},member,send,guest)
      const isChess = req.url.startsWith('/chess/')
      if (isChess && req.method === 'GET' && req.url === '/chess/ranking') return chess('ranking',{},member,send,guest)
      const isXiangqi = req.url.startsWith('/xiangqi/')
      if (isXiangqi && req.method === 'GET' && req.url === '/xiangqi/ranking') return xiangqi('ranking',{},member,send,guest)
      const isSnake = req.url.startsWith('/snake/')
      const isBomb = req.url.startsWith('/bomb/')
      const isPrism = req.url.startsWith('/prism/')
      const isTug = req.url.startsWith('/tug/')
      const isChicken = req.url.startsWith('/chicken/')
      if (isSnake && req.method === 'GET' && req.url.startsWith('/snake/ranking/'))
        return snake('ranking',{mode:req.url.split('/').at(-1)},member,send,guest)
      if (isMemory && req.method === 'GET') return memory(req,res,send,sessions.get(sid))
      const [, shared, sharedAction] = req.url.match(/^\/(monitor|admin|results|arena|hub|profile|daily|party|lounge|sudoku|wordshow|rebus)\/([a-z]+)$/) || []
      if (req.method !== 'POST' || req.headers['content-type'] !== 'application/json' || !(isMemory || isLudo || isCaro || isShip || isChain || isChess || isMandarin || isTyphu || isMarbles || isArchery || isSnake || isBomb || isTug || isChicken || isPrism || isXiangqi || shared || ['/login', '/register', '/logoutall', '/password', '/google', '/google/link', '/google/unlink', '/logout'].includes(req.url))) return send({}, 404)
      if (req.url === '/logout'||req.url==='/logoutall') {
        if(req.url==='/logoutall'&&member)db.prepare('DELETE FROM sessions WHERE name=?').run(member)
        sessions.delete(sid)
        res.setHeader('Set-Cookie', 'cv=; HttpOnly; SameSite=Strict; Path=/; Max-Age=0')
        return send({})
      }
      let body = ''
      req.setEncoding('utf8')
      for await (const chunk of req) {
        body += chunk
        if (body.length > (isMemory || req.url==='/chain/finish' || req.url==='/chess/bot' ? 65536 : req.url==='/snake/sync' || req.url==='/bomb/sync' || req.url==='/chicken/sync' ? 32768 : req.url.startsWith('/google') ? 8192 : 2048)) return send({}, 413)
      }
      const data = JSON.parse(body)
      if(!data||typeof data!=='object'||Array.isArray(data))return send({},400)
      // Tên hiển thị chỉ lấy từ hồ sơ, không tin tên trình duyệt gửi lên.
      delete data.nick
      if (nick) data.nick = nick
      if(shared==='admin')return admin.handle(sharedAction,data,member,send)
      const actor=member?'user:'+member:guest?'guest:'+guest:null
      if(shared==='monitor')return sharedAction==='fault'?safety.fault(actor,data,send):send({},404)
      if(['/hub/add','/hub/invite','/arena/say','/arena/found','/arena/rename','/profile/save','/profile/like'].includes(req.url)&&safety.limited(actor,Date.now()))
        return send({error:'Tạm hạn chế tương tác. Xem thời hạn tại hồ sơ.'},403)
      if (shared) return site[shared](sharedAction,data,member,send,guest)
      if (isBomb) return bomb(req.url.slice(6),data,member,send,guest)
      if (isPrism) return prism(req.url.slice(7),data,member,send,guest)
      if (isChicken) return chicken(req.url.slice(9),data,member,send,guest)
      if (isTug) return tug(req.url.slice(5),data,member,send,guest)
      if (isSnake) return snake(req.url.slice(7),data,member,send,guest)
      if (isChain) return chain(req.url.slice(7),data,member,send,guest)
      if (isCaro) return caro(req.url.slice(6),data,member,send,guest)
      if (isChess) return chess(req.url.slice(7),data,member,send,guest)
      if (isXiangqi) return xiangqi(req.url.slice(9),data,member,send,guest)
      if (isMandarin) return mandarin(req.url.slice(10),data,member,send,guest)
      if (isTyphu) return typhu(req.url.slice(7),data,member,send,guest)
      if (isMarbles) return marbles(req.url.slice(9),data,member,send,guest)
      if (isArchery) return archery(req.url.slice(9),data,member,send,guest)
      if (isShip) return ship(req.url.slice(6),data,member,send,guest)
      if (isLudo) return ludo(req.url.slice(6),data,member,send,guest)
      if (isMemory) return memory(req,res,send,sessions.get(sid),data)
      const enter = display => {
        sessions.delete(sid)
        const token = randomBytes(32).toString('hex')
        sessions.set(token, display)
        res.setHeader('Set-Cookie', 'cv=' + token + '; HttpOnly; SameSite=Strict; Path=/; Max-Age=86400')
        send({ name: display })
      }
      if (req.url.startsWith('/google/')) {
        const { status, ...result } = await google[req.url === '/google/link' ? 'connect' : 'disconnect'](data, member)
        return send(result, status)
      }
      if (req.url === '/google') {
        const { status, ...result } = await google.login(data)
        return result.name ? enter(result.name) : send(result, status)
      }
      if(req.url==='/password'){
        if(!member)return send({error:'Hãy đăng nhập lại.'},401)
        const {current,next}=data
        if(typeof current!=='string'||current.length>128||typeof next!=='string'||next.length<10||next.length>128||next===current)
          return send({error:'Chọn mật khẩu mới khác mật khẩu cũ, dài 10–128 ký tự.'},400)
        const row=db.prepare('SELECT salt,hash FROM users WHERE name=?').get(member)
        const settings={N:32768,maxmem:67108864}
        if(!row?.hash||!timingSafeEqual(await derive(current,row.salt,64,settings),row.hash))
          return send({error:'Mật khẩu hiện tại không đúng hoặc tài khoản chỉ dùng Google.'},403)
        const salt=randomBytes(16).toString('hex'),hash=await derive(next,salt,64,settings)
        db.exec('BEGIN IMMEDIATE')
        try{
          if(sessions.get(sid)!==member||!db.prepare('UPDATE users SET salt=?, hash=? WHERE name=? AND salt=?').run(salt,hash,member,row.salt).changes){
            db.exec('ROLLBACK')
            return send({error:'Phiên đã thay đổi, hãy đăng nhập lại.'},409)
          }
          db.prepare('DELETE FROM sessions WHERE name=?').run(member)
          db.exec('COMMIT')
        }catch(e){db.exec('ROLLBACK');throw e}
        return enter(member)
      }
      const { name, password } = data
      if (typeof name !== 'string' || name.trim().length < 3 || name.length > 20 || typeof password !== 'string' || password.length < 8 || password.length > 128)
        return send({ error: 'Tên cần 3–20 ký tự và mật khẩu cần ít nhất 8 ký tự.' }, 400)
      const id = name.trim().normalize().toLowerCase()
      const user = db.prepare('SELECT * FROM users WHERE id=?').get(id)
      const salt = user?.salt || randomBytes(16).toString('hex')
      const hash = await derive(password, salt, 64, { N: 32768, maxmem: 67108864 })
      if (req.url === '/register') {
        if (!db.prepare('INSERT OR IGNORE INTO users SELECT ?1,?2,?3,?4 WHERE NOT EXISTS(SELECT 1 FROM profiles WHERE key=?1)').run(id, name.trim(), salt, hash).changes)
          return send({ error: 'Tên này đã được sử dụng.' }, 409)
      } else if (user && !user.hash) return send({ error: 'Tài khoản này đăng nhập bằng Google. Hãy bấm nút Google.' }, 401)
      else if (!user || !timingSafeEqual(hash, user.hash)) return send({ error: 'Tên đăng nhập hoặc mật khẩu chưa đúng.' }, 401)
      if(user&&db.prepare('SELECT salt FROM users WHERE id=?').get(id)?.salt!==salt)
        return send({error:'Mật khẩu đã thay đổi, hãy đăng nhập lại.'},401)
      enter(user?.name || name.trim())
    } catch (err) { if(!(err instanceof SyntaxError))await safety.log('api','server')
      send({ error: 'Không xử lý được yêu cầu.' }, 400) }
  }
}
