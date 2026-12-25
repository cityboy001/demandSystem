const test=require('node:test'),assert=require('node:assert/strict')
const {merge,classify}=require('./analysis.js')
test('同来源去重并保留跨来源证据',()=>{
 const rows=merge([],['  ','求 推荐','求推荐'],'A')
 assert.equal(rows.length,1)
 assert.equal(merge(rows,['求推荐'],'B').length,2)
})
test('多标签与否定',()=>{
 assert.deepEqual(classify('每次都很麻烦，有没有工具，愿意付钱'),['付费线索','明确诉求','使用痛点'])
 assert.deepEqual(classify('不愿意付费'),['待判断'])
})
