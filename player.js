const pick = list => list[Math.floor(Math.random()*list.length)]
function read(key){try{return localStorage.getItem(key)}catch{return null}}
function save(key,value){try{localStorage.setItem(key,value)}catch{}}
const guestName=read('cvGuest') || pick(['Gấu','Mèo','Thỏ','Cáo'])+' '+pick(['Mây','Kem','Bông','Mít'])+' '+Math.floor(100+Math.random()*900)
save('cvGuest',guestName)
let member, registering=false, size=6, timer
function identity(name){
  member=name
  $('profile').textContent=name || guestName+' · Đăng nhập'
  $('title').textContent=name || 'Tài khoản'
  $('logout').hidden=!name
  $('visitor').hidden=!!name
  $('guest').textContent='Chơi với tên '+guestName
  start(size)
}
function mode(register){
  registering=register
  $('login').classList.toggle('active',!register)
  $('register').classList.toggle('active',register)
  $('password').autocomplete=register?'new-password':'current-password'
  $('submit').textContent=register?'Đăng ký':'Đăng nhập'
  $('error').textContent=''
  $('password').value=''
}
$('profile').onclick=()=>{mode(false);$('account').showModal()}
$('login').onclick=()=>mode(false)
$('register').onclick=()=>mode(true)
$('guest').onclick=$('close').onclick=()=>$('account').close()
$('account').onclose=()=>$('form').reset()
async function request(action){
  $('submit').disabled=true
  try{
    const response=await fetch('/'+action,{method:'POST',headers:{'Content-Type':'application/json'},
      body:JSON.stringify({name:$('nickname').value.trim(),password:$('password').value})})
    const result=await response.json()
    if(!response.ok){$('error').textContent=result.error;return}
    identity(result.name)
    $('account').close()
  }catch{ $('error').textContent='Không kết nối được máy chủ. Hãy mở trang qua Node.js.' }
  finally{$('submit').disabled=false}
}
$('form').onsubmit=e=>{e.preventDefault();request(registering?'register':'login')}
$('logout').onclick=()=>request('logout')

function start(count){
  clearTimeout(timer)
  size=count
  const key=JSON.stringify(['memory',member?'user':'guest',member||guestName,size])
  let best=Number(read(key)), first=null, locked=false, turns=0, pairs=0
  const pictures=Array.from('🐳🍓🐼🍉🦊🥝🐥🍒').slice(0,size)
  const deck=pictures.concat(pictures)
  for(let i=deck.length-1;i>0;i--){
    const j=Math.floor(Math.random()*(i+1))
    ;[deck[i],deck[j]]=[deck[j],deck[i]]
  }
  Array.from($('levels').children).forEach((button,i)=>{
    button.classList.toggle('active',size===4+i*2)
    button.setAttribute('aria-pressed',size===4+i*2)
    button.onclick=()=>start(4+i*2)
  })
  function score(){
    if(pairs===size && (!best || turns<best)){best=turns;save(key,best)}
    $('best').textContent='Kỷ lục trên máy này · '+(best?best+' lượt':'Chưa có')
    $('score').textContent=(pairs===size?'🎉 Hoàn thành! ': '')+(member||guestName)+' · '+pairs+'/'+size+' cặp · '+turns+' lượt'
  }
  score()
  $('board').replaceChildren(...deck.map((picture,i)=>{
    const card=document.createElement('button')
    function hide(){
      card.disabled=false
      card.textContent='?'
      card.setAttribute('aria-label','Thẻ '+(i+1))
    }
    hide()
    card.onclick=()=>{
      if(locked || card.disabled)return
      card.disabled=true
      card.textContent=picture
      card.removeAttribute('aria-label')
      if(!first){first={card,hide};return}
      turns++
      const previous=first
      first=null
      if(previous.card.textContent===picture){
        pairs++
        previous.card.className=card.className='pair'
      }else{
        locked=true
        timer=setTimeout(()=>{previous.hide();hide();locked=false},800)
      }
      score()
    }
    return card
  }))
}
$('restart').onclick=()=>start(size)
identity()
if(location.protocol!=='file:')fetch('/me').then(r=>r.json()).then(data=>{if(data.name)identity(data.name)}).catch(()=>{})
