/* Funciones avanzadas: grupos de objetos y reconocimiento matemático mediante un backend seguro. */
(function(){
  'use strict';
  const actions=document.getElementById('selectionActions');
  const endpointKey='pizarra-matematica-ocr-endpoint-v1';
  const makeButton=(id,label,title)=>{
    const b=document.createElement('button');b.type='button';b.id=id;b.className='advanced-action';
    b.textContent=label;b.title=title;b.setAttribute('aria-label',title);return b;
  };
  const groupBtn=makeButton('selectionGroup','G','Agrupar selección');
  const ungroupBtn=makeButton('selectionUngroup','U','Desagrupar selección');
  const ocrBtn=makeButton('selectionOcr','Σ','Reconocer escritura matemática');
  actions.insertBefore(groupBtn,document.getElementById('selectionDuplicate'));
  actions.insertBefore(ungroupBtn,document.getElementById('selectionDuplicate'));
  actions.insertBefore(ocrBtn,document.getElementById('selectionDuplicate'));

  const originalUpdate=updateSelectionActions;
  updateSelectionActions=function(){
    originalUpdate();
    const selected=Array.isArray(sel)?sel:[];
    groupBtn.style.display=selected.length>=2?'grid':'none';
    ungroupBtn.style.display=selected.some(it=>it.groupId)?'grid':'none';
    ocrBtn.style.display=selected.some(it=>it.type==='stroke')?'grid':'none';
    groupBtn.disabled=selected.length<2;
    ungroupBtn.disabled=!selected.some(it=>it.groupId);
    ocrBtn.disabled=!selected.some(it=>it.type==='stroke');
  };

  groupBtn.addEventListener('click',function(){
    if(sel.length<2)return;
    snap();
    const id='grupo-'+Date.now()+'-'+Math.floor(Math.random()*100000);
    sel.forEach(it=>it.groupId=id);
    renderAll();notice('Elementos agrupados. Al seleccionar uno se moverá el grupo completo.');
  });
  ungroupBtn.addEventListener('click',function(){
    const ids=new Set(sel.map(it=>it.groupId).filter(Boolean));
    if(!ids.size)return;
    snap();
    P().items.forEach(it=>{if(ids.has(it.groupId))delete it.groupId});
    renderAll();notice('Grupo desagrupado.');
  });

  function endpoint(){
    try{return localStorage.getItem(endpointKey)||''}catch(e){return ''}
  }
  function settingsDialog(){
    let dlg=document.getElementById('ocrSettingsDialog');
    if(!dlg){
      dlg=document.createElement('dialog');dlg.id='ocrSettingsDialog';dlg.className='ocr-dialog';
      dlg.innerHTML='<form method="dialog" class="ocr-card"><h3>Reconocimiento matemático</h3><p>Introduce la dirección HTTPS de tu backend Cloudflare Worker. La clave de Mathpix debe guardarse como secreto en Cloudflare, nunca aquí.</p><label for="ocrEndpoint">URL del Worker</label><input id="ocrEndpoint" type="url" placeholder="https://mi-api.nombre.workers.dev" autocomplete="url"><div class="ocr-help">El proyecto incluye la plantilla <code>backend/cloudflare-worker.js</code>. Después de desplegarla, pega aquí su URL.</div><div class="ocr-buttons"><button class="btn" value="cancel">Cancelar</button><button class="btn pri" id="ocrSave" value="save">Guardar dirección</button></div></form>';
      document.body.appendChild(dlg);
      dlg.addEventListener('close',function(){
        if(dlg.returnValue==='save'){
          const value=document.getElementById('ocrEndpoint').value.trim().replace(/\/+$/,'');
          if(value&&!/^https:\/\/[^/]+/i.test(value)){notice('La dirección debe comenzar con https://');return}
          try{localStorage.setItem(endpointKey,value)}catch(e){}
          notice(value?'Dirección del reconocimiento guardada.':'Dirección borrada.');
        }
      });
    }
    document.getElementById('ocrEndpoint').value=endpoint();
    dlg.showModal();
  }
  const configBtn=document.createElement('button');
  configBtn.type='button';configBtn.className='btn';configBtn.id='ocrConfigBtn';
  configBtn.textContent='IA matemática';configBtn.title='Configurar reconocimiento de escritura matemática';
  document.querySelector('.header-actions').insertBefore(configBtn,document.getElementById('historyButton'));
  configBtn.addEventListener('click',settingsDialog);

  function cropSelectedInk(){
    const ink=sel.filter(it=>it.type==='stroke');
    if(!ink.length)throw new Error('Selecciona primero uno o varios trazos manuscritos.');
    const bounds=ink.map(bbox);
    const left=Math.max(0,Math.floor(Math.min(...bounds.map(b=>b.x))-24));
    const top=Math.max(0,Math.floor(Math.min(...bounds.map(b=>b.y))-24));
    const right=Math.min(W,Math.ceil(Math.max(...bounds.map(b=>b.x+b.w))+24));
    const bottom=Math.min(H,Math.ceil(Math.max(...bounds.map(b=>b.y+b.h))+24));
    const canvas=document.createElement('canvas');canvas.width=Math.max(1,right-left);canvas.height=Math.max(1,bottom-top);
    const c=canvas.getContext('2d');c.fillStyle='#ffffff';c.fillRect(0,0,canvas.width,canvas.height);
    c.save();c.translate(-left,-top);ink.forEach(it=>drawItem(c,it));c.restore();
    return {dataUrl:canvas.toDataURL('image/jpeg',0.9),x:left,y:top,w:right-left,h:bottom-top};
  }
  function extractLatex(data){
    let value=(data&&(
      data.latex_styled||data.latex||data.text||data.result
    ))||'';
    value=String(value).trim();
    value=value.replace(/^```(?:latex)?\s*/i,'').replace(/\s*```$/,'');
    value=value.replace(/^\\\[(.*)\\\]$/s,'$1').replace(/^\\\((.*)\\\)$/s,'$1');
    return value.trim();
  }
  ocrBtn.addEventListener('click',async function(){
    const url=endpoint();
    if(!url){settingsDialog();notice('Configura primero la URL de tu backend.');return}
    const oldText=ocrBtn.textContent;ocrBtn.disabled=true;ocrBtn.textContent='…';
    try{
      const crop=cropSelectedInk();
      const response=await fetch(url+'/math-ocr',{
        method:'POST',headers:{'Content-Type':'application/json'},
        body:JSON.stringify({image:crop.dataUrl})
      });
      let result={};try{result=await response.json()}catch(e){}
      if(!response.ok)throw new Error(result.error||('Error del servicio ('+response.status+').'));
      const latex=extractLatex(result);
      if(!latex)throw new Error('El servicio no devolvió una ecuación. Intenta seleccionar solo una expresión y vuelve a probar.');
      if(!window.katex)throw new Error('No está disponible el renderizador matemático.');
      pasteFormulaOnBoard(latex);
      const formula=sel.find(it=>it.type==='formula');
      if(formula){formula.x=Math.max(8,Math.min(W-120,crop.x));formula.y=Math.max(8,Math.min(H-70,crop.y));renderAll()}
      notice('Ecuación reconocida. Revísala y edítala si hace falta; el manuscrito original se conserva.');
    }catch(error){
      console.error('Math OCR:',error);
      notice(error.message||'No se pudo reconocer la escritura.');
    }finally{ocrBtn.disabled=false;ocrBtn.textContent=oldText}
  });

  /* La selección por marco también incorpora todos los miembros de los grupos tocados. */
  board.addEventListener('pointerup',function(){
    if(!sel.length)return;
    const ids=new Set(sel.map(it=>it.groupId).filter(Boolean));
    if(!ids.size)return;
    const expanded=P().items.filter(it=>ids.has(it.groupId));
    if(expanded.length!==sel.length){sel=Array.from(new Set([...sel,...expanded]));draw()}
  });
})();
