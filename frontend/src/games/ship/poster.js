// Draws the result of a finished match as a picture to keep or share.
import { cellsOf, fleets } from './rules.mjs'
import { matchStats } from './progress.mjs'
import { Fire, Ship, Splash, kindOf } from './sprites'

const ink = '#201d35'

// The sprites are plain elements without hooks, so their paths can go straight to a canvas.
function drawSprite(pen,node) {
  if (Array.isArray(node)) return node.forEach(child=>drawSprite(pen,child))
  if (!node?.props) return
  const {d,fill,opacity,children} = node.props
  pen.save()
  if (fill) pen.fillStyle = fill
  if (opacity) pen.globalAlpha *= opacity
  if (d) pen.fill(new Path2D(d))
  drawSprite(pen,children)
  pen.restore()
}

function drawBoard(pen,report,size,skin,left,top,width) {
  const unit = width/size, spot = cell => [left+cell%size*unit,top+Math.floor(cell/size)*unit]
  pen.fillStyle = '#8ed8f5'
  pen.fillRect(left,top,width,width)
  pen.strokeStyle = '#201d3530'
  pen.lineWidth = 2
  for (let n=1;n<size;n++) {
    pen.beginPath()
    pen.moveTo(left+n*unit,top);pen.lineTo(left+n*unit,top+width)
    pen.moveTo(left,top+n*unit);pen.lineTo(left+width,top+n*unit)
    pen.stroke()
  }
  report.ships.forEach((ship,index)=>{
    const [x,y] = spot(ship.at)
    pen.save()
    pen.translate(x,y)
    pen.scale(unit/16,unit/16)
    if (ship.down) pen.transform(0,1,-1,0,16,0)
    if (cellsOf(ship,fleets[size][index],size).every(cell=>report.hits.includes(cell))) pen.globalAlpha = .55
    drawSprite(pen,Ship({kind:kindOf(index,size),skin}))
    pen.restore()
  })
  for (const cell of report.shots) {
    const [x,y] = spot(cell)
    pen.save()
    pen.translate(x,y)
    pen.scale(unit/16,unit/16)
    drawSprite(pen,report.hits.includes(cell) ? Fire() : Splash())
    pen.restore()
  }
  pen.strokeStyle = ink
  pen.lineWidth = 6
  pen.strokeRect(left,top,width,width)
}

function draw(room) {
  const canvas = document.createElement('canvas'), pen = canvas.getContext('2d')
  canvas.width = 1200
  canvas.height = 1080
  const font = getComputedStyle(document.body).fontFamily
  const text = (value,x,y,size,color=ink,limit=1100) => {
    pen.font = `bold ${size}px ${font}`
    pen.fillStyle = color
    pen.fillText(value,x,y,limit)
  }
  const names = [room.names[room.seat],room.names[1-room.seat]]
  pen.textAlign = 'center'
  pen.fillStyle = room.won ? '#ffda50' : '#eee6ff'
  pen.fillRect(0,0,1200,1080)
  text('Bắn tàu'+(room.campaign ? ' · Màn '+room.campaign : ''),600,72,38,'#7444eb')
  text(room.won ? 'Chiến thắng!' : 'Thua trận',600,160,84)
  text(names.join('  –  '),600,222,38)
  if (room.rules.series>1) text('Tỉ số loạt '+room.score.join(' – '),600,272,34)
  const boards = [['Hạm đội của '+names[0],room.own,room.seat],['Hạm đội của '+names[1],room.foe,1-room.seat]]
  boards.forEach(([label,report,seat],i)=>{
    const left = 50+i*570
    text(label,left+265,326,30,ink,530)
    drawBoard(pen,report,room.rules.size,room.looks?.[seat]?.skin,left,372,530)
    // Each side is measured by the shots on the other board.
    const {accuracy,combo,shots} = matchStats(i ? room.own : room.foe)
    text(`Trúng ${accuracy}%  ·  Combo ×${combo}  ·  ${shots} ô`,left+265,960,29,ink,530)
  })
  text('Chơi Vui',600,1036,32,'#7444eb')
  return new Promise((resolve,reject)=>canvas.toBlob(blob=>blob ? resolve(blob) : reject(new Error('no image')),'image/png'))
}

// Phones open their share sheet when the page may use it, everything else saves a file.
export async function sharePoster(room) {
  const file = new File([await draw(room)],'ban-tau.png',{type:'image/png'})
  if (matchMedia('(pointer:coarse)').matches && navigator.canShare?.({files:[file]})) {
    try { return await navigator.share({files:[file]}) }
    catch (err) { if (err.name==='AbortError') return }
  }
  const link = document.createElement('a')
  link.href = URL.createObjectURL(file)
  link.download = file.name
  link.click()
  setTimeout(()=>URL.revokeObjectURL(link.href),10000)
}
