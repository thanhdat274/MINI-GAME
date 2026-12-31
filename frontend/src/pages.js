// Danh sách dài trong ván (nhật ký, chuỗi từ, đất đai…) lật từng trang thay vì cuộn.
// Khung vẫn giữ scrollTop nên game nào tự nhảy tới dòng mới nhất vẫn chạy như cũ.
const skip='dialog,textarea,.xpScroll,.tc-view,[role=listbox]'
// Chuỗi từ thấp quá thì nút lật che mất câu đang nối: chỉ giữ dòng mới nhất, vuốt để xem lại.
const wants=box=>box.clientHeight>=(box.matches('.word-feed') ? 200 : 24) && box.scrollHeight-box.clientHeight>3 && !box.closest(skip) && /auto|scroll/.test(getComputedStyle(box).overflowY)

// Khung con cao hơn một trang thì tính theo từng dòng bên trong nó.
function rows(box,size) {
  return [...box.children].flatMap(el=>!el.offsetHeight ? [] : el.offsetHeight>size*.8 && el.children.length>1 ? rows(el,size) : [el])
}

export function flip(box,way) {
  // Khung bị co bằng zoom: toạ độ trên màn hình khác đơn vị của scrollTop.
  const zoom=box.currentCSSZoom || 1,full=box.clientHeight*zoom,top=box.getBoundingClientRect().top+box.clientTop*zoom
  const size=box.getAttribute('role')!=='log' && full>110 ? full-36 : full
  let step=way*size*.85
  const list=rows(box,size).map(el=>el.getBoundingClientRect()).filter(r=>r.height<=size)
  if (way>0) {
    const next=list.find(r=>r.bottom>top+size+2 && r.top>top+8)
    if (next) step=next.top-top-4
  } else {
    const back=list.find(r=>r.top>=top-size && r.top<top-2)
    if (back) step=back.top-top-4
  }
  box.scrollTop+=step/zoom
}

export function makePages() {
  const open=new Map()
  function draw(box,bar) {
    const r=box.getBoundingClientRect(),max=box.scrollHeight-box.clientHeight
    const total=Math.max(2,Math.ceil(max/(box.clientHeight*.85))+1)
    const at=box.scrollTop>=max-2?total:Math.min(total-1,Math.floor(box.scrollTop/(box.clientHeight*.85))+1)
    const [up,label,down]=bar.children
    up.disabled=box.scrollTop<2;down.disabled=box.scrollTop>=max-2
    label.textContent=at+'/'+total
    const log=box.getAttribute('role')==='log'
    bar.style.left=Math.max(4,r.right-bar.offsetWidth-6)+'px'
    bar.style.top=(log?r.top+4:r.bottom-bar.offsetHeight-4)+'px'
    // Có lớp phủ (hộp thoại, tạm dừng) che khung thì ẩn nút.
    bar.style.visibility='hidden'
    const hit=document.elementFromPoint(r.left+r.width/2,r.top+Math.min(r.height/2,20))
    bar.style.visibility=hit && (box.contains(hit) || hit.contains(box)) ? 'visible' : 'hidden'
  }
  function add(box) {
    const bar=document.createElement('div')
    bar.className='page-flip'
    bar.setAttribute('role','group');bar.setAttribute('aria-label','Lật trang danh sách')
    bar.innerHTML='<button type="button" aria-label="Trang trước">▲</button><b></b><button type="button" aria-label="Trang sau">▼</button>'
    const turn=way=>{flip(box,way);draw(box,bar)}
    bar.firstChild.onclick=()=>turn(-1);bar.lastChild.onclick=()=>turn(1)
    let y=null,rest=0
    const on={
      scroll:()=>draw(box,bar),
      wheel:e=>{if (Date.now()-rest>220 && Math.abs(e.deltaY)>4) {rest=Date.now();turn(Math.sign(e.deltaY))}},
      touchstart:e=>{y=e.touches[0].clientY},
      touchend:e=>{const d=y-e.changedTouches[0].clientY;if (Math.abs(d)>36) turn(Math.sign(d))}
    }
    for (const k in on) box.addEventListener(k,on[k],{passive:true})
    const size=new ResizeObserver(()=>draw(box,bar));size.observe(box)
    ;(document.fullscreenElement || document.body).append(bar)
    open.set(box,{bar,end(){size.disconnect();for (const k in on) box.removeEventListener(k,on[k]);bar.remove();box.removeAttribute('data-paged')}})
  }
  return {
    // Gỡ tạm để đo kích thước thật, trả về vị trí đang xem.
    lift() {
      const at=new Map()
      for (const box of open.keys()) {at.set(box,box.scrollTop);box.removeAttribute('data-paged')}
      return at
    },
    apply(main,at) {
      const found=main ? [main,...main.querySelectorAll('*')].filter(wants) : []
      // Khung ngoài cùng tràn vì khung con thì chỉ lật khung con.
      const keep=new Set(found)
      for (const [box,{end}] of open) if (!keep.has(box)) {end();open.delete(box)}
      for (const box of found) {
        box.dataset.paged=''
        if (!open.has(box)) add(box)
        if (at?.has(box)) box.scrollTop=at.get(box)
      }
      for (const [box,{bar}] of open) {
        const home=document.fullscreenElement || document.body
        if (bar.parentNode!==home) home.append(bar)
        draw(box,bar)
      }
    },
    clear() {for (const {end} of open.values()) end();open.clear()}
  }
}
