import {useEffect,useState} from 'react'
import {LETTERS,addWords,makeLexicon} from './game.mjs'
import common from './common.json'

const files = import.meta.glob('./letters/*.txt',{query:'?url',import:'default',eager:true})
// Một từ điển dùng chung, đầy dần theo từng chữ cái được tải.
export const lexicon = makeLexicon('',common,LETTERS)
const loading = new Map()

export function loadLetter(letter) {
  if (!lexicon.pending.has(letter)) return Promise.resolve()
  if (!loading.has(letter)) loading.set(letter,fetch(files['./letters/dictionary-'+letter+'.txt']).then(response=>{
    if (!response.ok) throw new Error('Không tải được từ điển')
    return response.text()
  }).then(text=>addWords(lexicon,text)).finally(()=>loading.delete(letter)))
  return loading.get(letter)
}

// Tải các chữ cái trong `letters` và vẽ lại khi từng chữ về tới. Mất mạng thì tự thử lại.
export function useLexicon(letters) {
  const [,redraw]=useState(0)
  const [failed,setFailed]=useState(false)
  const missing=[...letters].filter(letter=>lexicon.pending.has(letter)).join('')
  useEffect(()=>{
    if (!missing) return
    let active=true
    const timers=[]
    const load=letter=>loadLetter(letter).then(()=>{
      if (!active) return
      setFailed(false)
      redraw(n=>n+1)
    },()=>{
      if (!active) return
      setFailed(true)
      timers.push(setTimeout(load,3000,letter))
    })
    for (const letter of missing) load(letter)
    return ()=>{active=false;timers.forEach(clearTimeout)}
  },[missing])
  return {lexicon,failed:failed && !!missing}
}
