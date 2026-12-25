function rankTopics(rows){
 const groups=new Map()
 for(const r of rows){
 const name=r.topic||['发票与报销','剪辑与字幕','记账与预算','整理与归档','排班与预约','学习与复习','出行与路线','求职与简历'].find((_,i)=>[/发票|报销/,/剪辑|字幕|剪视频/,/记账|预算/,/整理|归档|分类/,/排班|预约/,/复习|背单词|错题/,/出行|路线|攻略/,/求职|面试|简历/][i].test(r.text))
 if(!name||(!r.topic&&r.labels.includes('待判断')))continue
 if(!groups.has(name))groups.set(name,{name,ids:[],sources:new Set(),pay:0})
 const g=groups.get(name)
 g.ids.push(r.id);g.sources.add(r.source)
 if(r.labels.includes('付费线索'))g.pay++
 }
 return [...groups.values()].sort((a,b)=>b.sources.size-a.sources.size||b.pay-a.pay||b.ids.length-a.ids.length)
}
if(typeof module!=='undefined')module.exports=rankTopics
