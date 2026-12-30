import React from 'react'

// Hình từng đồ vật, tâm ở (0,0), nằm trong khung rộng 110, cao 96. Nét viền đặt ở nhóm bên ngoài.
const R = (x, y, w, h, fill, rx = 4) => <rect x={x} y={y} width={w} height={h} fill={fill} rx={rx}/>
const C = (cx, cy, r, fill) => <circle cx={cx} cy={cy} r={r} fill={fill}/>
const O = (cx, cy, rx, ry, fill) => <ellipse cx={cx} cy={cy} rx={rx} ry={ry} fill={fill}/>
const P = (d, fill = 'none') => <path d={d} fill={fill}/>
const eyes = (x, y, gap = 8) => <g fill="#2b2440" stroke="none"><circle cx={x - gap} cy={y} r="3"/><circle cx={x + gap} cy={y} r="3"/></g>

const cat = <>{P('M-28 -8L-24 -40 -8 -26H8L24 -40 28 -8Z', '#f3a552')}{O(0, 26, 34, 22, '#f3a552')}{O(0, -8, 30, 24, '#f8bd77')}
  {eyes(0, -10, 11)}{P('M-5 -2H5L0 4ZM0 4Q-6 11 -11 6M0 4Q6 11 11 6M-18 0L-36 -4M-18 5L-35 8M18 0L36 -4M18 5L35 8', '#e2607a')}{P('M-14 -30L-10 -22M0 -31V-23M14 -30L10 -22')}</>
const duck = <>{O(0, 24, 34, 22, '#fff')}{C(0, -12, 24, '#ffe06b')}{P('M-14 -2Q0 -10 14 -2Q0 12 -14 -2Z', '#ff9a3c')}
  {C(-10, -16, 9, '#dff4ff')}{C(10, -16, 9, '#dff4ff')}{eyes(0, -15, 10)}{P('M-6 14L0 22 6 14M0 22V44')}{P('M-4 -35Q0 -50 10 -44')}</>
const ghost = <>{P('M-30 44V-6Q-30 -44 0 -44T30 -6V44L18 34 8 44 -2 34 -12 44 -20 35Z', '#fff')}{eyes(0, -12, 11)}{O(0, 6, 6, 8, '#6b5a8e')}
  <g stroke="none" fill="#ffb3c4"><ellipse cx="-19" cy="0" rx="6" ry="4"/><ellipse cx="19" cy="0" rx="6" ry="4"/></g></>
const hen = <>{O(0, 22, 34, 24, '#fff')}{C(0, -10, 27, '#d9efff')}{P('M-10 -29Q-12 -42 -3 -36Q0 -48 6 -36Q14 -41 11 -28Z', '#f04d5d')}{C(0, -10, 18, '#fff')}{eyes(0, -14, 8)}
  {P('M-7 -7H7L0 3Z', '#ff9a3c')}{R(-13, 17, 26, 13, '#8f7be8')}{C(-5, 23, 3, '#ffda50')}{C(6, 23, 3, '#5fd6a2')}</>
export const hosts = { bep: cat, lab: duck, ma: ghost, tau: hen }

const drawings = {
  bep: {
    cupboard: <>{R(-52, -42, 104, 78, '#c98a5a')}{R(-45, -35, 42, 64, '#e6b184')}{R(3, -35, 42, 64, '#e6b184')}{C(-10, 0, 4, '#ffda50')}{C(10, 0, 4, '#ffda50')}{P('M-52 36H52V44H-52Z', '#a86e44')}</>,
    photo: <>{R(-38, -44, 76, 88, '#ffda50')}{R(-29, -35, 58, 70, '#bfe7ff')}<g transform="translate(0 6) scale(.62)">{cat}</g></>,
    jar: <>{R(-30, -26, 60, 68, '#dff4ff', 14)}{R(-26, -42, 52, 16, '#f2788f')}{C(-11, 24, 11, '#d99a58')}{C(12, 26, 11, '#d99a58')}{C(1, 8, 11, '#e8b06e')}{R(-18, -14, 36, 12, '#fff', 2)}</>,
    fridge: <>{R(-34, -48, 68, 92, '#d9f0fb', 9)}{P('M-34 -14H34M-23 -36V-24M-23 -4V20')}{R(2, -40, 20, 16, '#ffda50', 2)}{P('M-34 -14Q-24 0 -16 -14Q-8 4 0 -14Q10 2 18 -14', '#fff')}</>,
    safe: <>{R(-42, -40, 84, 78, '#8a93ad', 8)}{R(-32, -30, 64, 58, '#b3bbd1')}{C(0, -1, 18, '#e4e8f2')}{P('M0 -19V-9M0 7V17M-18 -1H-8M8 -1H18')}{C(0, -1, 5, '#e2607a')}{P('M-32 38V46M32 38V46')}</>,
    bread: <>{P('M-46 38V-4Q-46 -36 0 -36T46 -4V38Z', '#e6b184')}{P('M-46 6H46')}{P('M-14 -36V38M14 -36V38M-46 20H46', 'none')}{R(-12, -4, 24, 14, '#fff', 2)}{P('M0 -36Q-20 -52 -22 -38T0 -36Q20 -52 22 -38T0 -36Z', '#d99a58')}</>,
    oven: <>{R(-44, -44, 88, 88, '#f2788f', 8)}{R(-32, -18, 64, 44, '#443a5c')}{P('M-20 18Q0 -10 20 18Z', '#d99a58')}{[-26, -9, 9, 26].map(x => <React.Fragment key={x}>{C(x, -31, 5, '#ffda50')}</React.Fragment>)}{P('M-28 34H28')}</>,
    pot: <>{P('M-36 -8H36V22Q36 38 20 38H-20Q-36 38 -36 22Z', '#6c8ae4')}{O(0, -8, 40, 9, '#ff9a3c')}{P('M-36 4H-50M36 4H50')}{P('M-14 -24Q-22 -33 -14 -42M8 -24Q0 -33 8 -42')}{eyes(2, -10, 7)}</>,
    rice: <>{P('M-36 -24H36L30 42H-30Z', '#f3e6cf')}{O(0, -24, 40, 12, '#fff')}{P('M-34 -4H34M-31 22H31')}{R(-16, 2, 32, 15, '#ffda50', 2)}{P('M16 -28L34 -46', 'none')}{C(36, -46, 6, '#b3bbd1')}</>,
    plant: <>{P('M-26 8H26L18 42H-18Z', '#d9744d')}{R(-31, 0, 62, 11, '#ee8c63')}{P('M-14 0Q-18 -26 -30 -38M-4 0Q-4 -30 -8 -46M6 0Q8 -28 14 -44M15 0Q20 -20 33 -32')}<g stroke="#3f9c5e" strokeWidth="5">{P('M-14 0Q-18 -26 -30 -38M-4 0Q-4 -30 -8 -46M6 0Q8 -28 14 -44M15 0Q20 -20 33 -32')}</g></>,
    rug: <>{O(0, 14, 54, 26, '#e2607a')}{O(0, 14, 40, 18, '#ffda50')}{O(0, 14, 24, 10, '#7fd1c2')}{P('M34 -4Q48 -20 54 -2', '#c14a63')}</>,
    trash: <>{P('M-28 -20H28L22 44H-22Z', '#7fc7b2')}{P('M-34 -31H34V-20H-34Z', '#a4dfcd')}{P('M-10 -31V-39H10V-31M-10 -8L-8 32M0 -8V32M10 -8L8 32')}{P('M16 -31Q24 -50 38 -40Q30 -38 30 -31Z', '#ffe06b')}</>
  },
  lab: {
    board: <>{R(-52, -40, 104, 74, '#b77b4c')}{R(-45, -33, 90, 60, '#35705d')}<g stroke="#e9fff5">{P('M-36 -20H-18M-27 -28V-12M-8 -22Q2 -32 10 -20T26 -20M-36 4H-10M-36 14H4M14 6L22 14 36 -4')}</g>{R(-30, 34, 60, 7, '#e6b184')}</>,
    tubes: <>{P('M-46 -8H46V4H-46ZM-46 30H46V40H-46Z', '#e6b184')}{[['#5fd6a2', -32], ['#f2788f', -11], ['#e6b184', 11], ['#8f7be8', 32]].map(([c, x]) => <React.Fragment key={x}>{R(x - 7, -42, 14, 74, '#eefaff', 7)}{R(x - 5, -4, 10, 34, c, 5)}</React.Fragment>)}</>,
    cabinet: <>{R(-42, -46, 84, 90, '#a4dfcd')}{R(-35, -39, 33, 70, '#e9fff5')}{R(2, -39, 33, 70, '#e9fff5')}{P('M-35 -6H-2M2 -6H35')}{C(-18, -16, 8, '#f2788f')}{C(18, -16, 8, '#ffda50')}{R(-25, 10, 14, 20, '#8f7be8')}{R(12, 12, 14, 18, '#5fb9e8')}</>,
    bubble: <>{R(-40, -8, 70, 50, '#c9baff', 8)}{C(-14, 16, 13, '#fff')}{P('M-14 16L-6 8M10 10H20M10 20H20')}{P('M-4 -8V-22H14V-8', '#8f7be8')}{C(30, -30, 13, '#dff4ff')}{C(4, -38, 8, '#dff4ff')}{C(44, -8, 7, '#dff4ff')}</>,
    computer: <>{R(-42, -44, 84, 60, '#dfe4f2', 7)}{R(-34, -36, 68, 44, '#3d5a8c')}{P('M-14 -6Q-14 -24 0 -24Q14 -24 10 -8L20 -8Q16 2 0 2T-14 -6Z', '#ffe06b')}{P('M-10 16L-16 32H16L10 16Z', '#b3bbd1')}{R(-40, 32, 80, 11, '#dfe4f2')}</>,
    egg: <>{R(-42, -6, 84, 48, '#ee8c63', 8)}{P('M-36 -6Q-34 -48 0 -48T36 -6Z', '#dff4ff')}{O(0, -16, 15, 20, '#fff')}{P('M-14 -16L-7 -22 0 -15 7 -22 14 -16')}{C(-20, 18, 8, '#ffda50')}{R(0, 11, 28, 14, '#443a5c')}</>,
    scope: <>{R(-40, -40, 80, 80, '#f3e6cf')}{P('M-20 32H22M-14 24Q26 22 16 -8')}{P('M-18 -14L-2 -32 10 -20 -6 -2Z', '#8a93ad')}{P('M-22 12H4V18H-22Z', '#443a5c')}{[-32, 32].map(x => [-32, 32].map(y => <React.Fragment key={x + y * 9}>{C(x, y, 4, '#8a93ad')}</React.Fragment>))}</>,
    locker: <>{R(-34, -48, 68, 92, '#7fb2e5', 5)}{P('M0 -48V44M-26 -36H-9M-26 -28H-9M9 -36H26M9 -28H26')}{C(-7, 0, 4, '#ffda50')}{C(7, 0, 4, '#ffda50')}{P('M14 44V20Q24 10 32 24V44Z', '#fff')}</>,
    robot: <>{O(0, 24, 42, 18, '#8a93ad')}{O(0, 18, 42, 18, '#dfe4f2')}{R(-20, -22, 40, 32, '#c9baff', 8)}{eyes(0, -9, 9)}{P('M-6 1H6M0 -22V-36')}{C(0, -39, 5, '#f04d5d')}</>,
    globe: <>{C(0, -10, 32, '#7cc8ee')}{P('M-22 -28Q-6 -38 2 -26T-10 -6 -26 -8ZM8 -4Q24 -14 28 0 18 16 10 8Z', '#7fce86')}{P('M-24 16Q0 40 26 14M0 24V36')}{R(-24, 36, 48, 8, '#b77b4c')}</>,
    tub: <>{O(0, -4, 48, 10, '#bfe7ff')}{P('M-48 -4H48Q46 34 24 34H-24Q-46 34 -48 -4Z', '#fff')}{P('M-26 34L-32 44M26 34L32 44')}{P('M-14 -8Q-18 -26 -4 -26T10 -10L20 -12Q18 0 4 0H-6Q-14 0 -14 -8Z', '#ffe06b')}{P('M-17 -18L-27 -15 -16 -12Z', '#ff9a3c')}</>,
    books: <>{R(-42, 26, 84, 16, '#f2788f')}{R(-36, 10, 78, 16, '#7fb2e5')}{R(-44, -6, 80, 16, '#ffda50')}{R(-32, -22, 72, 16, '#7fce86')}{P('M-30 34H10M-24 18H20M-32 2H8M-20 -14H16')}{P('M-20 -22L-4 -42 26 -36 12 -22Z', '#c9baff')}</>
  },
  ma: {
    portrait: <>{R(-36, -46, 72, 90, '#d5a441')}{R(-27, -37, 54, 72, '#4a7d72')}{P('M-20 35Q-18 8 0 8T20 35Z', '#443a5c')}{C(0, -8, 16, '#f3d3b8')}{eyes(3, -10, 6)}{P('M-10 0Q-4 -6 0 0Q4 -6 10 0', '#fff')}{P('M-13 -20H13L9 -34H-9Z', '#2b2440')}</>,
    web: <g stroke="#cfc6e8">{P('M0 0L0 -44M0 0L38 -24M0 0L38 24M0 0L0 44M0 0L-38 24M0 0L-38 -24')}{P('M0 -36L30 -19 30 19 0 36 -30 19 -30 -19Z')}{P('M0 -22L18 -12 18 12 0 22 -18 12 -18 -12Z')}{R(-17, -7, 34, 15, '#fff', 2)}</g>,
    candles: <>{P('M0 42V-4M-32 -2Q-32 20 0 20T32 -2M-18 42H18')}{[-32, 0, 32].map(x => <React.Fragment key={x}>{R(x - 6, x ? -24 : -28, 12, 24, '#fff6df')}{P(`M${x} ${x ? -44 : -48}Q${x + 9} ${x ? -32 : -36} ${x} ${x ? -25 : -29}Q${x - 9} ${x ? -32 : -36} ${x} ${x ? -44 : -48}Z`, '#ffb43c')}</React.Fragment>)}</>,
    wardrobe: <>{P('M-42 -34Q0 -56 42 -34V42H-42Z', '#7a4f78')}{R(-34, -30, 32, 64, '#9c6b99')}{R(2, -30, 32, 64, '#9c6b99')}{C(-8, 4, 4, '#ffda50')}{C(8, 4, 4, '#ffda50')}{P('M-4 34Q-14 18 -4 8M4 34Q16 22 4 12', '#fff')}</>,
    music: <>{P('M-40 -2L-32 -40H32L40 -2Z', '#e89ab0')}{R(-42, -2, 84, 42, '#c14a63', 6)}{P('M-12 26V8L10 4V22', 'none')}{C(-17, 26, 6, '#ffda50')}{C(5, 22, 6, '#ffda50')}{P('M42 18H50V8', 'none')}</>,
    armor: <>{P('M-20 -10V-28Q-20 -46 0 -46T20 -28V-10Z', '#b3bbd1')}{R(-16, -30, 32, 8, '#2b2440', 2)}{P('M-32 -10H32L24 30H-24Z', '#cfd6e8')}{P('M0 -10V30M-24 10H24M-14 30V45M14 30V45')}{C(-34, -4, 9, '#b3bbd1')}{C(34, -4, 9, '#b3bbd1')}{P('M0 -46Q12 -54 18 -42', 'none')}</>,
    fire: <>{P('M-50 -40H50V-26H-50Z', '#a99ac4')}{P('M-44 -26H44V44H-44Z', '#8577a6')}{P('M-28 44V6Q-28 -14 0 -14T28 6V44Z', '#2b2440')}{P('M-16 42Q-22 20 -8 10Q-6 20 0 0Q14 12 14 26Q18 24 16 42Z', '#ff9a3c')}{P('M-7 42Q-8 28 1 20Q9 30 7 42Z', '#ffe06b')}</>,
    piano: <>{P('M-48 -36H48V10H-48Z', '#443a5c')}{P('M-52 6H52V24H-52Z', '#fff')}{P('M-37 6V24M-22 6V24M-7 6V24M8 6V24M23 6V24M38 6V24')}{P('M-42 24V44M42 24V44')}{R(-18, -28, 36, 24, '#fff6df', 2)}{P('M-10 -20H10M-10 -12H10')}</>,
    coffin: <>{P('M-20 -46H20L36 -16 22 44H-22L-36 -16Z', '#8a5a44')}{P('M-13 -36H13L26 -14 15 35H-15L-26 -14Z', '#b77b4c')}{P('M0 -24V10M-10 -14H10')}{P('M-9 22Q0 30 9 22')}</>,
    chest: <>{P('M-44 -4Q-44 -38 0 -38T44 -4Z', '#b77b4c')}{R(-46, -4, 92, 44, '#8a5a44')}{P('M-28 -31V40M28 -31V40', 'none')}{R(-11, -11, 22, 24, '#ffda50')}{C(0, 0, 4, '#2b2440')}</>,
    cauldron: <>{P('M-38 -10Q-48 38 0 38T38 -10Z', '#4c4368')}{O(0, -10, 42, 10, '#8fe0a8')}{C(-14, -22, 7, '#c5f5d3')}{C(6, -30, 10, '#c5f5d3')}{C(22, -18, 6, '#c5f5d3')}{P('M-22 36L-28 45M22 36L28 45')}</>,
    pumpkin: <>{O(-20, 8, 24, 30, '#f28b35')}{O(20, 8, 24, 30, '#f28b35')}{O(0, 8, 22, 32, '#ff9f4a')}{P('M-4 -22Q-6 -38 8 -40L6 -22Z', '#5aa564')}{P('M12 -30Q30 -40 36 -26Q22 -20 12 -30Z', '#7fce86')}</>
  },
  tau: {
    window: <>{C(0, 0, 45, '#b3bbd1')}{C(0, 0, 34, '#241f4d')}<g stroke="none" fill="#ffe06b"><circle cx="-14" cy="-14" r="3"/><circle cx="16" cy="-6" r="2"/><circle cx="4" cy="18" r="2.5"/><circle cx="-18" cy="10" r="2"/></g>{C(14, 14, 9, '#e89ab0')}{[[0, -39], [0, 39], [-39, 0], [39, 0]].map(([x, y]) => <React.Fragment key={x + y * 9}>{C(x, y, 3, '#6f7894')}</React.Fragment>)}</>,
    console: <>{P('M-40 -30H40L52 24H-52Z', '#8a93ad')}{R(-28, -22, 34, 20, '#2f6d5c')}{P('M-24 -10L-14 -16 -6 -8 2 -14')}{C(22, -12, 10, '#f04d5d')}{[-34, -17, 0, 17, 34].map((x, i) => <React.Fragment key={x}>{C(x, 12, 6, ['#ffda50', '#5fd6a2', '#5fb9e8', '#c9baff', '#ff9a3c'][i])}</React.Fragment>)}{P('M-40 24V44M40 24V44')}</>,
    poster: <>{R(-34, -46, 68, 90, '#ffe9b8')}{C(12, -20, 18, '#d8d8e6')}{P('M-22 14Q-20 -14 0 -10Q18 -6 12 14Z', '#fff')}{P('M-10 -10Q-8 -22 0 -11', '#f04d5d')}{P('M12 0L22 4 12 8Z', '#ff9a3c')}{P('M-24 26H24M-16 35H16')}</>,
    eggs: <>{R(-46, -42, 92, 84, '#9aa7cf')}{P('M-46 0H46')}{[[-28, -14], [0, -14], [28, -14], [-28, 26], [0, 26], [28, 26]].map(([x, y]) => <React.Fragment key={x + y * 9}>{O(x, y, 10, 13, '#ffd23c')}</React.Fragment>)}</>,
    tea: <>{R(-34, -44, 68, 86, '#ee8c63', 8)}{R(-24, -34, 48, 20, '#443a5c')}{P('M-20 -4H20V28H-20Z', '#fff')}{P('M-6 -4V6H6V-4', '#8a93ad')}{P('M-34 34H34')}{C(-14, -24, 4, '#5fd6a2')}{C(0, -24, 4, '#ffda50')}{C(14, -24, 4, '#f04d5d')}</>,
    pod: <>{P('M-50 30Q-52 -30 0 -36T50 30Z', '#bfe7ff')}{R(-52, 24, 104, 18, '#8a93ad', 8)}{O(-10, 12, 26, 14, '#fff')}{P('M10 6L20 10 10 14Z', '#ff9a3c')}{P('M-8 8Q-4 12 0 8')}{P('M14 -14H24L14 -4H24M28 -28H36L28 -20H36')}</>,
    suit: <>{C(0, -24, 21, '#fff')}{O(0, -23, 14, 11, '#3d5a8c')}{P('M-26 -4H26L22 32H-22Z', '#fff')}{P('M-26 -4L-40 20M26 -4L40 20M-12 32V45M12 32V45M0 -4V22')}{R(-15, 6, 10, 9, '#ffda50', 2)}{P('M-6 -44Q0 -52 6 -44', '#f04d5d')}</>,
    reactor: <>{R(-34, -44, 68, 88, '#6f7894', 10)}{R(-20, -30, 40, 58, '#fff6c9', 18)}{O(0, 2, 9, 20, '#ffcf3c')}{P('M-9 -4H9M-9 6H9M0 -18V22M-8 22Q-16 8 -10 -2M8 22Q16 8 10 -2')}{P('M-34 -34H-46M-34 34H-46M34 -34H46M34 34H46')}</>,
    alien: <>{P('M-22 14H22L16 44H-16Z', '#c9baff')}{P('M0 14Q-6 -10 0 -24', 'none')}{C(0, -30, 15, '#7fe0a0')}{C(0, -31, 6, '#fff')}{C(0, -31, 2.5, '#2b2440')}{P('M-3 0Q-28 -4 -34 -22Q-10 -20 -3 0ZM-2 6Q24 4 34 -12Q10 -14 -2 6Z', '#5fc985')}</>,
    cargo: <>{R(-46, -36, 92, 78, '#d9a566')}{R(-36, -26, 72, 58, '#e8bd85')}{P('M-36 -26L36 32M36 -26L-36 32')}{R(-20, -9, 40, 24, '#fff', 2)}{P('M0 11Q-12 2 -5 -4Q0 -6 0 0Q0 -6 5 -4Q12 2 0 11Z', '#f04d5d')}</>,
    nest: <>{P('M-46 2H46Q38 36 0 36T-46 2Z', '#d9a566')}{O(0, 2, 46, 11, '#f0c878')}{P('M-34 14L-20 24M-10 14L4 28M16 14L30 20M-28 -2L-16 8M10 -4L24 6')}{P('M-30 44H-14M-6 47H8M16 44H32')}</>,
    toolbox: <>{R(-46, -10, 92, 50, '#f04d5d')}{P('M-46 6H46')}{P('M-20 -10V-28H20V-10', 'none')}{R(-9, -2, 18, 16, '#ffda50')}{C(26, 24, 9, '#dfe4f2')}{C(26, 24, 3, '#f04d5d')}</>
  }
}

const looks = {
  bep: { wall: '#ffe7b8', dots: '#ffd68a', floor: '#d9a878', line: '#c08c5c', door: '#6fae9a', trim: '#4b8474' },
  lab: { wall: '#d3f0ea', dots: '#b4e2d8', floor: '#a9b9d8', line: '#8b9cc0', door: '#f2a65e', trim: '#c97d38' },
  ma: { wall: '#8f7fb8', dots: '#8070aa', floor: '#5d4f80', line: '#4b3f6b', door: '#a8684a', trim: '#7a4630' },
  tau: { wall: '#53659f', dots: '#47578c', floor: '#7f8bb0', line: '#69749a', door: '#d9dff0', trim: '#9aa5c4' }
}
const badge = (x, y, icon) => <text className="esc-badge" x={x} y={y} fontSize="25" textAnchor="middle">{icon}</text>

// Một chỗ bấm được trong phòng. Bấm bằng chuột, chạm hoặc bàn phím đều như nhau.
function Spot({ x, y, w, h, label, state, call, onClick, children }) {
  return <g className={'esc-spot ' + state + (call ? ' call' : '')} transform={`translate(${x} ${y})`} role="button" tabIndex="0" aria-label={label} onClick={onClick}
    onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onClick() } }}>
    <title>{label}</title>
    <rect className="esc-hit" x={-w / 2} y={-h / 2} width={w} height={h} rx="14"/>
    {children}
  </g>
}

export default function Room({ theme, place, door, locks, open, stickers, call, pick, talk }) {
  const look = looks[theme.id], id = 'esc-wall-' + theme.id
  const lockAt = spot => locks.find(l => l.spot === spot)
  const spots = theme.spots.map(s => {
    const [x, y] = place(s.at), lock = lockAt(s.id), done = open.includes(s.id)
    return <Spot key={s.id} x={x} y={y} w={132} h={112} call={call === s.id} state={done ? 'open' : lock ? 'locked' : 'free'}
      label={`${s.name}, ${done ? 'đã mở' : lock ? 'đang khóa' : 'chưa lục'}`} onClick={() => pick(s.id)}>
      <g stroke="#2b2440" strokeWidth="3" strokeLinejoin="round" strokeLinecap="round">{drawings[theme.id][s.id]}</g>
      {(lock || done) && badge(43, 46, done ? '✅' : '🔒')}
    </Spot>
  })
  const [hx, hy] = place(theme.host), out = open.includes('door')
  return <svg className="esc-room" viewBox="0 0 600 600" role="group" aria-label={'Căn phòng: ' + theme.name}>
    <defs><pattern id={id} width="46" height="46" patternUnits="userSpaceOnUse"><rect width="46" height="46" fill={look.wall}/><circle cx="12" cy="12" r="5" fill={look.dots}/><circle cx="35" cy="35" r="5" fill={look.dots}/></pattern></defs>
    <rect width="600" height="430" fill={`url(#${id})`}/>
    <rect y="426" width="600" height="174" fill={look.floor}/>
    <path d="M0 470H600M0 520H600M0 565H600M120 426L60 600M300 426V600M480 426L540 600" stroke={look.line} strokeWidth="3" fill="none"/>
    <rect y="420" width="600" height="11" fill={look.trim}/>
    <Spot x={door} y={296} w={132} h={272} call={call === 'door'} state={out ? 'open' : 'locked'} label={'Cửa ra, ' + (out ? 'đã mở' : 'đang khóa')} onClick={() => pick('door')}>
      <g stroke="#2b2440" strokeWidth="4" strokeLinejoin="round">
        <rect x="-58" y="-128" width="116" height="262" rx="8" fill={look.trim}/>
        <rect x="-47" y="-117" width="94" height="251" fill={out ? '#fff6c9' : look.door}/>
        {out ? <path d="M-47 -117L-14 -98V122L-47 134Z" fill={look.door}/> : <><rect x="-34" y="-68" width="68" height="62" rx="5" fill="#0002"/><rect x="-34" y="48" width="68" height="66" rx="5" fill="#0002"/>
          <rect x="-30" y="4" width="60" height="34" rx="6" fill="#2b2440"/><circle cx="37" cy="62" r="6" fill="#ffda50"/></>}
      </g>
      <text y="-82" textAnchor="middle" fontSize="19" fontWeight="bold" fill={out ? '#2b2440' : '#fff'} className="esc-sign">CỬA RA</text>
      {!out && <text y="29" textAnchor="middle" fontSize="22">🔒</text>}
    </Spot>
    <g pointerEvents="none" className="esc-stickers">{stickers.map(([icon, x, y, turn], i) => <text key={i} transform={`translate(${x} ${y}) rotate(${turn})`} textAnchor="middle" dominantBaseline="central" fontSize="25">{icon}</text>)}</g>
    {spots}
    <Spot x={hx} y={hy} w={118} h={112} state="host" label="Trò chuyện với chủ phòng" onClick={talk}>
      <g className="esc-host" stroke="#2b2440" strokeWidth="3" strokeLinejoin="round" strokeLinecap="round">{hosts[theme.id]}</g>
    </Spot>
  </svg>
}
