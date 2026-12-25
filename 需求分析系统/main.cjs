const {app,BrowserWindow,WebContentsView,ipcMain}=require('electron')
const path=require('node:path')
const {createStore,analyze}=require('./store.cjs')
const {homes,allowed,extract,sourceOf}=require('./platform.cjs')
app.whenReady().then(()=>{
 const db=createStore(path.join(app.getPath('userData'),'needs.sqlite'))
 const win=new BrowserWindow({width:1520,height:960,minWidth:1100,minHeight:720,autoHideMenuBar:true,webPreferences:{preload:path.join(__dirname,'preload.cjs'),sandbox:true}})
 const ui=win.webContents
 ui.on('will-navigate',e=>e.preventDefault())
 ui.setWindowOpenHandler(()=>({action:'deny'}))
 const views=new Map()
 let active,follow=false,busy=false,last='',reading=false
 const notice=msg=>{if(!ui.isDestroyed())ui.send('notice',msg)}
 function resize(){
 const [w,h]=win.getContentSize()
 views.get(active)?.setBounds({x:0,y:68,width:w-456,height:h-68})
 }
 function show(p,url){
 if(!Object.hasOwn(homes,p)||url&&!allowed(url,p))throw Error('请使用对应平台的 HTTPS 链接')
 if(active!==p){
 if(active){
 const old=views.get(active)
 old.webContents.setAudioMuted(true)
 old.webContents.executeJavaScript("document.querySelectorAll('video').forEach(v=>v.pause())").catch(()=>{})
 win.contentView.removeChildView(old)
 }
 active=p;last=''
 if(!views.has(p)){
 const view=new WebContentsView({webPreferences:{partition:'persist:need-'+p,sandbox:true,nodeIntegration:false,contextIsolation:true}})
 views.set(p,view)
 const wc=view.webContents
 wc.session.setPermissionRequestHandler((a,b,cb)=>cb(false))
 wc.session.setPermissionCheckHandler(()=>false)
 wc.session.on('will-download',e=>e.preventDefault())
 for(const ev of ['will-navigate','will-redirect'])wc.on(ev,(e,target)=>{if(!allowed(target,p))e.preventDefault()})
 wc.setWindowOpenHandler(({url})=>{if(allowed(url,p))wc.loadURL(url).catch(()=>{});return {action:'deny'}})
 url=url||homes[p]
 }
 const view=views.get(p)
 win.contentView.addChildView(view);view.webContents.setAudioMuted(false);resize()
 }
 if(url)views.get(p).webContents.loadURL(url).catch(e=>{if(e.code!=='ERR_ABORTED')notice('页面加载失败，请检查网络或重试')})
 }
 async function capture(auto){
 if(reading)return
 reading=true
 try{
 const wc=views.get(active).webContents,p=active
 const source=sourceOf(wc.getURL(),p)
 if(!source){last='';throw Error('未识别作品，请打开单条视频或笔记，或手动导入')}
 if(auto&&last!==source){last=source;return}
 const lines=await wc.executeJavaScript('('+extract.toString()+')()')
 if(p!==active||source!==sourceOf(wc.getURL(),p)||auto&&!follow)return
 if(!lines.length)throw Error('未识别评论，请展开评论区或手动导入')
 const n=db.add(source,lines)
 if(n||!auto)notice('已新增 '+n+' 条 · 重复评论已跳过')
 }finally{reading=false}
 }
 const timer=setInterval(()=>{if(follow&&!win.isMinimized())capture(true).catch(e=>notice(e.message))},5000)
 win.on('resize',resize)
 win.on('closed',()=>{clearInterval(timer);for(const v of views.values())v.webContents.close();db.close();app.quit()})
 ipcMain.handle('lens',async(e,op,d)=>{
 if(e.sender!==ui||e.senderFrame!==ui.mainFrame)throw Error()
 switch(op){
 case 'state':return {rows:db.rows(),reports:db.reports(),follow,active,key:!!process.env.DEEPSEEK_API_KEY}
 case 'show':return show(d.p,d.url)
 case 'back':return views.get(active).webContents.navigationHistory.goBack()
 case 'follow':follow=!!d;last='';return
 case 'capture':return capture(false)
 case 'add':return db.add(d.source,d.lines)
 case 'remove':return db.remove(d)
 case 'tag':return db.tag(d.id,d.topic)
 case 'ai':{
 if(busy)throw Error('已有分析任务')
 busy=true
 try{
 const rows=db.rows().filter(r=>d.ids.includes(r.id))
 const report=await analyze(rows,d.key||process.env.DEEPSEEK_API_KEY)
 const existing=new Set(db.rows().map(r=>r.id))
 if(report.ids.some(id=>!existing.has(id)))throw Error('证据已删除')
 db.save(report)
 }finally{busy=false}
 }
 }
 })
 show('dy')
 win.loadFile('desk.html')
})

