export const roles={
 wolf:['🐺 Ma sói','Thống nhất con mồi với bầy rồi chọn một người ngoài bầy.'],
 seer:['🔮 Tiên tri','Soi một người mỗi đêm để biết họ có phải sói không.'],
 guard:['🛡️ Bảo vệ','Bảo vệ một người, kể cả mình. Không chọn cùng người hai đêm liền.'],
 hunter:['🏹 Thợ săn','Khi bị loại, bạn có thể bắn thêm một người trước khi rời làng.'],
 witch:['🧙‍♀️ Phù thủy','Một bình cứu nạn nhân của sói và một bình độc cho cả ván. Mỗi đêm dùng tối đa một bình.'],
 cupid:['💘 Cupid','Đêm đầu ghép hai người. Một người mất, người kia chết theo. Khác phe phải cùng sống đến cuối.'],
 girl:['👧 Cô bé','Nhìn trộm một người để biết có phải sói. Nếu đúng, bầy sói cũng nhận ra bạn.'],
 elder:['👴 Già làng','Sống sót lần đầu bị sói cắn. Nếu bị chính dân làng giết, mọi vai phe làng mất phép.'],
 fool:['🃏 Kẻ chán đời','Thắng riêng khi bị làng treo cổ.'],
 alpha:['🐺 Sói đầu đàn','Một lần mỗi ván có thể biến con mồi của bầy thành sói thay vì cắn.'],
 bear:['🐻 Người huấn luyện gấu','Mỗi sáng, cả làng nghe gấu gầm nếu có sói ở một trong hai ghế sống bên cạnh.'],
 fox:['🦊 Cáo','Kiểm tra người được chọn cùng hai hàng xóm còn sống. Mất phép nếu không tìm thấy sói.'],
 knight:['🛡️ Hiệp sĩ','Nếu chết do sói cắn, kéo theo con sói gần nhất theo chiều kim đồng hồ.'],
 white:['🐺 Sói trắng','Săn cùng bầy, đêm chẵn có thể giết thêm một sói. Thắng khi sống một mình.'],
 villager:['🧑‍🌾 Dân làng','Lắng nghe, tìm điểm mâu thuẫn và bỏ phiếu tìm sói.']
}
// Vai chỉ có ở chế độ Một đêm
export const once={
 robber:['🥷 Kẻ trộm','Đổi bài với một người rồi xem lá mới. Từ đó bạn theo phe của lá mới.'],
 trouble:['🌀 Kẻ gây rối','Đổi bài của hai người khác mà không xem.']
}
export const short=g=>g.o.mode==='once'
export const least=o=>o.mode==='once'?3:5
export const modes={once:'Một đêm',classic:'Cổ điển',extended:'Mở rộng',custom:'Tùy chỉnh',fast:'Chơi nhanh',manual:'Quản trò thủ công'}
export const labels={lobby:'Phòng chờ',deal:'Nhận vai',elect:'Bầu trưởng làng',night:'Đêm',potion:'Cuối đêm',report:'Tin riêng lúc bình minh',talk:'Thảo luận',vote:'Bỏ phiếu kín',runoff:'Bỏ phiếu vòng hai',defend:'Biện hộ',jury:'Phán quyết',hunter:'Phát súng cuối',inherit:'Chuyển chức',end:'Lật bài'}
const face=c=>(roles[c]||once[c])[0]
const wolf=c=>['wolf','alpha','white'].includes(c)
function check(ok,msg='Lượt đã thay đổi hoặc lựa chọn không hợp lệ.'){if(!ok)throw Error(msg)}
export function options(mode='classic'){
 const full=['extended','manual','custom'].includes(mode)
 return {mode,mayor:full,defense:full,runoff:full,reveal:false,majority:true,curse:true,counts:{wolf:1,seer:1}}
}
function config(input={}){
 const mode=input.mode??'classic'
 check(Object.hasOwn(modes,mode))
 const o=options(mode)
 for(const k of ['mayor','defense','runoff','reveal','majority','curse'])if(typeof input[k]==='boolean')o[k]=input[k]
 if(mode==='once')o.mayor=o.defense=o.runoff=o.reveal=o.curse=false
 if(mode==='custom'&&input.counts){
  o.counts={}
  for(const k of Object.keys(roles)){
   const n=input.counts[k]??0
   check(Number.isInteger(n)&&n>=0&&n<=(['wolf','villager'].includes(k)?50:1))
   if(n)o.counts[k]=n
  }
 }
 return o
}
export function deck(n,o=options()){
 if(o.mode==='once'){
  check(n<=10,'Một đêm dành cho 3–10 người.')
  const cards=['wolf','wolf','seer','robber','trouble']
  if(n>=5)cards.push('hunter')
  if(n>=6)cards.push('fool')
  if(n>=8)cards.push('wolf')
  return cards.concat(Array(n+3-cards.length).fill('villager'))
 }
 if(o.mode==='custom'){
  const cards=Object.keys(roles).flatMap(k=>Array(o.counts[k]||0).fill(k))
  const w=cards.filter(wolf).length
  check(w&&w*2<n,'Cần ít nhất một sói và ít hơn nửa làng.')
  check(cards.length<=n,'Số vai vượt số người. Hãy giảm vai hoặc thêm người.')
  return cards.concat(Array(n-cards.length).fill('villager'))
 }
 const w=n<8?1:n<12?2:n<18?3:Math.floor(n/6)+1
 const cards=[...Array(w).fill('wolf'),'seer']
 if(n>=6)cards.push('guard')
 if(n>=8)cards.push('hunter')
 if(['extended','manual'].includes(o.mode)){
  if(w>=2)cards[0]='alpha'
  if(w>=3)cards[1]='white'
  for(const [i,c] of ['witch','cupid','elder','fool','girl','bear','fox','knight'].entries())
   if(n>=5+i*2)cards.push(c)
 }
 return cards.concat(Array(n-cards.length).fill('villager'))
}
export function lobby(names,talk=90,local=false,input,bots=[]){
 check([60,90,120,180].includes(talk))
 const o=config(input)
 const g={names:[],phase:'lobby',step:0,day:0,talk:o.mode==='fast'?30:talk,local,o,bots,out:[],log:[],messages:[],choices:{}}
 names.forEach(n=>join(g,n))
 return g
}
export function join(g,name){
 const n=typeof name==='string'?name.trim().replace(/\s+/g,' '):''
 check(g.phase==='lobby'&&g.names.length<50+Number(g.o.mode==='manual'),'Phòng đã đầy hoặc đã bắt đầu.')
 check(n&&n.length<=24&&!g.names.some(v=>v.toLowerCase()===n.toLowerCase()),'Vui lòng chọn tên khác, tối đa 24 ký tự.')
 g.names.push(n)
}
const manual=g=>g.o.mode==='manual'
export const alive=g=>g.names.map((_,i)=>i).filter(i=>!(manual(g)&&!i)&&!g.out.includes(i))
const pack=g=>alive(g).filter(i=>wolf(g.cards[i]))
const seat=(g,c)=>alive(g).find(i=>g.cards[i]===c)
function around(g,i){
 const a=alive(g),j=a.indexOf(i)
 return [...new Set([a.at(j-1),a[(j+1)%a.length]])]
}
function phase(g,p,t,now){
 g.phase=p;g.step++;g.messages=[];g.choices={}
 g.until=t&&!manual(g)&&(!g.local||['talk','defend'].includes(p))?now+1000*(g.o.mode==='fast'?Math.min(t,20+(p==='talk'?10:0)):t):0
}
function night(g,now){g.day++;phase(g,'night',60,now)}
function note(g,i,text){g.notes[i].push('Đêm '+g.day+' · '+text)}
function team(c){return ['white','fool'].includes(c)?c:wolf(c)?'wolf':'village'}
export const won=(g,i)=>g.win==='Cặp tình nhân'?g.lovers.includes(i):team(g.cards[i])==={'Dân làng':'village','Ma sói':'wolf','Sói trắng':'white','Kẻ chán đời':'fool'}[g.win]
function finish(g,win,now){g.win=win;phase(g,'end',0,now)}
function kill(g,i){
 if(!alive(g).includes(i))return
 g.out.push(i)
 if(g.cards[i]==='hunter'&&!g.cursed)g.queue.push(['hunter',i])
 if(g.mayor===i){g.mayor=-1;g.queue.push(['inherit',i])}
 if(g.lovers.includes(i)){
  const other=g.lovers.find(j=>j!==i)
  if(!g.out.includes(other)){
   g.log.push(g.names[other]+' chết theo người yêu.')
   kill(g,other)
  }
 }
}
// Già làng chết vì phiếu, thuốc độc hoặc phát súng của làng thì phe làng mất phép.
function blame(g,i){
 if(g.o.curse&&g.cards[i]==='elder'&&!g.cursed){
  g.cursed=true;g.log.push('Già làng chết oan. Các vai phe làng mất phép.')
 }
}
function after(g,next,now){
 const a=alive(g),w=pack(g),white=seat(g,'white')!==undefined
 if(g.queue.length&&a.length){
  const [p,i]=g.queue.shift()
  g.shooter=i;g.next=next;phase(g,p,30,now);return
 }
 const couple=g.lovers.length===2&&g.lovers.every(i=>a.includes(i))&&team(g.cards[g.lovers[0]])!==team(g.cards[g.lovers[1]])
 if(!a.length)return finish(g,'Không ai',now)
 if(couple&&a.length===2)return finish(g,'Cặp tình nhân',now)
 if(white&&a.length===1)return finish(g,'Sói trắng',now)
 if(!couple&&!w.length)return finish(g,'Dân làng',now)
 if(!white&&!couple&&w.length*2>=a.length)return finish(g,'Ma sói',now)
 if(next==='night')return night(g,now)
 const bear=seat(g,'bear')
 if(bear!==undefined&&!g.cursed){
  const text=around(g,bear).some(j=>w.includes(j))?'Gấu gầm! Có sói cạnh người huấn luyện.':'Gấu im lặng.'
  g.log.push('Sáng '+g.day+' · '+text)
  note(g,bear,text)
 }
 if(g.local&&g.cards.some(c=>['alpha','girl','cupid'].includes(c)))phase(g,'report',0,now)
 else phase(g,'talk',g.talk,now)
}
function tally(g,voters,weighted=false){
 const scores=g.names.map(()=>0)
 for(const i of voters){
  const j=g.choices[i]
  if(j>=0)scores[j]+=weighted&&i===g.mayor?2:1
 }
 const max=Math.max(...scores)
 const tied=alive(g).filter(j=>max&&scores[j]===max)
 return {target:tied.length===1?tied[0]:-1,tied,scores}
}
const enough=(g,n,list)=>!g.o.majority||n*2>list.length+Number(list.includes(g.mayor))
function dawn(g,now){
 const {victim,extra,convert}=g.attack
 const witch=seat(g,'witch'),choice=g.choices[witch]??-1
 if(choice===-2)g.saved=true
 if(choice>=0)g.poisoned=true
 const victims=new Set()
 if(victim>=0&&choice!==-2){
  const c=g.cards[victim]
  if(convert){
   g.cards[victim]='wolf'
   note(g,victim,'Bạn đã trở thành Ma sói.')
  }else if(c==='elder'&&!g.wounded)g.wounded=true
  else{
   victims.add(victim)
   if(c==='knight'&&!g.cursed){
    const w=pack(g)
    victims.add(w.find(i=>i>victim)??w[0])
   }
  }
 }
 if(choice>=0)victims.add(choice)
 if(extra>=0)victims.add(extra)
 const before=g.out.length
 if(choice>=0)blame(g,choice)
 for(const i of victims)kill(g,i)
 const list=g.out.slice(before).map(i=>g.names[i])
 g.log.push('Sáng '+g.day+' · '+(list.length?list.join(', ')+' bị loại.':'Không ai bị loại.'))
 after(g,'talk',now)
}
function hunt(g,now){
 const w=pack(g),{target}=tally(g,w)
 g.guarded=g.choices[seat(g,'guard')]??-1
 g.attack={victim:target===g.guarded?-1:target,extra:g.extra,convert:g.convert}
 if(g.convert)g.usedAlpha=true
 g.extra=-1;g.convert=false
 if(seat(g,'witch')!==undefined&&!g.cursed&&(!g.saved||!g.poisoned))return phase(g,'potion',30,now)
 g.choices={}
 dawn(g,now)
}
function sentence(g,i,now){
 g.log.push(i<0?'Không ai bị loại.':g.names[i]+' bị treo cổ.')
 if(i>=0){
  blame(g,i);kill(g,i)
  if(g.cards[i]==='fool')return finish(g,'Kẻ chán đời',now)
 }
 after(g,'night',now)
}
// Một đêm: Kẻ trộm đổi trước, Kẻ gây rối đổi sau. Lá mới giữ kín tới lúc lật bài.
function swap(g,now){
 const cards=g.cards.slice(),flip=(a,b)=>{[cards[a],cards[b]]=[cards[b],cards[a]]}
 const thief=seat(g,'robber'),prey=g.choices[thief]
 if(prey>=0)flip(thief,prey)
 if(g.pair)flip(...g.pair)
 g.final=cards
 g.log.push('Trời sáng. Có thể vài lá bài đã đổi chủ.')
 phase(g,'talk',g.talk,now)
}
function reveal(g,now){
 const {scores}=tally(g,alive(g)),max=Math.max(...scores),picks=g.choices
 g.log.push(scores.map((n,i)=>n?g.names[i]+' ('+n+')':'').filter(Boolean).join(', ')||'Không có phiếu')
 const dead=new Set(max>1?scores.flatMap((n,i)=>n===max?[i]:[]):[])
 for(const i of dead)if(g.final[i]==='hunter'&&picks[i]>=0)dead.add(picks[i])
 g.dealt=g.cards;g.cards=g.final;g.out=[...dead]
 const has=c=>g.out.some(i=>c(g.cards[i]))
 g.log.push(g.out.length?g.out.map(i=>g.names[i]).join(', ')+' bị loại.':'Không ai bị loại.')
 g.log.push('Ba lá giữa · '+g.centre.map(face).join(', '))
 finish(g,has(c=>c==='fool')?'Kẻ chán đời':has(wolf)?'Dân làng':g.cards.some(wolf)?'Ma sói':g.out.length?'Không ai':'Dân làng',now)
}
function resolve(g,now){
 if(short(g)&&g.phase==='night')return swap(g,now)
 if(short(g)&&g.phase==='vote')return reveal(g,now)
 const a=alive(g)
 switch(g.phase){
 case 'deal':return g.o.mayor?phase(g,'elect',40,now):night(g,now)
 case 'night':return hunt(g,now)
 case 'potion':return dawn(g,now)
 case 'report':return phase(g,'talk',g.talk,now)
 case 'talk':return phase(g,'vote',45,now)
 case 'defend':return phase(g,'jury',30,now)
 case 'jury':{
  let yes=0,no=0
  for(const j of a){
   const weight=j===g.mayor?2:1
   if(g.choices[j]===g.accused)yes+=weight
   if(g.choices[j]===-3)no+=weight
  }
  g.log.push('Treo cổ '+yes+' · Tha '+no)
  return sentence(g,yes>no&&enough(g,yes,a.filter(j=>j!==g.accused))?g.accused:-1,now)
 }
 case 'hunter':case 'inherit':{
  const j=g.choices[g.shooter]??-1
  if(g.phase==='hunter'){
   g.log.push('Thợ săn '+(j<0?'bỏ qua.':'bắn '+g.names[j]+'.'))
   if(j>=0)blame(g,j)
   kill(g,j)
  }else{
   g.mayor=j;g.log.push(j<0?'Khuyết trưởng làng.':'Trưởng làng mới · '+g.names[j])
  }
  return after(g,g.next,now)
 }
 case 'elect':case 'vote':case 'runoff':{
  const {target,tied,scores}=tally(g,a,true)
  if(g.phase==='elect'){
   g.mayor=target
   g.log.push(target<0?'Chưa bầu được trưởng làng.':'Trưởng làng · '+g.names[target])
   return night(g,now)
  }
  g.log.push('Ngày '+g.day+' · '+(scores.map((n,i)=>n?g.names[i]+' ('+n+')':'').filter(Boolean).join(', ')||'Không có phiếu'))
  if(g.phase==='vote'&&tied.length>1&&g.o.runoff){
   g.tied=tied;return phase(g,'runoff',30,now)
  }
  if(target>=0&&g.o.defense){
   g.accused=target;return phase(g,'defend',30,now)
  }
  if(target>=0&&!enough(g,scores[target],a)){
   g.log.push('Chưa quá nửa làng đồng ý.');return sentence(g,-1,now)
  }
  return sentence(g,target,now)
 }
 }
}
export function tick(g,now=Date.now(),random=dice){
 if(!g.until||now<g.until)return false
 const step=g.step
 think(g,now,random,true)
 if(g.step===step)resolve(g,now)
 think(g,now,random)
 return true
}
export function voters(g){
 if(['hunter','inherit'].includes(g.phase))return [g.shooter]
 if(['talk','defend','end','lobby'].includes(g.phase))return []
 if(g.phase==='potion'&&!g.local)return [seat(g,'witch')]
 return alive(g).filter(i=>g.phase!=='jury'||i!==g.accused)
}
function targets(g,i){
 if(!voters(g).includes(i))return []
 const a=alive(g)
 switch(g.phase){
 case 'hunter':case 'inherit':case 'elect':return a
 case 'vote':return a.filter(j=>j!==i)
 case 'runoff':return g.tied.filter(j=>j!==i)
 case 'jury':return [g.accused,-3]
 case 'potion':return g.cards[i]==='witch'?[...(!g.saved&&g.attack.victim>=0?[-2]:[]),...(!g.poisoned?a:[])]:[]
 case 'night':
  if(short(g)){
   const others=a.filter(j=>j!==i),c=g.cards[i]
   return c==='wolf'?pack(g).length===1?[-4]:[]:c==='seer'?[...others,-4]:['robber','trouble'].includes(c)?others:[]
  }
  if(wolf(g.cards[i]))return a.filter(j=>!wolf(g.cards[j]))
  if(g.cursed)return []
  switch(g.cards[i]){
   case 'girl':case 'seer':case 'fox':return g.cards[i]==='fox'&&g.lostFox?[]:a.filter(j=>j!==i)
   case 'guard':return a.filter(j=>j!==g.guarded)
   case 'cupid':return g.day===1?a:[]
  }
 }
 return []
}
export function channel(g,i){
 if(['end','lobby'].includes(g.phase))return ''
 if(g.out.includes(i))return 'dead'
 if(['talk','defend'].includes(g.phase))return 'public'
 if(g.phase==='night'&&wolf(g.cards[i]))return 'wolves'
 return ''
}
export function canSpeak(g,i){
 return channel(g,i)==='public'&&(g.phase!=='defend'||g.accused===i)
}
// Máy chơi cùng. Tên nằm trong g.bots. Mỗi máy chỉ dùng điều mà vai của nó được biết:
// g.facts là kết quả soi riêng [ai soi, soi ai, có phải sói], g.claims là lời nói công khai [ai nói, nói về ai, sức nặng].
const dice=n=>Math.floor(Math.random()*n)
export const isBot=(g,i)=>!!g.bots?.includes(g.names[i])
export function addBot(g){
 let n=1
 while(g.names.includes('🤖 Máy '+n))n++
 join(g,'🤖 Máy '+n);g.bots=[...g.bots||[],'🤖 Máy '+n]
}
// Trả về ghế vừa bỏ, -1 nếu không có máy nào.
export function dropBot(g){
 const i=g.names.indexOf(g.bots?.at(-1))
 if(i>=0){g.names.splice(i,1);g.bots=g.bots.slice(0,-1)}
 return i
}
function doubt(g,i,j,random){
 if(g.lovers.includes(i)&&g.lovers.includes(j))return -9
 const c=g.cards[i],mine=wolf(c)
 if(mine&&wolf(g.cards[j]))return -6
 let n=random(3)
 for(const [who,target,bad] of g.facts)if(who===i&&target===j)n+=bad?9:-7
 for(const [who,target,weight] of g.claims){
  if(target===j&&who!==i)n+=weight
  if(who!==j||mine)continue
  if(target===i)n+=weight>2?5:2
  if(c==='seer'&&weight>2)n+=6
 }
 return n
}
const best=(g,i,list,random,sign=1)=>list.map(j=>[sign*doubt(g,i,j,random),j]).sort((a,b)=>b[0]-a[0])[0]?.[1]??-1
function decide(g,i,random){
 const valid=targets(g,i),c=g.cards[i],any=list=>list.length?list[random(list.length)]:-1
 const list=valid.filter(j=>j>=0&&!(j!==i&&g.lovers.includes(i)&&g.lovers.includes(j)))
 const seers=list.filter(j=>g.claims.some(([who,,weight])=>who===j&&weight>2))
 const pair=()=>{const target=any(list);return {target,second:any(list.filter(j=>j!==target))}}
 switch(g.phase){
 case 'jury':return doubt(g,i,g.accused,random)>=2?g.accused:-3
 case 'elect':return any(list)
 case 'inherit':return best(g,i,list,random,-1)
 case 'hunter':case 'vote':case 'runoff':return best(g,i,list,random)
 case 'potion':{
  if(valid.includes(-2)&&(g.attack.victim===i||random(10)<7))return -2
  const j=best(g,i,list.filter(j=>j!==i),random)
  return j>=0&&doubt(g,i,j,random)>=5?j:-1
 }
 case 'night':
  if(short(g)){
   if(c==='wolf')return valid.length?-4:-1
   if(c==='seer')return random(3)?any(list):-4
   return c==='trouble'?pair():any(list)
  }
  if(wolf(c)){
   const mates=pack(g).filter(j=>j!==i),agreed=mates.map(j=>g.choices[j]).find(j=>list.includes(j))
   const target=agreed??any(seers.length?seers:list)
   return {target,convert:c==='alpha'&&!g.usedAlpha&&target>=0&&!random(2),extra:c==='white'&&g.day%2===0&&!random(2)?any(mates):-1}
  }
  if(c==='guard')return any(seers.length?seers:list)
  if(c==='cupid')return list.length?pair():-1
  if(c==='girl'&&random(2))return -1
  return any(list.filter(j=>!g.facts.some(([who,target])=>who===i&&target===j)))
 }
 return -1
}
function say(g,i,text,claim){
 g.messages.push([i,text,g.step])
 if(claim&&!g.claims.some(([who,target,weight])=>who===i&&target===claim[0]&&weight===claim[1]))g.claims.push([i,...claim])
}
function speak(g,random){
 if(g.spoke===g.step)return
 g.spoke=g.step
 if(g.phase==='defend'){
  if(isBot(g,g.accused))say(g,g.accused,'Mình là dân làng, đừng treo nhầm!')
  return
 }
 // Lời nghi chung chung chỉ có giá trị trong ngày, lời nhận là Tiên tri thì cả làng nhớ.
 g.claims=g.claims.filter(claim=>claim[2]>2)
 const a=alive(g)
 for(const i of a){
  if(!isBot(g,i))continue
  const others=a.filter(j=>j!==i),found=g.facts.find(([who,j,bad])=>who===i&&bad&&others.includes(j))?.[1]
  const prey=others.filter(j=>!wolf(g.cards[j]))
  const lie=wolf(g.cards[i])&&prey.length&&!random(6)?prey[random(prey.length)]:undefined
  if(found!==undefined||lie!==undefined)say(g,i,'Mình đã soi, '+g.names[found??lie]+' là sói!',[found??lie,4])
  else if(random(3)){
   const j=best(g,i,others,random)
   if(j>=0)say(g,i,'Mình nghi '+g.names[j]+'.',[j,1])
  }
 }
}
// Cho mọi máy đến lượt hành động. Sói máy đợi sói người chọn trước để cùng một con mồi, trừ khi hết giờ (force).
export function think(g,now=Date.now(),random=dice,force=false){
 if(!g.bots?.length)return
 for(let turn=0;turn<600;turn++){
  if(['lobby','end'].includes(g.phase))return
  if(['talk','defend'].includes(g.phase))return speak(g,random)
  const waiting=voters(g).filter(i=>!(i in g.choices))
  const led=!force&&g.phase==='night'&&waiting.some(i=>!isBot(g,i)&&wolf(g.cards[i]))
  const i=waiting.find(i=>isBot(g,i)&&!(led&&wolf(g.cards[i])))
  if(i===undefined)return
  apply(g,i,'pick',decide(g,i,random),now,random)
 }
}
export function act(g,i,op,value,now=Date.now(),random=dice){
 apply(g,i,op,value,now,random)
 think(g,now,random)
}
const canAccuse=(g,i)=>g.phase==='talk'&&!!g.bots?.length&&!isBot(g,i)&&alive(g).includes(i)&&!g.claims.some(claim=>claim[0]===i&&claim[3]===g.step)
function apply(g,i,op,value,now,random){
 check(Number.isInteger(i)&&g.names[i]!==undefined)
 if(op==='configure'){
  check(i===0&&g.phase==='lobby')
  const next=lobby(g.names,value?.talk,g.local,value?.o,g.bots)
  g.o=next.o;g.talk=next.talk;g.step++
  return
 }
 if(op==='start'){
  check(i===0&&['lobby','end'].includes(g.phase))
  const n=g.names.length-Number(manual(g))
  check(n>=least(g.o),'Cần ít nhất '+least(g.o)+' người chơi.')
  check(!manual(g)||!g.bots?.length,'Quản trò thủ công không có máy chơi cùng.')
  const cards=deck(n,g.o)
  for(let j=cards.length-1;j>0;j--){
   const k=random(j+1)
   ;[cards[j],cards[k]]=[cards[k],cards[j]]
  }
  if(manual(g))cards.unshift('mod')
  g.centre=short(g)?cards.splice(n):[];g.pair=null;g.final=null
  Object.assign(g,{cards,day:0,guarded:-1,out:[],log:[],notes:cards.map(()=>[]),win:null,dead:[],facts:[],claims:[],spoke:-1,queue:[],mayor:-1,lovers:[],extra:-1,convert:false,usedAlpha:false,wounded:false,lostFox:false,saved:false,poisoned:false,cursed:false})
  phase(g,'deal',45,now);return
 }
 if(op==='next'&&i===0&&(['talk','defend'].includes(g.phase)||manual(g)&&!['lobby','end'].includes(g.phase)))return resolve(g,now)
 if(op==='accuse'){
  const j=value?.target
  check(canAccuse(g,i)&&j!==i&&alive(g).includes(j))
  g.messages.push([i,(value.seer===true?'Mình là Tiên tri, ':'Mình nghi ')+g.names[j]+(value.seer===true?' là sói!':'.'),g.step])
  g.claims.push([i,j,value.seer===true?4:2,g.step]);return
 }
 if(op==='chat'){
  const ch=channel(g,i)
  check(ch&&(ch!=='public'||canSpeak(g,i)))
  const text=typeof value==='string'?value.trim():''
  const list=ch==='dead'?g.dead:g.messages
  check(text&&text.length<=180&&list.filter(m=>m[0]===i&&m[2]===g.step).length<20,'Tối đa 20 tin mỗi lượt, mỗi tin 180 ký tự.')
  list.push([i,text,g.step]);if(list.length>150)list.shift()
  return
 }
 const eligible=voters(g)
 check(op==='pick'&&eligible.includes(i)&&!(i in g.choices),'Bạn đã chọn hoặc không có lượt.')
 const c=g.cards[i],j=value?.target??value
 const valid=targets(g,i)
 check(j===-1||valid.includes(j))
 if(g.phase==='night'&&short(g)){
  if(j===-4){
   const from=random(3)
   note(g,i,'Lá giữa · '+[...g.centre,...g.centre].slice(from,from+(c==='seer'?2:1)).map(face).join(', '))
  }else if(j>=0){
   if(c==='seer'){note(g,i,g.names[j]+' là '+face(g.cards[j]));g.facts.push([i,j,wolf(g.cards[j])])}
   if(c==='robber')note(g,i,'Bạn lấy bài của '+g.names[j]+' và thành '+face(g.cards[j]))
   if(c==='trouble'){
    check(j!==value.second&&valid.includes(value.second))
    g.pair=[j,value.second]
    note(g,i,'Đã đổi bài của '+g.names[j]+' và '+g.names[value.second])
   }
  }
 }else if(g.phase==='night'){
  if(c==='alpha'&&value?.convert){
   check(!g.usedAlpha&&j>=0);g.convert=true
  }
  if(c==='white'&&value?.extra>=0){
   check(g.day%2===0&&value.extra!==i&&pack(g).includes(value.extra));g.extra=value.extra
  }
  if(j>=0){
   if(c==='cupid'){
    check(j!==value.second&&valid.includes(value.second))
    g.lovers=[j,value.second]
    for(const x of g.lovers)note(g,x,'❤️ Người yêu · '+g.names[g.lovers.find(y=>y!==x)])
   }
   if(c==='seer'||c==='girl'){
    const seen=wolf(g.cards[j])
    note(g,i,g.names[j]+(seen?' là sói':' không phải sói'));g.facts.push([i,j,seen])
    if(c==='girl'&&seen)for(const k of pack(g))note(g,k,'Cô bé '+g.names[i]+' nhìn trộm.')
   }
   if(c==='fox'){
    const group=[j,...around(g,j)]
    g.lostFox=!group.some(x=>wolf(g.cards[x]))
    if(g.lostFox)g.facts.push(...group.map(x=>[i,x,false]))
    note(g,i,group.map(x=>g.names[x]).join(', ')+(g.lostFox?' không có sói, bạn mất phép.':' có sói.'))
   }
  }
 }
 g.choices[i]=j
 if(!manual(g)&&eligible.every(k=>k in g.choices))resolve(g,now)
}
export function view(g,i){
 const {names,day,step,phase,talk,out,log,until,win,o,mayor}=g
 const card=g.cards?.[i],mod=manual(g)&&i===0
 const done=phase==='end',ch=channel(g,i)
 const list=voters(g)
 return {names,day,step,phase,talk,out,log,until,win,me:i,card,o,mayor,mod,
  cards:done||mod?g.cards:undefined,
  shown:o.reveal?Object.fromEntries(out.map(j=>[j,g.cards[j]])):{},
  pack:wolf(card)?pack(g):[],visions:g.notes?.[i]||[],
  shooter:['hunter','inherit'].includes(phase)?g.shooter:undefined,
  accused:['defend','jury'].includes(phase)?g.accused:undefined,
  heal:phase==='potion'&&card==='witch'&&!g.saved?g.attack.victim:undefined,
  canConvert:phase==='night'&&card==='alpha'&&!g.usedAlpha,
  canHunt:phase==='night'&&card==='white'&&day%2===0,
  bots:g.bots||[],accuse:canAccuse(g,i),says:g.bots?.length&&['talk','defend'].includes(phase)?g.messages:[],
  channel:ch,speak:canSpeak(g,i),
  messages:ch==='dead'?g.dead:ch?g.messages:[],
  selected:g.choices[i],targets:targets(g,i),eligible:list.includes(i),total:list.length,
  count:Object.keys(g.choices).length}
}

