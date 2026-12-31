import {useEffect} from 'react'
import {makePages} from './pages.js'

// Ván chơi phải nằm gọn trong màn hình. Khung nào còn tràn thì thu nhỏ vừa đủ,
// không nhỏ quá mức còn bấm được. Danh sách vẫn dài hơn khung thì lật trang (pages.js).
const free='dialog,.word-feed,.xq-log,textarea,details[open],[data-scroll]'
const typing=()=>matchMedia('(pointer:coarse)').matches && document.activeElement?.matches('input,textarea')
const over=el=>el===document.documentElement ? el.scrollHeight-innerHeight : el.scrollHeight-el.clientHeight

function shrink(box,set,least) {
  let best=1,low=over(box)
  for (let z=.96;z>=least && low>1;z-=.04) {
    set(z)
    const now=over(box)
    if (now<low) {low=now;best=z}
  }
  set(best)
  return best
}

export function useFit(game) {
  useEffect(()=>{
    if (!game) return
    const root=document.getElementById('root')
    let timer,held=false,main,width=innerWidth,height=innerHeight
    const seen=new Map(),pages=makePages()
    function reset() {
      for (const el of seen.keys()) {el.removeAttribute('data-fit');el.style.removeProperty('--fit')}
      seen.clear()
      main?.style.removeProperty('zoom')
    }
    function fit() {
      timer=0
      if (held) return
      const now=[...root.querySelectorAll(':scope > main')].pop()
      if (now!==main) {reset();main=now}
      if (!main || main.matches('.game-entry,.hall')) {pages.clear();return}
      const at=pages.lift()
      if (!typing()) squeeze()
      pages.apply(main,at)
    }
    function squeeze() {
      const least=innerHeight<360 ? .64 : .72
      for (const box of [main,...main.querySelectorAll('*')]) {
        if (!box.clientHeight || box.scrollHeight-box.clientHeight<2 || box.closest(free)) continue
        if (!/auto|scroll/.test(getComputedStyle(box).overflowY)) continue
        const mark=box.clientHeight+':'+box.scrollHeight
        if (seen.get(box)===mark) continue
        box.dataset.fit=''
        shrink(box,z=>box.style.setProperty('--fit',z),least)
        seen.set(box,box.clientHeight+':'+box.scrollHeight)
      }
      const page=document.documentElement
      if (over(page)>1 && over(page)<innerHeight*.45) {
        const mark='page'+page.scrollHeight
        if (seen.get(page)!==mark) {
          shrink(page,z=>{main.style.zoom=z},least)
          seen.set(page,'page'+page.scrollHeight)
        }
      }
    }
    const later=()=>{timer||=setTimeout(fit,120)}
    // Đang chạm hoặc vừa nhấc tay thì chưa co, kẻo nút chạy khỏi ngón tay.
    const press=()=>{held=true}
    const lift=()=>{held=false;clearTimeout(timer);timer=setTimeout(fit,350)}
    addEventListener('pointerdown',press,true)
    addEventListener('pointerup',lift,true)
    addEventListener('pointercancel',lift,true)
    const watch=new MutationObserver(later)
    watch.observe(root,{childList:true,subtree:true})
    function resize() {
      // Bàn phím ảo chỉ đổi chiều cao, không phải lúc để co lại.
      if (typing()) return
      if (width===innerWidth && Math.abs(height-innerHeight)<90) return
      width=innerWidth;height=innerHeight
      reset();clearTimeout(timer);timer=setTimeout(fit,20)
    }
    addEventListener('resize',resize)
    later()
    return ()=>{
      clearTimeout(timer);watch.disconnect();removeEventListener('resize',resize);reset();pages.clear()
      removeEventListener('pointerdown',press,true);removeEventListener('pointerup',lift,true);removeEventListener('pointercancel',lift,true)
    }
  },[game])
}
