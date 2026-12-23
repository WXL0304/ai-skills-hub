"use strict";
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
const P=[
["Working prototype","Local meeting copilot","Suggests answers and next questions during live meetings, using models that run on the local computer.","<em>43 / 45</em> right card found","c1","43<em>/45</em>","local-meeting-copilot","https://wxl0304.github.io/assets/media/meeting-local-model.webp?v=a2a1f2cf5c","Terminal output: a price question gets an approved answer and an unknown question gets a polite reply",""],
["Released","Activity book production","Print-ready children's seek-and-find activity books, from puzzle design to cover.","<em>64</em> pages, on sale on Amazon","c2","64<em>pp</em>","activity-book-production","https://wxl0304.github.io/assets/media/book-play.webp?v=a2a1f2cf5c","Little Bear activity book: object list, a found piggy bank, and a partly colored garden page",""],
["Working prototype","3D host explainer video","A 3D owl presents a topic from a news desk, with animated charts beside it.","<em>13s</em> sample, rendered in ~40 min","c3","13<em>s</em>","3d-host-explainer-video","https://wxl0304.github.io/assets/media/host-cycles.webp?v=a2a1f2cf5c","The 3D owl host at its news desk, rendered with soft, even fur",""],
["Working prototype","2D animated explainer video","One storyboard becomes animated explainer videos with moving titles, diagrams and numbers.","<em>4</em> videos in 1 min 49 s","c4","4<em>×</em>","animated-explainer-video","https://wxl0304.github.io/assets/media/explainer-shapes.webp?v=a2a1f2cf5c","The same explainer scene as a wide English frame and a tall Chinese frame",""],
["Released","LinkedIn weekly: Carbon Intelligence","Weekly English LinkedIn column on carbon markets and finance, plus company-page maintenance.","<em>1</em> sourced insight a week","c5","No.<em>006</em>","linkedin-weekly","assets/insight-006.webp","Carbon Intelligence INSIGHT No.006 cover: The rock captured almost nothing. The soil may have decided.","contain"],
["Released","LinkedIn Benchmark","Three carbon-market posts torn down into a fixed 100-point standard.","Theme <em>25</em> · Text <em>30</em> · Visuals <em>15</em> · Credibility <em>20</em> · Timing <em>10</em>","c6","118–<em>126</em>","linkedin-benchmark","https://wxl0304.github.io/assets/media/linkedin-benchmark.svg?v=a2a1f2cf5c","LinkedIn benchmark standard: Theme 25, Text 30, Visuals 15, Credibility 20, Timing 10",""],
["Released","LinkedIn Engage","Peer comments and replies from approved templates, friendly and objective.","<em>80+</em> to post","c1","80<em>+</em>","","","",""],
["MVP complete","Carbon Intelligence","Carbon credit supply, auction prices and policy together, with a source for every figure.","No source, <em>no figure</em>","c2","v<em>0.2</em>","carbon-intelligence","https://wxl0304.github.io/assets/media/carbon-prices-en.webp?v=a2a1f2cf5c","Line chart of California and Quebec carbon auction prices since 2020, beside the reserve price",""],
["Released","Skills hub maintenance","Scan, test, review for privacy, approve, then publish.","Every record approved <em>word by word</em>","c3","61<em>✓</em>","skills-hub-maintenance","https://wxl0304.github.io/assets/media/hub-site.webp?v=a2a1f2cf5c","The skills library page with search, filters and skill cards",""]];
document.getElementById('cards').innerHTML=P.map((p,idx)=>`<a class="card" data-status="${p[0]}" href="https://wxl0304.github.io/projects/${p[6]?p[6]+'/':''}" target="_blank" rel="noopener" aria-label="Open ${p[1]} project page" target="_blank" rel="noopener"><div class="cover ${p[4]}">${p[7]?`<img class="${p[9]}" src="${p[7]}" alt="${p[8]}" loading="lazy" decoding="async">`:`<div class="mock"><div class="big">${p[5]}</div><div class="mini">${[38,58,46,82,100].map((h,j)=>`<i style="height:${[h,100-h+24,30+j*16,88-j*13][idx%4]}%"></i>`).join('')}</div><i class="m"></i><i class="s"></i></div>`}</div><div class="body"><div class="status"><i></i>${p[0]}</div><h3>${p[1]}</h3><p>${p[2]}</p><div class="metric">${p[3]}</div><div class="open">Open project →</div></div></a>`).join('');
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
bb.innerHTML=[71,75,81,88].map(v=>`<i style="height:${v}%"></i>`).join('')+'<i id="liveBar" style="height:88%;background:linear-gradient(180deg,#fff,var(--mint))"></i>';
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
const themeBtn=document.getElementById('themeBtn');
themeBtn.onclick=()=>{const l=document.body.dataset.theme==='light';document.body.dataset.theme=l?'':'light';try{localStorage.setItem('hub-theme',l?'dark':'light')}catch(e){}};
try{if(localStorage.getItem('hub-theme')==='light')document.body.dataset.theme='light'}catch(e){}
const tour=document.getElementById('tour');
document.getElementById('tourBtn').onclick=()=>{tour.style.display='block';tour.play()};
addEventListener('keydown',e=>{if(e.key==='/'&&!/INPUT|TEXTAREA/.test(document.activeElement.tagName)){e.preventDefault();document.getElementById('ph').focus()}});
