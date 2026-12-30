const { randomUUID } = require('node:crypto')
const pass = require('./core/pass')

module.exports = function createHandler(db) {
  require('./core/nick')(db)
  const profileOf = db.prepare('SELECT nick,avatar FROM profiles WHERE player=?')
  // Trang không có đăng nhập: ai cũng là khách, nhận ra nhau qua cookie cvGuest. Các trò vẫn nhận member cho hợp chữ ký chung.
  const member = undefined
  const market = require('./games/market/market')(db)
  const island = require('./games/island/island')(db)
  const farm = require('./games/farm/farm')(db)
  const claw = require('./games/claw/claw')(db)
  const pirates = require('./games/pirates/pirates')(db)
  const pets = require('./games/pets/pets')(db)
  const badminton = require('./games/badminton/badminton')(db)
  const timber = require('./games/timber/timber')(db)
  const festival = require('./games/festival/festival')(db)
  const chase = require('./games/chase/chase')(db)
  const loto = require('./games/loto/loto')(db)
  const stick = require('./games/stick/stick')(db)
  const moto = require('./games/moto/moto')(db)
  const dash = require('./games/dash/dash')(db)
  const penguin = require('./games/penguin/penguin')(db)
  const color = require('./games/color/color')(db)
  const wolves = require('./games/wolves/wolves')(db)
  const fishing = require('./games/fishing/fishing')(db)
  const tower = require('./games/tower/tower')(db)
  const hotel = require('./games/hotel/hotel')(db)
  const kitchen = require('./games/kitchen/kitchen')(db)
  const race = require('./games/race/race')(db)
  const zombie = require('./games/zombie/zombie')(db)
  const football = require('./games/football/football')(db)
  const orchard = require('./games/orchard/orchard')(db)
  const ocean = require('./games/ocean/ocean')(db)
  const blocks = require('./games/blocks/blocks')(db)
  const spy = require('./games/spy/spy')(db)
  const memory = require('./games/memory/memory')(db)
  const caro = require('./games/caro/caro')(db)
  const reversi = require('./games/reversi/reversi')(db)
  const ship = require('./games/ship/ship')(db)
  const chain = require('./games/chain/chain')(db)
  const chess = require('./games/chess/chess')(db)
  const xiangqi = require('./games/xiangqi/xiangqi')(db)
  const ludo = require('./games/ludo/ludo')(db)
  const mandarin = require('./games/mandarin/mandarin')(db)
  const typhu = require('./games/typhu/typhu')(db)
  const bida = require('./games/bida/bida')(db)
  const marbles = require('./games/marbles/marbles')(db)
  const bowling = require('./games/bowling/bowling')(db)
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
      const card = req.headers['x-pass']
      if (card) {
        const owner = pass.open(card)
        // Từ chối trước khi làm gì để trình duyệt xin thẻ mới rồi gửi lại an toàn.
        if (!owner) { res.setHeader('X-Pass', 'stale'); return send({ error: 'Phiên đã hết hạn. Hãy tải lại trang.' }, 401) }
        req.headers.cookie = 'cvGuest=' + owner // Các trò tự đọc cookie vẫn nhận đúng người.
      }
      let guest = req.headers.cookie?.match(/(?:^|; *)cvGuest=([a-f0-9-]{36})(?:;|$)/)?.[1]
      const remember = () => res.setHeader('Set-Cookie','cvGuest='+guest+'; HttpOnly; SameSite=Strict; Path=/; Max-Age=31536000')
      if (!guest && (req.url === '/me' || req.url.startsWith('/ludo/') || req.url.startsWith('/caro/') || req.url.startsWith('/reversi/') || req.url.startsWith('/ship/') || req.url.startsWith('/chain/') || req.url.startsWith('/chess/') || /^\/(market|island|farm|claw|pirates|pets|badminton|timber|festival|loto|chase|stick|moto|dash|penguin|color|wolves|fishing|tower|hotel|kitchen|race|zombie|football|orchard|ocean|blocks|bida|spy|mandarin|typhu|marbles|archery|bowling|results|arena|hub|profile|daily|party|lounge|sudoku|wordshow|snake|rebus|bomb|prism|tug|chicken|xiangqi)\//.test(req.url))) {
        guest = randomUUID()
        remember()
      }
      const actor = guest ? 'guest:' + guest : null
      const { nick, avatar } = actor && profileOf.get(actor) || {}
      if (req.url === '/me') {
        remember() // Mỗi lần mở trang lại gia hạn thêm một năm.
        res.setHeader('X-Pass', pass.issue(guest))
        return send({ ...nick && { nick }, ...avatar && { avatar } })
      }
      if (req.method === 'GET' && req.url.startsWith('/hall/')) return hall(req.url.slice(6),member,send,guest)
      const isBida = req.url.startsWith('/bida/')
      const isMandarin = req.url.startsWith('/mandarin/')
      const isTyphu = req.url.startsWith('/typhu/')
      const isMarbles = req.url.startsWith('/marbles/')
      const isBowling = req.url.startsWith('/bowling/')
      const isArchery = req.url.startsWith('/archery/')
      const isMemory = req.url.startsWith('/memory/')
      const isCaro = req.url.startsWith('/caro/')
      const isReversi = req.url.startsWith('/reversi/')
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
      if (isReversi && req.method === 'GET' && req.url.startsWith('/reversi/ranking/'))
        return reversi('ranking',{mode:req.url.split('/').at(-1)},member,send,guest)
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
      if (isMemory && req.method === 'GET') return memory(req,res,send,member)
      const [, shared, sharedAction] = req.url.match(/^\/(market|island|farm|claw|pirates|pets|badminton|timber|festival|loto|chase|stick|moto|dash|penguin|color|wolves|fishing|tower|hotel|kitchen|race|zombie|football|orchard|ocean|blocks|spy|monitor|admin|results|arena|hub|profile|daily|party|lounge|sudoku|wordshow|rebus)\/([a-z]+)$/) || []
      if (req.method !== 'POST' || req.headers['content-type'] !== 'application/json' || !(isMemory || isLudo || isCaro || isReversi || isShip || isChain || isChess || isBida || isMandarin || isTyphu || isMarbles || isArchery || isBowling || isSnake || isBomb || isTug || isChicken || isPrism || isXiangqi || shared)) return send({}, 404)
      let body = ''
      req.setEncoding('utf8')
      for await (const chunk of req) {
        body += chunk
        if (body.length > (req.url==='/wolves/signal' ? 16000 : req.url==='/wordshow/play' ? 10000 : isMemory || req.url==='/chain/finish' || req.url==='/chess/bot' ? 65536 : req.url==='/snake/sync' || req.url==='/bomb/sync' || req.url==='/chicken/sync' ? 32768 : 2048)) return send({}, 413)
      }
      const data = JSON.parse(body)
      if(!data||typeof data!=='object'||Array.isArray(data))return send({},400)
      // Tên hiển thị chỉ lấy từ hồ sơ, không tin tên trình duyệt gửi lên.
      delete data.nick
      if (nick) data.nick = nick
      if(shared==='market')return market(sharedAction,data,guest,send)
      if(shared==='island')return island(sharedAction,data,guest,send)
      if(shared==='farm')return farm(sharedAction,data,guest,send)
      if(shared==='claw')return claw(sharedAction,data,guest,send)
      if(shared==='pirates')return pirates(sharedAction,data,guest,send)
      if(shared==='pets')return pets(sharedAction,data,guest,send)
      if(shared==='badminton')return badminton(sharedAction,data,guest,send)
      if(shared==='timber')return timber(sharedAction,data,guest,send)
      if(shared==='loto')return loto(sharedAction,data,guest,send)
      if(shared==='festival')return festival(sharedAction,data,guest,send)
      if(shared==='chase')return chase(sharedAction,data,guest,send)
      if(shared==='stick')return stick(sharedAction,data,guest,send)
      if(shared==='moto')return moto(sharedAction,data,guest,send)
      if(shared==='dash')return dash(sharedAction,data,guest,send)
      if(shared==='penguin')return penguin(sharedAction,data,guest,send)
      if(shared==='color')return color(sharedAction,data,guest,send)
      if(shared==='wolves')return wolves(sharedAction,data,guest,send)
      if(shared==='fishing')return fishing(sharedAction,data,guest,send)
      if(shared==='tower')return tower(sharedAction,data,guest,send)
      if(shared==='hotel')return hotel(sharedAction,data,guest,send)
      if(shared==='kitchen')return kitchen(sharedAction,data,guest,send)
      if(shared==='race')return race(sharedAction,data,guest,send)
      if(shared==='zombie')return zombie(sharedAction,data,guest,send)
      if(shared==='football')return football(sharedAction,data,guest,send)
      if(shared==='orchard')return orchard(sharedAction,data,guest,send)
      if(shared==='ocean')return ocean(sharedAction,data,guest,send)
      if(shared==='blocks')return blocks(sharedAction,data,guest,send)
      if(shared==='spy')return spy(sharedAction,data,guest,send)
      if(shared==='admin')return admin.handle(sharedAction,data,member,send)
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
      if (isReversi) return reversi(req.url.slice(9),data,member,send,guest)
      if (isChess) return chess(req.url.slice(7),data,member,send,guest)
      if (isXiangqi) return xiangqi(req.url.slice(9),data,member,send,guest)
      if (isBida) return bida(req.url.slice(6),data,member,send,guest)
      if (isMandarin) return mandarin(req.url.slice(10),data,member,send,guest)
      if (isTyphu) return typhu(req.url.slice(7),data,member,send,guest)
      if (isMarbles) return marbles(req.url.slice(9),data,member,send,guest)
      if (isBowling) return bowling(req.url.slice(9),data,member,send,guest)
      if (isArchery) return archery(req.url.slice(9),data,member,send,guest)
      if (isShip) return ship(req.url.slice(6),data,member,send,guest)
      if (isLudo) return ludo(req.url.slice(6),data,member,send,guest)
      if (isMemory) return memory(req,res,send,member,data)
    } catch (err) { if(!(err instanceof SyntaxError))await safety.log('api','server')
      send({ error: 'Không xử lý được yêu cầu.' }, 400) }
  }
}
