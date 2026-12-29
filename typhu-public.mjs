/* Standalone guest game for temporary HTTPS sharing. No local accounts or production database. */
process.env.DB_PATH=':memory:'
delete process.env.TURSO_DATABASE_URL
delete process.env.TURSO_AUTH_TOKEN
delete process.env.GOOGLE_CLIENT_ID
process.env.TRUST_PROXY='1'
const {server}=await import('./serve.mjs')
const [serve]=server.listeners('request')
server.removeListener('request',serve)
server.on('request',(req,res)=>{
  const path=req.url.split('?')[0]
  if(path==='/'){
    res.writeHead(302,{Location:'/co-ty-phu'})
    return res.end()
  }
  if(path==='/co-ty-phu'||path.startsWith('/assets/')||path==='/api/me'||/^\/api\/typhu\/(create|join|start|state|play|trade|again|leave|away|hide|bot)$/.test(path)){
    return serve(req,res)
  }
  res.writeHead(404,{'Content-Type':'application/json'})
  res.end('{}')
})
server.listen(3359,'127.0.0.1')
