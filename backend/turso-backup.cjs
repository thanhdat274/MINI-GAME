const fs=require('node:fs')
const path=require('node:path')
const {execFileSync}=require('node:child_process')
const {seal}=require('./backup.cjs')

async function exportTurso(name,root='backups',execute=execFileSync){
  if(!/^[a-zA-Z0-9][a-zA-Z0-9-]{0,127}$/.test(name||''))throw Error('Cần tên cơ sở dữ liệu Turso')
  fs.mkdirSync(root,{recursive:true,mode:0o700})
  const dir=fs.mkdtempSync(path.join(root,'turso-'+Date.now()+'-'))
  const file=path.resolve(dir,'players.sqlite')
  execute('turso',['db','export',name,'--output-file',file],{timeout:300000,windowsHide:true,stdio:'ignore'})
  if(!fs.statSync(file).size)throw Error('Bản xuất rỗng')
  fs.chmodSync(file,0o600)
  await seal(file)
  return file
}
module.exports=exportTurso
if(require.main===module)exportTurso(process.argv[2],process.argv[3]).then(console.log).catch(e=>{
  console.error(e.code==='ENOENT'?'Thiếu Turso CLI hoặc tệp xuất.':'Không hoàn thành sao lưu. Kiểm tra tên, quyền Turso và tính toàn vẹn SQLite.')
  process.exitCode=1
})
