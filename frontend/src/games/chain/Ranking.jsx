import React,{useEffect,useRef,useState} from 'react'
import './ranking.css'

export function roundId() {
  return Array.from(crypto.getRandomValues(new Uint8Array(16)),n=>n.toString(16).padStart(2,'0')).join('')
}

export function SaveResult({payload}) {
  const [status,setStatus]=useState('pending')
  const [retry,setRetry]=useState(0)
  const body=JSON.stringify(payload)
  useEffect(()=>{
    let current=true
    setStatus('pending')
    fetch('/api/chain/finish',{method:'POST',headers:{'Content-Type':'application/json'},body,keepalive:true})
      .then(res=>res.json())
      .then(data=>{if(current)setStatus(data.saved?'ok':data.error || 'Chưa lưu được kết quả.')})
      .catch(()=>{if(current)setStatus('Không kết nối được máy chủ.')})
    return ()=>{current=false}
  },[body,retry])
  if (status==='pending') return <p role="status">Đang lưu kết quả…</p>
  if (status!=='ok') return <div role="alert">{status}<button onClick={()=>setRetry(n=>n+1)}>Thử lại</button></div>
  return <><p role="status">Đã lưu kết quả</p><Ranking language={payload.language} mode={payload.mode}/></>
}

export default function Ranking({language='en',mode='all'}) {
  const dialog=useRef(null)
  const [tab,setTab]=useState(null)
  const [rows,setRows]=useState(null)
  const [error,setError]=useState(false)
  const tabs={all:'Tổng',cpu:'Đấu máy',local:'Cùng máy'}
  tabs.room='Phòng'
  function select(value) {
    if (value===tab) return
    setRows(null)
    setError(false)
    setTab(value)
  }
  useEffect(()=>{
    if (!tab) return
    const ctrl=new AbortController()
    fetch('/api/chain/ranking/'+language+'/'+tab,{signal:ctrl.signal})
      .then(res=>res.json()).then(data=>{
        if (!Array.isArray(data)) throw new Error()
        if (!ctrl.signal.aborted) setRows(data)
      }).catch(()=>{if(!ctrl.signal.aborted)setError(true)})
    return ()=>ctrl.abort()
  },[tab,language])
  const mine=rows?.find(row=>row.mine)
  return <>
    <button type="button" className="chain-rank-open" onClick={()=>{select(mode);dialog.current.showModal()}}>🏆 Bảng xếp hạng</button>
    <dialog className="chain-ranks" aria-label="Bảng xếp hạng Nối từ" ref={dialog} onClose={()=>select(null)}>
      <button type="button" className="rank-close" aria-label="Đóng bảng xếp hạng" onClick={()=>dialog.current.close()}>×</button>
      <small>NỐI TỪ · {language==='en'?'TIẾNG ANH':'TIẾNG VIỆT'}</small>
      <h2>Bảng xếp hạng</h2>
      <div className="score-modes">
        {Object.entries(tabs).map(([key,label])=><button key={key} type="button" aria-pressed={tab===key} onClick={()=>select(key)}>{label}</button>)}
      </div>
      {error ? <p role="alert">Không tải được bảng xếp hạng. Hãy mở lại sau.</p> :
        !rows ? <p>Đang tải…</p> : !rows.length ? <p>Chưa có trận nào hoàn thành ở mục này.</p> : <>
          <div className="my-score">{mine ? <>
            <strong>Hạng #{mine.position} · {mine.words} từ</strong>
            <div>{mine.games} trận · {mine.wins} thắng · {mine.losses} thua</div>
          </> : 'Bạn chưa có kết quả ở mục này.'}</div>
          <table>
            <thead><tr><th>#</th><th>Người chơi</th><th>Thắng</th><th>Thua</th><th>Số từ</th></tr></thead>
            <tbody>{rows.map((r,i)=><tr key={i} className={r.mine?'me':''}>
              <td>{r.position}</td><td>{r.name}{!!r.guest && <em>Khách</em>}{!!r.mine && <em>Bạn</em>}</td>
              <td>{r.wins}</td><td>{r.losses}</td><td>{r.words}</td>
            </tr>)}</tbody>
          </table>
        </>}
      <p>Top 10 theo số trận thắng. Nếu bằng nhau, ưu tiên nhiều từ nối đúng hơn, rồi ít trận thua hơn.</p>
    </dialog>
  </>
}
