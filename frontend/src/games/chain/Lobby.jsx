import React,{useState} from 'react'
import {Avatar,tint} from './Widgets'
import Ranking from './Ranking'
import AskFriends from '../../site/AskFriends'

const choices={
  language:['Ngôn ngữ',[['vi','Tiếng Việt'],['en','English']]],
  mode:['Chế độ',[['classic','Sinh tồn'],['team','Chia 2 đội'],['coop','🤝 Hợp tác'],['race','⚡ Đua nhanh']]],
  capacity:['Số ghế',[2,3,4,6,8,12].map(n=>[n,n+' người'])],
  limit:['Mỗi lượt',[10,15,20,30,60].map(n=>[n,n+' giây'])],
  lives:['Số mạng',[1,2,3].map(n=>[n,'♥ '.repeat(n)])]
}

export const modeInfo={
  classic:'Lần lượt nối từ, người cuối cùng còn tim sẽ thắng.',
  team:'Hai đội thay phiên nhau nối. Đội còn người sống sẽ thắng. Cần số người chẵn, từ 4 người.',
  coop:'Cả phòng hợp tác dùng chung 3 tim để nối đủ 20 từ. Chuỗi 10 từ liên tiếp hồi 1 tim chung!',
  race:'Cả phòng cùng trả lời một lúc trong 10 vòng, khỏi chờ lượt. Nhanh nhất +3, nhì +2, còn lại +1.'
}

export function rulesOf(value) {
  const {language,mode='classic',capacity,limit,lives,privateRoom,membersOnly,speedUp=true}=value
  return {language,mode,capacity,limit,lives,privateRoom,membersOnly,speedUp}
}

function Rules({value,change,disabled,guest,min=2}) {
  const mode=value.mode || 'classic'
  const update=(key,v)=>{
    const next={...rulesOf(value),[key]:v}
    if (next.mode==='team' && (next.capacity<4 || next.capacity%2)) next.capacity=4
    change(next)
  }
  return <div className="rule-fields">
    {Object.entries(choices).filter(([key])=>key!=='lives' || mode!=='race').map(([key,[label,options]])=><label key={key}>{label}
      <select disabled={disabled} value={value[key] ?? mode} className={key} onChange={e=>update(key,['language','mode'].includes(key)?e.target.value:+e.target.value)}>
        {options.map(([v,title])=><option key={v} value={v} disabled={key==='capacity' && (v<min || mode==='team' && (v<4 || v%2===1))}>{title}</option>)}
      </select>
    </label>)}
    <p>{modeInfo[mode]}</p>
    <label>⚡ Tăng tốc theo chuỗi<input type="checkbox" role="switch" checked={value.speedUp ?? true} disabled={disabled}
      onChange={e=>update('speedUp',e.target.checked)}/></label>
    <label>Phòng riêng tư<input type="checkbox" role="switch" checked={value.privateRoom} disabled={disabled}
      onChange={e=>update('privateRoom',e.target.checked)}/></label>
    <label>Chặn khách vãng lai<input type="checkbox" role="switch" checked={value.membersOnly} disabled={disabled || guest}
      onChange={e=>update('membersOnly',e.target.checked)}/></label>
    <p>{value.privateRoom?'Chỉ vào bằng mã hoặc link mời.':'Hiển thị trong danh sách phòng công khai.'}
      {guest && !disabled && ' Đăng nhập để bật chặn khách.'}</p>
  </div>
}

export function Entry({value,change,busy,guest,act,api,initialCode}) {
  const [code,setCode]=useState(initialCode)
  const [list,setList]=useState(null)
  const [searching,setSearching]=useState(false)
  async function search() {
    setSearching(true)
    try {setList(await api('list',{}))}
    catch {setList('Không tải được danh sách phòng.')}
    finally{setSearching(false)}
  }
  const access=<div className="chain-card join-box">
    <small>ĐÃ CÓ LỜI MỜI?</small>
    <h2>Vào phòng</h2>
    <form onSubmit={e=>{e.preventDefault();act('join',{code})}}>
      <label htmlFor="chain-code">Mã mời</label>
      <div className="entry-row">
        <input id="chain-code" required pattern="[A-Z0-9]{6}" autoComplete="off" value={code} placeholder="ABC123"
          onChange={e=>setCode(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g,'').slice(0,6))}/>
        <button disabled={busy || code.length!==6}>Vào phòng</button>
        <button type="button" disabled={busy || code.length!==6} onClick={()=>act('watch',{code})}>👀 Xem</button>
      </div>
    </form>
    <button className="find-room" onClick={search} disabled={searching}>{searching?'Đang tìm…':'Tìm phòng công khai'}</button>
    {list!==null && (typeof list==='string'?<p>{list}</p>:list.length===0?<p>Chưa có phòng công khai nào.</p>:
      list.map(r=><button key={r.code} className="public-room" disabled={busy || guest && r.membersOnly}
        onClick={()=>act(r.playing?'watch':'join',{code:r.code})}>
        <strong>{r.name} · {r.playing?'Đang chơi · 👀 Xem':r.count+'/'+r.capacity}</strong>
        {choices.mode[1].find(([key])=>key===r.mode)?.[1]} · 
        {r.language==='vi'?'Tiếng Việt':'English'} · {r.limit}s {r.membersOnly?'· Cần đăng nhập':''}
      </button>))}
  </div>
  return <div className="room-columns">
    {initialCode && access}
    <div className="chain-card">
      <small>✦ NỐI TỪ · 2–12 NGƯỜI</small>
      <h2>Tạo phòng</h2>
      <Rules value={value} change={change} disabled={busy} guest={guest}/>
      <button className="gold-button" disabled={busy} onClick={()=>act('create',value)}>＋ Tạo phòng mới</button>
    </div>
    {!initialCode && access}
  </div>
}

function Invite({code}) {
  const [status,setStatus]=useState('')
  const link=location.origin+'/noi-tu?room='+code
  async function copy(text) {
    try {
      await navigator.clipboard.writeText(text)
      setStatus(text===code?'Đã chép mã mời':'Đã chép link mời')
    } catch {setStatus('Chọn và sao chép thủ công bên dưới.')}
  }
  return <div className="invite">
    <span>Mã mời</span><strong>{code}</strong>
    <button onClick={()=>copy(code)}>Chép mã</button>
    <button onClick={()=>copy(link)}>Chép link</button>
    {status && <div role="status">{status}</div>}
    {status.startsWith('Chọn') && <input aria-label="Link mời" value={link} readOnly onFocus={e=>e.target.select()}/>}
    {['localhost','127.0.0.1'].includes(location.hostname) && <p>Link này chỉ mở trên máy hiện tại. Để mời thiết bị khác, mở game bằng địa chỉ Wi-Fi từ yarn lan.</p>}
    <AskFriends game="chain" code={code}/>
  </div>
}

export function Lobby({room,act,busy,guest}) {
  const host=room.host===room.seat
  const count=room.names.length
  const team=room.mode==='team'
  const short=team ? count<4 || count%2===1 : count<2
  return <div className="room-columns">
    <div className="chain-card">
      <small>{room.privateRoom?'PHÒNG RIÊNG':'PHÒNG CÔNG KHAI'} · {count}/{room.capacity} GHẾ</small>
      <h2>Phòng chờ</h2>
      <Invite code={room.code}/>
      <div className="lobby-seats">
        {room.names.map((name,i)=><div key={i} className="end-row" style={tint(i)}>
          <Avatar seat={i}/><strong>{team && (i%2?'🔵 ':'🔴 ')}{name}{i===room.seat?' (Bạn)':''}</strong>
          {room.host===i?<b>★ Chủ phòng</b>:room.bots[i]?host?
            <button aria-label={'Bỏ máy '+name} disabled={busy} onClick={()=>act('removeBot',{index:i})}>Máy ×</button>:<b>Máy</b>:<b>Đã vào</b>}
        </div>)}
        {Array.from({length:room.capacity-count},(_,i)=><div key={i} className="waiting-slot">Ghế {count+i+1} · Còn trống</div>)}
      </div>
      {host && count<room.capacity && <button className="add-bot" disabled={busy} onClick={()=>act('addBot')}>＋ Thêm máy</button>}
      {host && team && count>2 && <button className="add-bot" disabled={busy} onClick={()=>act('shuffle')}>🔀 Xáo đội</button>}
      {host?<button className="gold-button" disabled={busy || short} onClick={()=>act('start')}>{short?team?'Cần số người chẵn, từ 4 người':'Chờ thêm người hoặc máy':'▶ Bắt đầu'}</button>:
        <p role="status">Đang chờ chủ phòng bắt đầu…</p>}
    </div>
    <div className="chain-card">
      <small>{host?'BẠN LÀ CHỦ PHÒNG':'CHỦ PHÒNG CHỌN LUẬT'}</small>
      <h2>Luật phòng</h2>
      <Rules value={room} min={count} change={settings=>act('settings',settings)} disabled={!host || busy} guest={guest}/>
      {room.seat<0 && <button className="gold-button" disabled={busy || count>=room.capacity} onClick={()=>act('sit')}>{count<room.capacity?'🪑 Vào ghế chơi':'Đang xem · Phòng đủ người'}</button>}
      <p>{room.language==='vi'?'Nối tiếng cuối. Ví dụ học sinh → sinh nhật.':'Nối chữ cái cuối. Ví dụ NOW → WOMEN.'} {room.mode!=='race' && 'Hết giờ hoặc bỏ lượt mất 1 tim.'}
        {room.language==='vi' && room.mode!=='race' && ' ⚔️ Chặt đẹp: sau vòng đầu, ra từ không ai nối được thì người sau mất 1 tim (1 lần/ván).'}</p>
      <Ranking language={room.language} mode="room"/>
    </div>
  </div>
}
