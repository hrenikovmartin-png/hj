// This standalone card has its own photo link. Never pass along the album key.
function addTanyaCard(){
 const gallery=document.querySelector('#cards .gallery');
 if(!gallery || gallery.querySelector('a[href="tanya.html"]'))return;
 const card=document.createElement('a');
 card.href='tanya.html';
 card.target='_blank';
 card.rel='noopener noreferrer';
 card.setAttribute('aria-label','Таня — открыть открытку в новой вкладке');
 card.innerHTML='<span class="print"><span class="initial" aria-hidden="true">Т</span><span class="name">Таня</span></span>';
 gallery.append(card);
 gallery.classList.add('with-tanya');
}
const tanyaStyle=document.createElement('style');
tanyaStyle.textContent=`
@media(min-width:761px){.gallery.with-tanya{grid-template-columns:repeat(5,minmax(0,1fr));gap:2.2vw;width:min(88%,1480px)}}
@media(max-width:760px){.gallery.with-tanya>a:last-child{grid-column:1/-1;width:calc(50% - 3vw);justify-self:center}}
`;
document.head.append(tanyaStyle);
let familyPages=null;
const keyParam=new URLSearchParams(location.hash.slice(1)).get('k');
window.addEventListener('hashchange',()=>{if(new URLSearchParams(location.hash.slice(1)).get('k')!==keyParam)location.reload()});
function withFamilyKey(url){
 if(!familyPages)return url;
 const target=url.hash.slice(1);
 if(!target.startsWith('k=')) url.hash='k='+keyParam+(target?'&to='+target:'');
 return url;
}
function familyNav(){
 if(!familyPages)return;
 document.querySelectorAll('a[data-nav]').forEach(a=>a.href=withFamilyKey(new URL(a.href)));
}
async function loadFamily(){
 if(!keyParam)return;
 const info=document.querySelector('.status');
 info.textContent='Открываем семейный альбом…';
 try{
  if(!/^[a-f0-9]{64}$/.test(keyParam))throw Error();
  const raw=Uint8Array.from(keyParam.match(/../g),part=>parseInt(part,16));
  const key=await crypto.subtle.importKey('raw',raw,'AES-GCM',false,['decrypt']);
  const response=await fetch('winter.bin?v=9');
  if(!response.ok)throw Error();
  const pack=new Uint8Array(await response.arrayBuffer());
  const plain=await crypto.subtle.decrypt({name:'AES-GCM',iv:pack.slice(0,12)},key,pack.subarray(12));
  const offset=new DataView(plain).getUint32(0)+4;
  const {pages,files}=JSON.parse(new TextDecoder().decode(new Uint8Array(plain,4,offset-4)));
  for(const [path,start,size] of files){
   const image=URL.createObjectURL(new Blob([new Uint8Array(plain,offset+start,size)],{type:path.endsWith('.png')?'image/png':'image/jpeg'}));
   for(const name in pages)pages[name]=pages[name].replaceAll(path,image);
  }
  familyPages=pages;
  const doc=new DOMParser().parseFromString(pages[document.body.dataset.page+'.html'],'text/html');
  document.querySelector('main').replaceWith(doc.querySelector('main'));
  familyNav();
  const target=new URLSearchParams(location.hash.slice(1)).get('to');
  if(target)document.getElementById(target)?.scrollIntoView();
  info.textContent='';
 }catch{
  info.textContent='Не удалось открыть фото. Проверьте полную ссылку и обновите страницу.';
  setTimeout(()=>info.textContent='',9000);
 }
}

(async function start(){
await loadFamily();
addTanyaCard();
const $ = selector => document.querySelector(selector);
const menu = $('.menu');
const nav = $('nav');
const music = $('.music');
const audio = $('audio');
const motion = matchMedia('(prefers-reduced-motion: reduce)');

function setMenu(open) {
  nav.classList.toggle('open', open);
  menu.setAttribute('aria-expanded', String(open));
  if (open) nav.querySelector('a').focus();
}
menu.onclick = () => setMenu(!nav.classList.contains('open'));
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && nav.classList.contains('open')) {
    setMenu(false);
    menu.focus();
  }
});
document.addEventListener('focusin',event => {
  if (!event.target.closest('header')) setMenu(false);
});

audio.volume = .45;
music.onclick = async () => {
  if (!audio.paused) return audio.pause();
  try {
    await audio.play();
  } catch {
    $('.status').textContent = 'Не удалось включить музыку. Попробуйте ещё раз.';
    setTimeout(() => $('.status').textContent = '', 4000);
  }
};
function syncPlayer() {
  music.setAttribute('aria-pressed', String(!audio.paused));
  music.title = audio.paused ? 'Включить музыку' : 'Выключить музыку';
  music.setAttribute('aria-label', music.title);
}
audio.onplaying = audio.onpause = syncPlayer;

// Stage each new page before switching, so the music keeps playing.
let navigation;
async function go(url, push) {
  navigation?.abort();
  navigation = new AbortController();
  try {
    const samePage = url.pathname.endsWith('/'+document.body.dataset.page+'.html') ||
      (url.pathname.endsWith('/') && document.body.dataset.page==='index');
    let page;
    if (!samePage) {
      if(familyPages){
      const path=url.pathname.split('/').pop()||'index.html';
      page=new DOMParser().parseFromString(familyPages[path], 'text/html');
      }else{
      const response = await fetch(url, {signal:navigation.signal});
      if (!response.ok) throw new Error('Missing page');
      page = new DOMParser().parseFromString(await response.text(), 'text/html');
      }
      if (!page.querySelector('main')) throw new Error('Invalid page');
    }
    if (push) {
      history.replaceState({ y: window.scrollY }, '', location.href);
      history.pushState(null, '', withFamilyKey(new URL(url)));
    }
    if (page) {
      $('main').replaceWith(page.querySelector('main'));
      nav.innerHTML = page.querySelector('nav').innerHTML;
      document.body.dataset.page = page.body.dataset.page;
      familyNav();
      addTanyaCard();
      document.title = page.title;
      $('main').focus({preventScroll:true});
      if (!motion.matches) $('main').animate([{opacity:0,transform:'translateY(8px)'},{opacity:1,transform:'none'}],{duration:320,easing:'ease-out'});
    }
    if(familyPages&&url.hash.startsWith('#k='))url.hash=new URLSearchParams(url.hash.slice(1)).get('to')||'';
    if (!push && history.state?.y != null) window.scrollTo(0, history.state.y);
    else if (['#cards','#album','#letters','#game'].includes(url.hash) && $(url.hash)) {
      $(url.hash).scrollIntoView();
      if (url.hash !== '#cards') $(url.hash).focus({preventScroll:true});
    }
    else {
      window.scrollTo(0,0);
      $('main').focus({preventScroll:true});
    }
  } catch (error) {
    if (error.name !== 'AbortError') location.assign(url);
  }
}
if (location.protocol !== 'file:') {
  history.scrollRestoration = 'manual';
  window.addEventListener('popstate', () => go(new URL(location.href),false));
}
document.addEventListener('click', event => {
  const target = event.target;
  if (!target.closest('.menu')) setMenu(false);
  const link = target.closest('a[data-nav]');
  if (link && location.protocol !== 'file:' && !event.ctrlKey && !event.metaKey && !event.shiftKey && !event.altKey && event.button===0) {
    event.preventDefault();
    go(new URL(link.href),true);
  }
  const opener = target.closest('[data-open]');
  if (opener) {
    const dialog = document.getElementById(opener.dataset.open);
    if (dialog.id === 'wish') resetWish();
    dialog.showModal();
    dialog.scrollTop = 0;
  }
  if (target.closest('.close')) target.closest('dialog').close();
  if (target.matches('dialog')) {
    const rect = target.getBoundingClientRect();
    if (event.clientX<rect.left || event.clientX>rect.right || event.clientY<rect.top || event.clientY>rect.bottom) target.close();
  }
  if (target.closest('.magic')) wish();
});
function resetWish() {
  $('#wishTitle').textContent = 'Загадайте желание';
  $('#wish p').textContent = 'Загадайте что-нибудь про себя и коснитесь звезды.';
  $('.magic').disabled = false;
  $('.magic').removeAttribute('style');
  $('#wish').querySelectorAll('.spark').forEach(el => el.remove());
}
function wish() {
  $('#wishTitle').textContent = 'Пусть сбудется!';
  $('#wish p').setAttribute('aria-live','polite');
  $('#wish p').textContent = 'Ваша звезда зажглась. Пусть в новом году она принесёт вам удачу!';
  $('.magic').disabled = true;
  $('.magic').style.cursor = 'default';
  $('#wish .close').focus();
  for(let i=0;i<34;i++) {
    const spark = document.createElement('span');
    spark.className = 'spark';
    spark.setAttribute('aria-hidden','true');
    spark.textContent = '✦';
    const angle = Math.random()*Math.PI*2;
    const radius = 70 + Math.random()*170;
    spark.style.setProperty('--x', Math.cos(angle)*radius+'px');
    spark.style.setProperty('--y', Math.sin(angle)*radius+'px');
    spark.style.animationDelay = Math.random()*.32+'s';
    $('#wish').append(spark);
  }
}

// A light, two-layer snowfall that never intercepts touches.
const canvas = $('#snow');
const ctx = canvas.getContext('2d');
let flakes, frame, lastTime=0;
function resize() {
  cancelAnimationFrame(frame);
  const dpr = Math.min(2,devicePixelRatio);
  canvas.width = innerWidth*dpr;
  canvas.height = innerHeight*dpr;
  ctx.scale(dpr,dpr);
  if (motion.matches) return;
  flakes = Array.from({length:Math.min(155,innerWidth/10)},()=>({
    x:Math.random()*innerWidth,y:Math.random()*innerHeight,
    r:.45+Math.random()**3*1.85,phase:Math.random()*6.28,alpha:.18+Math.random()*.58
  }));
  frame = requestAnimationFrame(snow);
}
function snow(t) {
  frame=requestAnimationFrame(snow);
  if (t-lastTime<32) return;
  const dt=Math.min(.1,(t-lastTime)/1000);
  lastTime=t;
  ctx.clearRect(0,0,innerWidth,innerHeight);
  ctx.fillStyle='#fff';
  for(const f of flakes) {
    f.y+=(8+f.r*10)*dt;
    if(f.y>innerHeight+4) f.y=-4;
    ctx.globalAlpha=f.alpha;
    ctx.beginPath();
    ctx.arc(f.x+12*Math.sin(t*.00065+f.phase),f.y,f.r,0,Math.PI*2);
    ctx.fill();
  }
}
window.addEventListener('resize',resize);
motion.addEventListener('change',resize);
resize();

// Use the same images in the album and enlarged view. Respect the original aspect ratio.
let photoNumber = 0;
let pictures = [];
function showPhoto(index) {
  if(!pictures.length)return;
  const viewer = $('#viewer');
  photoNumber = (index + pictures.length) % pictures.length;
  const image = pictures[photoNumber];
  const big=image.cloneNode(); big.loading='eager'; viewer.querySelector('.photo').replaceChildren(big);
  viewer.querySelector('.caption').textContent = image.alt;
  viewer.querySelector('.number').textContent = (photoNumber+1)+' / '+pictures.length;
  viewer.querySelectorAll('.back,.forward,.number').forEach(el=>el.hidden=pictures.length===1);
  if (!viewer.open) viewer.showModal();
}
document.addEventListener('click', event => {
  const group=event.target.closest('button[data-group]');
  if(group){
    const container=group.closest('.album'), section=group.dataset.group;
    container.querySelectorAll('[data-group]').forEach(button=>button.setAttribute('aria-pressed',String(button===group)));
    container.querySelectorAll('[data-chapter]').forEach(frame=>frame.hidden=section!=='all' && frame.dataset.chapter!==section);
    const intro=container.querySelector('.album-intro');
    intro.textContent=section==='0'?intro.dataset.photo:intro.dataset.intro;
    if(!motion.matches)container.querySelector('.frames').animate([{opacity:0},{opacity:1}],{duration:280});
  }
  const snapshot = event.target.closest('.snapshot');
  const keepsake = event.target.closest('.keepsake');
  if(snapshot || keepsake){
    pictures = keepsake ? [...keepsake.closest('[data-keepsakes]').querySelectorAll('img')] :
      [...document.querySelectorAll('.frame:not([hidden]) .snapshot img')];
    showPhoto(pictures.indexOf((keepsake || snapshot).querySelector('img')));
  }
  if (event.target.closest('#viewer .back')) showPhoto(photoNumber-1);
  if (event.target.closest('#viewer .forward')) showPhoto(photoNumber+1);
});
document.addEventListener('keydown', event => {
  if (!$('#viewer[open]')) return;
  if (event.key==='ArrowRight') showPhoto(photoNumber+1);
  if (event.key==='ArrowLeft') showPhoto(photoNumber-1);
});
let touchOrigin;
document.addEventListener('touchstart', event => {
  touchOrigin = event.target.closest('#viewer figure') && event.touches.length===1 ? event.touches[0] : null;
},{passive:true});
document.addEventListener('touchend', event => {
  if (!touchOrigin || !$('#viewer[open]')) return;
  const end = event.changedTouches[0];
  const dx = end.clientX-touchOrigin.clientX;
  const dy = end.clientY-touchOrigin.clientY;
  if (Math.abs(dx)>45 && Math.abs(dx)>Math.abs(dy)*1.5) showPhoto(photoNumber+(dx<0?1:-1));
  touchOrigin = null;
},{passive:true});

// Keep the open letter and the remaining notes local to the current page.
document.addEventListener('click', event => {
  const flip = event.target.closest('[data-flip]');
  if (flip) {
    const reader = flip.closest('.letters');
    const sheets = [...reader.querySelectorAll('.sheet')];
    const current = sheets.findIndex(sheet => !sheet.hidden);
    const next = (current + Number(flip.dataset.flip) + sheets.length) % sheets.length;
    sheets[current].hidden = true;
    sheets[next].hidden = false;
    reader.querySelector('.sheet-count').textContent = 'Письмо '+(next+1)+' из '+sheets.length;
    if (!motion.matches) sheets[next].animate([{opacity:0,transform:'rotate(-1deg) translateX(10px)'},{opacity:1,transform:'none'}],{duration:280,easing:'ease-out'});
    if (reader.getBoundingClientRect().top < 0) reader.scrollIntoView({block:'start'});
  }

  const draw = event.target.closest('.draw');
  if (draw) {
    const game = draw.closest('.game');
    const notes = [...game.querySelector('template').content.children];
    let remaining = notes.filter(item => !item.dataset.used);
    if (!remaining.length) {
      notes.forEach(item => delete item.dataset.used);
      remaining = notes;
    }
    const note = remaining[Math.floor(Math.random()*remaining.length)];
    note.dataset.used = 'true';
    const result = game.querySelector('.drawn');
    const counter = document.createElement('span');
    counter.textContent = 'Записка '+(notes.length-remaining.length+1)+' из '+notes.length;
    result.replaceChildren(counter,note.cloneNode(true));
    draw.querySelector('span').textContent = remaining.length===1 ? 'Начать заново' : 'Вытянуть ещё';
    if (!motion.matches) {
      game.querySelector('.jar').animate({transform:['rotate(0)','rotate(-5deg)','rotate(5deg)','rotate(0)']},360);
      result.animate([{opacity:0,transform:'translateY(12px)'},{opacity:1,transform:'none'}],{duration:320});
    }
    if (draw.getBoundingClientRect().bottom > innerHeight) draw.scrollIntoView({block:'nearest'});
  }
});

})();
