import {useEffect,useRef} from 'react'
import {outputFor} from '../../feedback.mjs'

// Filtered air noise and short impacts for footsteps and nearby danger.
function createAudio(){
 const ctx=new AudioContext(),out=outputFor(ctx)
 const noise=ctx.createBuffer(1,ctx.sampleRate*4,ctx.sampleRate)
 const samples=noise.getChannelData(0)
 for(let i=0;i<samples.length;i++)samples[i]=Math.random()*2-1
 function air(frequency,volume,duration,delay=0){
  const source=ctx.createBufferSource(),filter=ctx.createBiquadFilter(),level=ctx.createGain()
  source.buffer=noise;source.loop=true
  filter.type='lowpass';filter.frequency.value=frequency;filter.Q.value=5
  const time=ctx.currentTime+delay
  level.gain.setValueAtTime(volume,time)
  if(duration)level.gain.exponentialRampToValueAtTime(.0001,time+duration)
  source.connect(filter).connect(level).connect(out)
  source.start(time)
  if(duration)source.stop(time+duration)
 }
 air(245,.09,0)
 return {ctx,step:()=>air(360,.35,.18),pulse:()=>{air(95,.85,.32);air(105,.5,.2,.18)}}
}
export function useAtmosphere(g,enabled,near){
 const ref=useRef(),p=g.players[g.me]
 const active=enabled&&g.phase==='play'&&!g.paused
 useEffect(()=>{
  if(!active||!window.AudioContext)return
  const audio=createAudio();ref.current=audio
  const resume=()=>{if(audio.ctx.state==='suspended')audio.ctx.resume()}
  window.addEventListener('pointerdown',resume);window.addEventListener('keydown',resume)
  return ()=>{
   window.removeEventListener('pointerdown',resume);window.removeEventListener('keydown',resume)
   ref.current=null;audio.ctx.close()
  }
 },[active])
 useEffect(()=>{if(p.walk)ref.current?.step()},[p.walk])
 useEffect(()=>{
  if(!active||!near||p.hidden||p.down)return
  ref.current?.pulse()
  const id=setInterval(()=>ref.current?.pulse(),850)
  return ()=>clearInterval(id)
 },[active,near,p.hidden,p.down])
}
