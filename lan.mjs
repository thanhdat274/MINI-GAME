import { isPage } from './pages.mjs'
import {createServer} from 'node:http'
import {networkInterfaces} from 'node:os'
import {readFileSync, readdirSync} from 'node:fs'
import {extname} from 'node:path'
import backend from './backend/server.js'

const root = new URL('./frontend/dist/',import.meta.url)
const types = {'.html':'text/html; charset=utf-8','.js':'text/javascript','.css':'text/css','.png':'image/png','.webmanifest':'application/manifest+json','.mp3':'audio/mpeg','.wav':'audio/wav'}
const assets = new Map([['/','index.html'],...['manifest.webmanifest','icon-192.png','icon-512.png'].map(name=>['/'+name,name])])
for (const name of readdirSync(new URL('assets/',root))) {
  if (types[extname(name)] || /^dictionary-[\w-]+\.txt$/.test(name)) assets.set('/assets/'+name,'assets/'+name)
}
let port = Number(process.env.LAN_PORT || 3320)
const host = process.env.LAN_HOST || '0.0.0.0'
const server = createServer((req,res)=>{
  if (req.url.startsWith('/api/')) {
    req.url = req.url.slice(4)
    return backend.emit('request',req,res)
  }
  const file = assets.get(isPage(req.url.split('?')[0]) ? '/' : req.url)
  if (!file) return res.writeHead(404).end()
  res.writeHead(200,{'Content-Type':types[extname(file)] || 'text/plain; charset=utf-8'})
  res.end(readFileSync(new URL(file,root)))
})
server.on('error',error=>{
  if (error.code !== 'EADDRINUSE' || process.env.LAN_PORT || port >= 3330) throw error
  server.listen(++port,host)
})
server.on('listening',()=>{
  console.log('Chơi Vui · Chỉ chia sẻ trên mạng nội bộ tin cậy')
  for (const ip of Object.values(networkInterfaces()).flat()) {
    if (ip.family === 'IPv4' && !ip.internal) {
      const base = 'http://'+ip.address+':'+port+'/'
      console.log('Nối từ:',base+'noi-tu')
      console.log('Cờ caro:',base+'co-caro')
      console.log('Bắn tàu:',base+'ban-tau')
      console.log('Cờ cá ngựa:',base+'ca-ngua-2d')
      console.log('Cờ vua:',base+'co-vua-2d')
    }
  }
})
server.listen(port,host)

