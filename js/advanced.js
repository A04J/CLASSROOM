/* Funciones avanzadas: agrupación y reconocimiento matemático local en el navegador.
   Motor CoMER/ONNX del proyecto ink-on (Apache-2.0). No usa Mathpix ni backend propio. */
(function(){
  'use strict';
  const actions=document.getElementById('selectionActions');
  const makeButton=(id,label,title)=>{
    const b=document.createElement('button');b.type='button';b.id=id;b.className='advanced-action';
    b.textContent=label;b.title=title;b.setAttribute('aria-label',title);return b;
  };
  const groupBtn=makeButton('selectionGroup','G','Agrupar selección');
  const ungroupBtn=makeButton('selectionUngroup','U','Desagrupar selección');
  const ocrBtn=makeButton('selectionOcr','Σ','Reconocer escritura matemática en este dispositivo');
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

  // ink-on ejecuta CoMER con ONNX Runtime Web (WASM) dentro del navegador.
  // Los modelos se sirven desde el mismo origen de GitHub Pages para evitar
  // la redirección 302 de GitHub Releases y los bloqueos CORS.
  // Respeta también el subdirectorio del repositorio (p. ej. /CLASSROOM/).
  const MODEL_BASE=new URL('models/comer/',document.baseURI).href;
  const MODEL_ENCODER=MODEL_BASE+'encoder_int8.onnx';
  const MODEL_DECODER=MODEL_BASE+'decoder_int8.onnx';
  const MODEL_VOCAB=MODEL_BASE+'vocab.json';
  let enginePromise=null;

  function selectedStrokes(){
    return sel.filter(it=>it.type==='stroke').map(it=>({
      points:it.pts.map(p=>({x:Number(p[0]),y:Number(p[1])})),
      lineWidth:Number(it.size)||3
    }));
  }
  async function getEngine(){
    if(!enginePromise){
      enginePromise=(async()=>{
        notice('Preparando reconocimiento matemático gratuito…');
        const core=await import('https://esm.sh/ink-on@0.1.0/core?bundle');
        const vocab=await core.loadVocab(MODEL_VOCAB);
        const engine=new core.InferenceEngine({
          encoderUrl:MODEL_ENCODER,
          decoderUrl:MODEL_DECODER,
          beamWidth:2,
          maxDecodeSteps:160,
          executionProvider:'wasm'
        });
        await engine.init();
        return {core,vocab,engine};
      })().catch(error=>{enginePromise=null;throw error});
    }
    return enginePromise;
  }
  function extractLatex(result){
    let value=result&&result.latex?result.latex:'';
    return String(value).trim().replace(/^```(?:latex)?\s*/i,'').replace(/\s*```$/,'');
  }
  ocrBtn.addEventListener('click',async function(){
    if(!sel.some(it=>it.type==='stroke'))return;
    const oldText=ocrBtn.textContent;ocrBtn.disabled=true;ocrBtn.textContent='…';
    try{
      const strokes=selectedStrokes();
      const {core,vocab,engine}=await getEngine();
      if(!core.isStrokeMeaningful(strokes))throw new Error('Los trazos seleccionados son demasiado pequeños. Selecciona una expresión matemática completa.');
      notice('Reconociendo la expresión en este dispositivo…');
      const input=core.preprocessStrokes(strokes);
      const result=await engine.recognize(input,vocab,'expression');
      const latex=extractLatex(result);
      if(!latex)throw new Error('No se pudo reconocer la expresión. Intenta seleccionar solo una ecuación y escribirla con trazos más claros.');
      if(!window.katex)throw new Error('No está disponible el renderizador matemático.');
      try{window.katex.renderToString(latex,{throwOnError:true,displayMode:true})}
      catch(e){throw new Error('El reconocimiento produjo una fórmula que necesita corrección: '+latex)}
      const bounds=sel.filter(it=>it.type==='stroke').map(bbox);
      const left=Math.max(8,Math.min(W-120,Math.min(...bounds.map(b=>b.x))));
      const top=Math.max(8,Math.min(H-80,Math.min(...bounds.map(b=>b.y))));
      pasteFormulaOnBoard(latex);
      const formula=sel.find(it=>it.type==='formula');
      if(formula){formula.x=left;formula.y=top;renderAll();saveLocal('Ecuación reconocida',true)}
      notice('Ecuación reconocida en tu dispositivo. Revisa el resultado; el manuscrito original se conserva.');
    }catch(error){
      console.error('Reconocimiento matemático local:',error);
      const message=String(error&&error.message||error);
      if(/fetch|network|load|wasm|worker|cors/i.test(message))notice('No se pudo descargar o iniciar el modelo gratuito. Comprueba tu conexión y vuelve a intentarlo. Detalle: '+message);
      else notice(message||'No se pudo reconocer la escritura.');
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
