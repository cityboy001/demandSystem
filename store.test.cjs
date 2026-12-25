const test=require('node:test')
const assert=require('node:assert/strict')
const {createStore,analyze}=require('./store.cjs')
test('清洗、事务、跨来源去重、报告删除',()=>{
 const db=createStore(':memory:')
 assert.equal(db.add('a',['求推荐','求 推荐','@张三 找不到 13812345678']),2)
 assert.equal(db.add('b',['求推荐']),1)
 assert.throws(()=>db.add('b',['新评论',null]))
 assert.equal(db.rows().length,3)
 assert.equal(db.rows()[1].text,'[已隐藏] 找不到 [已隐藏]')
 db.save({ids:[1]});db.save({ids:[2]})
 db.remove(1);assert.deepEqual(db.reports().map(r=>r.ids),[[2]])
 db.close()
})
test('仅发送编号与正文并忽略伪造引用',async()=>{
 const rows=[{id:3,text:'麻烦',source:'private'}]
 const report=await analyze(rows,'key',async(url,options)=>{
 assert.deepEqual(JSON.parse(JSON.parse(options.body).messages[1].content),[{id:3,text:'麻烦'}])
 const content=JSON.stringify({ids:[3,99],title:'测试',user:'人',pain:'麻烦',mvp:'工具',test:'访谈',pay:'未知'})
 return {ok:true,json:async()=>({choices:[{message:{content}}]})}
 })
 assert.deepEqual(report.ids,[3])
 await assert.rejects(analyze(rows,''),/KEY/)
})
test('作品链接归一化与域名限制',()=>{
 const {sourceOf}=require('./platform.cjs')
 assert.equal(sourceOf('https://www.douyin.com/?modal_id=123&ref=x','dy'),'https://www.douyin.com/video/123')
 assert.equal(sourceOf('https://www.xiaohongshu.com/explore/abcd?token=xyz','red'),'https://www.xiaohongshu.com/explore/abcd')
 assert.equal(sourceOf('https://www.douyin.com.example.org/video/123','dy'),'')
 assert.equal(sourceOf('https://www.douyin.com/','dy'),'')
})
test('主题排行优先跨来源证据',()=>{
 const rank=require('./topics.js')
 const db=createStore(':memory:')
 db.add('a',['有没有发票工具','字幕好麻烦','字幕怎么做','字幕太贵'])
 db.add('b',['报销太贵'])
 const first=rank(db.rows())[0]
 assert.equal(first.name,'发票与报销')
 assert.equal(first.sources.size,2)
 db.close()
})
