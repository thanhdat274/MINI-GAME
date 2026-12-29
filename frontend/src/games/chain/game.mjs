export const LETTERS = 'abcdefghijklmnopqrstuvwxyz'
// Tổng số từ trong thư mục letters, để hiện ra mà không phải tải hết.
export const WORD_COUNT = 69543

// pending là các chữ cái chưa tải. Máy chủ nạp đủ nên không có chữ nào chờ.
export function makeLexicon(text,common,pending='') {
  const lexicon = {words:new Map(),common,commonSet:new Set(common),byLetter:new Map(),pending:new Set(pending)}
  if (text) addWords(lexicon,text)
  return lexicon
}

export function addWords(lexicon,text) {
  const {words,byLetter,pending} = lexicon
  for (const row of text.trim().split(/\r?\n/)) {
    const space = row.indexOf(' ')
    const word = row.slice(0,space)
    words.set(word,row.slice(space+1))
    if (!byLetter.has(word[0])) byLetter.set(word[0],[])
    byLetter.get(word[0]).push(word)
    pending.delete(word[0])
  }
}

// Chữ cái chưa tải thì chưa ai nối từ nó, nên chắc chắn còn từ.
const hasLeft = (lexicon,letter,used) => lexicon.pending.has(letter) ||
  !!lexicon.byLetter.get(letter)?.some(w=>!used.has(w))

// Các chữ cái cần tải: chữ đầu của từ đã ra để hiện nghĩa, chữ cuối của từ đang chờ nối.
export function lettersFor(match) {
  if (!match) return ''
  const letters = new Set(match.events.flatMap(e=>e.word ? [e.word[0]] : []))
  if (match.winner===null) letters.add(match.word.at(-1))
  return [...letters].sort().join('')
}

export const pick = list => list[Math.floor(Math.random()*list.length)]

export function turnLimit(baseLimit, chainStreak = 0) {
  return Math.max(5, baseLimit - Math.floor(chainStreak / 5) * 2)
}

export const freshPlayer = (p,lives) =>
  ({...p,lives,maxLives:lives,score:0,points:0,streak:0,bestStreak:0,hints:1,rerolls:1,chops:1})

// Teams are the even seats against the odd seats.
export const teamOf = seat => seat%2
export const isWinner = (match,seat) => match.winner!==null && (
  match.mode==='coop' ? match.winner==='coop' :
  match.mode==='team' ? teamOf(seat)===teamOf(match.winner) : match.winner===seat)

export function nextSeat(match,players=match.players) {
  const n = players.length
  if (match.mode==='team') {
    const start = match.last[1-teamOf(match.turn)]
    for (let i=2;i<=n;i+=2) if (players[(start+i)%n].lives) return (start+i)%n
  }
  for (let i=1;i<=n;i++) if (players[(match.turn+i)%n].lives) return (match.turn+i)%n
}

// The seat that won, or null while the match goes on.
export function survivor(match,players=match.players) {
  const alive = players.flatMap((p,i)=>p.lives>0?[i]:[])
  return alive.length===1 || (match.mode==='team' && new Set(alive.map(teamOf)).size===1) ? alive[0] : null
}

export function passTurn(match,turn) {
  if (match.last) match.last = match.last.map((seat,team)=>team===teamOf(turn)?turn:seat)
  match.turn = turn
}

// Chopping opens after the first round, so nobody can win on the opening word.
export const canChop = match => match.mode!=='coop' && !!match.players[match.turn]?.chops &&
  match.number>Math.max(4,match.players.length)

export function createMatch(players,opening='now',lives=2,mode='classic',coopGoal=20) {
  const shared = mode==='coop' ? Math.max(lives, 3) : 0
  return {
    mode,last:mode==='team'?[0,players.length-1]:null,
    ...(mode==='coop' ? { coopLives: shared, coopMaxLives: shared, coopWords: 0, coopGoal } : {}),
    players:players.map(p=>freshPlayer(p,mode==='coop'?shared:lives)),
    events:[{word:opening,seat:-1,number:1}],
    word:opening,number:1,turn:0,winner:null,used:new Set([opening]),chainStreak:0
  }
}

export const NOT_FOUND = 'Chưa có từ này trong từ điển. Thử lại nhé!'

export function validate(match,lexicon,answer) {
  const word = answer.trim().toLowerCase()
  if (!/^[a-z]{2,16}$/.test(word)) return 'Nhập một từ tiếng Anh từ 2 đến 16 chữ cái.'
  if (word[0] !== match.word.at(-1)) return 'Hãy bắt đầu bằng chữ '+match.word.at(-1).toUpperCase()+'.'
  if (match.used.has(word)) return 'Từ này đã dùng rồi. Thử một từ khác nhé!'
  if (!lexicon.words.has(word)) return NOT_FOUND
  return ''
}

function newWord(lexicon,used) {
  return pick(lexicon.common.filter(w=>!used.has(w) && !'xzq'.includes(w.at(-1)))) ||
    [...lexicon.words.keys()].find(w=>!used.has(w))
}

export function botWord(match,lexicon,difficulty='normal') {
  const score = match.players[match.turn].score
  const failRate = difficulty === 'easy'
    ? Math.min(.55, score * .10 + .12)
    : difficulty === 'hard'
      ? Math.min(.18, score * .03)
      : Math.min(.42, score * .07)
  // The computer has a limited vocabulary and can run out of ideas.
  if (Math.random() < failRate) return null
  const letter = match.word.at(-1)
  let choices = lexicon.common.filter(w=>w.startsWith(letter) && !match.used.has(w))
  if (!choices.length) {
    const all = (lexicon.byLetter.get(letter) || []).filter(w=>!match.used.has(w))
    const mid = all.filter(w=>w.length>=3 && w.length<=8)
    choices = mid.length ? mid : all
  }
  if (!choices.length) return null
  if (difficulty === 'hard') {
    const tough = choices.filter(w=>w.length>=7 || 'xzqykvj'.includes(w.at(-1)))
    if (tough.length) return pick(tough)
  }
  return pick(choices)
}

export function reroll(match,lexicon,rules) {
  if (match.winner!==null || !match.players[match.turn]?.rerolls) return match
  const players = match.players.map(p=>({...p}))
  const events = [...match.events]
  const used = new Set(match.used)
  const fresh = rules ? rules.open(used) : newWord(lexicon,used)
  if (!fresh) return match
  players[match.turn].rerolls--
  used.add(fresh)
  const number = match.number + 1
  events.push({word:fresh,seat:-1,number,rerolledBy:match.turn})
  return {...match,players,events,used,word:fresh,number}
}

export function advance(match,lexicon,answer,reason='Hết giờ',rules) {
  if (match.winner!==null) return match
  const {turn} = match
  const players = match.players.map(p=>({...p}))
  const events = [...match.events]
  const used = new Set(match.used)
  let {word,number,chainStreak=0,coopLives=0,coopMaxLives=0,coopWords=0,coopGoal=20} = match
  const isCoop = match.mode === 'coop'
  function append(value,seat,extra) {
    word = value
    used.add(word)
    events.push({word,seat,number:++number,...extra})
  }
  let chopped = false
  if (answer) {
    const value = answer.toLowerCase().trim()
    if (rules ? !rules.valid(match,value) : validate(match,lexicon,value)) return match
    const p = players[turn]
    p.score++
    p.streak = (p.streak || 0) + 1
    p.bestStreak = Math.max(p.bestStreak || 0, p.streak)
    chainStreak++
    if (isCoop) coopWords++
    let bonus = 0, tag = ''
    if (rules?.bonus) {
      const res = rules.bonus(value, used)
      bonus = res?.bonus || 0
      tag = res?.tag || ''
    } else if (value.length >= 7) {
      bonus = 1
      tag = 'Từ dài'
    } else if (!(lexicon.commonSet ? lexicon.commonSet.has(value) : lexicon.common.includes(value))) {
      bonus = 1
      tag = 'Từ hiếm'
    }
    if (!isCoop && rules?.chop && canChop(match) && !rules.hasNext(value,used)) {
      chopped = true
      p.chops--
      bonus = 2
      tag = '⚔️ Chặt đẹp'
    }
    p.points = (p.points || 0) + 1 + bonus
    let healed = false
    if (isCoop) {
      if (chainStreak > 0 && chainStreak % 10 === 0 && coopLives < coopMaxLives) {
        coopLives++
        healed = true
      }
    } else if (p.streak > 0 && p.streak % 5 === 0 && p.lives < (p.maxLives ?? 2)) {
      p.lives++
      healed = true
    }
    const extra = {}
    if (bonus) extra.bonus = bonus
    if (tag) extra.tag = tag
    if (healed) extra.healed = true
    append(value,turn,extra)
  } else {
    if (isCoop) {
      coopLives = Math.max(0, coopLives - 1)
      players[turn].streak = 0
      chainStreak = 0
      events.push({seat:turn,reason,eliminated:!coopLives})
    } else {
      players[turn].lives--
      players[turn].streak = 0
      chainStreak = 0
      events.push({seat:turn,reason,eliminated:!players[turn].lives})
    }
  }
  if (chopped) {
    const seat = nextSeat(match,players)
    players[seat].lives--
    players[seat].streak = 0
    events.push({seat,reason:'Bị chặt',chopped:true,eliminated:!players[seat].lives})
  }
  const winner = isCoop ? (coopWords >= coopGoal ? 'coop' : coopLives <= 0 ? -1 : null) : survivor(match,players)
  const after = {...match,players,...(isCoop ? { coopLives, coopMaxLives, coopWords, coopGoal } : {})}
  passTurn(after,typeof winner === 'number' && winner >= 0 ? winner : nextSeat(match,players))
  if (winner===null && (!answer || !(rules ? rules.hasNext(word,used) : hasLeft(lexicon,word.at(-1),used)))) {
    append(rules ? rules.open(used) : newWord(lexicon,used),-1)
  }
  return {...after,events,used,number,word,winner,chainStreak}
}

// English counterpart of matchRules() in ../words/rules.mjs.
export function englishRules(lexicon) {
  const left = (letter,used) => (lexicon.byLetter.get(letter) || []).filter(w=>!used.has(w))
  return {
    valid:(match,word)=>!validate(match,lexicon,word),
    hasNext:(word,used)=>hasLeft(lexicon,word.at(-1),new Set(used).add(word)),
    open:used=>newWord(lexicon,used),
    bonus:word=>word.length>=7 ? {bonus:1,tag:'Từ dài'} : !lexicon.commonSet.has(word) ? {bonus:1,tag:'Từ hiếm'} : null,
    hint(match) {
      const all = left(match.word.at(-1),match.used)
      const word = pick(all.filter(w=>lexicon.commonSet.has(w))) || pick(all)
      return word && '“'+word.slice(0,2).toUpperCase()+'…” ('+lexicon.words.get(word)+')'
    }
  }
}
