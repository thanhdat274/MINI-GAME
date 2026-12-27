const {readFileSync} = require('node:fs')
const {createMatch,advance,validate} = require('../frontend/src/games/chain/game.mjs')
const {dictionary,check,options} = require('../frontend/src/games/words/rules.mjs')
let vietnamese

function replayEnglish(words, count, lexicon) {
  if (!lexicon.words.has(words[0])) return
  let game=createMatch(Array.from({length:count},()=>({})),words[0])
  for (let i=1;i<words.length;i++) {
    if (game.winner!==null) return
    const word=words[i]
    if (word!==null && (typeof word!=='string' || validate(game,lexicon,word))) return
    game=advance(game,lexicon,word)
    // Misses and dead ends insert a random starter. Restore the actual starter
    // from the match log without crediting it to the next player.
    if (game.events.at(-1).seat===-1) {
      const starter=words[++i]
      game.used.delete(game.word)
      if (!lexicon.words.has(starter) || game.used.has(starter)) return
      game.word=starter
      game.used.add(starter)
    }
  }
  if (game.winner!==null) return game
}

function replayVietnamese(words) {
  vietnamese ||= dictionary(readFileSync(__dirname+'/../frontend/src/games/words/words.txt','utf8'))
  if (!vietnamese.words.has(words[0])) return
  const chain=[words[0]], players=[{score:0},{score:0}]
  for (let i=1;i<words.length;i++) {
    const turn=(i-1)%2
    if (!options(vietnamese,chain).length) return
    if (words[i]===null && i===words.length-1) return {players,winner:1-turn}
    if (typeof words[i]!=='string' || check(vietnamese,chain,words[i]).word!==words[i]) return
    players[turn].score++
    chain.push(words[i])
  }
  if (!options(vietnamese,chain).length) return {players,winner:words.length%2}
}

module.exports = function scores(db) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS chain_scores (
      game TEXT NOT NULL, player TEXT NOT NULL, name TEXT NOT NULL,
      language TEXT NOT NULL, mode TEXT NOT NULL, won INTEGER NOT NULL,
      words INTEGER NOT NULL, finished INTEGER NOT NULL, PRIMARY KEY(game,player)
    );
    CREATE INDEX IF NOT EXISTS chain_ranks ON chain_scores(language,mode,player)
  `)
  const insert=db.prepare('INSERT INTO chain_scores VALUES (?,?,?,?,?,?,?,?)')
  const seen=db.prepare('SELECT 1 FROM chain_scores WHERE game=?')
  const standings=db.prepare(`
    WITH totals AS (
      SELECT player,name,count(*) AS games,sum(won) AS wins,count(*)-sum(won) AS losses,
        sum(words) AS words,max(rowid) AS latest
      FROM chain_scores WHERE language=? AND (?='all' OR mode=?) GROUP BY player
    ), ranks AS (
      SELECT name,player=? AS mine,player NOT LIKE 'user:%' AS guest,games,wins,losses,words,
        rank() OVER (ORDER BY wins DESC,words DESC,losses ASC) AS position FROM totals
    )
    SELECT * FROM ranks WHERE position<=10 OR mine ORDER BY position,name
  `)
  function ranking(language,mode,id,send) {
    const modes=['all','room','cpu','local']
    if (!['en','vi'].includes(language) || !modes.includes(mode)) return send({},400)
    return send(standings.all(language,mode,mode,id))
  }

  // Called within the same transaction as the final move.
  function record(round,language,mode,people,game) {
    if (seen.get(round)) return
    const time=Date.now()
    people.forEach(({id,name},i)=>{
      if (!id) return
      insert.run(round,id,name,language,mode,Number(game.winner===i),game.players[i].score,time)
    })
  }

  function finish(body,id,name,lexicon) {
    const invalid=[{error:'Không thể xác nhận lịch sử ván đấu.'},400]
    const {language,mode,seed,words,names}=body
    if (!['en','vi'].includes(language) || !['cpu','local'].includes(mode) ||
        typeof seed!=='string' || !/^[a-f0-9]{32}$/.test(seed) ||
        !Array.isArray(words) || words.length<2 || words.length>2500 ||
        !Array.isArray(names) || names.length<2 || names.length>(language==='en'?4:2)) return invalid
    const round='offline:'+id+':'+seed
    if (seen.get(round)) return [{saved:true}]
    const people=[{id,name}]
    if (mode==='local') {
      for (const label of names.slice(1)) {
        if (typeof label!=='string' || !label.trim() || label.length>20) return invalid
        people.push({id:'local:'+JSON.stringify([id,label.trim().normalize().toLowerCase()]),name:label.trim()})
      }
      if (new Set(people.map(p=>p.id)).size!==people.length) return invalid
    }
    const game=language==='en'?replayEnglish(words,names.length,lexicon):replayVietnamese(words)
    if (!game) return invalid
    record(round,language,mode,people,game)
    return [{saved:true}]
  }
  return {ranking,record,finish}
}
