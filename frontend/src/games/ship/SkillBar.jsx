import React from 'react'
import { maxEnergy, skills } from './rules.mjs'

const icons = {radar:'📡',shield:'🛡️',bomb:'💣'}
const hints = {
  radar:'Radar: chọn một ô để biết vùng 3×3 quanh đó còn bao nhiêu ô tàu.',
  bomb:'Bom: chọn một ô để bắn ô đó và bốn ô kề bên.'
}

export function Energy({value}) {
  return <span className="ship-energy" role="img" aria-label={'Năng lượng '+value+'/'+maxEnergy}>
    {Array.from({length:maxEnergy},(_,n)=><i key={n} className={n<value ? 'full' : ''}/>)}</span>
}

export default function SkillBar({room,tool,setTool,disabled,act}) {
  const energy = room.energy[0]
  return <section className="ship-skills" aria-label="Kỹ năng">
    <div className="ship-skills-energy"><strong>Năng lượng</strong><Energy value={energy}/></div>
    <div className="ship-skills-list">{Object.entries(skills).map(([key,{name,cost}])=>{
      const on = key==='shield' && room.own.shield
      return <button key={key} className={tool===key ? 'main' : ''} aria-pressed={tool===key || on}
        disabled={disabled || room.used || on || energy<cost}
        onClick={()=>key==='shield' ? act('skill',{skill:key,round:room.round}) : setTool(tool===key ? null : key)}>
        <span aria-hidden="true">{icons[key]}</span>{name}<b aria-label={cost+' năng lượng'}>{on ? 'Bật' : '⚡'+cost}</b>
      </button>
    })}</div>
    <p>{tool ? hints[tool] : room.used && room.mine ? 'Bạn đã dùng kỹ năng ở lượt này.' :
      'Bắn trúng được 1 năng lượng. Mỗi lượt dùng một kỹ năng, khiên chặn phát trúng kế tiếp.'}</p>
  </section>
}
