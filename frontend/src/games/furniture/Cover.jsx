import React from 'react'
import {line,Box,Tree} from '../build/Cover'

const ink={stroke:line,strokeWidth:1.6,strokeLinejoin:'round',strokeLinecap:'round'}
const tones={w:['#f3c88f','#d99f5e','#b97d42'],d:['#d9a066','#b97d42','#96612f'],c:['#fffdf6','#f6e9d6','#dfcdb4']}
// Màu sơn đồ gỗ của từng nơi đặt: mặt trên, mặt trái, mặt phải.
export const coats={home:['#9be8c9','#5fcfa4','#3aa07f'],farm:['#b9eb9c','#8ed36b','#5a9c3f'],factory:['#ffe58a','#ffd24a','#d3a021'],freight:['#ffc07d','#ff9d45','#d0722a'],bistro:['#ff9d92','#f0605a','#c03c3c'],market:['#9be8c9','#5fcfa4','#36997a'],port:['#a2d5fb','#62b4f2','#3a82c0'],tailor:['#ffc6de','#ff9ac4','#d3648f'],recycle:['#b9eb9c','#8ed36b','#5a9c3f'],energy:['#ffe58a','#ffd24a','#d3a021'],build:['#ffd08a','#ffb13d','#d0832a'],garage:['#a9bff8','#7c9cf0','#4c69b8'],airport:['#8fdbe6','#45b6c9','#2b8597'],town:['#cdb9f7','#a98bea','#7a5fc0']}
// Trục i chạy xuống phải, trục j chạy xuống trái, k là chiều cao.
const at=(i,j,k)=>(i-j)+' '+((i+j)/2-k)
const Slab=({v:[i,j,k,a,b,h,tone],paint})=>{
 const c=tones[tone]||paint,I=i+a,J=j+b,K=k+h
 return <g {...ink}><path d={`M${at(i,J,k)}L${at(I,J,k)}L${at(I,J,K)}L${at(i,J,K)}Z`} fill={c[1]}/><path d={`M${at(I,j,k)}L${at(I,J,k)}L${at(I,J,K)}L${at(I,j,K)}Z`} fill={c[2]}/><path d={`M${at(i,j,K)}L${at(I,j,K)}L${at(I,J,K)}L${at(i,J,K)}Z`} fill={c[0]}/></g>
}
const legs=(a,b,h)=>[[-a,-b],[a-4,-b],[-a,b-4],[a-4,b-4]].map(([i,j])=>[i,j,0,4,4,h,'d'])
// Mỗi món là các khối vẽ từ sau ra trước. face: vị trí khuôn mặt trên mặt trái ('l') hoặc mặt phải ('r'); mark: chỗ dán hình.
const shapes={
 chair:{parts:[...legs(15,14,15),[-15,-14,15,30,28,5,'p'],[-15,-14,20,30,5,30,'w'],[-11,-8,20,22,20,4,'c']],face:['l',0,-9,36],mark:['l',0,-9,24]},
 table:{parts:[...legs(27,18,14),[-27,-18,13,54,36,15,'p'],[-31,-21,28,62,42,5,'w'],[-31,-7,33,62,14,1,'c'],[-5,-5,34,10,10,7,'p']],face:['l',0,18,20],mark:['l',-19,18,20]},
 bed:{parts:[[-37,-20,0,6,40,36,'w'],[-31,-20,4,64,40,9,'w'],[-31,-19,13,62,38,6,'c'],[-28,-12,19,13,24,5,'c'],[-10,-20,14,42,40,7,'p'],[32,-20,0,5,40,17,'w']],face:['r',-31,-3,28],mark:['l',10,20,9]},
 wardrobe:{parts:[...legs(20,13,5),[-20,-13,5,40,26,56,'p'],[-23,-16,61,46,32,5,'w']],face:['l',0,13,44],mark:['l',0,13,22],seams:[[0,6,0,60],[-5,30,-5,36],[5,30,5,36]],front:13},
 shelf:{parts:[[-22,-11,0,44,3,60,'d'],[-22,-11,0,3,22,60,'w'],[-19,-8,4,38,19,3,'w'],[-16,-5,7,12,13,11,'c'],[0,-5,7,14,13,8,'p'],[-19,-8,22,38,19,3,'w'],[-13,-5,25,26,14,14,'p'],[-19,-8,42,38,19,3,'w'],[-15,-5,45,7,13,10,'p'],[-7,-5,45,6,13,8,'c'],[5,-5,45,10,13,7,'w'],[19,-11,0,3,22,60,'w'],[-24,-12,60,48,24,4,'w']],face:['l',0,9,32,.8],mark:['r',22,0,40]},
 drawers:{parts:[...legs(22,14,5),[-22,-14,5,44,28,42,'p'],[-25,-17,47,50,34,5,'w'],[-6,-6,52,11,11,9,'c']],face:['l',0,14,39],mark:['l',-15,14,25],seams:[[-21,33,21,33],[-21,19,21,19],[-4,26,4,26],[-4,12,4,12]],front:14},
 sofa:{parts:[...legs(33,16,5),[-33,-17,5,66,9,37,'p'],[-37,-17,5,8,36,23,'p'],[-29,-8,5,58,26,11,'p'],[-28,-8,16,28,26,6,'c'],[0,-8,16,28,26,6,'c'],[29,-17,5,8,36,23,'p']],face:['l',0,-8,33],mark:['l',0,18,11]},
 bench:{parts:[...legs(32,12,15),[-32,-13,15,4,4,28,'d'],[28,-13,15,4,4,28,'d'],[-34,-11,15,68,7,3,'w'],[-34,-3,15,68,7,3,'w'],[-34,5,15,68,7,3,'w'],[-34,-10,21,68,3,7,'w'],[-34,-10,31,68,3,15,'p']],face:['l',0,-7,39],mark:['l',-22,-7,38]},
 stool:{parts:[...legs(13,13,17)],dome:true,face:['f',0,0,29],mark:['f',0,0,42]},
 lamp:{parts:[[-12,-12,0,24,24,4,'w'],[-2.500,-2.500,4,5,5,34,'d']],shade:true,face:['f',0,0,50],mark:['f',0,0,63]},
 swing:{parts:[[-35,-9,0,4,4,64,'w'],[-35,7,0,4,4,64,'w'],[-24,-9,20,48,3,17,'p'],[-24,-9,16,48,20,4,'p'],[31,-9,0,4,4,64,'w'],[31,7,0,4,4,64,'w'],[-38,-10,64,76,22,4,'d']],ropes:true,face:['l',0,-6,29],mark:['l',-15,-6,29]}
}
const turn={l:'matrix(1 .5 0 1',r:'matrix(1 -.5 0 1',f:'matrix(1 0 0 1'}
const On=({v:[side,i,j,k,s=1],children})=><g transform={turn[side]+' '+at(i,j,k)+`) scale(${s})`}>{children}</g>
// Món đồ gỗ mũm mĩm, tâm đáy ở gốc tọa độ. bare: gỗ mộc chưa sơn, chưa có mặt.
export function Item({kind,c=coats.home,mark='',bare=false}){
 const v=shapes[kind],paint=bare?tones.w:c
 return <g><ellipse cx="1" cy="3" rx={kind==='stool'||kind==='lamp'||kind==='chair'?27:46} ry={kind==='stool'||kind==='lamp'||kind==='chair'?13:22} fill="#26364a24"/>
 {v.parts.map((p,k)=><Slab key={k} v={p} paint={paint}/>)}
 {v.ropes&&<path d={[[-22,9],[22,9],[-22,-8],[22,-8]].map(([i,j])=>'M'+at(i,j,j>0?20:36)+'L'+at(i,j>0?5:-5,64)).join('')} fill="none" stroke="#8a6a48" strokeWidth="2.200"/>}
 {v.dome&&<g {...ink}><path d="M-25 -22Q-25 -51 0 -51T25 -22Q0 -7 -25 -22Z" fill={paint[1]}/><path d="M-20 -33Q-16 -47 0 -47" fill="none" stroke={paint[0]} strokeWidth="5"/></g>}
 {v.shade&&<g {...ink}>{!bare&&<ellipse cy="-52" rx="34" ry="27" fill="#ffe98a" opacity=".4" stroke="none"/>}<path d="M-24 -38L-15 -73Q0 -79 15 -73L24 -38Q0 -27 -24 -38Z" fill={paint[1]}/><path d="M-15 -73Q0 -79 15 -73Q0 -67 -15 -73Z" fill={paint[0]}/></g>}
 {v.seams&&<path d={v.seams.map(([a,b,m,n])=>'M'+at(a,v.front,b)+'L'+at(m,v.front,n)).join('')} fill="none" {...ink} strokeWidth="1.400"/>}
 {!bare&&<On v={v.face}><circle cx="-5" r="2" fill={line}/><circle cx="5" r="2" fill={line}/><path d="M-3 3Q0 6.500 3 3" fill="none" stroke={line} strokeWidth="1.700" strokeLinecap="round"/><ellipse cx="-9" cy="3.500" rx="2.600" ry="1.600" fill="#ff8f9e" opacity=".8"/><ellipse cx="9" cy="3.500" rx="2.600" ry="1.600" fill="#ff8f9e" opacity=".8"/></On>}
 {mark&&!bare&&<On v={v.mark}><text y="4" textAnchor="middle" fontSize="12">{mark}</text></On>}</g>
}
// Thợ mộc thú bông đeo tạp dề, chân ở gốc tọa độ.
const fur={beaver:['#b98050','#f4dcc0'],bear:['#d9a066','#fbe8cd'],cat:['#9aa3b8','#eef1f7'],rabbit:['#f6e3ea','#fff']}
export const Maker=({x,y,kind='beaver',c='#62b4f2',s=1})=>{
 const [coat,muzzle]=fur[kind]
 return <g transform={`translate(${x} ${y}) scale(${s})`}><ellipse cy="3" rx="15" ry="5" fill="#26364a2b"/><g className="fu-bob" {...ink}>
 {kind==='beaver'&&<path d="M10 -4Q27 -2 24 -18Q16 -20 9 -10Z" fill="#8a5a36"/>}
 <path d="M-12 2V-13Q0 -21 12 -13V2Z" fill={coat}/><path d="M-9 2V-11H9V2Z" fill={c}/><path d="M-4 -6H4V-1H-4Z" fill="#fff"/>
 {kind==='cat'?<path d="M-13 -30L-12 -45L-3 -38M13 -30L12 -45L3 -38" fill={coat}/>:kind==='rabbit'?<><ellipse cx="-6" cy="-47" rx="4" ry="11" fill={coat}/><ellipse cx="6" cy="-47" rx="4" ry="11" fill={coat}/></>:<><circle cx="-10" cy="-37" r="4.500" fill={coat}/><circle cx="10" cy="-37" r="4.500" fill={coat}/></>}
 <circle cy="-28" r="13" fill={coat}/><ellipse cy="-23" rx="7" ry="5" fill={muzzle}/>{kind==='beaver'&&<path d="M-2.500 -20V-16H2.500V-20Z" fill="#fff"/>}
 <path d="M-12 -33Q0 -38 12 -33" fill="none" stroke="#f0605a" strokeWidth="4"/>
 <g stroke="none" fill={line}><circle cx="-5" cy="-28" r="1.800"/><circle cx="5" cy="-28" r="1.800"/><ellipse cy="-25" rx="2.200" ry="1.600"/></g></g></g>
}
// Bàn mộc có tấm gỗ đang xẻ và lưỡi cưa.
export const Bench=()=><g><ellipse cx="2" cy="4" rx="58" ry="27" fill="#26364a24"/>{[...legs(34,20,20),[-36,-22,18,72,44,7,'w'],[-30,-14,25,58,28,4,'c']].map((v,k)=><Slab key={k} v={v}/>)}
 <path d={'M'+at(-10,-14,29)+'L'+at(-10,14,29)+'M'+at(8,-14,29)+'L'+at(8,14,29)+'M'+at(-10,0,29)+'L'+at(28,0,29)} fill="none" stroke="#c07a34" strokeWidth="2" strokeDasharray="4 3"/>
 <g className="fu-bob" {...ink}><path d="M-16 -50L26 -33L23 -25L-20 -40Z" fill="#dfe7f0"/><path d="M-20 -40l4 5l3 -2l3 5l4 -3l3 5l4 -2l3 5l4 -3l3 4l4 -2l3 3" fill="none"/><path d="M-16 -50Q-32 -58 -33 -46T-20 -40Z" fill="#f0605a"/></g></g>
export const Planks=({x,y})=><g transform={`translate(${x} ${y})`}>{[[0,0],[0,10],[0,20]].map(([,k],n)=><Slab key={n} v={[-30+n*3,-14,k,58-n*5,28,8,n%2?'w':'d']}/>)}</g>
export default function FurnitureCover(){
 return <svg viewBox="0 0 260 156" aria-hidden="true"><rect width="260" height="156" fill="#ffe9c6"/><path d="M0 22H260M0 46H260M0 70H260" stroke="#f3d5a4" strokeWidth="2"/><path d="M0 92L130 76L260 92V156H0Z" fill="#dba765"/><path d="M0 120L150 78M60 156L220 86M0 92L140 156M70 84L230 156" stroke="#c48d4c" strokeWidth="1.500" fill="none"/>
 <g {...ink}><path d="M22 18H78V62H22Z" fill="#bfe8ff"/><path d="M50 18V62M22 40H78" fill="none"/><path d="M16 62H84V68H16Z" fill="#fff"/></g><text x="150" y="44" fontSize="22">🔨</text><text x="182" y="42" fontSize="20">📐</text><text x="210" y="45" fontSize="22">🪚</text>
 <g transform="translate(206 112) scale(.95)"><Item kind="wardrobe" c={coats.tailor} mark="🌸"/></g><g transform="translate(64 120)"><Item kind="sofa" c={coats.market}/></g><Maker x={136} y={118}/><g transform="translate(166 142) scale(.86)"><Item kind="stool" c={coats.bistro}/></g></svg>
}
export {Box,Tree,line}
