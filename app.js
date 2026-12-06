const $ = (s) => document.querySelector(s);
const modal = $('#modal');
const content = $('#content');
let stopGame = () => {};
let opened = [];
try { opened = JSON.parse(localStorage.getItem('adviento-v2') || '[]'); } catch {}
const preview = CONFIG.preview === true;
const tz = 'America/Costa_Rica';

function dateParts(){
  return Object.fromEntries(
    new Intl.DateTimeFormat('en-CA',{timeZone:tz,year:'numeric',month:'2-digit',day:'2-digit'})
      .formatToParts(new Date())
      .map(x=>[x.type,x.value])
  );
}
function releaseKey(){ return CONFIG.year*10000 + CONFIG.releaseMonth*100 + CONFIG.releaseDay; }
function unlocked(){
  if(preview) return 24;
  const p = dateParts();
  const key = Number(p.year)*10000 + Number(p.month)*100 + Number(p.day);
  if(key < releaseKey()) return 0;
  const end = CONFIG.year*10000 + 1224;
  if(key > end) return 24;
  return Math.max(0, Math.min(24, Number(p.day) - (CONFIG.releaseDay - 1)));
}
function nextUnlockDate(){
  const n = unlocked();
  if(n <= 0) return new Date(`${CONFIG.year}-${String(CONFIG.releaseMonth).padStart(2,'0')}-${String(CONFIG.releaseDay).padStart(2,'0')}T00:00:00-06:00`);
  if(n >= 24) return null;
  const d = CONFIG.releaseDay + n;
  return new Date(`${CONFIG.year}-12-${String(d).padStart(2,'0')}T00:00:00-06:00`);
}
const lockIcon = '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="6" y="10" width="12" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3M12 14v3"/></svg>';
function render(){
  const n = unlocked();
  const seen = opened.filter(d=>d>=1&&d<=n);
  $('#days').innerHTML = DAYS.map((d,i)=>`
    <button class="day ${seen.includes(i+1)?'opened':''} ${n>0 && i+1===n&&!seen.includes(i+1)?'available':''}" data-day="${i+1}" aria-label="Día ${i+1}${i+1>n?', bloqueado':seen.includes(i+1)?', abierto':', disponible'}">
      <span class="number">${i+1}</span><span class="state">${seen.includes(i+1)?'✓':i+1>n?lockIcon:'♡'}</span>
    </button>`).join('');
  $('#bar').value = seen.length;
  $('#status').textContent = `${seen.length} de 24 abiertas`;
  document.querySelectorAll('[data-day]').forEach(b => b.onclick = () => openDay(+b.dataset.day));
  renderSide(n,seen);
}
function renderSide(n,seen){
  const art=$('#sideImage'); art.classList.remove('has-photo'); art.innerHTML='';
  if(n===0){
    $('#sideTitle').textContent='♡ Tu primera sorpresa ♡';
    $('#sideHeading').textContent='Mi precioso...';
    $('#sideBody').textContent='Preparé 24 pequeños regalos para recordarte cuánto te amo. El primero te espera el 1 de diciembre.';
    $('#today').innerHTML='Descubrí tu regalo <span>→</span>'; return;
  }
  const d=DAYS[n-1];
  $('#sideTitle').textContent=`♡ Día ${n} ♡`;
  $('#sideHeading').textContent=seen.includes(n)?d.title:'Un regalo para vos';
  $('#sideBody').textContent=seen.includes(n)?d.body.slice(0,125)+(d.body.length>125?'…':''):'Hoy te espera otro pedacito de nuestra historia. ¿Lo abrimos?';
  if(seen.includes(n)){
    const k=d.photos?.[0]|| (d.type==='gallery'?d.media?.[0]:null)||d.photo;
    if(k&&MEDIA.photos[k]){const img=new Image();img.alt=MEDIA.photos[k].title;img.onload=()=>{art.classList.add('has-photo')};img.src=MEDIA.photos[k].src;art.append(img);}
  }
  $('#today').innerHTML=(seen.includes(n)?'Volver a ver sorpresa':'Abrir sorpresa completa')+' <span>→</span>';
}
function tick(){
  const n=unlocked(), next=nextUnlockDate();
  const christmas=Date.parse(`${CONFIG.year}-12-25T00:00:00-06:00`);
  const days=Math.max(0,Math.ceil((christmas-Date.now())/86400000));
  $('#christmas').textContent=days===0?'♡ ¡Feliz Navidad! ♡':`Faltan ${days} días para Navidad`;
  if(preview){$('#countdown').textContent='Modo de prueba';$('#timerNote').textContent='Todas las sorpresas disponibles';}
  else if(n>=24){$('#countdown').textContent='¡Feliz Navidad!';$('#timerNote').textContent='Las 24 sorpresas están disponibles';}
  else if(next){
    const s=Math.max(0,Math.floor((next.getTime()-Date.now())/1000));
    $('#countdown').textContent=`${s>=86400?Math.floor(s/86400)+' d ':''}${String(Math.floor(s/3600)%24).padStart(2,'0')} h ${String(Math.floor(s/60)%60).padStart(2,'0')} min ${String(s%60).padStart(2,'0')} s`;
    $('#timerNote').textContent=`${n+1} de diciembre · 12:00 a. m. (Costa Rica)`;
  }
  if(n!==tick.last){tick.last=n;render();renderGallery();renderVoiceLibrary();}
}

function photoCard(key){
  const item = MEDIA.photos[key];
  if(!item) return `<div class="placeholder">♡ Foto pendiente</div>`;
  return `<div class="polaroid"><img loading="lazy" src="${item.src}" alt="${item.title}" onerror="this.parentElement.outerHTML='<div class=\'placeholder\'>♡ No se pudo cargar la foto</div>'"><div class="caption">${item.title}</div></div>`;
}
function galleryCards(keys){
  return `<div class="media-grid">${keys.map(photoCard).join('')}</div>`;
}
function videoCard(key){
  const item = MEDIA.videos[key];
  if(!item) return `<div class="placeholder">♡ Video pendiente</div>`;
  return `<div class="mini-card"><video controls playsinline preload="metadata" src="${item.src}"></video><div class="caption">${item.title}</div><a class="video-link" href="${item.src}" target="_blank" rel="noopener">Abrir video original ↗</a></div>`;
}
function videoCards(keys){
  return `<div class="media-grid">${keys.map(videoCard).join('')}</div>`;
}
function spotify(id,type='track'){
  return `<iframe title="Spotify" src="https://open.spotify.com/embed/${type}/${id}" allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture" loading="lazy"></iframe><p><a target="_blank" rel="noopener" href="https://open.spotify.com/${type}/${id}">Escuchar en Spotify ↗</a></p>`;
}
function showLockedMessage(n){
  const unlockDay = CONFIG.releaseDay + (n-1);
  content.innerHTML = `<h2>♡ Todavía no, ${CONFIG.nickname}</h2><p>Esta sorpresa se abre el <b>${unlockDay} de diciembre</b>. Mientras tanto, esta página ya es tuya y cada día va a revelarte algo más.</p>`;
  if(!modal.open) modal.showModal();
}
function showTeaser(){
  content.innerHTML = `<h2>♡ Ya podés ver tu regalo</h2><p>Este calendario ya es oficialmente tuyo, ${CONFIG.nickname}. Pero el primer sobre se abre hasta el <b>1 de diciembre</b>. Quería que lo tuvieras desde hoy para que la espera también se sienta especial.</p><p class="timeline">Faltan poquitos días para empezar nuestro adviento.</p>`;
  modal.showModal();
}
function markOpen(n){
  if(preview || opened.includes(n)) return;
  opened.push(n);
  try { localStorage.setItem('adviento-v2', JSON.stringify(opened)); } catch {}
  render();
}
function openDay(n){
  document.querySelectorAll('audio[data-voice]').forEach(a=>a.pause());
  stopGame(); stopGame = () => {};
  const allowed = unlocked();
  if(allowed === 0){ showLockedMessage(n); return; }
  if(n > allowed){ showLockedMessage(n); return; }
  markOpen(n);
  const day = DAYS[n-1];
  if(n===1 || n===2){
    renderSpecialDay(n);
    if(!modal.open) modal.showModal();
    return;
  }
  if(n>=3 && n<=17){
    renderNextDay(n);
    if(!modal.open) modal.showModal();
    return;
  }
  content.innerHTML = `<small>❄ DÍA ${n} DE 24 ❄</small><h2>${day.title}</h2><p>${day.body}</p><div id="extra"></div>`;
  const e = $('#extra');
  switch(day.type){
    case 'gallery': e.innerHTML = galleryCards(day.media); break;
    case 'video': e.innerHTML = videoCards(day.media); break;
    case 'mixed': e.innerHTML = galleryCards(day.photos) + videoCards(day.videos); break;
    case 'song': e.innerHTML = spotify(TRACKS[day.track]); break;
    case 'playlist': e.innerHTML = spotify(TRACKS.playlist,'playlist') + spotify(TRACKS.uno) + spotify(TRACKS.dos); break;
    case 'coupon': renderCoupon(e, n, day.coupon); break;
    case 'quiz': quiz(e); break;
    case 'memory': memory(e); break;
    case 'dragon': arcade(e, 'dragon'); break;
    case 'race': arcade(e, 'race'); break;
    case 'puzzle': puzzle(e, day.photo); break;
    case 'counter': renderCounter(e); break;
    case 'adele': renderAdele(e); break;
    case 'final': e.innerHTML = galleryCards(day.photos) + videoCards(day.videos) + spotify(TRACKS.regalo); break;
    default: break;
  }
  appendVoiceGift(n,e);
  if(!modal.open) modal.showModal();
}
function renderCoupon(e, n, label){
  e.innerHTML = `<div class="coupon"><h3>♡ Cupón de amor ♡</h3><p><b>${label}</b></p><p>Para ${CONFIG.recipient}</p><button id="redeem">Canjear</button><p id="redeemed"></p></div>`;
  const key = `coupon-${n}`;
  function update(){
    const used = localStorage.getItem(key);
    $('#redeemed').textContent = used ? '¡Canje solicitado! Mostrame este cupón cuando nos veamos.' : '';
    $('#redeem').disabled = !!used;
  }
  $('#redeem').onclick = () => { localStorage.setItem(key, '1'); update(); };
  update();
}
function renderCounter(e){
  const now = Date.now();
  const start = Date.parse(`${CONFIG.anniversary}T00:00:00-06:00`);
  const days = Math.max(0, Math.floor((now - start)/86400000));
  const nextAnniversary = Date.parse(`2027-01-17T00:00:00-06:00`);
  const remaining = Math.max(0, Math.floor((nextAnniversary - now)/86400000));
  e.innerHTML = `<div class="counter-card"><h1>${days} días ♡</h1><p>Desde el 17/01/2026</p><p>Y faltan ${remaining} días para cumplir un añito juntos el 17/01/2027.</p></div>`;
}
function renderAdele(e){
  e.innerHTML = spotify(TRACKS.adele) + `
    <p class="note">Te preparé una <b>dedicatoria original en español</b> para acompañar esta canción que tanto me hace pensar en vos.</p>
    <div class="song-controls">
      <button id="startWords">Iniciar lectura guiada</button>
      <button id="resetWords">Reiniciar</button>
    </div>
    <p class="timeline">Tip: dale play a la canción en Spotify y luego tocá “Iniciar lectura guiada”.</p>
    <div class="songline" id="words">♡ Tocá el botón para empezar ♡</div>`;
  const cues = [
    [0, 'Si la lluvia empezara a caer y el mundo se sintiera pesado, igual quisiera encontrar la forma de estar con vos.'],
    [12, 'Aunque a veces la noche parezca larga, yo quiero ser ese abrazo donde te sintás en calma.'],
    [27, 'Si alguna vez te sintieras solo, me gustaría que recordés que en mí tenés un refugio y un lugar seguro.'],
    [43, 'Hay muchas maneras de amar, pero la mía quiere cuidarte, acompañarte y hacerte sentir importante.'],
    [58, 'Quisiera que nunca dudés de lo mucho que te elegiría, incluso en los días difíciles, lentos o silenciosos.'],
    [75, 'Yo no prometo perfección; prometo cariño, presencia, ganas de escucharte y ganas de quedarme.'],
    [92, 'Cuando pienso en esta canción, pienso en la ternura de saber que el amor también se demuestra estando.'],
    [110, 'Y si alguna vez te lo preguntás: sí, vos hacés que mi amor se sienta más grande, más bonito y más valiente.'],
    [128, 'Mi precioso, esta canción me hace pensar en vos porque me recuerda cuánto deseo hacerte sentir amado.']
  ];
  let timers = [];
  function clear(){ timers.forEach(clearTimeout); timers = []; if($('#words')) $('#words').textContent = '♡ Tocá el botón para empezar ♡'; }
  $('#startWords').onclick = () => {
    clear();
    const start = Date.now();
    cues.forEach(([sec, line]) => {
      timers.push(setTimeout(() => { $('#words').textContent = line; }, sec*1000));
    });
    timers.push(setTimeout(() => { $('#words').textContent = '♡ Fin de la lectura guiada. Si querés, podés reiniciarla y volver a leerla. ♡'; }, (cues[cues.length-1][0] + 16) * 1000));
  };
  $('#resetWords').onclick = clear;
  stopGame = clear;
}
function quiz(e){
  const qs = [
    ['¿Dónde nos conocimos?',['En la escuela','En la universidad','En un concierto'],0],
    ['¿Qué día volvimos a salir?',['17 de enero','20 de diciembre de 2025','24 de diciembre'],1],
    ['¿Cuál fue nuestra escapada más aventurera?',['San Carlos','Limón','Cartago'],0],
    ['¿Cuál es nuestro chiste gamer?',['Quitayponé','Quiteypone','Game over'],1]
  ];
  let i=0, score=0;
  function draw(){
    if(i===qs.length){ e.innerHTML = `<h2>${score}/4 ♡</h2><p>Igual te ganaste un beso.</p>`; return; }
    const q = qs[i];
    e.innerHTML = `<h3>${q[0]}</h3><div class="choices">${q[1].map((a,j)=>`<button data-answer="${j}">${a}</button>`).join('')}</div>`;
    e.querySelectorAll('button').forEach(b=>b.onclick=()=>{ score += (+b.dataset.answer===q[2]) ? 1 : 0; i++; draw(); });
  }
  draw();
}
function shuffle(a){ for(let i=a.length-1;i>0;i--){ const j=Math.floor(Math.random()*(i+1)); [a[i],a[j]]=[a[j],a[i]]; } return a; }
function memory(e){
  const icons = shuffle(['♡','🏍️','🎮','🐉','🚗','🎀','♡','🏍️','🎮','🐉','🚗','🎀']);
  const matched = new Set(); let first=-1, busy=false, timer;
  e.innerHTML = '<div class="game" style="grid-template-columns:repeat(4,1fr)"></div><p id="gameResult"></p>';
  const grid = e.querySelector('.game');
  icons.forEach((x,i)=>{
    const b = document.createElement('button'); b.textContent='?';
    b.onclick=()=>{
      if(busy || matched.has(i) || first===i) return;
      b.textContent=x;
      if(first<0){ first=i; return; }
      if(icons[first]===x){ matched.add(first); matched.add(i); first=-1; if(matched.size===12) $('#gameResult').textContent='¡Ganaste! Tu premio: un beso ♡'; }
      else { busy=true; const a=first; timer=setTimeout(()=>{ grid.children[a].textContent='?'; b.textContent='?'; first=-1; busy=false; },700); }
    };
    grid.append(b);
  });
  stopGame = ()=>clearTimeout(timer);
}
function puzzle(e,key,onWin){
  const item = MEDIA.photos[key];
  const src = item?.src;
  let a=[0,1,2,3,4,5,6,7,8], blank=8;
  const neighbors = (i)=>[i-3,i+3,i%3?i-1:-1,i%3!==2?i+1:-1].filter(x=>x>=0&&x<9);
  for(let i=0;i<70;i++){ const opts=neighbors(blank), j=opts[Math.floor(Math.random()*opts.length)]; [a[blank],a[j]]=[a[j],a[blank]]; blank=j; }
  if(a.every((v,j)=>v===j)){[a[7],a[8]]=[a[8],a[7]];blank=7;}
  const img = new Image(); img.onload=()=>draw(true); img.onerror=()=>draw(false); img.src=src;
  function draw(has){
    e.innerHTML = '<p>Mové una pieza junto al espacio vacío.</p><div class="game" style="grid-template-columns:repeat(3,1fr)"></div><p id="gameResult"></p>';
    const g=e.querySelector('.game');
    a.forEach((v,i)=>{
      const b=document.createElement('button'); b.style.aspectRatio='1'; b.textContent=v===8?'':(has?'':v+1);
      if(v===8) b.style.background='#e5c8c0';
      else if(has){ b.style.backgroundImage=`url('${img.src}')`; b.style.backgroundSize='300% 300%'; b.style.backgroundPosition=`${v%3*50}% ${Math.floor(v/3)*50}%`; }
      b.onclick=()=>{
        if(neighbors(blank).includes(i)){ [a[i],a[blank]]=[a[blank],a[i]]; blank=i; draw(has); if(a.every((v,j)=>v===j)){ e.querySelector('#gameResult').textContent='¡Lo lograste, mi amor!'; onWin?.(); } }
      };
      g.append(b);
    });
  }
}
function arcade(e,type,onWin){
  const isDragon = type==='dragon';
  e.innerHTML = '<div class="game"><canvas width="320" height="340" aria-label="Juego"></canvas><div class="choices" style="grid-template-columns:1fr 1fr"><button id="left">←</button><button id="right">→</button></div><button id="play">Empezar</button><p id="gameResult">Usá las flechas o tocá la pantalla.</p></div>';
  const c=e.querySelector('canvas'), ctx=c.getContext('2d');
  let x=160, items=[], score=0, frames=0, raf=0, running=false;
  const move = (v)=> x=Math.max(20,Math.min(300,x+v));
  const key=(ev)=>{ if(ev.key==='ArrowLeft'||ev.key==='ArrowRight'){ ev.preventDefault(); move(ev.key==='ArrowLeft'?-32:32); } };
  document.addEventListener('keydown',key);
  e.querySelector('#left').onclick=()=>move(-32);
  e.querySelector('#right').onclick=()=>move(32);
  c.onpointerdown=(ev)=>{ const r=c.getBoundingClientRect(); x=(ev.clientX-r.left)*320/r.width; };
  function draw(){
    ctx.fillStyle=isDragon?'#e1e8ce':'#6e6c74'; ctx.fillRect(0,0,320,340);
    if(!isDragon){ ctx.strokeStyle='#fff'; ctx.setLineDash([12,12]); ctx.beginPath(); ctx.moveTo(160,0); ctx.lineTo(160,340); ctx.stroke(); ctx.setLineDash([]); }
    ctx.font='30px Arial'; ctx.fillText(isDragon?'🐉':'🚗',x-16,310);
    ctx.fillStyle=isDragon?'#80333f':'#fff'; ctx.font='16px Arial'; ctx.fillText('Puntos: '+score,12,24); ctx.font='25px Arial';
    for(const o of items) ctx.fillText(isDragon?'♥':'🚧',o.x-12,o.y);
  }
  function loop(){
    if(!running) return;
    frames++; if(frames%40===0) items.push({x:25+Math.random()*270, y:-20});
    for(const o of items){
      o.y += 3;
      if(o.y>280 && o.y<320 && Math.abs(x-o.x)<27 && !o.hit){ o.hit=true; if(isDragon) score++; else { running=false; e.querySelector('#gameResult').textContent=`¡Llegaste a ${score} puntos! Intentá otra vez.`; } }
      if(o.y>340 && !o.hit && !isDragon){ o.hit=true; score++; }
    }
    items=items.filter(o=>o.y<365 && !o.hit); draw();
    if(isDragon && score>=10){ running=false; e.querySelector('#gameResult').textContent='¡10 corazones para vos! ♡'; onWin?.(); }
    if(running) raf=requestAnimationFrame(loop);
  }
  e.querySelector('#play').onclick=()=>{ cancelAnimationFrame(raf); score=0; frames=0; items=[]; running=true; e.querySelector('#gameResult').textContent='¡Vamos!'; loop(); };
  draw();
  stopGame=()=>{ running=false; cancelAnimationFrame(raf); document.removeEventListener('keydown',key); };
}


// Capítulos especiales 1 y 2: recuerdos y progreso independientes del calendario.
const SPECIAL_KEY = 'adviento-capitulos-v1';
const specialIds = {1:['letter','photo','promise'],2:['school','first','dates','official','ticket','quiz']};
let specialSeen = new Set();
try { specialSeen = new Set(JSON.parse(localStorage.getItem(SPECIAL_KEY) || '[]')); } catch {}
function specialMark(id){
  specialSeen.add(id);
  try { localStorage.setItem(SPECIAL_KEY,JSON.stringify([...specialSeen])); } catch {}
}
const specialGifts = {
  letter:{title:'Mi precioso,',body:`${DAYS[0].body}\n\nNo quería que este diciembre fuera solo una cuenta regresiva para Navidad. Quería que fuera una cuenta de todos esos momentos, detalles y cosas tuyas que me hacen sonreír.\n\nGracias por ser mi compañero de aventuras y por darle tanta ternura a mi vida. Quiero que cada vez que abras una de estas sorpresas sintás un poquito de lo feliz que me hace tenerte en mi vida.\n\nCon todo mi amor, tu novia ♡`},
  photo:{title:'Una foto, mil razones',body:'Hay fotos que me hacen sonreír apenas las veo. Esta es una de ellas. Mi razón de hoy: lo lindo que se siente compartir mi vida con vos. No importa si estamos de paseo, jugando o simplemente haciendo nada; me encanta que seas vos quien está a mi lado.',photos:['favoritaJuntos']},
  promise:{title:'Nuestra promesa de diciembre',body:'Durante estos 24 días, no importa si estamos cerca o lejos, quiero que tengamos un ratito para nosotros. Abrí tu regalo cuando podás, sin prisa. Yo voy a estar feliz de que exista un pedacito de mí acompañándote.\n\nPrometo seguir eligiéndote, seguir celebrando las pequeñas cosas y hacer espacio para nuestras aventuras. No necesito un diciembre perfecto: te quiero a vos.'},
  school:{title:'Antes de ser nosotros',body:'Éramos compañeros de escuela. Nos gustábamos, pero no llegamos a ser nada. Me hace sonreír pensar que no sabíamos todo lo que todavía nos esperaba. A veces la vida tiene formas muy bonitas de volver a juntar a dos personas.'},
  first:{title:'20 de diciembre de 2025',body:'Salimos a hablar como amigos, con 22 años los dos. Y desde ese día no nos separamos más. Esta es la única foto que tengo de aquella primera salida. Si pudiera volver a ese día, volvería a elegir salir con vos.',photos:['primeraSalida']},
  dates:{title:'Las primeras citas',body:'Me gusta volver a esos pequeños detalles que marcaron nuestro comienzo. Esas primeras salidas, las primeras fotos y las ganas de volvernos a ver. Qué bonito recordar que todavía nos quedaban tantas aventuras por descubrir.',photos:['primerasFotos','primerasCitas','detallesCitas']},
  official:{title:'17 de enero de 2026',body:'El día que decidimos ser oficialmente nosotros. Me encanta pensar en todo lo que hemos vivido desde entonces. Gracias por convertir aquella historia que empezó en la escuela en una de mis historias favoritas.',photos:[]},
  ticket:{title:'Boleto de colección · 002',body:'Salida: 20 de diciembre de 2025.\nOrigen: dos compañeros.\nDestino: seguir construyendo nuestra historia.\nPasajeros: vos y yo.\nVálido: cada vez que decidamos volver a elegirnos.'}
};
function specialCard(id,tag,symbol,title,body,label){
  return `<article class="sp-card"><div class="sp-tag">${tag} <span>${specialSeen.has(id)?'✓':''}</span></div><div class="sp-symbol">${symbol}</div><h3>${title}</h3><p>${body}</p><button type="button" class="sp-link ${specialSeen.has(id)?'sp-read':''}" data-special="${id}">${label} ${specialSeen.has(id)?'✓':'→'}</button></article>`;
}
function specialPhoto(key,label){
  const photo=MEDIA.photos[key];
  return `<figure class="sp-polaroid"><img src="${photo.src}" alt="${photo.title}"><figcaption>${label}</figcaption></figure>`;
}
function specialProgress(n){
  const ids=specialIds[n], count=ids.filter(id=>specialSeen.has(id)).length;
  return `<div class="sp-progress"><span>${count} de ${ids.length} sorpresas descubiertas</span><div aria-hidden="true">${ids.map(id=>`<i class="${specialSeen.has(id)?'on':''}"></i>`).join('')}</div></div>`;
}
function renderSpecialDay(n){
  const one=n===1;
  const art=one?`<div class="sp-art"><div class="sp-letterback">Para Christhian<br><em>Con todo mi corazón.</em></div><button type="button" class="sp-envelope" data-special="letter" aria-label="Romper el sello y leer la carta"><span class="sp-seal">♡</span></button><span class="sp-ribbon">Hecho con amor y un poquito de código.</span></div>`:`<div class="sp-art sp-photos">${specialPhoto('primeraSalida','20.12.25 · Nuestra salida')}${specialPhoto('primerasFotos','Y así empezó todo…')}<span class="sp-stamp">NUESTRO<br>COMIENZO ♡</span></div>`;
  content.innerHTML=`<div class="sp-page"><div class="sp-top"><span>❄ ${String(n).padStart(2,'0')} DE DICIEMBRE · CAPÍTULO ${String(n).padStart(2,'0')}</span><span>${one?'El inicio de un regalo':'Archivo de nuestra historia'}</span></div><div class="sp-hero ${one?'':'sp-hero2'}"><div><div class="sp-kicker">${one?'UN REGALO QUE NO SE COMPRA · SE SIENTE':'DE COMPAÑEROS A MI PERSONA FAVORITA'}</div><h2>${one?'Bienvenido,<br><em>mi precioso.</em>':'De la escuela<br><em>a nosotros.</em>'}</h2><p>${one?'Este diciembre quiero que tengas 24 maneras de descubrir cuánto te amo. Hoy empieza algo que hice pensando solamente en vos.':DAYS[1].body}</p><button type="button" class="sp-cta" data-special="${one?'letter':'first'}">${one?'Romper el sello ♡':'Volver al 20.12.25 ♡'}</button></div>${art}</div><div class="sp-section"><div><div class="sp-kicker">${one?'TU PRIMERA CAJITA DE AMOR':'UN RECORRIDO POR NUESTROS COMIENZOS'}</div><h3>${one?'Hay más dentro del sobre…':'Cuatro momentos que nos trajeron aquí'}</h3></div>${specialProgress(n)}</div>${one?`<div class="sp-grid sp-three">${specialCard('letter','01 / 03','✉','Una carta solo para vos','Las palabras que acompañan el primer día de nuestro adviento.','Leer mi carta')}${specialCard('photo','02 / 03','♡','Una foto, mil razones','Un recuerdo nuestro y una razón secreta por la que te elijo.','Descubrir recuerdo')}${specialCard('promise','03 / 03','✧','Promesa de diciembre','Un pequeño pacto para disfrutar estos 24 días juntos.','Abrir mi promesa')}</div>`:`<div class="sp-grid sp-four">${specialCard('school','CAPÍTULO 01','01','La escuela','Nos conocíamos, pero todavía no era nuestro momento.','Leer recuerdo')}${specialCard('first','20 DIC 2025','02','El reencuentro','La única foto de aquella primera salida.','Abrir foto')}${specialCard('dates','LOS PRIMEROS DÍAS','03','Las primeras citas','Detalles y fotos de cuando empezábamos a elegirnos.','Ver recuerdos')}${specialCard('official','17 ENE 2026','04','Ahora sí, nosotros','El día en que nuestra historia se volvió oficial.','Abrir capítulo')}</div><div class="sp-grid sp-two"><article class="sp-ticket"><div class="sp-kicker">RECUERDO DE COLECCIÓN · 002</div><h3>Un boleto para volver a elegirte</h3><p>Origen: dos compañeros. Destino: nosotros.</p><button class="sp-cta" data-special="ticket">${specialSeen.has('ticket')?'Volver a guardar ✓':'Guardar recuerdo ♡'}</button></article><article class="sp-card"><div class="sp-kicker">UN DESAFÍO DE MEMORIA</div><h3>¿Te acordás de aquel día?</h3><p>Una pregunta, una recompensa secreta.</p><button class="sp-link" data-special="quiz">${specialSeen.has('quiz')?'Volver a jugar ✓':'Jugar →'}</button></article></div>`}<div class="sp-closing"><div>✦ ${one?'Una pista para mañana: todo comenzó mucho antes de lo que imaginábamos.':'Si pudiera volver a ese día, volvería a salir con vos.'}<small>${specialIds[n].every(id=>specialSeen.has(id))?'♡ Descubriste todas las sorpresas de hoy.':'Tu historia continúa…'}</small></div><button type="button" data-chapter="${one?2:1}">${one?'Día 02 →':'← Día 01'}</button></div></div>`;
  content.querySelectorAll('[data-special]').forEach(b=>b.onclick=()=>openSpecialGift(n,b.dataset.special));
  content.querySelector('[data-chapter]').onclick=()=>{const target=one?2:1;if(target>unlocked()){showLockedMessage(target);return;}openDay(target);};
  modal.scrollTop=0;
}
function openSpecialGift(n,id){
  if(n>unlocked() || !specialIds[n].includes(id)) return;
  if(id!=='quiz') specialMark(id);
  const gift=specialGifts[id];
  content.innerHTML=`<div class="sp-page sp-detail"><button class="sp-back" type="button">← Volver a las sorpresas del día ${n}</button><div class="sp-kicker">UN PEDACITO DE NOSOTROS · CAPÍTULO 0${n}</div>${id==='quiz'?`<h2>¿Qué día volvimos a salir juntos?</h2><p>Una pregunta para desbloquear tu premio secreto.</p><div class="sp-answers">${['17 de enero de 2026','20 de diciembre de 2025','14 de febrero de 2026'].map((v,i)=>`<button data-guess="${i}">${v}</button>`).join('')}</div><div class="sp-feedback" aria-live="polite">${specialSeen.has('quiz')?'♡ Ya desbloqueaste tu abrazo larguísimo. ¡Podés jugar otra vez!':''}</div>`:`<h2>${gift.title}</h2>${gift.photos?.length?galleryCards(gift.photos):''}<p class="sp-lettertext">${gift.body}</p>${id==='ticket'?'<div class="sp-ticket"><div class="sp-kicker">PASE PARA DOS · SIN VENCIMIENTO</div><h3>De la escuela a nosotros ♡</h3><button class="sp-cta" id="sp-save">Guardar boleto</button><p id="sp-save-status" aria-live="polite"></p></div>':''}${id==='promise'?'<div class="sp-promise">♡ Vos y yo, un día a la vez.</div>':''}`}</div>`;
  content.querySelector('.sp-back').onclick=()=>renderSpecialDay(n);
  content.querySelectorAll('[data-guess]').forEach(b=>b.onclick=()=>{const right=b.dataset.guess==='1';if(right)specialMark('quiz');content.querySelector('.sp-feedback').textContent=right?'¡Siii! ♡ Premio desbloqueado: un abrazo larguísimo cuando nos veamos.':'Casi, mi precioso. Probá otra vez ♡';});
  const save=content.querySelector('#sp-save');
  if(save) save.onclick=()=>{const blob=new Blob(['BOLETO DE COLECCIÓN 002\n'+specialGifts.ticket.body+'\n\nCon todo mi amor ♡'],{type:'text/plain;charset=utf-8'});const url=URL.createObjectURL(blob);const link=document.createElement('a');link.href=url;link.download='boleto-de-nosotros.txt';document.body.append(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);content.querySelector('#sp-save-status').textContent='♡ Tu boleto está listo para guardar.';};
  modal.scrollTop=0;
}

// Capítulos 03–07: cada regalo tiene su propia experiencia y progreso.
const NEXT = {
  3:{theme:'kiss',tag:'OFICINA OFICIAL DE BESITOS',title:'Besitos<br><em>ilimitados.</em>',intro:'Hoy abrimos una sucursal muy exclusiva: solo atendemos a mi precioso. Acá se aceptan abrazos, sonrisas y cero reclamos por exceso de amor.',art:'♡',section:'Tu cajita de besitos',items:[['pass','✦','Tu pase VIP','El permiso oficial para reclamar todos los besitos.'],['catch','♡','Llená el frasquito','Diez besitos y una sorpresa extra.'],['photo','✿','Un besito congelado','Un recuerdo que puedo mirar una y otra vez.'],['note','✉','La letra pequeña','Las condiciones más bonitas del mundo.']]},
  4:{theme:'quiz',tag:'EL GRAN CONCURSO DE NUESTRA HISTORIA',title:'¿Cuánto<br><em>me conocés?</em>',intro:'Bienvenido al concurso exclusivo de mi novio. No hay eliminación, pero sí mucha competencia por el título de experto en nosotros.',art:'★',section:'Tu noche de concurso',items:[['test','✦','El reto oficial','Seis preguntas y una clasificación al final.'],['bonus','?','La pregunta imposible','Una decisión que no tiene respuesta incorrecta.'],['award','♛','Diploma de novio','Conseguí tu certificado al terminar el concurso.']]},
  5:{theme:'music',tag:'LADO A · PARA MI PERSONA FAVORITA',title:'Te<br><em>regalo.</em>',intro:'Si pudiera envolver una canción y dejarla debajo de tu árbol, sería esta. Dale play y quedate un ratito conmigo.',art:'♫',section:'Un disco hecho para vos',items:[['voice','♡','Antes de escuchar la canción','Una dedicatoria con mi voz, solo para vos.'],['song','♫','Nuestra sesión musical','Escuchá Te regalo, de Carla Morrison.'],['letter','✉','Lo que quiero regalarte','Una dedicatoria escrita para acompañar la canción.'],['notes','✦','Tres notas escondidas','Abrí los pequeños mensajes del disco.']]},
  6:{theme:'memory',tag:'ARCHIVO DE RECUERDOS · NIVEL 01',title:'Memoria<br><em>de nosotros.</em>',intro:'Las mejores cartas no tienen números ni palos: tienen nuestras caras y momentos. Encontrá las parejas y desbloqueá un premio.',art:'▧',section:'El desafío de los recuerdos',items:[['game','▧','Memorama de fotos','Seis parejas, movimientos y récord personal.'],['album','♡','Detrás de las cartas','Los recuerdos originales del juego.'],['prize','★','La recompensa','Un título oficial para nuestro campeón.']]},
  7:{theme:'night',tag:'COORDENADAS DE UN RECUERDO',title:'Nuestro<br><em>mirador.</em>',intro:'Hoy quiero volver a uno de esos lugares de nuestras primeras citas, donde me encantaba tenerte cerquita y mirar el mundo a tu lado.',art:'✦',section:'Una cita bajo las estrellas',items:[['view','✧','Volvamos al mirador','Tres fotografías y sus pequeñas dedicatorias.'],['stars','★','Constelación de nosotros','Encendé cinco estrellas para leer un mensaje.'],['date','♡','La próxima cita','Elegí cómo te gustaría volver a compartir una noche juntos.'],['letter','✉','Si pudiera detener el tiempo','Una carta desde nuestro rincón favorito.']]}
};
Object.assign(NEXT,{
  8:{theme:'cinema',tag:'CINE PRIVADO · FUNCIÓN PARA DOS',title:'La película<br><em>de nosotros.</em>',intro:'Hoy tenés una función exclusiva. La mejor parte es que los protagonistas somos nosotros.',art:'🎬',section:'Tu cartelera personal',items:[['ticket','🎟','Entrada de cine','Guardá tu entrada de colección.'],['film','▶','Nuestro primer mes','Volvé a ver este pedacito de nuestra historia.'],['credits','✦','Escena después de los créditos','Una sorpresa que no sale en el tráiler.']]},
  9:{theme:'dragon',tag:'MISIÓN 009 · ENTRENADOR DE DRAGONES',title:'Chimuelo y<br><em>los corazones.</em>',intro:'Tu misión: reunir diez corazones para demostrar que hasta un dragón puede ser cupido.',art:'🐉',section:'El entrenamiento',items:[['brief','✉','Mensaje del cuartel','Tus instrucciones secretas.'],['flight','🐉','Vuelo de entrenamiento','Recogé diez corazones.'],['badge','★','Insignia de entrenador','Un premio al completar la misión.']]},
  10:{theme:'museum',tag:'EXPOSICIÓN PRIVADA · 10 RAZONES',title:'El museo<br><em>de mi precioso.</em>',intro:'Si pudiera hacer una exposición de todas las cosas que amo de usted, necesitaría un museo entero.',art:'♡',section:'Recorré las salas',items:[['exhibit','✦','Diez razones','Tocá cada cuadro para descubrir una razón.'],['birthday','📷','Un día que guardaría','Dos recuerdos nuevos de nuestro paseo.'],['letter','✉','La última sala','La razón más importante de todas.']]},
  11:{theme:'gamer',tag:'PLAYER 1 + PLAYER 2 · MISIÓN COOPERATIVA',title:'Mi compañero<br><em>de partida.</em>',intro:'Hoy no hay modo individual. Mi equipo favorito siempre será usted y yo.',art:'🎮',section:'Desbloqueá tu misión',items:[['call','☎','Llamada entrante','Tenés una notificación urgente de tu novia.'],['mission','★','Elegí nuestra partida','Configurá la próxima noche gamer.'],['pass','🎟','Pase cooperativo','Un cupón de colección para nuestra próxima partida.']]},
  12:{theme:'travel',tag:'PASAPORTE · DOS VIAJEROS',title:'A cualquier lugar<br><em>con usted.</em>',intro:'No importa si vamos lejos o cerquita. Si vamos juntos, ya es una aventura.',art:'🏍',section:'Sellos de nuestras aventuras',items:[['ride','🏍','Kilómetros de amor','Una fotografía de nuestros cascos y otra de las salidas.'],['trip','✦','Destino San Carlos','Nuestro recuerdo en fotos y video.'],['stamps','✈','Pasaporte de aventuras','Coleccioná sellos y escogé nuestro próximo destino.'],['wish','♡','Mi copiloto favorito','Una carta para todos los viajes que nos faltan.']]}
});
Object.assign(NEXT,{
  13:{theme:'vinyl',tag:'LADO B · UNA CANCIÓN PARA USTED',title:'Mi amor,<br><em>en cada nota.</em>',intro:'Hoy quiero que se tome un ratito para escuchar una canción que me hace pensar en usted y en todas las formas de quererlo.',art:'♫',section:'Nuestra sesión musical',items:[['song','♫','Escuchá con el corazón','Adele y una dedicatoria guiada.'],['notes','✉','Tres formas de amarlo','Descubrí tres notas escritas por su novia.'],['ticket','✦','Una canción para guardar','Una tarjeta de colección con nuestra dedicatoria.']]},
  14:{theme:'refuge',tag:'REFUGIO PRIVADO · ABIERTO PARA USTED',title:'Cuando me<br><em>extrañe.</em>',intro:'Ojalá pudiera aparecer a su lado cada vez que me extrañe. Mientras tanto, le dejo este rinconcito, solo para usted.',art:'♡',section:'Un abrazo a la distancia',items:[['voice','♫','Escuche mi voz','Un mensaje que puede volver a escuchar cuando quiera.'],['mood','☾','¿Cómo se siente hoy?','Elija el mensaje que necesita leer.'],['hug','♡','Un abrazo virtual','Mantenga el corazón cerquita y descubra un mensaje.'],['letter','✉','Para un día difícil','Una carta de su novia, para guardar.']]},
  15:{theme:'timecapsule',tag:'ARCHIVO 015 · ANTES, AHORA Y DESPUÉS',title:'Antes de<br><em>nuestra historia.</em>',intro:'Qué bonito pensar en todo lo que vivimos antes de llegar hasta aquí. Hoy guardamos el pasado, el presente y nuestros sueños en una cápsula del tiempo.',art:'✦',section:'Tres épocas y un secreto',items:[['childhood','✿','Antes de nosotros','Un recuerdo de infancia que quiero conservar.'],['puzzle','▧','Construyamos el presente','Armá una fotografía nuestra, pieza por pieza.'],['future','✉','Una carta al futuro','Escribí un deseo para nuestro próximo aniversario.'],['capsule','⌛','Sellar la cápsula','Guardá el recuerdo cuando descubrás las tres épocas.']]},
  16:{theme:'spa',tag:'RESERVA EXCLUSIVA · HOTEL DE MIMOS',title:'Hoy toca<br><em>consentirlo.</em>',intro:'Bienvenido a un lugar donde no hay pendientes ni preocupaciones. Hoy su única misión es dejarse querer.',art:'☾',section:'Prepará tu noche de descanso',items:[['menu','✦','Menú de mimos','Elegí tres detalles para nuestra próxima cita tranquila.'],['breath','☾','Un minuto de calma','Una pequeña pausa con respiración a su ritmo.'],['pass','♡','Reservación privada','Guardá tu cupón de masaje, abrazos y mimos.']]},
  17:{theme:'promise',tag:'CAPÍTULO 017 · NUESTRAS PROMESAS',title:'Un anillo,<br><em>mil mañanas.</em>',intro:'Este anillo es un recuerdo precioso de lo que estamos construyendo. Hoy quiero regalarle unas promesas mías, sencillas y de corazón.',art:'♡',section:'Lo que quiero cuidar con usted',items:[['ring','◇','Un pedacito de nosotros','La fotografía del anillo junto al mar.'],['promises','♡','Cinco promesas','Abrí cada pequeña promesa de su novia.'],['counter','⌛','Nuestro tiempo','Cuánto llevamos juntos y cuánto falta para nuestro aniversario.'],['seal','✉','Una carta para guardar','Una dedicatoria y certificado de recuerdo.']]}
});
for(const [day,c] of Object.entries(NEXT)) specialIds[day]=c.items.map(x=>`d${day}-${x[0]}`);
const nextRead=(k, fallback)=>{try{return JSON.parse(localStorage.getItem('adviento-extra-'+k))??fallback;}catch{return fallback;}};
const nextWrite=(k,v)=>{try{localStorage.setItem('adviento-extra-'+k,JSON.stringify(v));}catch{}};
const nextMark=(n,id)=>specialMark(`d${n}-${id}`);
const nextIs=(n,id)=>specialSeen.has(`d${n}-${id}`);
function nextDownload(name,body){const url=URL.createObjectURL(new Blob([body],{type:'text/plain;charset=utf-8'}));const a=document.createElement('a');a.href=url;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);}
function nextArt(n){
  if(n===13)return `<div class="nx-record"><div>PARA<br>USTED<small>LADO B ♡</small></div></div>`;
  if(n===14||n===16)return `<div class="dc-orbit"><span>✦</span><b>${n===14?'♡':'☾'}</b><small>${n===14?'CERQUITA DE VOS':'SOLO PARA USTED'}</small></div>`;
  if(n===15)return specialPhoto('bebesNuevo','Un pedacito del pasado');
  if(n===17)return specialPhoto('promesaNuevo','Nuestro anillo de promesa');
  if(n===8)return `<div class="nx-cinema-poster"><span>FUNCIÓN PRIVADA</span><b>▶</b><small>PROTAGONISTAS: NOSOTROS</small></div>`;
  if(n===9||n===11)return `<div class="nx-cinema-poster"><span>MISIÓN ESPECIAL</span><b>${NEXT[n].art}</b><small>PLAYER 1 · MI PRECIOSO</small></div>`;
  if(n===10)return specialPhoto('cumpleNuevo1','Un recuerdo de nosotros');
  if(n===12)return specialPhoto('cascosNuevo','Mi copiloto favorito');
  if(n===3)return `<div class="nx-jar"><span>♡ ♡ ♡</span><b>♡</b><small>BESITOS<br>ILIMITADOS</small></div>`;
  if(n===4)return `<div class="nx-trophy"><span>✦</span><b>♛</b><small>CHRISTHIAN<br>VS. NUESTRA HISTORIA</small></div>`;
  if(n===5)return `<div class="nx-record"><div>TE<br>REGALO<small>PARA VOS ♡</small></div></div>`;
  if(n===6)return `<div class="nx-stack">${specialPhoto('parque1','Recuerdos')}${specialPhoto('manuelAntonio','Y más recuerdos')}<span>♡</span></div>`;
  return `<div class="nx-moon">✦<span>☾</span>✧</div>${specialPhoto('miradorFav','Nuestro rinconcito')}`;
}
function renderNextDay(n){
  stopGame();stopGame=()=>{};const d=NEXT[n];
  content.innerHTML=`<div class="sp-page nx-page nx-${d.theme}"><div class="sp-top"><span>❄ ${String(n).padStart(2,'0')} DE DICIEMBRE · CAPÍTULO ${String(n).padStart(2,'0')}</span><span>24 días amándote</span></div><div class="sp-hero nx-hero"><div><div class="sp-kicker">${d.tag}</div><h2>${d.title}</h2><p>${d.intro}</p><button class="sp-cta" data-nx="${d.items[0][0]}">Empezar la sorpresa ♡</button></div><div class="sp-art nx-art">${nextArt(n)}</div></div><div class="sp-section"><div><div class="sp-kicker">PEQUEÑOS REGALOS DENTRO DEL REGALO</div><h3>${d.section}</h3></div>${specialProgress(n)}</div><div class="sp-grid ${d.items.length===4?'sp-four':'sp-three'}">${d.items.map(([id,s,t,b],i)=>`<article class="sp-card"><div class="sp-tag">0${i+1} / 0${d.items.length}<span>${nextIs(n,id)?'✓':''}</span></div><div class="sp-symbol">${s}</div><h3>${t}</h3><p>${b}</p><button class="sp-link" data-nx="${id}">${nextIs(n,id)?'Volver a abrir ✓':'Descubrir →'}</button></article>`).join('')}</div><div class="sp-closing"><div>♡ ${specialIds[n].every(id=>specialSeen.has(id))?'¡Completaste todas las sorpresas de hoy!':'Todavía hay pequeños secretos por descubrir.'}<small>Un regalo pensado únicamente para vos.</small></div><button data-nextday="${n-1}">← Día ${n-1}</button><button data-nextday="${n+1}">Día ${n+1} →</button></div></div>`;
  content.querySelectorAll('[data-nx]').forEach(b=>b.onclick=()=>openNextGift(n,b.dataset.nx));
  content.querySelectorAll('[data-nextday]').forEach(b=>b.onclick=()=>openDay(+b.dataset.nextday));modal.scrollTop=0;
}
function openNextGift(n,id){
  if(n>unlocked()||!NEXT[n].items.some(x=>x[0]===id))return;
  stopGame();stopGame=()=>{};
  const item=NEXT[n].items.find(x=>x[0]===id);
  content.innerHTML=`<div class="sp-page sp-detail nx-page nx-${NEXT[n].theme}"><button class="sp-back">← Volver al día ${n}</button><div class="sp-kicker">${NEXT[n].tag}</div><h2>${item[2]}</h2><div id="nx-extra"></div></div>`;
  content.querySelector('.sp-back').onclick=()=>renderNextDay(n);modal.scrollTop=0;
  const e=$('#nx-extra'); const mark=()=>nextMark(n,id);const note=t=>`<p class="sp-lettertext">${t}</p>`;
  if(n>=13){renderDecember(n,id,e,mark,note);return;}
  if(n>=8){renderAdventure(n,id,e,mark,note);return;}
  if(n===3){
    if(id==='pass'){mark();e.innerHTML=`<div class="nx-vip"><small>LOVE CLUB · MI PRECIOSO</small><h3>PASE VIP ♡</h3><p>Christhian Ledezma</p><b>BESITOS ILIMITADOS</b><p>Válido desde hoy y para siempre.</p><button id="nx-redeem">${nextRead('kissUsed',0)?'Canjear otro besito':'Canjear un besito'}</button><p id="nx-status" aria-live="polite"></p><button id="nx-download">Guardar mi pase</button></div>`;const update=()=>{$('#nx-status').textContent=`Besitos solicitados: ${nextRead('kissUsed',0)} ♡ Mostrame este pase cuando nos veamos.`;};$('#nx-redeem').onclick=()=>{nextWrite('kissUsed',nextRead('kissUsed',0)+1);update();};$('#nx-download').onclick=()=>nextDownload('pase-vip-besitos.txt','PASE VIP · 003\nPara Christhian Ledezma\nBesitos ilimitados, sin vencimiento.\nCon amor, tu novia ♡');update();}
    if(id==='catch'){let c=0;e.innerHTML=`<p>Tocá el corazón diez veces para llenar tu frasquito.</p><div class="nx-meter"><i></i></div><button class="nx-bigheart" aria-label="Agregar un besito">♡</button><p id="nx-status" aria-live="polite">0 / 10 besitos</p>`;const b=e.querySelector('button');b.onclick=()=>{c++;e.querySelector('.nx-meter i').style.width=c*10+'%';$('#nx-status').textContent=c===10?'¡Frasquito lleno! Premio: un beso sorpresa y un abrazo larguísimo. ♡':`${c} / 10 besitos`;if(c===10){mark();b.disabled=true;b.textContent='♥';}};}
    if(id==='photo'){mark();e.innerHTML=galleryCards(['besito'])+note('Este besito se quedó guardado en una foto, pero los que nos faltan no caben ni en un álbum entero. Qué suerte tener a quién llenar de besitos.');}
    if(id==='note'){mark();e.innerHTML=note('Artículo 1: el dueño de este pase podrá pedir besitos cuando quiera, siempre que los dos tengamos ganas.\n\nArtículo 2: los abrazos son un beneficio adicional.\n\nArtículo 3: no hay fecha de vencimiento.\n\nArtículo 4: la novia se reserva el derecho de sorprender al titular con un besito inesperado.\n\nFirmado: tu novia, con muchísimo amor.');}
  }
  if(n===4){
    if(id==='test'){nextQuiz(e,mark);}
    if(id==='bonus'){e.innerHTML=`<p>Si pudieras repetir uno de estos planes conmigo mañana, ¿cuál escogerías?</p><div class="sp-answers">${['Una tarde gamer','Una salida al mirador','Un paseo a la playa','Una salida a comer'].map(x=>`<button>${x}</button>`).join('')}</div><p id="nx-status" aria-live="polite"></p>`;e.querySelectorAll('button').forEach(b=>b.onclick=()=>{nextWrite('bonusChoice',b.textContent);mark();$('#nx-status').textContent='Respuesta perfecta ♡ '+b.textContent+'. Mostrame tu elección y hagamos el plan.';});}
    if(id==='award'){const s=nextRead('quizScore',null);if(s===null){e.innerHTML=note('Primero completá el reto oficial para recibir tu diploma.');}else{mark();e.innerHTML=`<div class="nx-vip"><small>CERTIFICADO OFICIAL</small><h3>♛</h3><b>${s===6?'Experto en nosotros':'Mi novio favorito'}</b><p>Otorgado a Christhian Ledezma<br>Resultado: ${s} / 6</p><button id="nx-download">Guardar diploma</button></div>`;$('#nx-download').onclick=()=>nextDownload('diploma-novio.txt',`DIPLOMA · 004\nChristhian Ledezma\n${s}/6 respuestas correctas\nMi novio favorito, siempre. ♡`);}}
  }
  if(n===5){
    if(id==='voice'){e.innerHTML=voiceCard(1);bindVoice(e,mark);}
    if(id==='song'){mark();e.innerHTML=`<div class="nx-listening"><div class="nx-record"><div>TE<br>REGALO<small>PARA VOS ♡</small></div></div><h3>Te regalo · Carla Morrison</h3>${spotify(TRACKS.regalo)}<p>Escuchala a tu ritmo. No hay ninguna prisa.</p></div>`;}
    if(id==='letter'){mark();e.innerHTML=note('Mi precioso, hay regalos que se pueden envolver y otros que no caben en ninguna caja. Hoy quiero regalarte mi tiempo, mis ganas de verte, mis mensajes tontos, nuestras partidas y esos ratitos en que no hace falta hacer nada especial.\n\nQuiero seguir descubriendo canciones que me recuerden a vos. Y cuando escuchés esta, acordate de que en algún lugar hay una novia sonriendo porque pensó en su precioso.');}
    if(id==='notes'){const messages=['Te regalo mis ganas de compartir las pequeñas cosas.','Te regalo un espacio para ser vos, sin tener que fingir nada.','Te regalo mi ilusión de seguir haciendo recuerdos juntos.'];const seen=new Set();e.innerHTML=`<div class="nx-notes">${messages.map((_,i)=>`<button data-note="${i}">✉<small>Nota ${i+1}</small></button>`).join('')}</div><p class="sp-lettertext" id="nx-status" aria-live="polite">Elegí un sobre.</p>`;e.querySelectorAll('[data-note]').forEach(b=>b.onclick=()=>{const i=+b.dataset.note;seen.add(i);b.textContent='♡ Nota '+(i+1);$('#nx-status').textContent=messages[i];if(seen.size===3)mark();});}
  }
  if(n===6){const pics=['parque1','manuelAntonio','favoritaJuntos','pulgui','sanCarlos','aniversario14'];
    if(id==='game') nextMemory(e,pics,mark);
    if(id==='album'){mark();e.innerHTML=galleryCards(pics)+note('Seis recuerdos, seis razones para sonreír. Y todavía nos faltan muchísimas fotos que ni siquiera sabemos que vamos a tomar.');}
    if(id==='prize'){const best=nextRead('memoryBest',null);if(best===null)e.innerHTML=note('Terminá el memorama para desbloquear tu recompensa.');else{mark();e.innerHTML=`<div class="nx-vip"><small>CAMPEÓN DE RECUERDOS</small><h3>★</h3><p>Récord: ${best} movimientos</p><b>Premio: un beso y elegir la próxima foto juntos.</b></div>`;}}
  }
  if(n===7){
    if(id==='view'){mark();e.innerHTML=galleryCards(['miradorFav','miradorLinda','momentosMirador'])+note('Me encanta que tengamos un lugar que me recuerde esos primeros días. No necesito una vista perfecta: lo que hacía especial el mirador era estar ahí con vos.');}
    if(id==='stars'){const a=new Set();e.innerHTML=`<div class="nx-sky">${Array.from({length:5},(_,i)=>`<button data-star="${i}" aria-label="Encender estrella ${i+1}">☆</button>`).join('')}</div><p id="nx-status" aria-live="polite">Encendé las cinco estrellas.</p>`;e.querySelectorAll('[data-star]').forEach(b=>b.onclick=()=>{a.add(b.dataset.star);b.textContent='★';b.classList.add('lit');$('#nx-status').textContent=a.size===5?'Si pudiera pedirle un deseo a cada estrella, pediría más momentos de esos en que somos felices haciendo nada. ♡':`${a.size} de 5 estrellas encendidas`;if(a.size===5)mark();});}
    if(id==='date'){e.innerHTML=`<p>Elegí nuestro próximo plan bajo el cielo.</p><div class="sp-answers">${['Mirador y algo rico de comer','Paseo al atardecer','Una noche de películas y abrazos'].map(x=>`<button>${x}</button>`).join('')}</div><p id="nx-status" aria-live="polite"></p>`;const old=nextRead('dateChoice','');if(old)$('#nx-status').textContent='Tu elección: '+old+' ♡';e.querySelectorAll('button').forEach(b=>b.onclick=()=>{nextWrite('dateChoice',b.textContent);mark();$('#nx-status').textContent='Tu elección: '+b.textContent+' ♡ Mostrámela para que hagamos el plan.';});}
    if(id==='letter'){mark();e.innerHTML=note('Mi amor, si pudiera volver a una de aquellas citas en el mirador, me quedaría un poquito más. Miraría menos el reloj y disfrutaría más de estar con vos.\n\nMe emociona saber que todavía tenemos tantos lugares a los que ir, pero me encanta que algunos ya se sientan nuestros. Gracias por ser mi compañero de aventuras y por hacer especiales hasta los ratitos más sencillos.');}
  }
}
function renderAdventure(n,id,e,mark,note){
  const ticket=(heading,body,name)=>{mark();e.innerHTML=`<div class="nx-vip"><small>24 DÍAS AMÁNDOTE · COLECCIÓN ${n}</small><h3>${heading}</h3><p>${body}</p><button id="nx-save-ticket">Guardar recuerdo ♡</button></div>`;e.querySelector('button').onclick=()=>nextDownload(name,`${heading}\nPara Christhian Ledezma\n${body}\nCon amor, tu novia.`);};
  if(n===8){
    if(id==='ticket')ticket('ENTRADA VIP · CINE PARA DOS','Función privada: nuestra historia. Incluye palomitas, abrazos y una película elegida juntos.','entrada-cine-008.txt');
    if(id==='film'){e.innerHTML=videoCards(['trend1'])+note('Qué bonito pensar que ese fue apenas nuestro primer mes.');const v=e.querySelector('video');v.addEventListener('ended',mark);const b=document.createElement('button');b.textContent='Ya vi nuestro recuerdo ♡';b.onclick=()=>{mark();b.textContent='Recuerdo descubierto ✓';};e.append(b);}
    if(id==='credits'){mark();e.innerHTML=galleryCards(['cine','cumpleNuevo2'])+note('ESCENA EXTRA: Si nuestra vida fuera una película, mi parte favorita serían todas esas escenas pequeñas en las que simplemente somos felices juntos. Y lo mejor es que todavía nos faltan muchísimas temporadas.');}
  }
  if(n===9){
    if(id==='brief'){mark();e.innerHTML=note('Agente Christhian: Chimuelo necesita su ayuda. Reúna diez corazones utilizando las flechas o tocando el escenario. Su novia lo espera al final de la misión con una recompensa muy importante: besitos.');}
    if(id==='flight')arcade(e,'dragon',()=>{mark();nextWrite('dragonWin',true);});
    if(id==='badge'){if(!nextRead('dragonWin',false)){e.innerHTML=note('Completá el vuelo de entrenamiento para ganar tu insignia.');return;}ticket('ENTRENADOR DE CORAZONES','Misión cumplida: diez corazones recuperados. Premio: un abrazo de dragón y un besito.','insignia-009.txt');}
  }
  if(n===10){
    if(id==='exhibit'){const reasons=['Su compañía','Su sentido del humor','Sus abrazos','Su sonrisa','Jugar videojuegos juntos','Nuestras conversaciones','Su lado aventurero','Las ganas que siempre tengo de verlo','La confianza que construimos','Que sea usted, mi precioso'];const seen=new Set(nextRead('museumSeen',[]));e.innerHTML=`<div class="nx-exhibits">${reasons.map((_,i)=>`<button data-room="${i}">${seen.has(i)?'♡':'✦'}<small>Sala ${i+1}</small></button>`).join('')}</div><p id="nx-status" class="sp-lettertext" aria-live="polite">Elegí una sala. ${seen.size}/10 descubiertas.</p>`;e.querySelectorAll('[data-room]').forEach(b=>b.onclick=()=>{const i=+b.dataset.room;seen.add(i);nextWrite('museumSeen',[...seen]);b.innerHTML=`♡<small>Sala ${i+1}</small>`;e.querySelector('#nx-status').textContent=`${i+1}. ${reasons[i]} · ${seen.size}/10`;if(seen.size===10)mark();});}
    if(id==='birthday'){mark();e.innerHTML=galleryCards(['cumpleNuevo1','cumpleNuevo2'])+note('Me encanta tener fotos de esos días en los que me siento tan feliz a su lado. Gracias por hacer especiales mis recuerdos, mi precioso.');}
    if(id==='letter'){mark();e.innerHTML=note('De todas las cosas que amo de usted, mi favorita es que puedo compartir mi vida con usted siendo yo. Quiero seguir riéndome, jugando, viajando y descubriendo esas pequeñas cosas que hacen que lo elija cada día.');}
  }
  if(n===11){
    if(id==='call'){e.innerHTML=`<div class="voice-call"><div class="voice-call-label">LLAMADA ENTRANTE · PLAYER 2</div><div class="voice-avatar">♡</div><h3>Mi novia</h3><p>Emergencia amorosa</p><button class="voice-answer">☎ Contestar</button><div class="voice-call-body"></div></div>`;const b=e.querySelector('button');b.onclick=()=>{const body=e.querySelector('.voice-call-body');body.innerHTML=voiceCard(5);bindVoice(body,mark);b.hidden=true;body.querySelector('audio').play().catch(()=>{});};}
    if(id==='mission'){const choices=['LEGO Fortnite: aventura en equipo','Una partida cooperativa a elección','Noche gamer con algo rico de comer'];e.innerHTML=`<div class="sp-answers">${choices.map(x=>`<button>${x}</button>`).join('')}</div><p id="nx-status" aria-live="polite"></p>`;const status=e.querySelector('#nx-status');const old=nextRead('gamerChoice','');if(old)status.textContent='Plan elegido: '+old;e.querySelectorAll('button').forEach(b=>b.onclick=()=>{nextWrite('gamerChoice',b.textContent);mark();status.textContent='Misión aceptada: '+b.textContent+' ♡';});}
    if(id==='pass')ticket('PASE PLAYER 1 + PLAYER 2','Una noche gamer juntos. Incluye risas, quiteypone y una pausa para besitos.','pase-gamer-011.txt');
  }
  if(n===12){
    if(id==='ride'){mark();e.innerHTML=galleryCards(['cascosNuevo','moto'])+note('Me encanta que hasta una salida en moto termine convirtiéndose en un recuerdo especial. Que nos falten muchas carreteras, muchos lugares y muchos viajes seguros juntos.');}
    if(id==='trip'){mark();e.innerHTML=galleryCards(['sanCarlos'])+videoCards(['sanCarlos']);}
    if(id==='stamps'){const places=['San Carlos','Herradura','Manuel Antonio','Poás'];const seen=new Set(nextRead('travelStamps',[]));e.innerHTML=`<div class="nx-exhibits">${places.map((x,i)=>`<button data-stamp="${i}">${seen.has(i)?'✓':'✈'}<small>${x}</small></button>`).join('')}</div><p id="nx-stamp-count" aria-live="polite">${seen.size}/4 sellos</p><p>¿A dónde vamos después?</p><div class="sp-answers">${['Una playa nueva','Un mirador','Una escapada sorpresa'].map(x=>`<button data-destination>${x}</button>`).join('')}</div><p id="nx-status" aria-live="polite"></p><button id="nx-passport" ${seen.size===4?'':'disabled'}>Guardar pasaporte</button>`;let dest=nextRead('travelDest','');const update=()=>{e.querySelector('#nx-stamp-count').textContent=`${seen.size}/4 sellos`;e.querySelector('#nx-status').textContent=dest?'Próximo destino: '+dest:'';e.querySelector('#nx-passport').disabled=seen.size!==4;if(seen.size===4&&dest)mark();};e.querySelectorAll('[data-stamp]').forEach(b=>b.onclick=()=>{const i=+b.dataset.stamp;seen.add(i);nextWrite('travelStamps',[...seen]);b.innerHTML=`✓<small>${places[i]}</small>`;update();});e.querySelectorAll('[data-destination]').forEach(b=>b.onclick=()=>{dest=b.textContent;nextWrite('travelDest',dest);update();});e.querySelector('#nx-passport').onclick=()=>nextDownload('pasaporte-012.txt','PASAPORTE DE NOSOTROS\n'+places.join(' · ')+'\nPróximo destino: '+(dest||'por elegir'));update();}
    if(id==='wish'){mark();e.innerHTML=note('Mi precioso, quiero seguir viviendo aventuras con usted. Quiero más fotos con casco, más paseos, más paradas para comer, más conversaciones en el camino y sobre todo que siempre volvamos bien a casa. Gracias por ser mi compañero de viaje.');}
  }
}


function renderDecember(n,id,e,mark,note){
  const status=()=>e.querySelector('[data-status]');
  const ticket=(title,text,file)=>{mark();e.innerHTML=`<div class="nx-vip"><small>COLECCIÓN PRIVADA · DÍA ${n}</small><h3>${title}</h3><p>${text}</p><button>Guardar recuerdo ♡</button></div>`;e.querySelector('button').onclick=()=>nextDownload(file,`${title}\nPara ${CONFIG.recipient}\n${text}\nCon amor, tu novia.`);};
  function revealAll(key,items){
    const seen=new Set(nextRead(key,[]));
    e.innerHTML=`<div class="nx-exhibits">${items.map(([label],i)=>`<button data-reveal="${i}">${seen.has(i)?'♡':'✉'}<small>${label}</small></button>`).join('')}</div><p class="sp-lettertext" data-status aria-live="polite">Abrí cada sobre. ${seen.size}/${items.length} descubiertos.</p>`;
    e.querySelectorAll('[data-reveal]').forEach(b=>b.onclick=()=>{const i=+b.dataset.reveal;seen.add(i);nextWrite(key,[...seen]);b.innerHTML=`♡<small>${items[i][0]}</small>`;status().textContent=items[i][1]+` · ${seen.size}/${items.length}`;if(seen.size===items.length)mark();});
  }
  if(n===13){
    if(id==='song'){renderAdele(e);const b=e.querySelector('#startWords'),old=b.onclick;b.onclick=()=>{old();mark();};}
    if(id==='notes')revealAll('adeleNotes',[['En lo sencillo','Lo amo en esos momentos en los que estamos haciendo cualquier cosa y aun así me siento feliz de estar cerquita.'],['En lo difícil','Quiero aprender a escucharlo y acompañarlo también cuando las cosas no salgan como esperamos.'],['En el futuro','Me ilusiona imaginar todos esos recuerdos que todavía no tienen fotografía.']]);
    if(id==='ticket')ticket('LADO B · PARA MI PRECIOSO','Make You Feel My Love — una canción para recordar cuánto quiero hacerle sentir amado.','disco-013.txt');
  }
  if(n===14){
    if(id==='voice'){e.innerHTML=voiceCard(2);bindVoice(e,mark);if(nextRead('voiceHeard-2',false))mark();}
    if(id==='mood'){const moods=[['Lo extraño','Ojalá pudiera darle un abrazo ahorita. Guárdeme uno de esos besitos para la próxima vez que nos veamos.'],['Estoy cansado','Mi precioso, descanse. No tiene que resolver todo hoy. Quiero que se cuide también.'],['Estoy feliz','¡Qué lindo! Me encanta imaginarlo sonriendo. Cuando nos veamos, cuénteme todo.'],['Necesito ánimo','Estoy orgullosa de sus esfuerzos. Vaya a su ritmo, mi amor. Yo creo en usted.']];e.innerHTML=`<div class="sp-answers">${moods.map(([m],i)=>`<button data-mood="${i}">${m}</button>`).join('')}</div><p class="sp-lettertext" data-status aria-live="polite">Seleccione cómo se siente.</p>`;e.querySelectorAll('[data-mood]').forEach(b=>b.onclick=()=>{status().textContent=moods[+b.dataset.mood][1];mark();});}
    if(id==='hug'){e.innerHTML=`<div class="dc-orbit dc-hug"><b>♡</b></div><button class="dc-action">Recibir mi abrazo</button><p data-status aria-live="polite">Un abrazo de su novia está a un toque de distancia.</p>`;e.querySelector('button').onclick=()=>{e.querySelector('.dc-hug').classList.add('dc-glow');status().textContent='Cierre los ojitos. Imagínese que lo abrazo fuerte, le doy un besito y le digo que lo amo. ♡';mark();};}
    if(id==='letter'){mark();e.innerHTML=note('Mi precioso, si hoy se siente cansado, quiero recordarle que también merece descansar. No tiene que ser perfecto ni demostrarme nada. Me encanta compartir la vida con usted, con sus ocurrencias, sus gustos y sus sueños. Estoy orgullosa de la persona que es y quiero seguir celebrando con usted cada pasito, por pequeño que sea. Lo amo muchísimo.');}
  }
  if(n===15){
    if(id==='childhood'){mark();e.innerHTML=galleryCards(['bebesNuevo'])+note('Me da muchísima ternura mirar esta fotografía. La vida estaba apenas comenzando y todavía faltaban tantos capítulos. Qué bonito que hoy podamos guardar recuerdos de lo que fuimos y de lo que estamos construyendo.');}
    if(id==='puzzle')puzzle(e,'favoritaJuntos',mark);
    if(id==='future'){e.innerHTML=`<p class="sp-lettertext">Para recordar el 17 de enero de 2027, cuando celebremos nuestro primer año de novios. Mi deseo es que sigamos encontrando motivos para reírnos y elegirnos.</p><label for="dc-wish">¿Qué deseo quiere guardar usted?</label><textarea id="dc-wish" maxlength="1000" rows="5" placeholder="Mi deseo para nosotros es…"></textarea><button>Guardar mi deseo</button><p data-status aria-live="polite"></p>`;const t=e.querySelector('textarea');t.value=nextRead('capsuleWish','');e.querySelector('button').onclick=()=>{if(!t.value.trim()){status().textContent='Escribí un deseo antes de guardarlo.';return;}nextWrite('capsuleWish',t.value.trim());mark();status().textContent='Deseo guardado en este navegador. ♡';};}
    if(id==='capsule'){if(!['childhood','puzzle','future'].every(x=>nextIs(15,x))){e.innerHTML=note('Descubrí el recuerdo de infancia, completá el rompecabezas y guardá tu deseo para sellar la cápsula.');return;}mark();e.innerHTML=`<div class="nx-vip"><small>CÁPSULA DEL TIEMPO · 2026</small><h3>Sellada ♡</h3><p>Antes, ahora y todos los días que nos faltan.</p><button>Descargar mi cápsula</button></div>`;e.querySelector('button').onclick=()=>nextDownload('capsula-del-tiempo-015.txt','CÁPSULA DEL TIEMPO\nPara recordar el 17 de enero de 2027\nMi deseo: '+nextRead('capsuleWish','')+'\nCon cariño, nosotros.');}
  }
  if(n===16){
    if(id==='menu'){const choices=['Masajito','Abrazos largos','Película juntos','Algo rico de comer','Siesta','Besitos'];let selected=new Set(nextRead('spaMenu',[]));e.innerHTML=`<div class="nx-exhibits">${choices.map((c,i)=>`<button data-choice="${i}" aria-pressed="${selected.has(i)}">${selected.has(i)?'✓':'♡'}<small>${c}</small></button>`).join('')}</div><p data-status aria-live="polite"></p>`;const update=()=>{status().textContent=selected.size===3?'Menú reservado: '+[...selected].map(i=>choices[i]).join(', '):`${selected.size}/3 detalles elegidos`;if(selected.size===3)mark();};e.querySelectorAll('[data-choice]').forEach(b=>b.onclick=()=>{const i=+b.dataset.choice;if(selected.has(i))selected.delete(i);else if(selected.size<3)selected.add(i);else return;nextWrite('spaMenu',[...selected]);b.setAttribute('aria-pressed',selected.has(i));b.innerHTML=`${selected.has(i)?'✓':'♡'}<small>${choices[i]}</small>`;update();});update();}
    if(id==='breath'){e.innerHTML=`<div class="dc-orbit dc-breath"><b>☾</b></div><p data-status aria-live="polite">Respire a su ritmo. No hay prisa.</p><button>Empezar un minuto</button>`;let timer;const b=e.querySelector('button'),orb=e.querySelector('.dc-breath');b.onclick=()=>{clearInterval(timer);let start=Date.now();b.disabled=true;orb.classList.add('active');const update=()=>{const left=Math.max(0,60-Math.floor((Date.now()-start)/1000));status().textContent=left?`${left} s · Respire suavemente, mi amor.`:'Un minutito solo para usted. ♡';if(!left){clearInterval(timer);orb.classList.remove('active');b.disabled=false;mark();}};update();timer=setInterval(update,250);};stopGame=()=>clearInterval(timer);}
    if(id==='pass')ticket('RESERVACIÓN DE MIMOS','Canjeable por un masaje, abrazos y una cita tranquila con su novia. Fecha a convenir.','reservacion-016.txt');
  }
  if(n===17){
    if(id==='ring'){mark();e.innerHTML=galleryCards(['promesaNuevo'])+note('Mi amor, cada vez que miro este anillo me acuerdo de usted y de lo bonito que es tener algo que representa nuestra historia. Más allá de lo lindo que se ve, me emociona lo que significa para mí: seguir cuidando lo nuestro, un día a la vez.');}
    if(id==='promises')revealAll('ringPromises',[['Escucharlo','Prometo esforzarme por escucharlo y entenderlo, incluso cuando pensemos diferente.'],['Cuidarnos','Prometo cuidar nuestra relación y respetar nuestros tiempos y espacios.'],['Celebrarlo','Prometo alegrarme por sus logros, grandes y pequeños.'],['Reír juntos','Prometo seguir buscando momentos para reírnos y disfrutar de las cosas sencillas.'],['Construir','Prometo poner de mi parte para construir una historia que los dos queramos vivir.']]);
    if(id==='counter'){mark();renderCounter(e);e.insertAdjacentHTML('beforeend',note('Cada día cuenta, pero más que contar los días, quiero que sigamos llenándolos de momentos bonitos.'));}
    if(id==='seal'){mark();e.innerHTML=note('Mi precioso, no sé cómo serán todos los años que vienen, pero sí sé que me hace ilusión seguir descubriendo la vida con usted. Gracias por este anillo de promesa y por los recuerdos que hemos hecho. Quiero que lo nuestro se construya con cariño, paciencia, respeto y muchas risas. Lo amo. ♡')+`<div class="nx-vip"><small>RECUERDO · 017</small><h3>Un anillo, mil mañanas</h3><p>Una promesa de seguir cuidando lo nuestro.</p><button>Guardar nuestra carta</button></div>`;e.querySelector('button').onclick=()=>nextDownload('promesas-017.txt','UN ANILLO, MIL MAÑANAS\nPara mi precioso.\nQuiero seguir cuidando lo nuestro con cariño, paciencia, respeto y muchas risas.\nLo amo.');}
  }
}

function nextQuiz(e,mark){
  const qs=[['¿Dónde nos conocimos?',['En la escuela','En la U','En un concierto'],0],['¿Cuándo volvimos a salir?',['14 de febrero','20 de diciembre de 2025','17 de enero de 2026'],1],['¿Cuándo nos hicimos novios oficialmente?',['17 de enero de 2026','20 de diciembre de 2025','1 de diciembre de 2026'],0],['¿Cuál es nuestro chiste gamer?',['Game over','Quiteypone','Nivel secreto'],1],['¿Cuál de estos lugares visitamos juntos?',['San Carlos','París','Tokio'],0],['¿Cuál fue uno de nuestros primeros lugares de citas?',['Un aeropuerto','Un mirador','Un estadio'],1]];
  let i=0,score=0;
  function draw(){if(i===qs.length){const best=Math.max(score,nextRead('quizScore',0));nextWrite('quizScore',best);mark();e.innerHTML=`<div class="nx-vip"><small>RESULTADO FINAL</small><h3>${score} / 6 ♡</h3><p>${score===6?'¡Experto oficial en nosotros!':'No importa el resultado, seguís siendo mi novio favorito.'}</p><p>Tu diploma ya está disponible.</p><button id="nx-retry">Jugar otra vez</button></div>`;$('#nx-retry').onclick=()=>nextQuiz(e,mark);return;}const q=qs[i];e.innerHTML=`<div class="nx-meter"><i style="width:${i/qs.length*100}%"></i></div><p>Pregunta ${i+1} de ${qs.length} · Puntos: ${score}</p><h3>${q[0]}</h3><div class="sp-answers">${q[1].map((x,j)=>`<button data-a="${j}">${x}</button>`).join('')}</div><p id="nx-status" aria-live="polite"></p><button id="nx-continue" hidden>Siguiente →</button>`;e.querySelectorAll('[data-a]').forEach(b=>b.onclick=()=>{const right=+b.dataset.a===q[2];if(right)score++;e.querySelectorAll('[data-a]').forEach(x=>x.disabled=true);$('#nx-status').textContent=right?'¡Correcto! ♡':'La respuesta era: '+q[1][q[2]];$('#nx-continue').hidden=false;});$('#nx-continue').onclick=()=>{i++;draw();};}draw();
}
function nextMemory(e,pics,mark){
  const deck=shuffle([...pics,...pics]);let first=-1,moves=0,busy=false,timer;const matched=new Set();
  e.innerHTML=`<p>Encontrá las seis parejas de recuerdos.</p><p id="nx-status" aria-live="polite">0 movimientos · 0 / 6 parejas</p><div class="nx-memory-board">${deck.map((_,i)=>`<button data-card="${i}" aria-label="Carta ${i+1}">♡</button>`).join('')}</div><button id="nx-restart">Reiniciar partida</button>`;
  const cards=[...e.querySelectorAll('[data-card]')];const flip=(i,on)=>{const b=cards[i];b.innerHTML=on?`<img src="${MEDIA.photos[deck[i]].src}" alt="${MEDIA.photos[deck[i]].title}">`:'♡';b.classList.toggle('flipped',on);};
  const status=()=>{$('#nx-status').textContent=`${moves} movimientos · ${matched.size/2} / 6 parejas`;};
  cards.forEach((b,i)=>b.onclick=()=>{if(busy||matched.has(i)||i===first)return;flip(i,true);if(first===-1){first=i;return;}moves++;const a=first;first=-1;if(deck[a]===deck[i]){matched.add(a);matched.add(i);cards[a].disabled=cards[i].disabled=true;status();if(matched.size===deck.length){const best=Math.min(moves,nextRead('memoryBest',moves));nextWrite('memoryBest',best);mark();$('#nx-status').textContent=`¡Ganaste en ${moves} movimientos! Récord: ${best}. Tu recompensa está desbloqueada. ♡`;}}else{busy=true;status();timer=setTimeout(()=>{flip(a,false);flip(i,false);busy=false;},850);}});
  $('#nx-restart').onclick=()=>{clearTimeout(timer);nextMemory(e,pics,mark);};stopGame=()=>clearTimeout(timer);
}

$('#close').onclick = () => modal.close();
modal.addEventListener('close',()=>{ stopGame(); stopGame = () => {}; content.innerHTML=''; });
$('#today').onclick = () => { const u = unlocked(); if(u===0) showTeaser(); else openDay(Math.max(1,u)); };
function renderGallery(){ const n=unlocked(); $('#gallery').innerHTML=n===0?'<div class="waiting-gallery">♡ Nuestros recuerdos empezarán a aparecer en diciembre.</div>':MEDIA.gallery.filter(k=>DAYS.slice(0,n).some(d=>[...(d.media||[]),...(d.photos||[]),d.photo].includes(k))).map(photoCard).join('')+(n===24?MEDIA.gallery.filter(k=>!DAYS.some(d=>[...(d.media||[]),...(d.photos||[]),d.photo].includes(k))).map(photoCard).join(''):''); }
// Grabaciones originales de mi novia. Las fechas respetan el calendario.
const VOICES={
  1:{day:5,title:'Te regalo',subtitle:'Una dedicatoria antes de nuestra canción',time:'1:20',symbol:'♫'},
  5:{day:11,title:'Notificación de emergencia amorosa',subtitle:'Un aviso muy importante de tu novia',time:'0:27',symbol:'☎'},
  2:{day:14,title:'Para cuando me extrañés',subtitle:'Un abrazo que podés escuchar',time:'1:30',symbol:'♡'},
  3:{day:20,title:'En otra vida también te elegiría',subtitle:'Un año desde que volvimos a encontrarnos',time:'1:24',symbol:'✦'}
};
const voiceAllowed=id=>VOICES[id]&&unlocked()>=VOICES[id].day;
function voiceCard(id){
  if(!voiceAllowed(id))return '';
  const v=VOICES[id];
  return `<article class="voice-card"><div class="voice-top"><span>MENSAJE DE TU NOVIA</span><span>${v.time}</span></div><div class="voice-icon">${v.symbol}</div><h3>${v.title}</h3><p>${v.subtitle}</p><div class="voice-wave" aria-hidden="true">${Array.from({length:25},(_,i)=>`<i style="--h:${12+(i*17%31)}px;--delay:${i*.045}s"></i>`).join('')}</div><audio controls preload="none" data-voice="${id}" aria-label="${v.title}" src="assets/audios/audio-${id}.m4a"></audio><p class="voice-status" aria-live="polite">Ponete los audífonos y escuchame cerquita. ♡</p></article>`;
}
function bindVoice(root,onComplete){
  root.querySelectorAll('audio[data-voice]').forEach(a=>{
    a.addEventListener('play',()=>{document.querySelectorAll('audio,video').forEach(other=>{if(other!==a)other.pause();});a.closest('.voice-card')?.classList.add('playing');});
    a.addEventListener('pause',()=>a.closest('.voice-card')?.classList.remove('playing'));
    a.addEventListener('ended',()=>{a.closest('.voice-card')?.classList.remove('playing');a.closest('.voice-card').querySelector('.voice-status').textContent='Mensaje escuchado. Te mando otro besito. ♡';nextWrite('voiceHeard-'+a.dataset.voice,true);onComplete?.();});
    a.addEventListener('error',()=>{a.closest('.voice-card').querySelector('.voice-status').textContent='No se pudo cargar el audio. Intentá recargar la página.';});
  });
}
function appendVoiceGift(n,e){
  const id=Object.keys(VOICES).find(k=>VOICES[k].day===n);
  if(!id||!voiceAllowed(id))return;
  const area=document.createElement('div');area.className='voice-extra';e.after(area);
  if(+id===5){
    area.innerHTML=`<div class="voice-call"><div class="voice-call-label">LLAMADA ENTRANTE · PRIVADA</div><div class="voice-avatar">♡</div><h3>Mi novia</h3><p>Notificación de emergencia amorosa</p><button class="voice-answer">☎ Contestar llamada</button><button class="voice-later">Ahora no</button><div class="voice-call-body" aria-live="polite"></div></div>`;
    const answer=area.querySelector('.voice-answer'), later=area.querySelector('.voice-later'), body=area.querySelector('.voice-call-body');
    answer.onclick=()=>{body.innerHTML=voiceCard(5);bindVoice(body);answer.hidden=true;later.hidden=true;body.querySelector('audio').play().catch(()=>{});};
    later.onclick=()=>{body.textContent='Tu novia te espera. Podés contestar cuando querás. ♡';};
  }else{area.innerHTML=voiceCard(id);bindVoice(area);}
}
function renderVoiceLibrary(){
  let lib=document.querySelector('#voice-library');
  if(!lib){lib=document.createElement('section');lib.id='voice-library';lib.className='memories voice-library';document.querySelector('#recuerdos').after(lib);}
  const ids=Object.keys(VOICES).filter(voiceAllowed).sort((a,b)=>VOICES[a].day-VOICES[b].day);
  lib.hidden=!ids.length;
  if(lib.dataset.ids===ids.join(','))return;
  lib.dataset.ids=ids.join(',');
  lib.innerHTML=`<span class="eyebrow">NUESTRO RINCONCITO PRIVADO</span><h2>Mi novia siempre conmigo ♡</h2><p>Guardé estos mensajes para que podás volver a escucharme cuando querás.</p><div class="voice-grid">${ids.map(voiceCard).join('')}</div>`;
  bindVoice(lib);
}
// No dejar audios de la biblioteca sonando al abrir un regalo.
modal.addEventListener('close',()=>document.querySelectorAll('#modal audio').forEach(a=>a.pause()));

renderGallery();
renderVoiceLibrary();
$('#music').onclick = () => window.open(`https://open.spotify.com/playlist/${TRACKS.playlist}`,'_blank','noopener');
render(); tick(); setInterval(tick,1000);
