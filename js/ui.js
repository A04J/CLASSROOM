/* Extras de interfaz: inicio en modo claro, zoom ajustado, cuadros de texto, PDF por hojas, historial 48 h. */
(function(){
  var root=document.documentElement,acts=document.querySelector('.header-actions');
  function mk(id,cls,txt,title){var b=document.createElement('button');b.id=id;b.type='button';b.className='btn '+cls;b.textContent=txt;b.title=title;b.setAttribute('aria-label',title);return b}
  /* Tema: siempre arranca en claro; el botón lo cambia solo durante la sesión. */
  function setTheme(t){root.dataset.theme=t;th.textContent=t==='dark'?'☀':'☾'}
  var th=mk('themeBtn','theme-btn','☾','Cambiar tema claro / oscuro'),hp=mk('helpBtn','help-btn','?','Atajos de teclado (?)');
  acts.insertBefore(hp,acts.firstChild);acts.insertBefore(th,acts.firstChild);setTheme('light');th.onclick=function(){setTheme(root.dataset.theme==='dark'?'light':'dark')};
  /* Atajos */
  var dlg=document.createElement('dialog');dlg.id='kbdDialog';
  var rows=[].map.call(document.querySelectorAll('#tools [title*="("]'),function(b){var m=b.title.match(/^(.*?)\s*\((.*)\)$/);return m?'<dt>'+m[2]+'</dt><dd>'+m[1]+'</dd>':''}).join('')+'<dt>K</dt><dd>Puntero láser</dd><dt>Doble clic</dt><dd>Editar un texto o fórmula</dd><dt>Ctrl+S</dt><dd>Guardar versión en el historial</dd><dt>?</dt><dd>Mostrar esta ayuda</dd>';
  dlg.innerHTML='<h3>Atajos de teclado</h3><dl>'+rows+'</dl><button class="btn pri" type="button">Cerrar</button>';document.body.appendChild(dlg);
  dlg.querySelector('button').onclick=function(){dlg.close()};hp.onclick=function(){dlg.showModal()};
  addEventListener('keydown',function(e){var t=e.target,typing=t&&(/^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName)||t.isContentEditable);
    if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='s'){e.preventDefault();var s=document.getElementById('saveVersion');if(s)s.click();return}
    if(e.key==='?'&&!typing){e.preventDefault();dlg.open?dlg.close():dlg.showModal()}});
  /* Texto en cuadro: se acomoda al ancho y el borde derecho permite cambiar la forma del cuadro. */
  var oc=commitText;commitText=function(){var w=ti.offsetWidth,was=tiOpen,n=P().items.length;oc.apply(this,arguments);if(!was)return;
    var it=P().items[P().items.length-1];if(P().items.length>n&&it&&it.type==='text'&&!it.width&&it.text.length>40){it.width=Math.max(260,Math.min(560,w));renderAll()}};
  var hb=document.createElement('div');hb.id='boxHandle';hb.title='Arrastra para ajustar el ancho del cuadro de texto';sheet.appendChild(hb);
  function place(){var it=sel.length===1&&sel[0].type==='text'&&tool==='select'?sel[0]:null;if(!it){hb.style.display='none';return}var b=selBox();hb.style.display='block';hb.style.left=(b.x+b.w-6)+'px';hb.style.top=(b.y+b.h/2-16)+'px'}
  var ou=updateSelectionActions;updateSelectionActions=function(){ou.apply(this,arguments);place()};
  hb.addEventListener('pointerdown',function(e){e.stopPropagation();e.preventDefault();var it=sel[0],x0=e.clientX,w0=bbox(it).w/it.scale;snap();hb.setPointerCapture(e.pointerId);
    hb.onpointermove=function(m){it.width=Math.round(Math.max(80,Math.min(W-it.x-10,w0+(m.clientX-x0)/zoom/it.scale)));renderLayer();draw()};
    hb.onpointerup=function(){hb.onpointermove=hb.onpointerup=null;renderAll()}});
  /* PDF: elegir hojas */
  var pd=document.createElement('dialog');pd.id='pdfDialog';document.body.appendChild(pd);
  document.getElementById('pdf').onclick=function(){
    pd.innerHTML='<h3>Exportar PDF</h3><p class="pdf-hint">Elige qué hojas incluir.</p><div class="pdf-tools"><button type="button" class="btn" data-a="all">Todas</button><button type="button" class="btn" data-a="none">Ninguna</button><button type="button" class="btn" data-a="cur">Solo la actual</button></div><div class="pdf-list">'+
      pages.map(function(p,i){return '<label class="pdf-row"><input type="checkbox" value="'+i+'" checked><b>'+String(p.name||'Hoja '+(i+1)).replace(/[<&]/g,'')+'</b><small>'+p.items.length+' elementos</small></label>'}).join('')+
      '</div><div class="pdf-foot"><button type="button" class="btn" data-a="cancel">Cancelar</button><button type="button" class="btn pri" data-a="go">Exportar PDF</button></div>';pd.showModal();sync()};
  function boxes(){return [].slice.call(pd.querySelectorAll('input'))}
  function sync(){pd.querySelector('[data-a=go]').disabled=!boxes().some(function(c){return c.checked})}
  pd.addEventListener('change',sync);
  pd.addEventListener('click',function(e){var a=e.target.dataset&&e.target.dataset.a;if(!a)return;
    if(a==='all'||a==='none')boxes().forEach(function(c){c.checked=a==='all'});
    if(a==='cur')boxes().forEach(function(c,i){c.checked=i===cur});
    if(a==='cancel')pd.close();sync();
    if(a==='go'){window.__pdfPages=boxes().filter(function(c){return c.checked}).map(function(c){return +c.value});pd.close();exportPages('pdf')}});
  /* Historial: limpia lo que supera 48 h al abrir y cada 30 min. */
  function prune(){try{if(typeof historyBlocked!=='undefined'&&historyBlocked)return;var raw=localStorage.getItem(HISTORY_KEY);if(!raw)return;var d=readHistory();localStorage.setItem(HISTORY_KEY,JSON.stringify(d));if(historyDialog.open)renderHistory()}catch(e){}}
  prune();setInterval(prune,18e5);
})();
