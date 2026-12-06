/* Extras de interfaz: tema oscuro, atajos de teclado y Ctrl+S. No modifica la lógica de app.js. */
(function(){
  var root=document.documentElement,acts=document.querySelector('.header-actions');if(!acts)return;
  function mk(id,cls,txt,title){var b=document.createElement('button');b.id=id;b.type='button';b.className='btn '+cls;b.textContent=txt;b.title=title;b.setAttribute('aria-label',title);return b}
  function setTheme(t){root.dataset.theme=t;try{localStorage.setItem('pizarra-theme',t)}catch(e){}th.textContent=t==='dark'?'☀':'☾'}
  var th=mk('themeBtn','theme-btn','☾','Cambiar tema claro / oscuro'),hp=mk('helpBtn','help-btn','?','Atajos de teclado (?)');
  acts.insertBefore(hp,acts.firstChild);acts.insertBefore(th,acts.firstChild);
  var saved='light';try{saved=localStorage.getItem('pizarra-theme')||(matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light')}catch(e){}
  setTheme(saved);th.onclick=function(){setTheme(root.dataset.theme==='dark'?'light':'dark')};
  var dlg=document.createElement('dialog');dlg.id='kbdDialog';
  var rows=[].map.call(document.querySelectorAll('#tools [title*="("]'),function(b){var m=b.title.match(/^(.*?)\s*\((.*)\)$/);return m?'<dt>'+m[2]+'</dt><dd>'+m[1]+'</dd>':''}).join('');
  rows+='<dt>Ctrl+S</dt><dd>Guardar versión en el historial</dd><dt>?</dt><dd>Mostrar esta ayuda</dd>';
  dlg.innerHTML='<h3>Atajos de teclado</h3><dl>'+rows+'</dl><button class="btn pri" type="button">Cerrar</button>';
  document.body.appendChild(dlg);dlg.querySelector('button').onclick=function(){dlg.close()};
  hp.onclick=function(){dlg.showModal()};
  addEventListener('keydown',function(e){
    var t=e.target,typing=t&&(/^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName)||t.isContentEditable);
    if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='s'){e.preventDefault();var s=document.getElementById('saveVersion');if(s)s.click();return}
    if(e.key==='?'&&!typing){e.preventDefault();dlg.open?dlg.close():dlg.showModal()}
  });
})();
