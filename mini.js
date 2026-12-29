{
const dog=document.getElementById('dog');let busy=false;
dog.addEventListener('click',async()=>{if(busy||matchMedia('(prefers-reduced-motion:reduce)').matches)return;busy=true;const r=dog.getBoundingClientRect(),W=innerWidth,out=-(r.right+30),back=W-r.left+30,hop=[...Array(9)].map((_,i)=>({transform:`translateY(${i%2?-r.height*.13:0}px) rotate(${i%2?3:-3}deg)`})),img=dog.firstElementChild;
 const h=img.animate(hop,{duration:1500,iterations:Infinity});await dog.animate([{transform:'none'},{transform:`translateX(${out}px)`}],{duration:Math.max(900,-out*1.7),easing:'ease-in'}).finished;await dog.animate([{transform:`translateX(${back}px)`},{transform:'none'}],{duration:Math.max(900,back*1.9),easing:'ease-out'}).finished;h.cancel();busy=false});

const bar=document.querySelector('.hd.in');if(bar){const f=()=>bar.classList.toggle('sc',scrollY>24);addEventListener('scroll',f,{passive:true});f()}
/* hang polaroids on a rope: one rope per row, each card tilted the way the rope slopes */
const hang=(box,cards,o)=>{const go=()=>{const W=document.documentElement.clientWidth,ph=W<=700;box.querySelectorAll('.rope').forEach(e=>e.remove());
 const sag=ph?14:Math.max(22,Math.min(46,W*.03)),pw=ph?15:Math.max(17,Math.min(28,W*.0185)),left=box.getBoundingClientRect().left;
 cards.forEach(c=>{c.style.marginTop='0px';c.style.transform='none'});
 const rows={};cards.forEach(c=>{(rows[c.offsetTop]??=[]).push(c)});
 for(const y in rows)rows[y].forEach((c,j)=>{const r=c.getBoundingClientRect(),x=(r.left+r.width/2)/W*2-1;c._m=sag*(1-x*x+.14)-1;c._r=(-x*(ph?2.4:2.8)+[-.4,.5,-.3,.5,-.4][j%5]).toFixed(2)});
 cards.forEach(c=>{c.style.marginTop=c._m+'px'});
 const seen=new Set();for(const y in rows){const c=rows[y][0],t=c.offsetTop-c._m,i=new Image();i.src='m/rope.webp';i.alt='';i.className='rope';Object.assign(i.style,{left:-left+'px',top:t+'px',width:W+'px',height:sag*1.32+'px'});box.prepend(i)}
 cards.forEach(c=>{c.style.transform=`rotate(${c._r}deg)`;c.querySelectorAll('.peg').forEach(e=>e.remove());['pegA','pegC'].forEach((n,k)=>{const p=new Image();p.src='m/'+n+'.webp';p.alt='';p.className='peg';p.style.width=pw+'px';p.style.top=-pw*1.32+'px';p.style[k?'right':'left']='12%';c.append(p)})})};
 go();addEventListener('load',go);let w=innerWidth;addEventListener('resize',()=>{if(innerWidth!==w){w=innerWidth;go()}})};
const ab=document.querySelector('.about');if(ab){hang(ab,[ab.querySelector('.ph')]);const f=document.querySelector('.faves');f.classList.remove('rv');hang(f,[...f.children].filter(e=>e.tagName==='FIGURE'))}
}