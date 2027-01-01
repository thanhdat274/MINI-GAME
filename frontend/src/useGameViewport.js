import {useEffect} from 'react'
import './gameViewport.css'
import './controls.css'
import './playFit.css'
import './phoneFit.css'

// Canh bàn khi vào ván hoặc xoay máy. Không theo dõi mỗi lần đổi kích thước
// vì bàn phím ảo và thanh địa chỉ cũng làm chiều cao trang thay đổi.
const targets = [
  '.bida-stage', '.ac-field', '.bw-field', '.snake-arena-shell', '.tc-view-wrap', '.caro-board', '.rv-board', '.ship-placing', '.ship-boards',
  '.ludo-layout', '.chess-frame', '.xq-frame', '.link-board', '.sk-board', '.xpScroll',
  '.star-board', '.memory section:has(#board)', '.sudoku-panel', '.rebus-stage', '.rebus-picture',
  '.guess-round', '.chain-panel .word-feed', '.mb-canvas', '.tm-stage', '.oaq-table', '.ps-dock'
].join(',')

export function useGameViewport(game) {
  useEffect(()=>{
    if (!game) return
    const root=document.getElementById('root')
    let width=innerWidth
    function onResize() {
      if (width===innerWidth) return
      width=innerWidth
      align()
    }
    let frame
    function align() {
      cancelAnimationFrame(frame)
      frame=requestAnimationFrame(()=>{
        if (!matchMedia('(max-width: 740px), (orientation: landscape) and (max-height: 540px)').matches ||
            document.querySelector('dialog[open], .game-entry')) return
        const board=root.querySelector(targets)
        if (!board) return
        const cards=board.closest('.ps-live')
        if (cards && getComputedStyle(cards).position==='fixed') return
        const rect=board.getBoundingClientRect()
        // Trên điện thoại, thanh giao dịch cố định có thể che phần dưới bàn cờ.
        const tray=board.matches('.tc-view-wrap') && root.querySelector('.tc-act')
        const covered=tray && getComputedStyle(tray).position==='sticky' && rect.bottom>tray.getBoundingClientRect().top
        const topAligned=covered || board.matches('.word-feed,.rebus-stage,.rebus-picture') || (board.matches('.star-board') && innerWidth>innerHeight)
        if (rect.height && (rect.bottom>innerHeight || rect.top<0 || topAligned)) {
          const offset=board.matches('.ps-dock') ? innerHeight-rect.height-8
            : topAligned ? 8
            : Math.max(6,(innerHeight-rect.height)/2)
          window.scrollBy({top:rect.top-offset,behavior:'instant'})
        }
      })
    }
    const observer=new MutationObserver(records=>{
      if (records.some(record=>Array.from(record.removedNodes).some(el=>el.classList?.contains('game-entry') || el.querySelector?.('.game-entry')))) align()
    })
    observer.observe(root,{childList:true})
    window.addEventListener('resize',onResize)
    return ()=>{
      observer.disconnect()
      cancelAnimationFrame(frame)
      window.removeEventListener('resize',onResize)
    }
  },[game])
}
