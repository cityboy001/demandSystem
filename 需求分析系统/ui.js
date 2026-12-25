const $=id=>document.getElementById(id)
let rows=JSON.parse(localStorage.getItem('needs')||'[]'),limit=40,topic=''
function statusMsg(msg){$('status').textContent=msg}
function commit(next,msg){
 try{localStorage.setItem('needs',JSON.stringify(next))}
 catch{statusMsg('保存失败，请先导出备份并检查本地空间');return}
 rows=next;statusMsg(msg);render()
}
function add(lines,source){
 const next=merge(rows,lines,source)
 commit(next,'新增 '+(next.length-rows.length)+' 条，已按来源去重')
}
$('demo').onclick=()=>{
 $('source').value='示例帖子'
 $('raw').value='每次都要手动整理发票，太麻烦了\n有没有能自动整理发票的工具\n要是能一键生成报销单，我愿意付钱'
}
$('add').onclick=()=>{
 const s=$('source').value.trim()
 if(!s||!$('raw').value.trim())return statusMsg('请填写来源和评论')
 add($('raw').value.split(/\r?\n/),s)
 if($('status').textContent.startsWith('新增'))$('raw').value=''
}
function element(tag,value,parent){
 const el=document.createElement(tag);el.textContent=value;parent.append(el);return el
}
function render(){
 const groups=new Map()
 for(const r of rows)if(r.topic){
 if(!groups.has(r.topic))groups.set(r.topic,[])
 groups.get(r.topic).push(r.source)
 }
 $('summary').replaceChildren()
 for(const [name,s] of [...groups].sort((a,b)=>b[1].length-a[1].length)){
 element('button',(topic===name?'✓ ':'')+name+' · '+s.length+' 条 / '+new Set(s).size+' 来源',$('summary')).onclick=()=>{topic=topic===name?'':name;render()}
 }
 const results=rows.filter(r=>(!topic||r.topic===topic)&&(!$('filter').value||classify(r.text).includes($('filter').value))&&(r.text+' '+r.topic).includes($('query').value.trim())).reverse()
 $('count').textContent='评论 '+results.length+' / '+rows.length
 $('list').replaceChildren()
 for(const r of results.slice(0,limit)){
 const card=element('article','',$('list'))
 element('b',classify(r.text).join(' · '),card)
 element('p',r.text,card)
 element('small',r.source,card)
 const input=element('input','',card);input.value=r.topic;input.placeholder='需求主题，例如 自动整理发票'
 const update=()=>{topic='';commit(rows.map(x=>x===r?{...r,topic:input.value.trim()}:x),'已保存主题')}
 input.onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing)update()}
 element('button','保存主题',card).onclick=update
 element('button','删除',card).onclick=()=>{if(confirm('删除此条评论？')){topic='';commit(rows.filter(x=>x!==r),'已删除')}}
 }
 $('more').hidden=results.length<=limit
}
$('more').onclick=()=>{limit+=40;render()}
$('filter').onchange=$('query').oninput=()=>{limit=40;render()}
$('reset').onclick=()=>{topic=$('query').value=$('filter').value='';render()}
$('save').onclick=()=>{
 const a=document.createElement('a')
 a.href=URL.createObjectURL(new Blob([JSON.stringify(rows.map(r=>({...r,labels:classify(r.text)})),null,2)],{type:'application/json'}))
 a.download='评论需求.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000)
}
async function openPage(url){
 if(!url)return statusMsg('请输入链接')
 statusMsg('正在打开页面…')
 try{await window.lens.page(url);statusMsg('请展开评论后采集')}catch{statusMsg('打开失败，请检查平台链接或网络')}
}
if(!window.lens)document.body.className='off'
$('red').onclick=()=>openPage('https://www.xiaohongshu.com/')
$('dy').onclick=()=>openPage('https://www.douyin.com/')
$('go').onclick=()=>openPage($('url').value.trim())
$('grab').onclick=async()=>{
 try{
 const {lines,source}=await window.lens.page()
 if(!lines.length)return statusMsg('未识别到评论，请展开评论或手动粘贴')
 add(lines,source)
 }catch{statusMsg('请先打开作品并等待加载完成')}
}
render()
