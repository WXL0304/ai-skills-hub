"use strict";
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
document.querySelectorAll('.fchip').forEach(b=>b.onclick=()=>{document.querySelectorAll('.fchip').forEach(x=>x.classList.remove('on'));b.classList.add('on');document.querySelectorAll('.card').forEach(c=>c.style.display=(b.dataset.f==='All'||c.dataset.status===b.dataset.f)?'':'none');document.getElementById('cards').scrollTo({left:0})});
const words=["AGENTIC WORKFLOWS","CARBON MARKETS","LOCAL MODELS","MRV","SCORED BEFORE PUBLISHING","HUMAN APPROVAL","PRIMARY SOURCES","61 TESTS"];
document.getElementById('mq').innerHTML=(words.concat(words)).map(w=>`<span><b>◆</b> ${w}</span>`).join('');
function railBy(d){document.getElementById('cards').scrollBy({left:d*420,behavior:reduced?'auto':'smooth'})}
document.getElementById('railPrev').onclick=()=>railBy(-1);
document.getElementById('railNext').onclick=()=>railBy(1);
const burger=document.getElementById('burger');
burger.onclick=()=>{const n=document.getElementById('nav');n.classList.toggle('open');burger.setAttribute('aria-expanded',n.classList.contains('open'))};
const phs=["Describe a task…","Meeting → minutes…","Check a print PDF…","Rank project risks…"];let pi=0;
if(!reduced)setInterval(()=>{pi=(pi+1)%phs.length;document.getElementById('ph').placeholder=phs[pi]},2800);
function setQ(el){const i=document.getElementById('ph');i.value=el.textContent;i.focus()}
/* waveform */
const wave=document.getElementById('wave');wave.innerHTML=Array.from({length:56},()=>'<i></i>').join('');
function pulseWave(){[...wave.children].forEach((b,i)=>b.style.height=(8+Math.abs(Math.sin(i*.55+performance.now()/280))*34)+'px')}
if(reduced){[...wave.children].forEach((b,i)=>b.style.height=(10+Math.abs(Math.sin(i*.55))*26)+'px')}else{(function loop(){pulseWave();requestAnimationFrame(loop)})()}
document.querySelectorAll('.q').forEach(b=>b.onclick=()=>{document.querySelectorAll('.q').forEach(x=>x.classList.remove('on'));b.classList.add('on');document.getElementById('ans').textContent=b.dataset.a});
/* reveal + steps + chapter + counters */
const io=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){e.target.classList.add('in','on');if(e.target.dataset.ch)document.body.dataset.ch=e.target.dataset.ch}}),{threshold:.18});
document.querySelectorAll('.reveal,.step,section[data-ch]').forEach(el=>io.observe(el));
const cio=new IntersectionObserver(es=>es.forEach(e=>{if(!e.isIntersecting)return;cio.unobserve(e.target);const el=e.target,n=+el.dataset.n;if(reduced){el.textContent=n;return}const t0=performance.now();(function f(t){const k=Math.min(1,(t-t0)/1100);el.textContent=Math.round(n*(1-Math.pow(1-k,3)));if(k<1)requestAnimationFrame(f)})(t0)}),{threshold:.5});
document.querySelectorAll('[data-n]').forEach(el=>cio.observe(el));
/* trace typing */
const lines=['<span class="dim">→</span> topic selected · ERW four-year field trial','<span class="dim">→</span> figures matched to source · 4 / 4','<span class="dim">→</span> benchmark · Theme 25 · Text 30 · Visuals 15 · Credibility 20 · Timing 10','<span class="ok">✓ score 88 / 100</span> · above the 75 line','<span class="dim">→</span> waiting for human approval …'];
const trace=document.getElementById('trace');
if(reduced){trace.innerHTML=lines.join('<br>')}else{let li=0;const tio=new IntersectionObserver(es=>{if(!es[0].isIntersecting)return;tio.disconnect();(function next(){if(li>=lines.length)return;const d=document.createElement('div');d.innerHTML=lines[li++];trace.appendChild(d);setTimeout(next,650)})()},{threshold:.35});tio.observe(trace)}
/* benchmark slider */
const range=document.getElementById('scoreRange'),out=document.getElementById('scoreOut'),note=document.getElementById('scoreNote'),bb=document.getElementById('benchBars');
bb.innerHTML=[71,75,81,88].map(()=>'<i></i>').join('')+'<i id="liveBar"></i>';[...bb.children].forEach((el,i)=>el.style.height=[71,75,81,88,88][i]+'%');document.getElementById('liveBar').style.background='linear-gradient(180deg,#fff,var(--mint))';
range.addEventListener('input',()=>{const v=+range.value;out.textContent=v;document.getElementById('liveBar').style.height=v+'%';note.textContent=v>=90?'Publish line reached.':v>=80?'Above the future 80 line — ready for review.':v>=75?'Above the 75 line — ready for review.':'Below the line — strengthen the weakest dimension first.'});
/* progress + parallax demo */
addEventListener('scroll',()=>{const h=document.documentElement;document.getElementById('prog').style.width=(h.scrollTop/(h.scrollHeight-h.clientHeight)*100)+'%';
if(!reduced){const y=h.scrollTop;document.getElementById('demo').style.transform=`translateY(${Math.min(26,y*.035)}px) scale(${1-Math.min(.025,y*.00003)})`}},{passive:true});
/* tilt + glare + magnetic (pointer only) */
if(matchMedia('(pointer:fine)').matches&&!reduced){
document.querySelectorAll('.card').forEach(c=>{c.addEventListener('pointermove',e=>{const r=c.getBoundingClientRect(),x=(e.clientX-r.left)/r.width,y=(e.clientY-r.top)/r.height;c.style.setProperty('--mx',x*100+'%');c.style.setProperty('--my',y*100+'%');c.style.transform=`perspective(900px) rotateX(${(0.5-y)*6}deg) rotateY(${(x-0.5)*8}deg) translateY(-4px)`});c.addEventListener('pointerleave',()=>c.style.transform='')});
document.querySelectorAll('.magnetic').forEach(b=>{b.addEventListener('pointermove',e=>{const r=b.getBoundingClientRect();b.style.transform=`translate(${(e.clientX-r.left-r.width/2)*.14}px,${(e.clientY-r.top-r.height/2)*.22}px)`});b.addEventListener('pointerleave',()=>b.style.transform='')});
}
/* hero canvas particles + waveform, DPR capped, pauses offscreen */
(function(){if(reduced)return;const cv=document.getElementById('fx'),ctx=cv.getContext('2d');let W,H,pts=[],run=true;
function size(){const d=Math.min(devicePixelRatio||1,1.6);W=cv.clientWidth;H=cv.clientHeight;cv.width=W*d;cv.height=H*d;ctx.setTransform(d,0,0,d,0,0);
const n=Math.min(95,Math.floor(W/13));pts=Array.from({length:n},()=>({x:Math.random()*W,y:Math.random()*H,vx:(Math.random()-.5)*.32,vy:(Math.random()-.5)*.32,r:Math.random()*1.7+.5}))}
size();addEventListener('resize',size);
new IntersectionObserver(e=>run=e[0].isIntersecting).observe(cv);
(function draw(t){requestAnimationFrame(draw);if(!run)return;ctx.clearRect(0,0,W,H);
for(const p of pts){p.x+=p.vx;p.y+=p.vy;if(p.x<0||p.x>W)p.vx*=-1;if(p.y<0||p.y>H)p.vy*=-1}
ctx.lineWidth=1;for(let i=0;i<pts.length;i++)for(let j=i+1;j<pts.length;j++){const a=pts[i],b=pts[j],dx=a.x-b.x,dy=a.y-b.y,d=dx*dx+dy*dy;if(d<12100){ctx.strokeStyle=`rgba(77,227,177,${.16*(1-d/12100)})`;ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(b.x,b.y);ctx.stroke()}}
for(const p of pts){ctx.fillStyle='rgba(167,243,208,.85)';ctx.beginPath();ctx.arc(p.x,p.y,p.r,0,7);ctx.fill()}
ctx.strokeStyle='rgba(45,212,191,.4)';ctx.lineWidth=1.6;ctx.beginPath();
for(let x=0;x<=W;x+=7){const y=H*.78+Math.sin(x*.012+t/620)*22+Math.sin(x*.03+t/340)*8;x?ctx.lineTo(x,y):ctx.moveTo(x,y)}ctx.stroke();
})(0)})();

/* retained: spotlight, theme, tour, slash-search (original XL-01 pet is injected by the shell) */
addEventListener('pointermove',e=>{const s=document.getElementById('spot');if(s){s.style.left=e.clientX+'px';s.style.top=e.clientY+'px'}},{passive:true});
const tour=document.getElementById('tour');
document.getElementById('tourBtn').onclick=()=>{tour.style.display='block';tour.play()};
addEventListener('keydown',e=>{if(e.key==='/'&&!/INPUT|TEXTAREA/.test(document.activeElement.tagName)){e.preventDefault();document.getElementById('ph').focus()}});
