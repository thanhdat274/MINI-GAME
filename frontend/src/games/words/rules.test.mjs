import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { check,choose,dictionary,normalize,options,starters } from './rules.mjs'

const dict = dictionary(readFileSync(new URL('./words.txt',import.meta.url),'utf8'))

test('full phrase, single syllable and Vietnamese tone placement',()=>{
  const chain = ['học sinh']
  assert.equal(check(dict,chain,'  SINH  NHẬT ').word,'sinh nhật')
  assert.equal(check(dict,chain,'Nhật'.normalize('NFD')).word,'sinh nhật')
  assert.equal(normalize('hoà bình'),normalize('hòa bình'))
  assert.equal(normalize('quý giá'),'quý giá')
  assert.equal(check(dict,['điều hòa'],'hoà bình').word,'hòa bình')
})

test('reject repeats, missing accents, incorrect starts and unknown phrases',()=>{
  for (const word of ['sinh nhat','học sinh','sinh nhật ký','xyz','']) {
    assert.ok(check(dict,['học sinh'],word).error)
  }
  assert.ok(check(dict,['học sinh','sinh học'],'sinh').error)
})

test('machine and hints always use fresh dictionary words and stop at dead ends',()=>{
  const chain=['học sinh']
  for(let n=0;n<80 && options(dict,chain).length;n++){
    const word=choose(dict,chain)
    assert.equal(check(dict,chain,word).word,word)
    chain.push(word)
  }
  const small=dictionary('học sinh\nsinh học')
  assert.equal(choose(small,['học sinh','sinh học']),undefined)
})

test('i/y spelling equivalence resolves canonical dictionary words',()=>{
  const mini = dictionary('cực kì\nkì nghỉ\nquý giá\nđịa lí')
  assert.equal(check(mini,['tích cực'],'cực kỳ').word,'cực kì')
  assert.equal(check(mini,['cực kì'],'kỳ nghỉ').word,'kì nghỉ')
  assert.equal(check(mini,['đá quý'],'quí giá').word,'quý giá')
  assert.equal(check(mini,['bản địa'],'địa lý').word,'địa lí')
  assert.ok(check(mini,['cực kì','kì nghỉ'],'kỳ nghỉ').error)
})

test('starters are valid high-connectivity words',()=>{
  assert.ok(starters.length >= 80)
  for (const w of starters) {
    assert.ok(dict.words.has(w), `starter missing: ${w}`)
    assert.ok(options(dict,[w]).length >= 5, `starter low connectivity: ${w}`)
  }
})

test('choose respects easy, normal, and hard difficulties',()=>{
  const mini = dictionary([
    'học sinh tập phí đường bổng hỏi',
    'sinh học tố',
    'tố cáo'
  ].join('\n'))
  // 'sinh học' has 5 continuations (common + familiar), 'sinh tố' has 1 continuation (trap)
  assert.equal(choose(mini,['học sinh'],'easy'),'sinh học')
  assert.equal(choose(mini,['học sinh'],'hard'),'sinh tố')
  assert.ok(['sinh học','sinh tố'].includes(choose(mini,['học sinh'],'normal')))
})
