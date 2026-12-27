import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {makeLexicon,validate,createMatch,advance,turnLimit,reroll,botWord} from './game.mjs'

const load = file => readFileSync(new URL(file,import.meta.url),'utf8')
const dict = makeLexicon(load('dictionary.txt'),JSON.parse(load('common.json')))
const players = [{label:'A'},{label:'B'},{label:'C'}]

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
