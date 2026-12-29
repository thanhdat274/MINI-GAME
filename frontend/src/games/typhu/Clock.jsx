import React,{useEffect,useState} from 'react'

// Đồng hồ tự đếm, để mỗi giây chỉ vẽ lại con số này chứ không vẽ lại cả bàn.
export default function Clock({until,className='',hurry=0}){
  const [,tick]=useState(0)
  const left=Math.max(0,Math.ceil((until-Date.now())/1000))
  useEffect(()=>{
    if(!(until>Date.now()))return
    const timer=setInterval(()=>tick(n=>n+1),500)
    return ()=>clearInterval(timer)
  },[until])
  return left>0?<span className={className+(left<=hurry?' hurry':'')}>{left}s</span>:null
}
