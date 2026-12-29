const {execFileSync}=require('node:child_process')
const {resolve}=require('node:path')
const {restore}=require('./backup.cjs')
async function recover(file,name,execute=execFileSync,root='backups'){
  if(!/^restore-[a-z0-9][a-z0-9-]{0,40}$/.test(name||''))throw Error('Cần tên mới bắt đầu bằng restore-')
  const stage=resolve(root,name+'.sqlite')
  require('node:fs').mkdirSync(root,{recursive:true,mode:0o700})
  await restore(file,stage)
  execute('turso',['db','create',name,'--from-file',stage],{timeout:300000,windowsHide:true,stdio:'ignore'})
  return name
}
module.exports=recover
if(require.main===module)recover(process.argv[2],process.argv[3]).then(console.log).catch(()=>{
  console.error('Chưa xác minh khôi phục. Kiểm tra bản sao, tên mới restore-*, tổ chức và CLI trước khi thử lại.')
  process.exitCode=1
})
