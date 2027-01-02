import {useEffect,useRef} from 'react'
import {roomLoop} from './live3d.mjs'

export function useLiveRoom(room,code,request,seq,input,command) {
  const opening=useRef(code)
  useEffect(()=>()=>{seq.current++},[seq])
  useEffect(()=>{
    if(!room){
      if(!code || code!==opening.current) return
      return roomLoop(async()=>{
        const result=await request.current('join')
        return result===false ? false : 'done'
      },850,null,0)
    }
    opening.current=null
    const live=room.game?.phase==='play'
    const reset=()=>input.current.reset?.()
    return roomLoop(async()=>{
      if(!live || room.me<0) return request.current('sync')
      const pad=input.current
      if(navigator.onLine===false){
        reset()
        return request.current('sync')
      }
      // Chỉ gửi lại lệnh đặt trạm/hướng tàu. Nâng, ném và bắn không được lặp.
      const pending=command ? null : pad.actions[0]
      const ok=await request.current('move',{...(command ? command(pad) : pending),match:room.game.match})
      if(ok && pending && pad.actions[0]===pending) pad.actions.shift()
      return ok
    },live?75:850,reset)
  },[code,room?.code,room?.me,room?.game?.phase,room?.game?.match,request,input,command])
}
