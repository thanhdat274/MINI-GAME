import React,{memo} from 'react'
import './weather.css'
// Lớp mưa, tuyết hoặc gió phủ lên khung SVG w × h. wind dương là thổi sang phải.
export default memo(function Weather({kind,w,h,right=true}){
 if(!kind)return null
 const spot=(i,n)=>[(i*197+31)%w,(i*(n===1?83:127)+17)%h]
 const tile=y=><g key={y} transform={'translate(0 '+y+')'}>{Array.from({length:kind===2?38:30},(_,i)=>{
  const [x,z]=spot(i,kind)
  return kind===2?<path key={i} d={'M'+x+' '+z+'l-5 21'}/>:<circle key={i} cx={x} cy={z} r={2+i%3}/>
 })}</g>
 return <g className={'wx wx'+kind+(right?'':' wxLeft')} aria-hidden="true">
 {kind===1?<g className="wxMove">{Array.from({length:9},(_,i)=>{const [x,y]=spot(i,1);return <path key={i} d={'M'+x+' '+(20+y*.62)+'h'+(60+i%4*28)+'q15 0 14 -12'}/>})}</g>:
 <g className="wxMove" style={{'--wx-h':h+'px'}}>{tile(0)}{tile(-h)}</g>}
 </g>
})
