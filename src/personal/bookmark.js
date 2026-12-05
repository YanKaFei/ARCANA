import { isCollected, toggleCollection } from './collection.js';
export async function bindBookmark(button,args,{onChange}={}){
  if(!button)return;
  let existing=null;try{existing=await isCollected(args.entity_type,args.entity_id,args.snapshot||'7c4fc15')}catch{}
  button.dataset.collected=existing?'1':'0';button.textContent=existing?'已收入收藏 · 取消':'收入收藏';
  button.onclick=async()=>{if(button.dataset.busy)return;button.dataset.busy='1';try{const r=await toggleCollection(args);button.dataset.collected=r.removed?'0':'1';button.textContent=r.removed?'收入收藏':'已收入收藏 · 取消';onChange?.(r);}catch(e){button.textContent='收藏失败';button.title=e.message;}finally{delete button.dataset.busy}};
}
