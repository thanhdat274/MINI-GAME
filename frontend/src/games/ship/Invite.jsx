import React, { useState } from 'react'
import { qr } from './qr.mjs'
import AskFriends from '../../site/AskFriends'
import RoomPanel from '../../lounge/RoomPanel'

export const inviteCode = () => (location.pathname+location.search).match(/^\/ban-tau\?phong=(\d{6})$/)?.[1]
const linkTo = (path,code) => location.origin+'/'+path+'?phong='+code

// The clipboard API needs https, so pages on the local network use the older command.
export async function copy(text) {
  if (navigator.clipboard) return navigator.clipboard.writeText(text)
  const field = document.createElement('textarea')
  field.value = text
  document.body.append(field)
  field.select()
  const done = document.execCommand('copy')
  field.remove()
  if (!done) throw new Error('copy failed')
}

const added = {'rung-chuong-vang':'quiz','meo-no':'meowboom','mat-danh':'codenames','than-giao-cach-cam':'mind','tam-sao-that-ban':'relay','tham-tu-pha-an-3d':'detective','biet-doi-go-bom':'defuse','mua-lan-ngay-tet':'lion','truong-hoc-ma-am-3d':'haunt','tim-diem-khac-biet':'spot','dai-chien-am-nhac':'beat','bau-cua-tom-ca':'baucua','tron-tim-hoa-vat-3d':'props','dai-chien-son-mau-3d':'ink','giai-ma-can-phong':'escape','gap-thu-bong-3d':'claw','dau-gia-kho-hang-bi-an':'auction','quan-ly-cong-vien-giai-tri':'park','co-lat':'reversi','lo-to':'loto','tien-len':'tienlen','leo-nui-noi-day':'climb','hai-tac-san-kho-bau':'pirates','thu-phuc-thu-cung':'pets','cau-long-sieu-cap':'badminton','may-ban-da':'siege','dieu-phoi-duong-sat':'rail','dau-truong-robot-3d':'robot','bit-mat-chi-duong-3d':'blind','dai-chien-bong-ne-3d':'dodge','bong-chuyen-bai-bien-3d':'volley','tau-ngam-gap-nan-3d':'submarine','biet-doi-cuu-hoa-3d':'rescue','chuyen-nha':'moving','xay-cau':'bridge','rut-go':'timber','dai-hoi-mini-game':'festival','canh-sat-bat-cuop':'chase','dau-truong-nguoi-que':'stick','dua-xe-dia-hinh':'moto','vuot-chuong-ngai-vat-3d':'dash','chim-canh-cut-day-nhau':'penguin','to-mau-theo-so':'color','ma-soi':'wolves','cau-ca-thu-gian':'fishing','thu-thanh':'tower','quan-ly-khach-san':'hotel','nha-hang-toc-do':'kitchen','dua-xe-mini-3d':'race','sudoku':'sudoku','sinh-ton-zombie':'zombie','bong-da-dau-to':'football','tha-trai-cay':'orchard','ca-lon-nuot-ca-be':'ocean','xep-gach':'blocks'}
const gameOf = path => added[path] ? added[path] : path==='bida-8-bong' ? 'bida' : path==='co-ty-phu' ? 'typhu' : path==='dem-hoi' ? 'party' : path==='ban-tau' ? 'ship' : path==='co-caro' ? 'caro' : path==='dat-bom' ? 'bomb' : path==='o-an-quan' ? 'mandarin' : path==='ban-bi' ? 'marbles' : path==='bowling' ? 'bowling' : path==='ban-cung' ? 'archery' : path==='co-tuong' ? 'xiangqi' : path==='keo-co' ? 'tug' : path==='ban-ga' ? 'chicken' : path==='duoi-hinh-bat-chu' ? 'rebus' : path.startsWith('co-vua') ? 'chess' : 'ludo'

// Truyền people thì hiện cả phòng chờ: chủ phòng, ghế ngồi và luật phòng (xem RoomPanel).
export default function Invite({code,path='ban-tau',invite,people,...room}) {
  const [copied,setCopied] = useState('')
  const link = linkTo(path,code)+(invite?'&id='+encodeURIComponent(invite):''), grid = qr(link)
  const local = ['localhost','127.0.0.1','[::1]'].includes(location.hostname)
  const button = (key,text,label) => <button onClick={()=>copy(text).then(()=>setCopied(key),()=>setCopied('failed'))}>
    {copied===key ? 'Đã chép' : label}</button>
  const card = <div className="ship-invite">
    {grid && <svg viewBox={`-3 -3 ${grid.length+6} ${grid.length+6}`} shapeRendering="crispEdges" role="img" aria-label="Mã QR vào phòng">
      <path fill="#fff" d={`M-3-3h${grid.length+6}v${grid.length+6}h-${grid.length+6}z`}/>
      <path fill="#201d35" d={grid.flatMap((row,y)=>row.map((dark,x)=>dark ? `M${x} ${y}h1v1h-1z` : '')).join('')}/></svg>}
    <div><strong>{code}</strong>
      {button('link',link,'Sao chép link')}{button('code',code,'Sao chép mã')}
    </div>
    <p role="status">{copied==='failed' ? 'Không sao chép được. Hãy đọc mã 6 số cho bạn bè.' :
      local ? 'Trang đang mở bằng địa chỉ của riêng máy này nên thiết bị khác không mở được link. Hãy mở trang bằng địa chỉ mạng, rồi gửi lại.' :
      'Bạn bè quét mã hoặc bấm link là vào thẳng phòng.'}</p>
    <AskFriends game={gameOf(path)} code={code}/>
  </div>
  if (!people) return card
  return <div className="room-wait"><div className={'room-grid'+(room.rules?.length ? ' room-two' : '')}>
    <RoomPanel people={people} {...room}/>
    {card}
  </div></div>
}
