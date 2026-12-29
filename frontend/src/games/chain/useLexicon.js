import {useEffect,useState} from 'react'
import {makeLexicon} from './game.mjs'
import common from './common.json'
import url from './dictionary.txt?url'

let cached, pending
function load() {
  return pending ??= fetch(url).then(response=>{
    if (!response.ok) throw new Error('Không tải được từ điển')
    return response.text()
  }).then(text=>cached=makeLexicon(text,common)).finally(()=>{pending=null})
}

// Phòng online có thể dùng ngôn ngữ khác với lựa chọn ở màn hình đầu.
export function useLexicon(enabled) {
  const [lexicon,setLexicon]=useState(cached)
  const [failed,setFailed]=useState(false)
  useEffect(()=>{
    if (!enabled || lexicon) return
    if (cached) {setLexicon(cached);return}
    let active=true
    setFailed(false)
    load().then(value=>{if(active)setLexicon(value)},()=>{if(active)setFailed(true)})
    return ()=>{active=false}
  },[enabled,lexicon])
  return {lexicon,failed}
}
