const {contextBridge,ipcRenderer}=require('electron')
contextBridge.exposeInMainWorld('lens',{
 call:(op,data)=>ipcRenderer.invoke('lens',op,data),
 listen:fn=>ipcRenderer.on('notice',(_,msg)=>fn(msg))
})
