const {h,reactive,createApp}=Vue
const s=reactive({rows:[],reports:[],active:'dy',follow:false,key:false,tab:0,url:'',msg:'展开作品评论区，再点击采集。',error:'',query:'',filter:'全部',source:'',raw:'',secret:'',ids:[],limit:30,busy:false,edits:{}})
const call=window.lens.call
async function refresh(){
 const state=await call('state')
 Object.assign(s,state)
 s.ids=s.ids.filter(id=>s.rows.some(r=>r.id===id))
}
async function run(fn){
 s.error=''
 try{await fn();await refresh()}catch(e){s.error=e.message.split('Error: ').pop()}
}
window.lens.listen(msg=>{
 if(msg!==s.msg)s.msg=msg
 if(msg.startsWith('已新增'))refresh()
})
const btn=(title,fn,cls='',disabled=false)=>h('button',{class:cls,disabled,onClick:()=>run(fn)},title)
const field=(key,placeholder,cls='wide',type='text')=>h(type==='area'?'textarea':'input',{class:cls,type,placeholder,value:s[key],rows:6,onInput:e=>s[key]=e.target.value})
const row=(...children)=>h('div',{class:'row'},children)
function pick(id){
 if(s.ids.includes(id))s.ids=s.ids.filter(i=>i!==id)
 else if(s.ids.length<40)s.ids.push(id)
}
function card(r){
 return h('article',{key:r.id},[
 h('b',r.labels.join(' · ')),h('label',[h('input',{type:'checkbox',checked:s.ids.includes(r.id),disabled:s.ids.length>=40&&!s.ids.includes(r.id),onChange:()=>pick(r.id)}),r.text]),
 h('small',r.source+' · '+new Date(r.time.replace(' ','T')+'Z').toLocaleString()),
 row(h('input',{class:'grow',placeholder:'标记需求主题',value:s.edits[r.id]??r.topic,onInput:e=>s.edits[r.id]=e.target.value}),
 btn('保存',()=>call('tag',{id:r.id,topic:s.edits[r.id]??r.topic})),
 /^https:\/\/www\.(douyin|xiaohongshu)\.com\//.test(r.source)?btn('回看',()=>call('show',{p:r.source.startsWith('https://www.douyin.')?'dy':'red',url:r.source})):null,
 btn('删除',()=>{if(confirm('同时删除引用此评论的报告？'))return call('remove',r.id)}))])
}
function report(r){
 const evidence=s.rows.filter(x=>r.ids.includes(x.id))
 return h('article',{key:'r'+r.id},[h('b','待验证假设 · '+evidence.length+' 条证据 / '+new Set(evidence.map(x=>x.source)).size+' 来源'),h('h3',r.title),
 ...Object.entries({user:'用户',pain:'痛点',pay:'付费意愿',mvp:'首版功能',test:'验证方法'}).map(([k,v])=>h('p',[h('b',v+'　'),r[k]])),
 h('details',[h('summary','核对原文'),...evidence.map(x=>h('blockquote',[x.text,h('small',x.source)]))])])
}
async function analyze(){
 const ids=[...s.ids]
 if(!confirm('向 DeepSeek 发送选中的 '+ids.length+' 条评论正文和编号，每条最多 500 字，可能产生 API 费用。请确认有权发送且已检查隐私。'))return
 s.busy=true
 try{await call('ai',{ids,key:s.secret.trim()});s.tab=1;s.ids=[];s.msg='已生成报告，请核对引用原文'}finally{s.busy=false}
}
function download(){
 const a=document.createElement('a')
 a.href=URL.createObjectURL(new Blob([JSON.stringify({comments:s.rows,reports:s.reports},null,2)],{type:'application/json'}))
 a.download='拾需研究.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000)
}
function render(){
 const signals=s.rows.filter(r=>!r.labels.includes('待判断'))
 const filtered=s.filter==='已选'?s.rows.filter(r=>s.ids.includes(r.id)&&r.text.includes(s.query.trim())):(s.filter==='有信号'?signals:s.rows).filter(r=>(['全部','有信号'].includes(s.filter)||r.labels.includes(s.filter))&&[r.text,r.topic,r.source].some(t=>t.includes(s.query.trim())))
 return [
 h('header',[h('strong','拾需'),...['dy','red'].map(p=>btn(p==='dy'?'抖音':'小红书',()=>call('show',{p}),s.active===p?'active':'')),
 btn('后退',()=>call('back')),field('url','当前平台作品链接','grow'),btn('打开',()=>call('show',{p:s.active,url:s.url.trim()||('https://www.'+(s.active==='dy'?'douyin':'xiaohongshu')+'.com/')})),
 btn(s.follow?'● 跟随中 · 停止':'开启跟随采集',async()=>{
 if(!s.follow&&!confirm('仅采集有权处理的评论。开启后每 5 秒检查当前平台已加载的评论，切换平台后仍生效，保存在本机。'))return
 await call('follow',!s.follow);s.msg=s.follow?'已停止':'等待识别作品…'
 },s.follow?'active':''),btn('采集本页',()=>call('capture'),'active')]),
 h('aside',[h('section',[
 row(h('strong',{class:'grow'},'机会观察'),h('b',signals.length+' 条信号 / '+s.rows.length+' 条评论')),
 h('small',s.msg),s.error?h('p',{style:{color:'#b23927'}},s.error):null,
 h('nav',['评论池','机会排行','导入与设置'].map((t,i)=>btn(t,()=>{s.tab=i},s.tab===i?'active':''))),
 s.tab===0?[
 row(field('query','搜索主题、来源或正文','grow wide'),h('select',{value:s.filter,onChange:e=>s.filter=e.target.value},['全部','已选','有信号','付费线索','使用痛点','明确诉求','待判断'].map(t=>h('option',t)))),
 row(btn('选前 40 条',()=>{s.ids=filtered.slice(0,40).map(r=>r.id)}),btn('清空选择',()=>{s.ids=[]}),btn(s.busy?'分析中…':'DeepSeek 分析 · '+s.ids.length,analyze,'grow dark',!s.ids.length||s.busy))
 ]:null]),
 s.tab===1?[h('article',[h('h3','重复需求 · 本地初筛'),h('small','按不同来源数优先排序。匹配八类关键词或手动主题，点击选取该组最新 40 条。'),
 ...rankTopics(s.rows).map(g=>btn(g.name+' · '+g.sources.size+' 来源 / '+g.ids.length+' 条 / '+g.pay+' 付费线索',()=>{s.ids=g.ids.slice(0,40);s.filter='全部';s.query='';s.tab=0;s.limit=40;s.filter='已选'},'wide'))]),h('h3','DeepSeek 报告')]:null,
 s.tab===0?[filtered.length?null:h('article',[h('h3','从一条评论开始'),h('p','打开视频或笔记，展开评论区。跟随采集只处理可识别作品的已加载评论。'),h('small','关键词只提供线索。建议围绕同一个问题选择多条原文分析。'),btn('手动导入',()=>{s.tab=2})]),
 ...filtered.slice(0,s.limit).map(card),filtered.length>s.limit?btn('加载更多',()=>{s.limit+=30}):null]:
 s.tab===1?(s.reports.length?s.reports.map(report):h('article','在评论池勾选相关原文并点击 DeepSeek 分析，报告会保存在这里。')):
 [h('article',[h('h3','授权评论导入'),field('source','作品链接或来源名称'),field('raw','每行一条，请先移除个人信息','wide','area'),
 btn('导入到 SQLite',async()=>{const n=await call('add',{source:s.source,lines:s.raw.split(/\r?\n/)});s.msg='新增 '+n+' 条';s.raw='';s.tab=0},'dark')]),
 h('article',[h('h3','DeepSeek'),h('small',s.key?'已配置环境变量':'可设置 DEEPSEEK_API_KEY 或填写临时密钥'),field('secret','临时 API Key，关闭即清除','wide','password'),h('small','仅点击分析并确认后发送选中原文和编号。自动隐藏部分联系方式，发送前请人工检查。')]),
 h('article',[h('h3','本地数据'),h('small','评论和报告保存在本机，导出文件包含来源与原文。'),btn('导出 JSON',download)])]
 ])]
}
createApp({render}).mount('#app')
run(async()=>{})

