import test from 'node:test'
import assert from 'node:assert/strict'
import {minute,slot,slotTime,plants,plots,sources,gives,lamps,upgrades,level,fresh,advance,room,charge,fuel,openPlots,sky,night,price,dusty,output,power,dustTime,tally,pending,waiting,board,flow,play,turn,limit,judge,starsOf,act,growCost,refund,fuelPrice} from './rules.mjs'

const now=1800000000000,env={now,seed:7,pop:50,counts:{}}
const start=(xp=0)=>Object.assign(fresh(5,now),{xp,coins:5000})
const solve=b=>b.wires.flatMap(i=>{let k=0;while(turn(b.first[i],k)!==b.goal[i])k++;return Array(k).fill(i)})
const when=ok=>{let t=slot(now)*slotTime;while(!ok(t))t+=slotTime;return t}

test('Bảng dây: cố định theo mã số, chưa sáng lúc đầu và luôn có lời giải',()=>{
 for(const lv of [1,2,3,4,5,9])for(let seed=1;seed<80;seed++){
  const b=board({seed,lv}),moves=solve(b),end=play(b,moves)
  assert.equal(b.houses.length,b.n)
  assert.equal(moves.length,b.par)
  assert.ok(b.par>b.n)
  assert.equal(flow(b,b.first).won,false)
  assert.deepEqual(flow(b,end).won,true)
  assert.ok(b.houses.every(i=>b.goal[i]&&!b.wires.includes(i))&&b.water.every(i=>!b.goal[i]))
  assert.equal(starsOf(b,b.par),3)
 }
 assert.equal(turn(1),2);assert.equal(turn(8),1);assert.equal(turn(5),10);assert.equal(turn(3,4),3)
})
test('Dây có điện chĩa vào vũng nước thì chưa xong',()=>{
 // Trạm ở ô 0, dây ngang ô 1, nhà ô 2; ô 4 dưới dây là vũng nước.
 const b={n:3,start:0,houses:[2],water:[4]}
 assert.equal(flow(b,[2,10,8,0,0,0,0,0,0]).won,true)
 const bad=flow(b,[2,14,8,0,0,0,0,0,0])
 assert.equal(bad.lit,1);assert.equal(bad.won,false);assert.ok(bad.wet.has(4))
 assert.equal(flow(b,[2,5,8,0,0,0,0,0,0]).lit,0)
})
test('Chấm sao theo số lần xoay, chặn bài gửi hỏng',()=>{
 const job={seed:21,lv:3,source:'home'},b=board(job),moves=solve(b)
 assert.deepEqual(judge(job,moves),{stars:3,houses:5,count:b.par})
 const more=n=>[...moves,...Array(n*4).fill(b.wires[0])]
 assert.equal(judge(job,more(Math.ceil((b.par*.2+2)/4))).stars,2)
 assert.equal(judge(job,more(b.par)).stars,1)
 for(const bad of [null,[],['a'],[b.start],[b.houses[0]],[1.5],Array(401).fill(b.wires[0]),moves.slice(1)])assert.throws(()=>judge(job,bad))
})
test('Nhận khu, nối xong được tiền, điện, đốm sáng; việc thật của trò khác mới sinh ra khu',()=>{
 const g=start(),counts=tally({farm:{xp:50},town:{tick:3,at:now-minute*13}},now)
 assert.equal(counts.farm,50);assert.equal(counts.town,16);assert.equal(counts.port,0)
 assert.equal(pending(g,counts,'farm'),2);assert.equal(pending(g,counts,'home'),1);assert.equal(pending(g,{farm:9999},'farm'),waiting(g))
 const run=d=>act(g,d,{...env,counts})
 assert.throws(()=>run({op:'pick',source:'port'}),/chưa cần/);assert.throws(()=>run({op:'pick',source:'constructor'}))
 run({op:'pick',source:'farm',fast:true})
 assert.equal(pending(g,counts,'farm'),1);assert.throws(()=>run({op:'pick',source:'home'}),/đang dở/)
 run({op:'drop'});assert.equal(pending(g,counts,'farm'),2);assert.throws(()=>run({op:'drop'}))
 run({op:'pick',source:'farm',fast:true})
 const coins=g.coins,cell=charge(g)
 run({op:'wire',moves:solve(board(g.job))})
 assert.equal(g.coins-coins,Math.round((14+4*2+2)*1.25));assert.equal(charge(g),cell+9);assert.equal(g.spark,7);assert.equal(g.lit,1);assert.equal(g.xp,10);assert.equal(g.job,null)
 // Trễ giờ vẫn nhận tiền thường.
 run({op:'pick',source:'home',fast:true});const before=g.coins,late=limit(g.job)+5000
 act(g,{op:'wire',moves:solve(board(g.job))},{...env,now:now+late});assert.equal(g.coins-before,18)
})
test('Trạm phát chạy theo trời và ngày đêm, bám bụi thì yếu đi',()=>{
 const g=start(),p=g.plants[0],sunny=when(t=>sky(t)===0&&!night(t)),dark=when(night)
 p.clean=sunny
 assert.equal(output(g,p,sunny),8);assert.equal(output(g,{...p,clean:dark},dark),0)
 assert.equal(output(g,{...p,lv:3},sunny),19)
 assert.equal(dusty(g,p,sunny+dustTime(g)),true);assert.equal(output(g,{...p,clean:sunny-dustTime(g)},sunny),4)
 for(const [k,v] of Object.entries(plants)){assert.equal(v[4].length,4,k);assert.ok(v[2]>0)}
 for(let t=now;t<now+200*slotTime;t+=slotTime){assert.ok(price(t)>=1&&price(t)<=4);assert.ok(sky(t)>=0&&sky(t)<4)}
})
test('Chạy bù theo phút, không vượt pin; lò chỉ cháy khi còn chỗ và còn nhiên liệu',()=>{
 const g=start();g.cell=0;g.plants=Array(plots).fill(null);g.plants[1]={kind:'bio',lv:1,clean:now};g.fuel=20
 advance(g,now+5*minute+999);assert.equal(g.cell,35);assert.equal(g.fuel,15);assert.equal(g.at,now+5*minute)
 const one=structuredClone(g),two=structuredClone(g)
 advance(one,now+30*minute);for(let k=6;k<=30;k++)advance(two,now+k*minute)
 assert.deepEqual(one,two);assert.equal(one.cell,140);assert.equal(one.fuel,0)
 g.fuel=400;advance(g,now+40*slotTime*10);assert.equal(charge(g),room(g));assert.ok(fuel(g)>20)
 const still=JSON.stringify(g);advance(g,g.at-minute);assert.equal(JSON.stringify(g),still)
 assert.equal(power({...g,fuel:0},now),0)
})
test('Xây, nâng, lau, gỡ trạm và mua nhiên liệu',()=>{
 const g=start(),run=d=>act(g,d,env)
 for(const bad of [{at:1,kind:'wat'},{at:1,kind:'bio'},{at:0,kind:'sun'},{at:openPlots(g),kind:'sun'},{at:-1,kind:'sun'},{kind:'sun'},{at:1,kind:'toString'}])assert.throws(()=>run({op:'build',...bad}))
 run({op:'build',at:1,kind:'wind'});assert.equal(g.coins,4910)
 run({op:'grow',at:1});run({op:'grow',at:1});assert.equal(g.plants[1].lv,3);assert.equal(growCost(g.plants[1]),0);assert.throws(()=>run({op:'grow',at:1}),/lớn nhất/)
 assert.throws(()=>run({op:'clean',at:1}),/sạch bóng/)
 act(g,{op:'clean',at:1},{...env,now:now+dustTime(g)});assert.equal(g.plants[1].clean,now+dustTime(g))
 const c=g.coins,back=refund(g.plants[1]);run({op:'remove',at:1});assert.equal(g.coins,c+back);assert.ok(back<90);assert.throws(()=>run({op:'remove',at:1}))
 run({op:'fuel',count:10});assert.equal(fuel(g),10);assert.equal(g.coins,c+back-10*fuelPrice)
 for(const count of [0,-1,31,1.5])assert.throws(()=>run({op:'fuel',count}))
})
test('Bán điện, hợp đồng, phố đèn và nâng cấp; ví rỗng vẫn chơi được',()=>{
 const g=start(),run=d=>act(g,d,env)
 run({op:'sell',count:10});assert.equal(g.coins,5000+10*price(now));assert.equal(charge(g),20)
 for(const count of [0,21,-3,NaN])assert.throws(()=>run({op:'sell',count}))
 g.cell=600;const o=g.orders[0];run({op:'order',order:o.seed});assert.equal(charge(g),60-o.need);assert.notEqual(g.orders[0].seed,o.seed)
 assert.ok(o.pay>o.need*3)
 run({op:'skip',order:g.orders[1].seed});assert.throws(()=>run({op:'skip',order:g.orders[1].seed}),/Chờ/)
 assert.throws(()=>run({op:'lamp',k:0}));g.spark=30;run({op:'lamp',k:0});assert.equal(g.spark,5);assert.throws(()=>run({op:'lamp',k:0}))
 for(const k of Object.keys(upgrades)){for(let i=0;i<upgrades[k][3].length;i++)run({op:'upgrade',key:k});assert.throws(()=>run({op:'upgrade',key:k}),/tối đa/)}
 assert.throws(()=>run({op:'upgrade',key:'__proto__'}));assert.throws(()=>run({op:'nope'}))
 assert.equal(lamps.length,8);assert.equal(Object.keys(gives).length,9);assert.equal(Object.keys(sources).length,10)
 const poor=fresh(3,now),go=d=>act(poor,d,{...env,pop:0})
 go({op:'pick',source:'home'});go({op:'wire',moves:solve(board(poor.job))});assert.ok(poor.coins>0)
 assert.throws(()=>go({op:'build',at:1,kind:'wind'}),/chưa đủ xu/);assert.equal(level({xp:20}),2)
})
