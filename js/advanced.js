/* Funciones avanzadas: agrupación, desagrupación y reconocimiento matemático con IA.
   La imagen de los trazos seleccionados se envía al Worker privado del proyecto. */
(function(){
  'use strict';
  const actions=document.getElementById('selectionActions');
  const makeButton=(id,label,title)=>{
    const b=document.createElement('button');b.type='button';b.id=id;b.className='advanced-action';
    b.textContent=label;b.title=title;b.setAttribute('aria-label',title);return b;
  };
  const groupBtn=makeButton('selectionGroup','G','Agrupar selección');
  const ungroupBtn=makeButton('selectionUngroup','U','Desagrupar selección');
  const ocrBtn=makeButton('selectionOcr','Σ','Reconocer escritura matemática con IA');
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
    snap();P().items.forEach(it=>{if(ids.has(it.groupId))delete it.groupId});
    renderAll();notice('Grupo desagrupado.');
  });

  // URL del Worker de Cloudflare del proyecto. El endpoint no requiere exponer claves en GitHub.
  const AI_ENDPOINT='https://pizarra-matematica-api.corre8850.workers.dev/math-ocr';

  function selectedStrokes(){return sel.filter(it=>it.type==='stroke')}
  function makeSelectedImage(strokes){
    const boxes=strokes.map(bbox);
    const pad=24;
    const left=Math.max(0,Math.min(...boxes.map(b=>b.x))-pad);
    const top=Math.max(0,Math.min(...boxes.map(b=>b.y))-pad);
    const right=Math.min(W,Math.max(...boxes.map(b=>b.x+b.w))+pad);
    const bottom=Math.min(H,Math.max(...boxes.map(b=>b.y+b.h))+pad);
    const width=Math.max(1,right-left),height=Math.max(1,bottom-top);
    // Aumenta la resolución de los trazos pequeños sin rasterizar la hoja completa.
    // Se limita el lado mayor para mantener la petición dentro de un tamaño razonable.
    const longest=Math.max(width,height);
    const scale=Math.min(3.5,Math.max(1.5,1800/longest));
    const canvas=document.createElement('canvas');
    canvas.width=Math.ceil(width*scale);canvas.height=Math.ceil(height*scale);
    const c=canvas.getContext('2d',{alpha:false});
    c.fillStyle='#ffffff';c.fillRect(0,0,canvas.width,canvas.height);
    c.scale(scale,scale);c.translate(-left,-top);
    c.lineCap='round';c.lineJoin='round';
    for(const it of strokes){
      if(!Array.isArray(it.pts)||!it.pts.length)continue;
      c.beginPath();c.strokeStyle=it.color||'#17233f';
      // Evita que trazos finos desaparezcan al ampliarlos para el modelo visual.
      c.lineWidth=Math.max(2.2,Number(it.size)||3);
      c.moveTo(it.pts[0][0],it.pts[0][1]);
      for(let i=1;i<it.pts.length;i++)c.lineTo(it.pts[i][0],it.pts[i][1]);
      if(it.pts.length===1){c.lineTo(it.pts[0][0]+0.1,it.pts[0][1]+0.1)}
      c.stroke();
    }
    return {dataUrl:canvas.toDataURL('image/png'),left,top};
  }
  function cleanLatex(value){
    let s=String(value||'').trim();
    s=s.replace(/^```(?:latex|tex)?\s*/i,'').replace(/\s*```$/,'').trim();
    s=s.replace(/^\s*\$\$([\s\S]*)\$\$\s*$/,'$1').trim();
    s=s.replace(/^\s*\\\[([\s\S]*)\\\]\s*$/,'$1').trim();
    s=s.replace(/^\s*\\\(([\s\S]*)\\\)\s*$/,'$1').trim();
    return s;
  }
  ocrBtn.addEventListener('click',async function(){
    const strokes=selectedStrokes();if(!strokes.length)return;
    const oldText=ocrBtn.textContent;ocrBtn.disabled=true;ocrBtn.textContent='…';
    try{
      notice('Preparando los trazos seleccionados para la IA…');
      const {dataUrl,left,top}=makeSelectedImage(strokes);
      notice('La IA está leyendo los símbolos y su posición…');
      const response=await fetch(AI_ENDPOINT,{
        method:'POST',headers:{'Content-Type':'application/json'},
        body:JSON.stringify({image:dataUrl})
      });
      let payload={};try{payload=await response.json()}catch(_e){}
      if(!response.ok){
        if(response.status===429)throw new Error(payload.error||'Se alcanzó el límite gratuito diario de IA. La pizarra seguirá funcionando; inténtalo mañana.');
        throw new Error(payload.error||('El servidor de IA respondió con HTTP '+response.status+'.'));
      }
      const latex=cleanLatex(payload.latex||payload.response||'');
      if(!latex)throw new Error('La IA no devolvió una ecuación. Selecciona la expresión completa y vuelve a intentarlo.');
      if(!window.katex)throw new Error('No está disponible el renderizador matemático.');
      try{window.katex.renderToString(latex,{throwOnError:true,displayMode:true})}
      catch(_e){throw new Error('La IA devolvió una fórmula que requiere corrección. Respuesta: '+latex)}
      pasteFormulaOnBoard(latex);
      const formula=sel.find(it=>it.type==='formula');
      if(formula){formula.x=Math.max(8,Math.min(W-120,left));formula.y=Math.max(8,Math.min(H-80,top));renderAll();saveLocal('Ecuación reconocida con IA',true)}
      notice('¡Ecuación reconocida con IA! Revisa el resultado; el manuscrito original se conserva.');
    }catch(error){
      console.error('Reconocimiento matemático con IA:',error);
      notice(String(error&&error.message||error||'No se pudo reconocer la escritura.'));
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
