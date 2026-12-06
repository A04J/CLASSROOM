/* Pizarra Pro: hoja ajustada, auto-selección, paleta con favoritos, formas, resaltador, nombres de hojas, láser y temporizador. */
(function(){
  var $=function(s){return document.querySelector(s)},wt=$('.workspace-top'),pagesEl=$('#pages'),lastFit=0;
  function el(t,c,h){var e=document.createElement(t);if(c)e.className=c;if(h!=null)e.innerHTML=h;return e}
  /* ---------- Hoja ajustada exactamente al espacio disponible ---------- */
  function isMax(){return document.body.classList.contains('board-maximized')}
  function avail(){if(isMax())return {l:0,t:0,w:innerWidth,h:innerHeight};var pr=pagesEl.getBoundingClientRect();return {l:pr.left,t:92,w:pr.width,h:pr.top-12-92}}
  function layout(){var r=avail(),z=Math.max(ZOOM_MIN,Math.min(ZOOM_MAX,Math.floor(r.h/H*100)/100)),nw=Math.max(1000,Math.min(2600,Math.floor(r.w/z)));
    if(!lastFit||Math.abs(zoom-lastFit)<.005){window.sheetW=nw;zoom=z;resize()}lastFit=z;
    var bw=Math.min(r.w,W*zoom),bh=Math.min(r.h,H*zoom),bl=r.l+(r.w-bw)/2,s=board.style;s.left=bl+'px';s.top=r.t+(r.h-bh)/2+'px';s.width=bw+'px';s.height=bh+'px';s.right=s.bottom='auto';
    s.overflow=Math.abs(zoom-z)<.005?'hidden':'auto';wt.style.left=isMax()?'':bl+'px';wt.style.right=isMax()?'':(innerWidth-bl-bw)+'px'}
  var osz=setZoom;setZoom=function(){osz.apply(this,arguments);layout()};
  function fitNow(){lastFit=0;layout();board.scrollTop=board.scrollLeft=0}
  addEventListener('resize',layout);new MutationObserver(function(){requestAnimationFrame(layout)}).observe(document.body,{attributes:true,attributeFilter:['class']});
  $('#tg').addEventListener('click',function(){setTimeout(layout,260)});
  $('#zoomReset').onclick=fitNow;var fb=el('button','btn fit-btn','<span>⤢ Ajustar</span>');fb.id='fitBtn';fb.type='button';fb.title='Ajustar la hoja al tamaño original';fb.onclick=fitNow;var bs=$('#boardSize');bs.parentNode.insertBefore(fb,bs);
  $('#zoomReset').title='Ajustar hoja a la pantalla';layout();setTimeout(layout,300);setTimeout(layout,900);
  /* ---------- Después de crear algo, vuelve a Seleccionar ---------- */
  var ocm=commitText;commitText=function(){var ed=editingText,was=tiOpen,n=P().items.length;ocm.apply(this,arguments);if(!was)return;
    var it=ed&&P().items.indexOf(ed)>=0?ed:(P().items.length>n?P().items[P().items.length-1]:null);if(it&&it.type==='text'){setTool('select');sel=[it];renderAll()}};
  var ou=up;up=function(){var t=tmp,was=drawing;ou.apply(this,arguments);if(was&&t&&t.type==='shape'&&P().items.indexOf(t)>=0){setTool('select');sel=[t];draw()}};
  var orr=renderAll,lastUid=uid;renderAll=function(){orr.apply(this,arguments);
    if(uid>lastUid&&uid-lastUid<=2&&!sel.length&&!drawing&&!tiOpen){var it=P().items.filter(function(i){return i.id===uid-1})[0];if(it&&(it.type==='formula'||it.type==='image')){setTool('select');sel=[it];draw()}}lastUid=uid};
  /* ---------- Paleta de colores con favoritos ---------- */
  var DEF=['#111111','#d6303c','#2f6fde','#e08a00','#1f9d55','#8a3ffc','#ffffff'],NAMES=['Negro','Rojo','Azul','Naranja','Verde','Morado','Blanco'],KEY='pizarra-fav-colors',favs=[];
  try{favs=JSON.parse(localStorage.getItem(KEY)||'[]').filter(function(c){return /^#[0-9a-f]{6}$/i.test(c)}).slice(0,3)}catch(e){}
  var pal=el('div','palette');pal.id='palette';pal.setAttribute('aria-label','Colores');
  var more=el('input');more.type='color';more.id='moreColor';more.setAttribute('aria-label','Más colores');
  var moreBtn=el('label','sw2 more','＋');moreBtn.title='Más colores';moreBtn.appendChild(more);
  var star=el('button','sw2 star','☆');star.type='button';star.id='favBtn';
  var cur_=function(){return String(textColor).toLowerCase()};
  function swatch(c,name,fav){var b=el('button','sw2'+(fav?' fav':''));b.type='button';b.style.background=c;b.dataset.c=c.toLowerCase();b.title=(fav?'Favorito · ':'')+name;b.setAttribute('aria-label',name);b.onclick=function(){setColor(c)};return b}
  function build(){pal.replaceChildren();DEF.forEach(function(c,i){pal.appendChild(swatch(c,NAMES[i]))});
    if(favs.length){pal.appendChild(el('span','pal-sep'));favs.forEach(function(c){pal.appendChild(swatch(c,c,true))})}
    pal.appendChild(moreBtn);pal.appendChild(star);mark()}
  function mark(){var c=cur_();[].forEach.call(pal.querySelectorAll('.sw2[data-c]'),function(b){b.classList.toggle('on',b.dataset.c===c)});
    var f=favs.indexOf(c)>=0;star.textContent=f?'★':'☆';star.classList.toggle('on',f);star.title=f?'Quitar de favoritos':'Marcar este color como favorito (máx. 3)'}
  var pending=false;
  function setColor(c,quiet){textColor=c;color=c;syncTextControls();var arr=sel.slice();if(editingText&&arr.indexOf(editingText)<0)arr.push(editingText);
    if(arr.length){if(!quiet||!pending){snap();pending=!!quiet}arr.forEach(function(it){it.color=c});renderAll()}
    var cw=$('#colors');if(cw)[].forEach.call(cw.querySelectorAll('.sw'),function(x){x.classList.remove('on')});mark()}
  more.addEventListener('input',function(){setColor(more.value,true)});more.addEventListener('change',function(){pending=false;mark()});
  star.onclick=function(){var c=cur_(),i=favs.indexOf(c);if(i>=0)favs.splice(i,1);else if(DEF.indexOf(c)>=0)return notice('Ese color ya está en la paleta');else if(favs.length>=3)return notice('Máximo 3 favoritos: quita uno primero');else favs.push(c);
    try{localStorage.setItem(KEY,JSON.stringify(favs))}catch(e){}build()};
  var old=$('.text-color-picker');old.parentNode.insertBefore(pal,old);if(String(textColor).toLowerCase()==='#1d2b4f')setColor('#111111');build();
  /* ---------- Menú único de Formas ---------- */
  var tools=$('#tools'),first=tools.querySelector('[data-t=line]'),sb=el('button','','<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3 21 19H3Z"/><circle cx="17" cy="7" r="4" fill="var(--surface)"/></svg>');
  sb.id='shapesBtn';sb.title='Formas';sb.setAttribute('aria-label','Formas');tools.insertBefore(sb,first);
  var menu=el('div','flyout');menu.id='shapesMenu';document.body.appendChild(menu);
  SHAPE_KINDS.forEach(function(k){var cv=el('canvas');cv.width=cv.height=64;var g=cv.getContext('2d');g.scale(2,2);
    drawItem(g,{type:'shape',kind:k,x1:5,y1:k==='line'||k==='arrow'||k==='darrow'?27:6,x2:27,y2:k==='line'||k==='arrow'||k==='darrow'?5:26,color:'#1d2b4f',size:2});
    var b=el('button','fo');b.type='button';b.title=SHAPE_LABELS[k];b.setAttribute('aria-label',SHAPE_LABELS[k]);b.appendChild(cv);b.onclick=function(){setTool(k);closeFly()};menu.appendChild(b)});
  function closeFly(){menu.classList.remove('open');hlm.classList.remove('open')}
  function openAt(m,btn){var r=btn.getBoundingClientRect();m.style.left=r.right+10+'px';m.style.top=Math.max(8,Math.min(r.top-8,innerHeight-m.offsetHeight-8))+'px';m.classList.add('open')}
  sb.onclick=function(e){e.stopPropagation();hlm.classList.remove('open');menu.classList.contains('open')?closeFly():openAt(menu,sb)};
  var ost=setTool;setTool=function(t){ost.apply(this,arguments);sb.classList.toggle('on',SHAPE_KINDS.indexOf(t)>=0);if(t!=='hl')hlm.classList.remove('open');var sk=sb.querySelector('svg');sb.title=SHAPE_LABELS[t]?'Formas · '+SHAPE_LABELS[t]:'Formas'};
  /* ---------- Resaltador estilo Word ---------- */
  var HL=[['#ffff00','Amarillo'],['#00ff00','Verde'],['#00ffff','Turquesa'],['#ff00ff','Rosa'],['#ff9900','Naranja'],['#ff3b30','Rojo'],['#7aa7ff','Azul'],['#c9a0ff','Violeta']];
  var hlm=el('div','flyout hlm');hlm.id='hlMenu';hlm.innerHTML='<div class="fl-title">Color de resaltado</div>';document.body.appendChild(hlm);
  var hrow=el('div','hl-row');hlm.appendChild(hrow);
  function hlMark(){[].forEach.call(hrow.querySelectorAll('button'),function(b){b.classList.toggle('on',b.dataset.c===String(hlColor).toLowerCase())})}
  HL.forEach(function(h){var b=el('button','hl-sw');b.type='button';b.style.background=h[0];b.dataset.c=h[0];b.title=h[1];b.setAttribute('aria-label',h[1]);b.onclick=function(){hlColor=h[0];hlMark();if(sel.length&&sel.every(function(i){return i.type==='stroke'&&i.hl})){snap();sel.forEach(function(i){i.color=h[0]});renderAll()}hlm.classList.remove('open')};hrow.appendChild(b)});
  var hc=el('input');hc.type='color';hc.title='Otro color de resaltado';hc.oninput=function(){hlColor=hc.value;hlMark()};hlm.appendChild(hc);hlMark();
  $('[data-t=hl]').addEventListener('click',function(e){e.stopPropagation();menu.classList.remove('open');openAt(hlm,e.currentTarget)});
  document.addEventListener('pointerdown',function(e){if(!e.target.closest('.flyout,#shapesBtn,[data-t=hl]'))closeFly()},true);
  /* ---------- Renombrar hojas ---------- */
  function rename(i,host){var p=pages[i],old=p.name||'Hoja '+String(i+1).padStart(2,'0'),inp=el('input','rename'),done=false;inp.value=old;inp.maxLength=28;host.replaceChildren(inp);inp.focus();inp.select();
    function fin(ok){if(done)return;done=true;if(ok){var v=inp.value.trim();if(v!==old){snap();if(v&&v!=='Hoja '+String(i+1).padStart(2,'0'))p.name=v;else delete p.name}}renderAll()}
    inp.onkeydown=function(e){e.stopPropagation();if(e.key==='Enter')fin(true);if(e.key==='Escape')fin(false)};inp.onblur=function(){fin(true)};inp.onclick=function(e){e.stopPropagation()}}
  var oup=updPg;updPg=function(){oup.apply(this,arguments);[].forEach.call(document.querySelectorAll('#pageList .page-tab'),function(t,i){
    var b=el('span','edit-name','✎');b.title='Cambiar nombre de la hoja';b.onclick=function(e){e.stopPropagation();rename(i,t.querySelector('strong'))};t.appendChild(b)})};
  var st=$('#sheetTitle');st.title='Doble clic para renombrar la hoja';st.style.cursor='text';st.ondblclick=function(){rename(cur,st)};updPg();
  /* ---------- Láser y temporizador ---------- */
  var tb=el('div','bar zoom-controls pro-tools');tb.innerHTML='<button id="laserBtn" type="button" title="Puntero láser (K)" aria-label="Puntero láser">●</button><button id="timerBtn" type="button" title="Temporizador" aria-label="Temporizador">⏱</button>';
  wt.insertBefore(tb,wt.querySelector('.background-tools'));
  var dot=el('div','laser');document.body.appendChild(dot);var laser=false;
  function setLaser(v){laser=v;$('#laserBtn').classList.toggle('on',v);dot.style.display='none';board.classList.toggle('laser-on',v)}
  $('#laserBtn').onclick=function(){setLaser(!laser)};
  board.addEventListener('pointermove',function(e){if(laser){dot.style.display='block';dot.style.left=e.clientX+'px';dot.style.top=e.clientY+'px'}});
  board.addEventListener('pointerleave',function(){dot.style.display='none'});
  addEventListener('keydown',function(e){var t=e.target;if(/^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName)||t.isContentEditable||e.ctrlKey||e.metaKey)return;if(e.key.toLowerCase()==='k')setLaser(!laser)});
  var tp=el('div','timer');tp.id='timerPanel';tp.innerHTML='<b id="tTime">00:00</b><input id="tMin" type="number" min="0" max="180" value="0" title="Minutos (0 = cronómetro)"><button class="btn" id="tGo" type="button">▶</button><button class="btn" id="tReset" type="button">↺</button>';document.body.appendChild(tp);
  var secs=0,iv=null;function fmt(){var s=Math.abs(secs);$('#tTime').textContent=String(Math.floor(s/60)).padStart(2,'0')+':'+String(s%60).padStart(2,'0')}
  function beep(){try{var a=new AudioContext(),o=a.createOscillator();o.connect(a.destination);o.frequency.value=880;o.start();setTimeout(function(){o.stop();a.close()},500)}catch(e){}}
  $('#timerBtn').onclick=function(){tp.classList.toggle('open');$('#timerBtn').classList.toggle('on',tp.classList.contains('open'))};
  $('#tGo').onclick=function(){if(iv){clearInterval(iv);iv=null;this.textContent='▶';return}var m=+$('#tMin').value;if(!secs&&m>0)secs=m*60;var down=m>0;this.textContent='⏸';
    iv=setInterval(function(){secs+=down?-1:1;fmt();if(down&&secs<=0){clearInterval(iv);iv=null;$('#tGo').textContent='▶';tp.classList.add('done');beep()}},1000)};
  $('#tReset').onclick=function(){clearInterval(iv);iv=null;secs=0;fmt();$('#tGo').textContent='▶';tp.classList.remove('done')};

  /* ---------- Relleno de figuras ---------- */
  var NOFILL=['line','arrow','darrow','axes','check'],odi=drawItem;
  drawItem=function(c,it){if(it.type==='shape'&&it.fill&&NOFILL.indexOf(it.kind)<0){var st=c.stroke,sr=c.strokeRect;
    c.stroke=function(){c.save();c.globalAlpha=it.fill;c.fill();c.restore();st.call(c)};c.strokeRect=function(a,b,w,h){c.save();c.globalAlpha=it.fill;c.fillRect(a,b,w,h);c.restore();sr.call(c,a,b,w,h)};
    try{return odi(c,it)}finally{delete c.stroke;delete c.strokeRect}}return odi(c,it)};
  window.shapeFill=0;
  var sp=el('div','flyout shape-props');sp.id='shapeProps';sp.innerHTML='<div class="fl-title">Figura</div><div class="sp-colors"></div><div class="fl-title">Relleno</div><div class="sp-fill"><button type="button" data-f="0">Sin</button><button type="button" data-f="0.25">Suave</button><button type="button" data-f="1">Sólido</button></div>';document.body.appendChild(sp);
  var spc=sp.querySelector('.sp-colors');
  function buildSp(){spc.replaceChildren();DEF.concat(favs).forEach(function(c){var b=el('button','sw2');b.type='button';b.style.background=c;b.dataset.c=c.toLowerCase();b.title=c;b.onclick=function(){setColor(c);updSp()};spc.appendChild(b)});
    var m=el('label','sw2 more','＋');m.title='Más colores';var i=el('input');i.type='color';i.oninput=function(){setColor(i.value,true);updSp()};i.onchange=function(){pending=false};m.appendChild(i);spc.appendChild(m)}
  function updSp(){var shapes=sel.length&&sel.every(function(i){return i.type==='shape'}),show=SHAPE_KINDS.indexOf(tool)>=0||(tool==='select'&&shapes);sp.classList.toggle('open',!!show);if(!show)return;
    var cc=String(shapes?sel[0].color:color).toLowerCase(),f=shapes?(sel[0].fill||0):shapeFill;
    [].forEach.call(spc.querySelectorAll('.sw2[data-c]'),function(b){b.classList.toggle('on',b.dataset.c===cc)});
    [].forEach.call(sp.querySelectorAll('.sp-fill button'),function(b){b.classList.toggle('on',+b.dataset.f===f)})}
  sp.querySelector('.sp-fill').onclick=function(e){var v=e.target.dataset&&e.target.dataset.f;if(v==null)return;v=+v;shapeFill=v;if(sel.length&&sel.every(function(i){return i.type==='shape'})){snap();sel.forEach(function(i){i.fill=v});renderAll()}updSp()};
  var ouc=updateSelectionActions;updateSelectionActions=function(){ouc.apply(this,arguments);updSp()};
  var ost2=setTool;setTool=function(){ost2.apply(this,arguments);updSp()};
  var obuild=build;build=function(){obuild();buildSp();updSp()};build();
})();
