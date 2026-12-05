/* Homepage atmosphere only: starfield + gentle pointer parallax. No product logic. */
const gate=document.querySelector('.ritual-gate');
const canvas=document.getElementById('gateSky');
if(gate&&canvas){
  const ctx=canvas.getContext('2d');let stars=[],raf=0,w=0,h=0,dpr=1;
  const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
  function resize(){dpr=Math.min(devicePixelRatio||1,2);w=gate.clientWidth;h=gate.clientHeight;canvas.width=w*dpr;canvas.height=h*dpr;canvas.style.width=w+'px';canvas.style.height=h+'px';ctx.setTransform(dpr,0,0,dpr,0,0);stars=Array.from({length:Math.min(170,Math.floor(w*h/9000))},()=>({x:Math.random()*w,y:Math.random()*h,r:Math.random()*1.1+.25,a:Math.random()*.6+.12,s:Math.random()*.04+.01,p:Math.random()*Math.PI*2}))}
  function draw(t){ctx.clearRect(0,0,w,h);for(const s of stars){const tw=.55+.45*Math.sin(t*s.s+s.p);ctx.beginPath();ctx.arc(s.x,s.y,s.r,0,Math.PI*2);ctx.fillStyle=`rgba(232,223,204,${s.a*tw})`;ctx.fill()}raf=requestAnimationFrame(draw)}
  function start(){if(reduce){draw(0);return}cancelAnimationFrame(raf);raf=requestAnimationFrame(draw)}
  resize();start();addEventListener('resize',()=>{resize();start()},{passive:true});
  gate.addEventListener('pointermove',e=>{const r=gate.getBoundingClientRect();const x=(e.clientX-r.left)/r.width-.5,y=(e.clientY-r.top)/r.height-.5;const ast=gate.querySelector('.gate-astrolabe');if(ast)ast.style.transform=`translate(-50%,-50%) translate(${x*10}px,${y*10}px)`;gate.style.setProperty('--mx',`${x*100}%`);gate.style.setProperty('--my',`${y*100}%`)},{passive:true});
}
