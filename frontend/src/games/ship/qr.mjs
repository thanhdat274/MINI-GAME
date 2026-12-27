// A small QR code encoder: byte mode, error correction level L, versions 1 to 5. Enough for a room link.
const capacity = [19,34,55,80,108], checks = [7,10,15,20,26]

const exp = [], log = []
for (let i=0,x=1;i<255;i++) {
  exp[i] = x
  log[x] = i
  x = x<<1^(x>127 ? 0x11d : 0)
}
const times = (a,b) => a && b ? exp[(log[a]+log[b])%255] : 0

// Reed-Solomon check bytes.
export function correction(data,count) {
  let divisor = [1]
  for (let i=0;i<count;i++) divisor = [...divisor,0].map((v,n)=>v^times(divisor[n-1] || 0,exp[i]))
  const rest = [...data,...Array(count).fill(0)]
  data.forEach((_,i)=>{
    const lead = rest[i]
    divisor.forEach((v,n)=>{rest[i+n] ^= times(v,lead)})
  })
  return rest.slice(data.length)
}

const masks = [(x,y)=>(x+y)%2,(x,y)=>y%2,x=>x%3,(x,y)=>(x+y)%3,(x,y)=>((y>>1)+Math.floor(x/3))%2,
  (x,y)=>x*y%2+x*y%3,(x,y)=>(x*y%2+x*y%3)%2,(x,y)=>((x+y)%2+x*y%3)%2]

// Rows of booleans, true is dark. Null when the text is too long.
export function qr(text,mask=3) {
  const bytes = [...new TextEncoder().encode(text)], version = capacity.findIndex(room=>bytes.length+2<=room)+1
  if (!version) return null
  const total = capacity[version-1], size = version*4+17
  const bits = [4,...[bytes.length>>4,bytes.length&15],...bytes.flatMap(b=>[b>>4,b&15]),0]
  const data = Array.from({length:bits.length/2},(_,i)=>bits[i*2]<<4|bits[i*2+1])
  for (let pad=0xec;data.length<total;pad ^= 0xfd) data.push(pad)
  const words = [...data,...correction(data,checks[version-1])]

  const grid = Array.from({length:size},()=>Array(size).fill(null))
  const square = (cx,cy,reach,dark) => {
    for (let y=-reach;y<=reach;y++) for (let x=-reach;x<=reach;x++)
      if (grid[cy+y] && cx+x>=0 && cx+x<size) grid[cy+y][cx+x] = dark(Math.max(Math.abs(x),Math.abs(y)))
  }
  for (const [x,y] of [[3,3],[size-4,3],[3,size-4]]) square(x,y,4,ring=>ring!==2 && ring!==4)
  if (version>1) square(size-7,size-7,2,ring=>ring!==1)
  for (let i=8;i<size-8;i++) grid[6][i] = grid[i][6] = i%2===0

  // Level L and the mask, protected by a BCH code.
  let rest = (8|mask)<<10
  for (let i=14;i>=10;i--) if (rest>>i&1) rest ^= 0x537<<i-10
  const format = ((8|mask)<<10|rest)^0x5412
  for (let i=0;i<15;i++) {
    const dark = !!(format>>i&1)
    grid[i<6 ? i : i<8 ? i+1 : size-15+i][8] = dark
    grid[8][i<8 ? size-1-i : i===8 ? 7 : 14-i] = dark
  }
  grid[size-8][8] = true

  let n = 0
  for (let right=size-1,up=true;right>0;right-=2,up=!up) {
    if (right===6) right--
    for (let i=0;i<size;i++) for (const x of [right,right-1]) {
      const y = up ? size-1-i : i
      if (grid[y][x]!==null) continue
      grid[y][x] = !!(words[n>>3]>>7-(n&7)&1)!==!masks[mask](x,y) // Bits past the end read as 0.
      n++
    }
  }
  return grid
}
