const fs=require('node:fs')
const path=require('node:path')
const {DatabaseSync,backup}=require('node:sqlite')
const {createHash}=require('node:crypto')
async function digest(file){
  const hash=createHash('sha256')
  for await(const chunk of fs.createReadStream(file))hash.update(chunk)
  return hash.digest('hex')
}
function inspect(file,restore=false){
  const db=new DatabaseSync(file,{readOnly:!restore})
  try{
    if(restore)db.exec('CREATE TABLE IF NOT EXISTS sessions(id); DELETE FROM sessions; PRAGMA wal_checkpoint(TRUNCATE)')
    if(db.prepare('PRAGMA integrity_check').get().integrity_check!=='ok')throw Error('SQLite hỏng')
    db.prepare('SELECT name FROM users LIMIT 1').get()
  }finally{db.close()}
}
async function snapshot(source,root){
  fs.mkdirSync(root,{recursive:true,mode:0o700})
  const dir=fs.mkdtempSync(path.join(root,Date.now()+'-'))
  const file=path.join(dir,'players.sqlite')
  const db=new DatabaseSync(source,{readOnly:true})
  try{await backup(db,file)}finally{db.close()}
  return seal(file)
}
async function seal(file){
  inspect(file)
  fs.writeFileSync(file+'.sha256',await digest(file),{flag:'wx'})
  return file
}
async function verify(file){
  if(await digest(file)!==fs.readFileSync(file+'.sha256','utf8'))throw Error('Sai mã kiểm tra bản sao')
  inspect(file)
  return file
}
async function restore(file,dest){
  if(!dest||['','-wal','-shm','-journal'].some(s=>fs.existsSync(dest+s)))throw Error('Cần đường dẫn đích mới')
  await verify(file)
  const temp=fs.mkdtempSync(path.join(path.dirname(dest),'.restore-'))
  const stage=path.join(temp,'players.sqlite')
  fs.copyFileSync(file,stage,fs.constants.COPYFILE_EXCL)
  if(await digest(stage)!==fs.readFileSync(file+'.sha256','utf8'))throw Error('Lỗi sao chép')
  inspect(stage,true)
  fs.chmodSync(stage,0o600)
  fs.linkSync(stage,dest)
  fs.unlinkSync(stage)
  fs.rmdirSync(temp)
  return dest
}
module.exports={seal,snapshot,verify,restore}
if(require.main===module){
  const [cmd,file,dest]=process.argv.slice(2)
  async function run(){
    if(cmd==='backup'&&(process.env.TURSO_DATABASE_URL||process.env.VERCEL))throw Error('Chỉ hỗ trợ SQLite cục bộ')
    if(cmd==='backup')return snapshot(process.env.DB_PATH||path.resolve(__dirname,'../players.sqlite'),file||'backups')
    if(cmd==='verify'&&file)return verify(file)
    if(cmd==='restore'&&file)return restore(file,dest)
    throw Error('backup [dir] | verify file | restore file new-path')
  }
  run().then(console.log).catch(e=>{console.error(e.message);process.exitCode=1})
}
