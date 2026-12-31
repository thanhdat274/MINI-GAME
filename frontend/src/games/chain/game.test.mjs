import {matchRules,dictionary} from '../words/rules.mjs'
import {createRace,answerRace,roundDone,endRound} from './race.mjs'
import {nextSeat,passTurn,survivor,isWinner} from './game.mjs'
import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {LETTERS,WORD_COUNT,addWords,lettersFor,englishRules,makeLexicon,validate,createMatch,advance,turnLimit,reroll,botWord} from './game.mjs'

const load = file => readFileSync(new URL(file,import.meta.url),'utf8')
const dict = makeLexicon([...LETTERS].map(letter=>load('letters/dictionary-'+letter+'.txt')).join('\n'),JSON.parse(load('common.json')))
const players = [{label:'A'},{label:'B'},{label:'C'}]

test('mỗi tệp chữ cái chỉ chứa từ của chữ đó và tổng số từ khớp',()=>{
  assert.equal(dict.words.size,WORD_COUNT)
  assert.equal(dict.pending.size,0)
  for (const letter of LETTERS) {
    const part=makeLexicon(load('letters/dictionary-'+letter+'.txt'),[])
    assert.deepEqual([...part.byLetter.keys()],[letter])
    assert.ok(part.words.size > dict.common.filter(w=>w[0]===letter).length)
  }
})

test('chữ chưa tải không làm ván đổi từ, tải xong thì xét như bình thường',()=>{
  const lazy=makeLexicon('',['cat'],LETTERS)
  addWords(lazy,'now bây giờ\nnot không')
  assert.ok(!lazy.pending.has('n') && lazy.pending.has('w'))
  const next=advance(createMatch(players,'sun'),lazy,'now')
  assert.equal(next.word,'now')
  assert.equal(next.events.length,2)
  assert.equal(englishRules(lazy).hasNext('now',new Set()),true)
  addWords(lazy,'wax sáp')
  assert.equal(validate(next,lazy,'wax'),'')
  // Đã tải mà hết từ thì mới ra từ mới.
  addWords(lazy,'xi xi')
  assert.equal(englishRules(lazy).hasNext('wax',new Set(['xi'])),false)
  const stuck=advance({...next,used:new Set([...next.used,'xi'])},lazy,'wax')
  assert.equal(stuck.events.at(-1).seat,-1)
})

test('chỉ cần chữ đầu các từ đã ra và chữ đang chờ nối',()=>{
  const game=createMatch(players,'sun')
  assert.equal(lettersFor(null),'')
  assert.equal(lettersFor(game),'ns')
  assert.equal(lettersFor({...game,winner:0}),'s')
  assert.equal(lettersFor(advance(game,dict,'now')),'nsw')
  assert.equal(lettersFor({...game,events:[...game.events,{seat:0,reason:'Hết giờ'}]}),'ns')
})

test('English chain checks letter, duplicate, vocabulary and translations',()=>{
  let game=createMatch(players)
  assert.match(validate(game,dict,'cat'),/W/)
  assert.match(validate(game,dict,'wzzzzzz'),/từ điển/)
  game=advance(game,dict,' WOMEN ')
  assert.match(validate(game,dict,'now'),/đã dùng/)
  game=advance(game,dict,'nebula')
  assert.equal(game.turn,2)
  assert.equal(game.word,'nebula')
  assert.equal(dict.words.get(game.word),'tinh vân')
  assert.deepEqual(game.players.map(p=>p.score),[1,1,0])
  assert.equal(advance(createMatch(players,'pieces'),dict,'six').word,'six')
  assert.equal(advance(createMatch(players,'six'),dict,'xerox').word,'xerox')
})

test('miss replaces word, removes one life, skips eliminated seats and ends round',()=>{
  let game=createMatch(players)
  game=advance(game,dict,null)
  assert.notEqual(game.word,'now')
  assert.equal(game.players[0].lives,1)
  for(let i=0;i<3;i++) game=advance(game,dict,null)
  assert.equal(game.players[0].lives,0)
  assert.equal(game.turn,1)
  game=advance(game,dict,null)
  assert.equal(game.winner,2)
  assert.equal(advance(game,dict,null),game)
})

test('no available answer gives a new starting word without penalty',()=>{
  const tiny=makeLexicon('now bây giờ\nwax sáp\ncat mèo',['cat'])
  const game=advance(createMatch(players),tiny,'wax')
  assert.equal(game.word,'cat')
  assert.equal(game.players[0].lives,2)
  assert.equal(game.players[0].score,1)
})

test('turnLimit tightens every 5 valid turns down to 5s minimum',()=>{
  assert.equal(turnLimit(15,0),15)
  assert.equal(turnLimit(15,4),15)
  assert.equal(turnLimit(15,5),13)
  assert.equal(turnLimit(15,10),11)
  assert.equal(turnLimit(10,20),5)
  assert.equal(turnLimit(10,50),5)
})

test('streak tracks bonus points and heals a lost life on 5-word streak',()=>{
  const two=[{label:'A'},{label:'B'}]
  const mini=makeLexicon([
    'now bây giờ',
    'wonderful tuyệt vời',
    'lamp đèn',
    'pen bút',
    'net lưới',
    'tea trà',
    'ant kiến',
    'top đỉnh',
    'pig heo',
    'gem ngọc',
    'map bản đồ',
    'pan chảo',
    'nap ngủ ngắn'
  ].join('\n'),['now','lamp','pen','net','tea','ant','top','pig','gem','map','pan','nap'])

  let g=createMatch(two,'now',2)
  // Seat 0 misses -> loses 1 life (lives=1, streak=0, chainStreak=0)
  g=advance(g,mini,null)
  assert.equal(g.players[0].lives,1)
  assert.equal(g.chainStreak,0)

  // Force word to 'now' on seat 0's turn to test 5 consecutive valid answers
  g={...g,word:'now',turn:0,used:new Set(['now'])}
  const seq=[
    ['wonderful','lamp'], // seat 0: 'wonderful' (>=7 chars -> bonus 1, tag 'Từ dài'), seat 1: 'lamp'
    ['pen','net'],
    ['tea','ant'],
    ['top','pig'],
    ['gem','map']
  ]
  for (const [w0,w1] of seq) {
    g=advance(g,mini,w0)
    if (w0==='wonderful') {
      const ev=g.events.at(-1)
      assert.equal(ev.bonus,1)
      assert.equal(ev.tag,'Từ dài')
    }
    if (w0==='gem') {
      // 5th consecutive valid answer by seat 0 -> heals back to 2 lives
      assert.equal(g.players[0].streak,5)
      assert.equal(g.players[0].bestStreak,5)
      assert.equal(g.players[0].lives,2)
      assert.equal(g.events.at(-1).healed,true)
    }
    g=advance(g,mini,w1)
  }
  assert.equal(g.chainStreak,10)
  assert.equal(g.players[0].score,5)
  assert.equal(g.players[0].points,6) // 5 base + 1 bonus for 'wonderful'
})

test('reroll swaps prompt without losing life or turn and decrements rerolls',()=>{
  const g0=createMatch(players,'now',2)
  assert.equal(g0.players[0].rerolls,1)
  const g1=reroll(g0,dict)
  assert.equal(g1.turn,0)
  assert.equal(g1.players[0].lives,2)
  assert.equal(g1.players[0].rerolls,0)
  assert.notEqual(g1.word,'now')
  assert.equal(g1.events.at(-1).rerolledBy,0)
  assert.equal(g1.events.at(-1).seat,-1)
  // Second reroll by same player is a no-op
  assert.equal(reroll(g1,dict),g1)
})

test('botWord falls back to byLetter when common is exhausted and respects difficulty',()=>{
  const fallbackLex=makeLexicon('now bây giờ\nwizard phù thủy\nwalrus hải mã\nwyvern rồng',['cat'])
  const g=createMatch(players,'now',2)
  const origRandom=Math.random
  Math.random=()=>0.99 // never fail
  try {
    const w=botWord(g,fallbackLex,'normal')
    assert.ok(['wizard','walrus','wyvern'].includes(w))
    const hardW=botWord(g,fallbackLex,'hard')
    assert.ok(['wizard','walrus','wyvern'].includes(hardW))
  } finally {
    Math.random=origRandom
  }
})

const small=matchRules(dictionary('an ba be\nba ca\nca an\nbe bo\nmot hai\nhai ba'))
small.open=used=>['mot hai','hai ba'].find(w=>!used.has(w))
const seats=n=>Array.from({length:n},(_,i)=>({label:'P'+i}))

test('chop costs the next player a life once per match and only after the first round',()=>{
  const early=advance({...createMatch(seats(2),'ca an'),number:2},null,'an be',undefined,small)
  assert.equal(advance({...early,number:3},null,'be bo',undefined,small).players[0].lives,2)
  let match={...createMatch(seats(2),'an be'),number:9}
  match=advance(match,null,'be bo',undefined,small)
  assert.equal(match.players[1].lives,1)
  assert.equal(match.players[0].points,3)
  assert.equal(match.players[0].chops,0)
  assert.equal(match.turn,1)
  assert.equal(match.events.at(-1).seat,-1)
  const spent={...createMatch(seats(2),'an be'),number:9}
  spent.players[0].chops=0
  assert.equal(advance(spent,null,'be bo',undefined,small).players[1].lives,2)
  const last=advance({...createMatch(seats(2),'an be',1),number:9},null,'be bo',undefined,small)
  assert.equal(last.winner,0)
})

test('teams alternate, rotate survivors and win together',()=>{
  let match=createMatch(seats(4),'mot hai',1,'team')
  const order=[]
  match.players[0].lives=0
  match.turn=1
  match.last=[0,1]
  for(let i=0;i<5;i++) {
    order.push(match.turn)
    match={...match,players:match.players.map(p=>({...p}))}
    passTurn(match,nextSeat(match))
  }
  assert.deepEqual(order,[1,2,3,2,1])
  match.players[2].lives=0
  assert.equal(survivor(match),1)
  match.winner=1
  assert.deepEqual([0,1,2,3].map(i=>isWinner(match,i)),[false,true,false,true])
})

test('race ranks answers by speed, continues from the quickest and ends by points',()=>{
  let game=createRace(seats(3),'mot hai',2)
  game=answerRace(game,2,'hai ba',900)
  game=answerRace(game,0,'hai ba',1500)
  assert.equal(answerRace(game,0,'hai ba',1600),game)
  assert.equal(roundDone(game),false)
  game=answerRace(game,1,null,2000)
  assert.equal(roundDone(game),true)
  game=endRound(game,small)
  assert.equal(game.word,'hai ba')
  assert.equal([...game.used].at(-1),'hai ba')
  assert.ok(game.players[2].points>game.players[0].points)
  assert.equal(game.players[1].points,0)
  game=endRound(game,small)
  assert.equal(game.winner,2)
})

test('đua từ mà không ai ghi điểm thì hòa',()=>{
  let game=createRace(seats(2),'mot hai',1)
  game=endRound(game,small)
  assert.equal(game.winner,-1)
})
