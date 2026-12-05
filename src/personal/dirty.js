const DEFAULT='有未保存的修改。离开会丢失这些内容；请先保存，或取消离开。';
export function createDirtyGuard(isDirty,{message=DEFAULT}={}){
  const before=e=>{if(isDirty()){e.preventDefault();e.returnValue='';}};
  const click=e=>{const a=e.target.closest?.('a[href]');if(!a||!isDirty())return;const href=a.getAttribute('href');if(!href||href.startsWith('#')||href.startsWith('javascript:'))return;if(!confirm(message)){e.preventDefault();e.stopPropagation();}};
  window.addEventListener('beforeunload',before);document.addEventListener('click',click,true);
  return {destroy(){window.removeEventListener('beforeunload',before);document.removeEventListener('click',click,true)}};
}
