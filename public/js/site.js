/* DentalNisaa — shared behaviour for every page */
(function(){
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
const RM=matchMedia('(prefers-reduced-motion: reduce)').matches;

// menu (phones)
const mb=$('.menu-btn');
if(mb){mb.addEventListener('click',()=>{const o=document.documentElement.classList.toggle('menu-open');mb.setAttribute('aria-expanded',o);if(window.__lenis)o?window.__lenis.stop():window.__lenis.start()});
  $$('.mnav a').forEach(a=>a.addEventListener('click',()=>{document.documentElement.classList.remove('menu-open');mb.setAttribute('aria-expanded',false);window.__lenis&&window.__lenis.start()}))}

// open now? (Asia/Kolkata; Mon–Sat 10:30–14:00 and 16:30–20:00)
const status=()=>{
  const p=new Intl.DateTimeFormat('en-GB',{timeZone:'Asia/Kolkata',weekday:'short',hour:'2-digit',minute:'2-digit',hour12:false}).formatToParts(new Date());
  const g=k=>(p.find(x=>x.type===k)||{}).value;const d=g('weekday'),m=(+g('hour'))*60+(+g('minute'));
  const open=d!=='Sun'&&((m>=630&&m<840)||(m>=990&&m<1200));
  let txt;
  if(open)txt=m<840?'Open now, until 2 pm':'Open now, until 8 pm';
  else if(d!=='Sun'&&m<630)txt='Opens today at 10:30 am';
  else if(d!=='Sun'&&m>=840&&m<990)txt='Opens again at 4:30 pm';
  else txt=(d==='Sat'||d==='Sun')?'Opens Monday at 10:30 am':'Opens tomorrow at 10:30 am';
  if(d==='Sat'&&m>=1200)txt='Opens Monday at 10:30 am';
  $$('[data-status]').forEach(el=>{el.classList.toggle('open',open);const s=el.querySelector('span');if(s)s.textContent=txt});
  $$('[data-today]').forEach(el=>{el.classList.toggle('today',el.dataset.today===d)});
};
status();setInterval(status,60000);

// the home page runs its own motion system (only the simple reveals are handled here)
if(document.body.dataset.home){const io=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){e.target.classList.add('in');io.unobserve(e.target)}}),{rootMargin:'0px 0px -8% 0px'});$$('.reveal').forEach(e=>io.observe(e));return}
const hd=$('.hd');
if(!window.gsap||RM){document.documentElement.classList.add('no-motion');$$('.reveal').forEach(e=>e.classList.add('in'));return}
gsap.registerPlugin(ScrollTrigger);
document.documentElement.classList.add('js-motion');
let lenis=null;
if(window.Lenis){lenis=new Lenis({smoothWheel:false,syncTouch:false});window.__lenis=lenis;lenis.on('scroll',ScrollTrigger.update);gsap.ticker.add(t=>lenis.raf(t*1000));gsap.ticker.lagSmoothing(0)}
const E='expo.out';
// headings rise word by word
$$('[data-split]').forEach(el=>{
  const walk=n=>{[...n.childNodes].forEach(c=>{if(c.nodeType===3){const f=document.createDocumentFragment();c.textContent.split(/(\s+)/).forEach(w=>{if(!w)return;if(/^\s+$/.test(w))f.append(w);else{const s=document.createElement('span');s.className='wd';s.textContent=w;f.append(s)}});c.replaceWith(f)}else if(c.nodeType===1)walk(c)})};
  walk(el);
  gsap.to(el.querySelectorAll('.wd'),{opacity:1,y:0,duration:1.1,stagger:.035,ease:E,scrollTrigger:{trigger:el,start:'top 90%'}});
});
$$('.eyeb').forEach(e=>ScrollTrigger.create({trigger:e,start:'top 92%',once:true,onEnter:()=>e.classList.add('in')}));
ScrollTrigger.batch('.reveal',{start:'top 92%',once:true,onEnter:b=>b.forEach((e,i)=>setTimeout(()=>e.classList.add('in'),i*70))});
// buttons lean toward the cursor
if(matchMedia('(hover:hover) and (pointer:fine)').matches)$$('.mag').forEach(b=>{
  const qx=gsap.quickTo(b,'x',{duration:.5,ease:'power3'}),qy=gsap.quickTo(b,'y',{duration:.5,ease:'power3'});
  b.addEventListener('pointermove',e=>{const r=b.getBoundingClientRect();qx((e.clientX-r.left-r.width/2)*.25);qy((e.clientY-r.top-r.height/2)*.35)});
  b.addEventListener('pointerleave',()=>{qx(0);qy(0)});
});
// in-page links glide
$$('a[href^="#"]').forEach(a=>a.addEventListener('click',e=>{const id=a.getAttribute('href');if(id.length<2)return;const t=document.querySelector(id);if(t&&lenis){e.preventDefault();lenis.scrollTo(t,{offset:-90,duration:1.2})}}));
// page-hero ghost word drifts
const g=$('.phero-ghost');if(g)gsap.fromTo(g,{xPercent:6},{xPercent:-10,ease:'none',scrollTrigger:{trigger:'.phero',start:'top top',end:'bottom top',scrub:.3}});
addEventListener('load',()=>ScrollTrigger.refresh());
})();
