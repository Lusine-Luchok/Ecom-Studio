(()=>{'use strict';
const root=document.documentElement, toggle=document.getElementById('language');
let lang='hy';try{lang=localStorage.getItem('ecom-language')==='en'?'en':'hy'}catch(e){}
function translate(){root.lang=lang;document.querySelectorAll('[data-hy][data-en]').forEach(el=>el.textContent=el.dataset[lang]);if(toggle){toggle.textContent=lang==='hy'?'EN':'HY';toggle.setAttribute('aria-label',lang==='hy'?'Switch to English':'Հայերեն');}document.title=(document.body.dataset[lang==='hy'?'titleHy':'titleEn']||'Ecom Studio')+' | Ecom Studio';}
translate();toggle?.addEventListener('click',()=>{lang=lang==='hy'?'en':'hy';try{localStorage.setItem('ecom-language',lang)}catch(e){}translate()});
const menu=document.querySelector('.menu-toggle'),nav=document.getElementById('site-nav');
if(nav){const node=document.createElement('a');node.href='student.html';node.className='nav-portal';node.innerHTML='<span data-hy="Ուսանողի մուտք" data-en="Student portal">Ուսանողի մուտք</span>';nav.append(node);translate();}
if(nav){const gift=document.createElement('a');gift.href='gift-cards.html';gift.innerHTML='<span data-hy="Նվեր քարտեր" data-en="Gift Cards">Նվեր քարտեր</span>';if(location.pathname.endsWith('/gift-cards.html'))gift.setAttribute('aria-current','page');nav.append(gift);const footer=document.querySelector('.footer-nav');if(footer)footer.append(gift.cloneNode(true));translate();}
function closeMenu(){nav?.classList.remove('open');menu?.setAttribute('aria-expanded','false')}
menu?.addEventListener('click',()=>{const open=nav.classList.toggle('open');menu.setAttribute('aria-expanded',String(open))});nav?.addEventListener('click',e=>{if(e.target.closest('a'))closeMenu()});document.addEventListener('keydown',e=>{if(e.key==='Escape')closeMenu()});
const expired=Date.now()>=Date.parse('2027-01-08T00:00:00+04:00');document.querySelectorAll('.cohort-open').forEach(el=>el.hidden=expired);document.querySelectorAll('.cohort-closed').forEach(el=>el.hidden=!expired);
if(expired){document.querySelectorAll('.registration-link span').forEach(el=>{el.dataset.hy='Հարցնել հաջորդ խմբի մասին';el.dataset.en='Ask about the next cohort'});translate()}
const track=document.querySelector('.slides'),dots=[...document.querySelectorAll('[data-slide]')];if(track&&dots.length){let active=0;function slide(i){active=(i+dots.length)%dots.length;track.style.transform='translateX(-'+active*100+'%)';dots.forEach((dot,j)=>dot.setAttribute('aria-pressed',String(j===active)))}dots.forEach(dot=>dot.addEventListener('click',()=>slide(Number(dot.dataset.slide))));let x=null;track.addEventListener('touchstart',e=>{x=e.changedTouches[0].clientX},{passive:true});track.addEventListener('touchend',e=>{if(x!==null){let delta=e.changedTouches[0].clientX-x;if(Math.abs(delta)>45)slide(active+(delta<0?1:-1));x=null}},{passive:true});}
const gallery=document.getElementById('gallery');if(gallery){const thumbs=[...gallery.querySelectorAll('[data-image]')],image=gallery.querySelector('#gallery-image'),counter=gallery.querySelector('#gallery-counter');let idx=0;function view(i){idx=(i+thumbs.length)%thumbs.length;image.src=thumbs[idx].dataset.image;image.alt='Casa Suarez project '+(idx+1);counter.textContent=(idx+1)+' / '+thumbs.length;thumbs.forEach((b,j)=>b.setAttribute('aria-pressed',String(idx===j)))}document.querySelectorAll('[data-gallery]').forEach(b=>b.addEventListener('click',()=>{view(0);gallery.showModal()}));gallery.querySelector('[data-close]').addEventListener('click',()=>gallery.close());gallery.querySelector('[data-prev]').addEventListener('click',()=>view(idx-1));gallery.querySelector('[data-next]').addEventListener('click',()=>view(idx+1));thumbs.forEach((b,i)=>b.addEventListener('click',()=>view(i)));gallery.addEventListener('keydown',e=>{if(e.key==='ArrowLeft'){e.preventDefault();view(idx-1)}if(e.key==='ArrowRight'){e.preventDefault();view(idx+1)}});gallery.addEventListener('click',e=>{if(e.target===gallery)gallery.close()})}
})();
/* Progressive, once-only motion; content remains visible without JavaScript. */
if ('IntersectionObserver' in window && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
 const seen = new IntersectionObserver(entries => {
  entries.forEach(({isIntersecting,target}) => {
   if (isIntersecting) { target.classList.add('studio-reveal'); seen.unobserve(target); }
  });
 }, {threshold: 0.14});
 document.querySelectorAll('.course-promo,.metrics,.discount,.offer-ribbon,.studio-quote,.card,.project-card,.team-story,.project-feature,.countdown-panel,.section-head,.hero-slider').forEach(el=>seen.observe(el));
}
document.querySelectorAll('.project-remote img').forEach(img=>{
 const fallback=()=>img.classList.add('cover-unavailable');
 img.addEventListener('error',fallback);
 if(img.complete && !img.naturalWidth)fallback();
});

/* Armenia time: registration is open through January 7. */
(()=>{const section=document.getElementById('registration-countdown');if(!section)return;const deadline=Date.parse('2027-01-08T00:00:00+04:00');let timer;
function tick(){const left=Math.max(0,Math.floor((deadline-Date.now())/1000));const vals={days:Math.floor(left/86400),hours:Math.floor(left%86400/3600),minutes:Math.floor(left%3600/60),seconds:left%60};for(const key in vals){section.querySelector('[data-count="'+key+'"]').textContent=String(vals[key]).padStart(2,'0')}if(Date.now()>=deadline){section.hidden=true;clearInterval(timer);document.querySelectorAll('.cohort-open').forEach(el=>el.hidden=true);document.querySelectorAll('.cohort-closed').forEach(el=>el.hidden=false)}}
tick();if(!section.hidden)timer=setInterval(tick,1000);})();

