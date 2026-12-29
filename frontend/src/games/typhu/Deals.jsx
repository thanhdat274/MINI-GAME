import React,{useState} from 'react'
import {built,fees} from './trade.mjs'
import {pledge} from './city.mjs'
import Clock from './Clock'

const defaultBands=['#8b5a3c','#8fd3f5','#d8439a','#f08a24','#e23b3b','#f4d029','#2f9e58','#2c55c4','#12a5a5','#9b6be0','#7f1d3f','#93b71b','#5f7285','#ff7d63','#7c6a14','#0f5f73']

export default function Deals({room,map,send,busy,bands=defaultBands}){
  const {seat,names,game:g,trades=[]}=room
  const [draft,edit]=useState(null)
  const peers=g.players.flatMap((p,i)=>i!==seat&&!p.out?[i]:[])
  if(!peers.length||g.players[seat].out||g.phase==='end')return null
  function describe(ids,cash,card){
    return [...ids.map(i=>map[i].name),...(cash>0?[cash+' xu']:[]),...(card>0?['🎫 Thẻ ra tù']:[])].join(' + ')||'Chưa chọn'
  }
  function estimate(ids,cash,card){
    const lots=ids.reduce((s,i)=>s+(g.land[i]?.loan?pledge(map[i]):map[i].price||0),0)
    return lots+Math.max(0,cash)+(card>0?50:0)
  }
  function assets(id,key){
    const sign=key==='give'?1:-1
    const owned=map.flatMap((t,i)=>g.land[i]?.id===id?[i]:[])
    return <div className="tc-assets">
      {!owned.length&&!g.players[id].free&&<small>Chưa có đất</small>}
      {!!g.players[id].free&&<button type="button" aria-pressed={draft.card===sign} onClick={()=>edit({...draft,card:draft.card===sign?0:sign})}>{draft.card===sign?'✓ ':''}🎫 Thẻ ra tù</button>}
      {owned.map(i=>{
        const locked=built(g,map,i)
        const selected=draft[key].includes(i)
        const swatch=map[i].type==='Đất'?bands[map[i].group]:'#8a93ad'
        return <button type="button" key={i} disabled={locked} aria-pressed={selected}
          onClick={()=>edit({...draft,[key]:selected?draft[key].filter(j=>j!==i):[...draft[key],i]})}>
          <i className="tc-swatch" style={{background:swatch}} aria-hidden="true"/>
          {locked?'🏠 ':selected?'✓ ':''}{map[i].name}{g.land[i].loan?' (thế chấp)':''}</button>
      })}
    </div>
  }
  const other=draft?.to
  const cash=draft?.cash||0,card=draft?.card||0
  const due=draft?fees(g,map,draft.take):0,owed=draft?fees(g,map,draft.give):0
  const affords=(id,sum)=>sum<=0||g.players[id].cash>=sum
  const valid=draft&&peers.includes(other)&&(draft.give.length||cash>0||card>0)&&(draft.take.length||cash<0||card<0)
    &&Number.isSafeInteger(cash)&&affords(seat,cash+due)&&affords(other,owed-cash)
  const giveVal=draft?estimate(draft.give,cash,card)+due:0
  const takeVal=draft?estimate(draft.take,-cash,-card):0
  const diff=takeVal-giveVal
  const addGive=n=>edit({...draft,cash:Math.max(0,cash)+n})
  const addTake=n=>edit({...draft,cash:-(Math.max(0,-cash)+n)})
  return <div className="tc-trade">
    {trades.map(t=>{
      const mine=t.from===seat,peer=mine?t.to:t.from
      const give=mine?t.give:t.take,take=mine?t.take:t.give,amount=mine?t.cash:-t.cash,pass=(mine?1:-1)*(t.card||0),tax=fees(g,map,take)
      return <article key={t.id}>
        <b>{mine?'Đã gửi cho ':'Đề nghị từ '}{names[peer]}{t.until&&<> · <Clock until={t.until}/></>}</b>
        <div>Bạn đưa · {describe(give,amount,pass)}</div>
        <div>Bạn nhận · {describe(take,-amount,-pass)}{tax>0&&' · Phí thế chấp '+tax}</div>
        {!mine&&<button className="primary" disabled={busy||g.phase==='auction'} onClick={()=>send('trade',{op:'accept',id:t.id})}>Đồng ý</button>}
        <button disabled={busy} onClick={()=>edit({to:peer,give,take,cash:amount,card:pass,id:t.id})}>{mine?'Sửa giá':'Trả giá'}</button>
        <button disabled={busy} onClick={()=>{edit(null);send('trade',{op:'cancel',id:t.id})}}>{mine?'Rút lại':'Từ chối'}</button>
      </article>
    })}
    {!draft?<button onClick={()=>edit({to:peers[0],give:[],take:[],cash:0,card:0})}>+ Tạo đề nghị</button>:
    <article>
      <label>Giao dịch với <select disabled={!!draft.id} value={other} onChange={e=>edit({...draft,to:+e.target.value,take:[],cash:0,card:0})}>
        {peers.map(j=><option key={j} value={j}>{j+1}. {names[j]}</option>)}
      </select></label>
      <p>Bạn đưa · {describe(draft.give,cash,card)}</p>{assets(seat,'give')}
      <p>Bạn nhận · {describe(draft.take,-cash,-card)}</p>{assets(other,'take')}
      <label>Xu bạn trả <input type="number" min="0" value={cash>0?cash:''} placeholder="0" onChange={e=>edit({...draft,cash:Math.max(0,+e.target.value)})}/></label>
      <div className="tc-presets">
        {[50,100,200].map(n=><button type="button" key={'g'+n} onClick={()=>addGive(n)}>+{n}</button>)}
        {cash>0&&<button type="button" onClick={()=>edit({...draft,cash:0})}>0</button>}
      </div>
      <label>Xu bạn nhận <input type="number" min="0" value={cash<0?-cash:''} placeholder="0" onChange={e=>edit({...draft,cash:-Math.max(0,+e.target.value)})}/></label>
      <div className="tc-presets">
        {[50,100,200].map(n=><button type="button" key={'t'+n} onClick={()=>addTake(n)}>+{n}</button>)}
        {cash<0&&<button type="button" onClick={()=>edit({...draft,cash:0})}>0</button>}
      </div>
      <div className="tc-trade-sum" aria-label="Tổng giá trị ước tính">
        <div><small>Bạn đưa</small><b>{giveVal} xu</b></div>
        <div className={diff>0?'pos':diff<0?'neg':''}><small>Chênh lệch</small><b>{diff>0?'+':''}{diff} xu</b></div>
        <div><small>Bạn nhận</small><b>{takeVal} xu</b></div>
      </div>
      <p role="status">Sau giao dịch bạn còn <b>{g.players[seat].cash-cash-due} xu</b>
        {cash+due>g.players[seat].cash && ' · Không đủ xu trả cả phí'}
        {owed-cash>g.players[other]?.cash && ' · Đối tác không đủ xu'}</p>
      {due>0&&<p>Đất đang thế chấp · Bạn trả ngân hàng thêm {due} xu phí 10%.</p>}
      <p>Chọn đất, xu hoặc thẻ ở cả hai bên. Nhóm còn nhà 🏠 thì phải bán hết nhà trước khi đổi.</p>
      <button className="primary" disabled={busy||!valid} onClick={async()=>{if(await send('trade',{op:'offer',...draft}))edit(null)}}>Gửi đề nghị</button>
      <button onClick={()=>edit(null)}>Đóng</button>
    </article>}
    <small>{room.local?'':'Đề nghị có hiệu lực 2 phút. '}Máy trả lời ngay. Tạm dừng xác nhận khi đấu giá.</small>
  </div>
}
