import React,{useState} from 'react'
export const titles={caro:'Caro',chess:'Cờ vua',xiangqi:'Cờ tướng',prism:'UNO'}
const pieces=['','♟','♞','♝','♜','♛','♚']
const red=['','帥','仕','相','俥','炮','傌','兵']
const black=['','將','士','象','車','砲','馬','卒']
const colorNames=['Đỏ','Xanh dương','Xanh lá','Vàng']
const suits=['#b11e37','#1e52ad','#087347','#facc44']
const style=c=>({background:suits[c]||'#2c2145',color:String(c)==='3'?'#211a30':'white'})
function Card({card}){return <span className="cup-card" style={style(card[0])}>{card.slice(1)}<small>{colorNames[card[0]]||'Đổi màu'}</small></span>}

export function Cards({g,send,step,busy}){
  const [color,choose]=useState(0)
  const f=step?g.moves[step-1]:g.initial
  const me=g.mine
  return <>
    <div className="cup-pile"><Card card={f.top}/>
      <div><b>{f.counts.join(' – ')} lá</b><p>{f.last}</p>
        <strong style={style(f.color)}>{colorNames[f.color]||'Chọn màu'}</strong>
      </div>
    </div>
    {me&&<fieldset disabled={busy} className="cup-hand">
      <legend>Bài của bạn</legend>
      {(me.chooseColor||me.hand.some((x,i)=>x[0]==='w'&&me.playable[i]))&&<>
        <p>{me.chooseColor?'Chọn màu mở đầu':'Chọn màu trước khi đánh lá đổi màu'}</p>
        <div className="arena-row">{colorNames.map((s,i)=><button key={s} style={style(i)} aria-pressed={i===color}
          onClick={()=>{choose(i);if(me.chooseColor)send({action:'color',color:i})}}>{color===i?'✓ ':''}{s}</button>)}</div>
      </>}
      <div className="arena-row">{me.hand.map((card,i)=><button className="cup-pick" key={i}
        disabled={!me.playable[i]} onClick={()=>send({action:'play',card,color})}><Card card={card}/></button>)}</div>
      <div className="arena-row">
        {me.canDraw&&<button onClick={()=>send({action:'draw'})}>{me.drawnIndex>=0?'Bỏ lượt':f.debt?'Rút '+f.debt+' lá':'Rút bài'}</button>}
        {me.canChallenge&&<button onClick={()=>send({action:'challenge'})}>Thách đấu +4</button>}
        {me.canShout&&<button onClick={()=>send({action:'shout'})}>Hô UNO!</button>}
        {!!me.catchSeats.length&&<button onClick={()=>send({action:'catch'})}>Bắt lỗi</button>}
      </div>
    </fieldset>}
  </>
}

export function Pieces({g,send,step,busy,kind,flip}){
  const [from,select]=useState(null)
  const [promo,setPromo]=useState(5)
  const china=kind==='xiangqi',n=china?9:8
  const board=g.boards[step]
  const legal=g.legal||[]
  return <>
    <div className={'cup-squares '+(china?'river':'checks')} style={{gridTemplateColumns:'repeat('+n+',1fr)'}}>
      {board.map((_,i)=>{
        const j=flip?board.length-1-i:i,p=board[j],type=Math.abs(p)
        const text=china?(p>0?red:black)[type]:pieces[type]
        const target=legal.find(m=>m.from===from&&m.to===j&&(!m.promo||m.promo===promo))
        const pick=legal.some(m=>m.from===j)
        return <button key={j} aria-label={'Ô '+(j+1)+' '+text} aria-pressed={from===j}
          className={(p>0?'lightman':'darkman')+(target?' aim':'')+(g.moves[step-1]?.to===j?' arrived':'')}
          disabled={busy||(!target&&!pick)} onClick={()=>{
            if(target){send(target);select(null)}else select(from===j?null:j)
          }}>{text}</button>
      })}
    </div>
    <p>{step?'Nước '+step+' · '+g.moves[step-1].label:'Thế xuất phát'}</p>
    {!china && legal.some(m=>m.promo)&&<label>Phong cấp <select value={promo} onChange={e=>setPromo(+e.target.value)}>
      {[5,4,3,2].map((v,i)=><option key={v} value={v}>{['Hậu','Xe','Tượng','Mã'][i]}</option>)}
    </select></label>}
  </>
}
