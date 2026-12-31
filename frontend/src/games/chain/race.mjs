// Race: everyone answers the same prompt at once. Faster correct answers earn more.
import {freshPlayer} from './game.mjs'

export const ROUNDS = 10
const prizes = [3,2]

export function createRace(players,opening,rounds=ROUNDS) {
  return {
    mode:'race',players:players.map(p=>({...freshPlayer(p,1),rerolls:0,chops:0,firsts:0,time:0})),
    events:[{word:opening,seat:-1,number:1}],
    word:opening,number:1,turn:-1,winner:null,used:new Set([opening]),chainStreak:0,
    round:1,rounds,answers:[]
  }
}

export const answered = (game,seat) => game.answers.some(a=>a.seat===seat)
export const roundDone = game => game.players.every((p,i)=>!p.lives || answered(game,i))

// The caller validates the word. A null word passes this round.
export function answerRace(game,seat,word,ms) {
  if (game.winner!==null || !game.players[seat]?.lives || answered(game,seat)) return game
  return {...game,answers:[...game.answers,{seat,word,ms}]}
}

function leader(players) {
  return players.map((p,i)=>({...p,i})).filter(p=>p.lives)
    .sort((a,b)=>b.points-a.points || b.firsts-a.firsts || a.time-b.time || a.i-b.i)[0].i
}

export function endRound(game,rules) {
  const players = game.players.map(p=>({...p}))
  const used = new Set(game.used)
  const events = [...game.events]
  const right = game.answers.filter(a=>a.word)
  const number = game.number+1
  const entries = right.map(({seat,word,ms},rank)=>{
    const p = players[seat]
    const extra = rules.bonus(word,used)
    const gain = (prizes[rank] || 1)+(extra?.bonus || 0)
    p.score++
    p.points += gain
    p.streak++
    p.bestStreak = Math.max(p.bestStreak,p.streak)
    p.time += ms
    if (!rank) p.firsts++
    return {seat,word,number,gain,tag:(rank?'Hạng '+(rank+1):'⚡ Nhanh nhất')+(extra?' · '+extra.tag:'')}
  })
  players.forEach((p,i)=>{if (!right.some(a=>a.seat===i)) p.streak=0})
  for (const {word} of right) used.add(word)
  // The quickest word that can be continued becomes the prompt, shown last.
  const lead = entries.find(e=>rules.hasNext(e.word,used))
  events.push(...entries.filter(e=>e!==lead).reverse(),...(lead?[lead]:[]))
  const next = {...game,players,events,used,number,answers:[],chainStreak:right.length?game.chainStreak+1:0}
  if (game.round>=game.rounds) return {...next,word:lead?.word || game.word,winner:players.some(p=>p.points)?leader(players):-1}
  next.word = lead?.word || rules.open(used)
  if (!lead) {
    events.push({seat:-1,word:next.word,number})
    used.add(next.word)
  }
  // Options are computed from the last used word, so keep the prompt at the end.
  used.delete(next.word)
  used.add(next.word)
  next.round = game.round+1
  return next
}
