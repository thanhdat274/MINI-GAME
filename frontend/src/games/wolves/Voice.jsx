import React,{useState,useEffect,useRef} from 'react'
import {post} from '../../site'

// Exchange complete SDP after ICE gathering. Only the current speaker sends audio.
async function describe(pc){
 await pc.setLocalDescription()
 if(pc.iceGatheringState!=='complete')await new Promise(resolve=>{
  const t=setTimeout(resolve,2200)
  pc.onicegatheringstatechange=()=>{
   if(pc.iceGatheringState==='complete'){clearTimeout(t);resolve()}
  }
 })
 return pc.localDescription.sdp
}
export default function Voice({s}){
 const [listen,listenTo]=useState(false),[err,warn]=useState(''),[stream,set]=useState(null)
 const audio=useRef(),peers=useRef(new Map()),active=useRef(true)
 const {voice,code,step,me}=s
 const mine=voice?.i===me
 const mic=value=>post('wolves/mic',{code,step,value})
 function stop(){
  stream?.getTracks().forEach(t=>t.stop())
  set(null);mic(false).catch(()=>{})
 }
 useEffect(()=>{
  active.current=true
  return ()=>{active.current=false}
 },[])
 async function start(){
  let source
  try{
   warn('')
   source=await navigator.mediaDevices.getUserMedia({audio:true})
   if(!active.current)return
   const r=await mic(true)
   if(!active.current||r.voice?.i!==me)return
   set(source);source=null
  }catch{warn('Cần HTTPS, quyền micro và lượt nói trống.')}
  finally{source?.getTracks().forEach(t=>t.stop())}
 }
 useEffect(()=>{
  if(!stream)return
  const timer=setInterval(()=>mic(true).then(r=>{if(r.voice?.i!==me)stop()}).catch(stop),4500)
  return ()=>{clearInterval(timer);stream.getTracks().forEach(t=>t.stop())}
 },[stream])
 useEffect(()=>{
  const map=peers.current
  return ()=>{for(const pc of map.values())pc.close();map.clear()}
 },[voice?.id,stream,listen])
 useEffect(()=>{
  if(!voice||!(mine?stream:listen))return
  const map=peers.current
  async function connect(to,sdp){
   let pc=map.get(to)
   if(pc&&mine&&pc.offer!==sdp){pc.close();map.delete(to);pc=null}
   if(pc){
    if(!mine&&sdp&&sdp!==pc.previous&&!pc.answered&&pc.signalingState==='have-local-offer'){
     pc.answered=true
     await pc.setRemoteDescription({type:'answer',sdp})
    }
    return
   }
   pc=new RTCPeerConnection({iceServers:[{urls:'stun:stun.l.google.com:19302'}]})
   map.set(to,pc)
   pc.onconnectionstatechange=()=>{
    if(pc.connectionState==='failed')warn('Không nối được âm thanh trực tiếp. Hãy dùng chat.')
   }
   if(mine){
    pc.offer=sdp
    await pc.setRemoteDescription({type:'offer',sdp})
    pc.addTrack(stream.getAudioTracks()[0],stream)
   }else{
    pc.previous=sdp
    pc.addTransceiver('audio',{direction:'recvonly'})
    pc.ontrack=e=>{
     if(!audio.current)return
     audio.current.srcObject=new MediaStream([e.track])
     audio.current.play().catch(()=>warn('Nhấn phát để nghe.'))
    }
   }
   const local=await describe(pc)
   if(map.get(to)===pc)await post('wolves/signal',{to,code,step,id:voice.id,sdp:local})
  }
  const fail=()=>warn('Không kết nối được mic. Thử tắt rồi bật lại.')
  if(mine)s.signals.forEach(({src,sdp})=>connect(src,sdp).catch(fail))
  else connect(voice.i,s.signals[0]?.sdp).catch(fail)
 },[s,stream,listen])
 return <div>
 <p>{voice?'🎙 '+s.names[voice.i]+' đang nói':'Âm thanh trực tiếp · Mỗi lần một mic'}</p>
 {!stream&&<button onClick={()=>listenTo(!listen)}>{listen?'Tắt nghe':'Bật nghe'}</button>}
 {s.speak&&<button disabled={!stream&&!!voice&&!mine} onClick={stream?stop:start}>{stream?'Tắt mic':'Bật mic'}</button>}
 {listen&&!mine&&voice&&<audio controls ref={audio}/>}
 {err&&<p>{err}</p>}</div>
}

export function Narrator({s}){
 const [on,toggle]=useState(false)
 const ctx=useRef()
 useEffect(()=>()=>{
  ctx.current?.close()
 },[])
 useEffect(()=>{
  if(!on)return
  const p=s?.phase
  const text={report:'Mời từng người kiểm tra tin riêng.',deal:'Mọi người nhận vai bí mật.',night:'Đêm xuống. Cả làng đi ngủ.',talk:'Trời sáng. Mời cả làng thảo luận.',vote:'Hãy bỏ phiếu kín.',elect:'Mời bầu trưởng làng.',defend:'Mời người bị nghi ngờ biện hộ.',jury:'Cả làng hãy quyết định.',potion:'Đêm sắp qua.',hunter:'Thợ săn hãy chọn mục tiêu.',inherit:'Mời trưởng làng truyền chức.',runoff:'Mời bỏ phiếu vòng hai.',end:s?.win+' thắng!'}[p]||'Đã bật lời dẫn.'
  if(window.speechSynthesis){
   const u=new SpeechSynthesisUtterance(text)
   u.lang='vi-VN';speechSynthesis.speak(u)
  }
  if(p==='night'&&ctx.current){
   const c=ctx.current,t=c.currentTime+1
   for(const f of [1,2,3]){
    const o=c.createOscillator(),v=c.createGain()
    o.frequency.setValueAtTime(260*f,t)
    o.frequency.exponentialRampToValueAtTime(510*f,t+.55)
    o.frequency.exponentialRampToValueAtTime(320*f,t+2.3)
    v.gain.setValueAtTime(0,t);v.gain.linearRampToValueAtTime(.09/f,t+.6);v.gain.linearRampToValueAtTime(0,t+2.3)
    o.connect(v).connect(c.destination);o.start(t);o.stop(t+2.4)
   }
  }
  return ()=>{window.speechSynthesis?.cancel();ctx.current?.suspend()}
 },[on,s?.step])
 useEffect(()=>{if(on)ctx.current?.resume()},[on,s?.step])
 return <button onClick={()=>{
  if(!ctx.current&&window.AudioContext)ctx.current=new AudioContext()
  toggle(!on)
 }}>{on?'🔊 Tắt lời dẫn':'🔈 Bật lời dẫn'}</button>
}
