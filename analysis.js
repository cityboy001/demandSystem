function classify(t){
 const labels=[]
 if(/愿意付|愿意花|愿买|求购|付费也|花钱也|多少钱/.test(t)&&!/不愿意|不想花|不想付/.test(t))labels.push('付费线索')
 if(/有没有|能不能|希望|求推荐|想要|需要|要是能|怎么|求一个/.test(t))labels.push('明确诉求')
 if(/麻烦|太贵|好贵|难用|费时|耗时|崩溃|受不了|痛苦|找不到|不好用|太慢|每次都/.test(t))labels.push('使用痛点')
 return labels.length?labels:['待判断']
}
function merge(rows,lines,source){
 const key=(t,s)=>JSON.stringify([s,t.replace(/\s/g,'')])
 const known=new Set(rows.map(r=>key(r.text,r.source)))
 const result=rows.slice()
 for(const line of lines){
 const text=line.trim(),k=key(text,source)
 if(!text||known.has(k))continue
 known.add(k);result.push({text,source,topic:'',time:new Date().toISOString()})
 }
 return result
}
if(typeof module!=='undefined')module.exports={merge,classify}
