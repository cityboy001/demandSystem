const homes={dy:'https://www.douyin.com/',red:'https://www.xiaohongshu.com/'}
function allowed(url,p){
 try{const u=new URL(url);return u.protocol==='https:'&&(p==='dy'?/(^|\.)douyin\.com$/:/(^|\.)(xiaohongshu\.com|xhslink\.com)$/).test(u.hostname)}catch{return false}
}
function extract(){
 const selector=location.hostname.endsWith('douyin.com')?'[data-e2e="comment-item"] [data-e2e="comment-level-1"],[data-e2e="comment-item"] [data-e2e="comment-level-2"],[data-e2e="comment-item"] [class*="comment-content"]':'.comment-item .content .note-text'
 return [...document.querySelectorAll(selector)].filter(n=>n.getClientRects().length).slice(0,500).map(n=>n.innerText?.trim().slice(0,2000)).filter(Boolean)
}
function sourceOf(url,p){
 if(!allowed(url,p))return ''
 const u=new URL(url)
 if(p==='dy'){
 const id=u.searchParams.get('modal_id')||u.pathname.match(/^\/video\/(\d+)/)?.[1]
 return /^\d+$/.test(id||'')?homes.dy+'video/'+id:''
 }
 const id=u.pathname.match(/^\/(?:explore|discovery\/item|search_result)\/([a-zA-Z0-9]+)/)?.[1]
 return id?homes.red+'explore/'+id:''
}
module.exports={homes,allowed,extract,sourceOf}
