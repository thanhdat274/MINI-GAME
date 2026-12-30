// 30 màn tạo bằng máy và đã được máy giải. `par` là số bước ít nhất khi chơi một mình.
// `coop`: ô của người 2, chủ của từng thùng theo thứ tự đọc bản đồ, và số bước của lời giải mẫu hai người.
// Sửa bản đồ thì phải sửa cả lời giải trong solutions.mjs, kiểm thử sẽ báo nếu lệch.
export const levels = [
  { id: 'easy-1', tier: 'easy', number: 1, par: 8, coop: { at: 28, owners: '01', par: 15 }, rows: [
    ' ###',
    '##@#',
    '# $#',
    '#$ #',
    '#  ##',
    '#.. #',
    '#   #',
    '#####'
  ] },
  { id: 'easy-2', tier: 'easy', number: 2, par: 10, coop: { at: 26, owners: '10', par: 11 }, rows: [
    '#######',
    '#  # .#',
    '#  # $#',
    '# #   #',
    '#    .#',
    '####$##',
    '  # @#',
    '  ####'
  ] },
  { id: 'easy-3', tier: 'easy', number: 3, par: 20, coop: { at: 15, owners: '01', par: 17 }, rows: [
    '#######',
    '#@    #',
    '#  $ $#',
    '####  #',
    '   # .#',
    '   ##.#',
    '    # #',
    '    ###'
  ] },
  { id: 'easy-4', tier: 'easy', number: 4, par: 30, coop: { at: 49, owners: '10', par: 26 }, rows: [
    '########',
    '#    ..#',
    '#@ ##  #',
    '# $ ####',
    '#   #',
    '# $##',
    '#  #',
    '####'
  ] },
  { id: 'easy-5', tier: 'easy', number: 5, par: 32, coop: { at: 47, owners: '01', par: 27 }, rows: [
    '####',
    '#@ ##',
    '##$.##',
    '##   ##',
    '#    .#',
    '# $   #',
    '###   #',
    '  #####'
  ] },
  { id: 'easy-6', tier: 'easy', number: 6, par: 30, coop: { at: 21, owners: '01', par: 36 }, rows: [
    '########',
    '#.  #  #',
    '#     ##',
    '# @ $ ##',
    '####.$ #',
    '   #   #',
    '   #####'
  ] },
  { id: 'easy-7', tier: 'easy', number: 7, par: 19, coop: { at: 18, owners: '01', par: 22 }, rows: [
    '########',
    '#  .## #',
    '#      #',
    '#.   $ #',
    '#### $@#',
    '   ##  #',
    '    ####'
  ] },
  { id: 'easy-8', tier: 'easy', number: 8, par: 41, coop: { at: 12, owners: '10', par: 26 }, rows: [
    '########',
    '#     .#',
    '#.$ #  #',
    '#  ##$ #',
    '#  ##@##',
    '#######'
  ] },
  { id: 'easy-9', tier: 'easy', number: 9, par: 43, coop: { at: 18, owners: '10', par: 33 }, rows: [
    '#####',
    '#   ###',
    '#. .  ##',
    '###  $ #',
    ' # $   #',
    ' #@##  #',
    ' #######'
  ] },
  { id: 'easy-10', tier: 'easy', number: 10, par: 41, coop: { at: 33, owners: '10', par: 53 }, rows: [
    ' #####',
    ' #   #',
    '##   #',
    '# $$##',
    '#   @#',
    '#.#  #',
    '#.#  #',
    '######'
  ] },
  { id: 'medium-1', tier: 'medium', number: 1, par: 43, coop: { at: 26, owners: '001', par: 58 }, rows: [
    '######',
    '#  ..#',
    '# #.##',
    '#   #',
    '#  $####',
    '# $$ #@#',
    '##     #',
    ' #######'
  ] },
  { id: 'medium-2', tier: 'medium', number: 2, par: 40, coop: { at: 25, owners: '100', par: 32 }, rows: [
    '#########',
    '#    .  #',
    '#  $##$ #',
    '# #  $@##',
    '##   ###',
    '#  .##',
    '#  .#',
    '#####'
  ] },
  { id: 'medium-3', tier: 'medium', number: 3, par: 41, coop: { at: 11, owners: '010', par: 33 }, rows: [
    '#########',
    '#   @##.#',
    '# $###..#',
    '# $     #',
    '#### $  #',
    '   ##   #',
    '    #####'
  ] },
  { id: 'medium-4', tier: 'medium', number: 4, par: 40, coop: { at: 38, owners: '100', par: 36 }, rows: [
    '#### ###',
    '#  ### #',
    '# . ## #',
    '#..## @#',
    '#  # $ #',
    '# $  $ #',
    '#    ###',
    '######'
  ] },
  { id: 'medium-5', tier: 'medium', number: 5, par: 52, coop: { at: 14, owners: '010', par: 56 }, rows: [
    '#########',
    '#       #',
    '#.  $$$ #',
    '#.##  ###',
    '#.#   #',
    '#  ####',
    '# @#',
    '####'
  ] },
  { id: 'medium-6', tier: 'medium', number: 6, par: 46, coop: { at: 19, owners: '001', par: 34 }, rows: [
    '########',
    '#  . $@#',
    '# $ # .#',
    '##  #  #',
    '#   $ .#',
    '#  ##  #',
    '#  #####',
    '####'
  ] },
  { id: 'medium-7', tier: 'medium', number: 7, par: 55, coop: { at: 12, owners: '010', par: 63 }, rows: [
    '#########',
    '#    ##@#',
    '#$ # ## #',
    '# $   $ #',
    '#  ######',
    '#.##',
    '#.#',
    '#.#',
    '###'
  ] },
  { id: 'medium-8', tier: 'medium', number: 8, par: 49, coop: { at: 43, owners: '010', par: 69 }, rows: [
    '####',
    '#  #',
    '#  #',
    '#  #',
    '## ###',
    '##$  #',
    '# $$@###',
    '#  ... #',
    '########'
  ] },
  { id: 'medium-9', tier: 'medium', number: 9, par: 55, coop: { at: 36, owners: '010', par: 49 }, rows: [
    '  #####',
    '###@..#',
    '# #$.##',
    '#   $#',
    '#  $ #',
    '#  # #',
    '#    #',
    '######'
  ] },
  { id: 'medium-10', tier: 'medium', number: 10, par: 60, coop: { at: 22, owners: '010', par: 39 }, rows: [
    '#######',
    '# . # ###',
    '#    $  #',
    '## $$ . #',
    ' ### @.##',
    '   #####'
  ] },
  { id: 'hard-1', tier: 'hard', number: 1, par: 48, coop: { at: 13, owners: '1010', par: 30 }, rows: [
    '   ####',
    '  ##  ###',
    '  #   #@#',
    ' ## $ $ #',
    '## $ $ ##',
    '#  . ###',
    '#  ...#',
    '#######'
  ] },
  { id: 'hard-2', tier: 'hard', number: 2, par: 45, coop: { at: 15, owners: '0110', par: 50 }, rows: [
    '#########',
    '#       #',
    '#.@$$ ..#',
    '###$ ####',
    '###  #',
    '#.  ##',
    '# $ ##',
    '#    #',
    '######'
  ] },
  { id: 'hard-3', tier: 'hard', number: 3, par: 49, coop: { at: 44, owners: '0101', par: 32 }, rows: [
    '   #####',
    ' ###   #',
    '## $$ .#',
    '#@$    #',
    '###  $##',
    '  ##  .#',
    '   #  .#',
    '   #.  #',
    '   ### #',
    '     ###'
  ] },
  { id: 'hard-4', tier: 'hard', number: 4, par: 65, coop: { at: 34, owners: '0011', par: 46 }, rows: [
    '#####',
    '# @ #',
    '#   #',
    '#  #####',
    '#  #.. #',
    '# $$$. #',
    '# $  . #',
    '### ####',
    '  ###'
  ] },
  { id: 'hard-5', tier: 'hard', number: 5, par: 44, coop: { at: 58, owners: '1100', par: 50 }, rows: [
    '  #######',
    ' ##   ..#',
    '## $$  .#',
    '#@$  ##.#',
    '### $   #',
    '  ###   #',
    '   #   ##',
    '   #####'
  ] },
  { id: 'hard-6', tier: 'hard', number: 6, par: 63, coop: { at: 36, owners: '1001', par: 38 }, rows: [
    '  ######',
    '  #    #',
    '  #  $ #',
    ' ##  # #',
    '##@# # #',
    '# $# ###',
    '# .$$ #',
    '#...  #',
    '#######'
  ] },
  { id: 'hard-7', tier: 'hard', number: 7, par: 49, coop: { at: 34, owners: '0110', par: 43 }, rows: [
    ' #######',
    '##@##  #',
    '# $##$ #',
    '#  $ $ #',
    '#    . #',
    '# ##...#',
    '########'
  ] },
  { id: 'hard-8', tier: 'hard', number: 8, par: 83, coop: { at: 13, owners: '1010', par: 49 }, rows: [
    '########',
    '#. #   #',
    '# $    #',
    '#  ##  #',
    '# $##. #',
    '##@#  ##',
    ' #$#$ #',
    ' #  ..#',
    ' ######'
  ] },
  { id: 'hard-9', tier: 'hard', number: 9, par: 61, coop: { at: 59, owners: '0101', par: 39 }, rows: [
    '########',
    '#   ##@#',
    '#   $..##',
    '### $$..#',
    '##  # $##',
    '#   #  #',
    '#   #  #',
    '########'
  ] },
  { id: 'hard-10', tier: 'hard', number: 10, par: 78, coop: { at: 40, owners: '0110', par: 97 }, rows: [
    ' #####',
    '##   #',
    '# $# #',
    '#  $ #',
    '#  $ #',
    '###$@#',
    '##.  #',
    '#... #',
    '######'
  ] }
]
