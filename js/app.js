
/* ================== Parser: texto plano -> LaTeX ================== */
const FN={sin:'\\sin',cos:'\\cos',tan:'\\tan',cot:'\\cot',sec:'\\sec',csc:'\\csc',arcsin:'\\arcsin',arccos:'\\arccos',arctan:'\\arctan',sinh:'\\sinh',cosh:'\\cosh',tanh:'\\tanh',ln:'\\ln',log:'\\log',exp:'\\exp',max:'\\max',min:'\\min',det:'\\det'};
const GREEK=['alpha','beta','gamma','delta','epsilon','theta','lambda','mu','nu','xi','pi','rho','sigma','tau','phi','chi','psi','omega','Gamma','Delta','Theta','Lambda','Sigma','Phi','Psi','Omega'];
function tokenize(s){
  s=s.replace(/·|×/g,'*').replace(/÷/g,'/').replace(/−/g,'-').replace(/\*\*/g,'^').replace(/≤/g,'<=').replace(/≥/g,'>=');
  const t=[];let i=0;
  while(i<s.length){const c=s[i];
    if(/\s/.test(c)){i++;continue}
    if(/[0-9.]/.test(c)){let j=i;while(j<s.length&&/[0-9.]/.test(s[j]))j++;t.push({k:'num',v:s.slice(i,j)});i=j;continue}
    if(/[A-Za-z_]/.test(c)){let j=i;while(j<s.length&&/[A-Za-z0-9_]/.test(s[j]))j++;let p=0;while(s[j]==="'"){p++;j++}t.push({k:'id',v:s.slice(i,j-p),p});i=j;continue}
    const two=s.substr(i,2);
    if(['<=','>=','!=','->','=>'].includes(two)){t.push({k:'rel',v:two});i+=2;continue}
    if('=<>'.includes(c)){t.push({k:'rel',v:c});i++;continue}
    if("'"===c){ // prima suelta tras paréntesis
      let p=0;while(s[i]==="'"){p++;i++}t.push({k:'prime',p});continue}
    t.push({k:'op',v:c});i++}
  return t}
function parse(src){
  const T=tokenize(src);let i=0;
  const pk=()=>T[i],nx=()=>T[i++];
  const isOp=(v)=>pk()&&pk().k==='op'&&pk().v===v;
  function rel(){const parts=[expr()];while(pk()&&(pk().k==='rel'||(pk().k==='op'&&pk().v===','))){const o=nx();parts.push({rel:o.v});parts.push(expr())}return parts.length===1?parts[0]:{t:'chain',parts}}
  function expr(){let terms=[];let sign='+';if(isOp('-')){nx();sign='-'}else if(isOp('+'))nx();
    terms.push({s:sign,n:term()});
    while(isOp('+')||isOp('-')||isOp('±')){const o=nx().v;terms.push({s:o,n:term()})}
    return terms.length===1&&terms[0].s==='+'?terms[0].n:{t:'sum',terms}}
  function startsFactor(){const p=pk();if(!p)return false;return p.k==='num'||p.k==='id'||(p.k==='op'&&(p.v==='('||p.v==='['||p.v==='|'&&false))}
  function term(){let n=unary();
    for(;;){if(isOp('*')){nx();n={t:'mul',a:n,b:unary(),exp:true}}
      else if(isOp('/')){nx();n={t:'div',a:n,b:unary()}}
      else if(startsFactor()){n={t:'mul',a:n,b:power(),exp:false}}
      else break}
    return n}
  function unary(){if(isOp('-')){nx();return {t:'neg',a:unary()}}return power()}
  function power(){let b=postfix();if(isOp('^')){nx();let e=unary();return {t:'pow',a:b,b:e}}return b}
  function postfix(){let n=atom();for(;;){if(pk()&&pk().k==='prime'){n={t:'prime',a:n,p:nx().p}}else if(isOp('!')){nx();n={t:'fact',a:n}}else break}return n}
  function args(){const a=[];if(isOp(')')){nx();return a}a.push(rel());while(isOp(',')){nx();a.push(rel())}if(isOp(')'))nx();return a}
  function atom(){const p=nx();if(!p)return {t:'raw',v:''};
    if(p.k==='num')return {t:'num',v:p.v};
    if(p.k==='op'&&(p.v==='('||p.v==='[')){const close=p.v==='('?')':']';const e=rel();if(isOp(close))nx();return {t:'par',a:e,br:p.v}}
    if(p.k==='op'&&p.v==='|'){const e=expr();if(isOp('|'))nx();return {t:'abs',a:e}}
    if(p.k==='id'){const v=p.v;
      if(isOp('(')&&p.p===0){nx();
        const a=args();
        if(v==='sqrt')return {t:'sqrt',a:a[0]};
        if(v==='root'||v==='nroot')return {t:'sqrt',a:a[0],n:a[1]};
        if(v==='abs')return {t:'abs',a:a[0]};
        if(v==='int'||v==='integral')return {t:'int',a};
        if(v==='sum'||v==='prod')return {t:'big',op:v,a};
        if(v==='lim')return {t:'lim',a};
        if(v==='diff'||v==='d')return {t:'deriv',a};
        return {t:'call',f:v,a}}
      return {t:'id',v,p:p.p}}
    return {t:'raw',v:p.v}}
  const r=rel();
  while(i<T.length){const rest=nx();} // ignorar restos
  return r}
function strip(n){return n&&n.t==='par'&&n.br==='('?n.a:n}
function idL(v){
  if(v==='inf'||v==='infty'||v==='oo')return '\\infty';
  if(GREEK.includes(v))return '\\'+v;
  if(FN[v])return FN[v];
  let m=v.match(/^([A-Za-z]+)_?([0-9]+)$/);if(m)return idL(m[1])+'_{'+m[2]+'}';
  m=v.match(/^([A-Za-z]+)_([A-Za-z0-9]+)$/);if(m)return idL(m[1])+'_{'+idL(m[2])+'}';
  if(v.length>1&&!/^d[a-z]$/.test(v))return '\\mathrm{'+v+'}';
  return v}
const primes=p=>"'".repeat(p);
function L(n){if(!n)return '';switch(n.t){
  case 'num':return n.v;
  case 'id':return idL(n.v)+primes(n.p);
  case 'raw':return n.v==='±'?'\\pm ':n.v;
  case 'chain':return n.parts.map(x=>x.rel?({'<=':'\\le','>=':'\\ge','!=':'\\ne','->':'\\to','=>':'\\Rightarrow',',':',\\;'}[x.rel]||x.rel):L(x)).join(' ');
  case 'sum':return n.terms.map((x,k)=>(k===0?(x.s==='-'?'-':''):(x.s==='±'?' \\pm ':' '+x.s+' '))+L(x.n)).join('');
  case 'neg':return '-'+L(n.a);
  case 'div':return '\\frac{'+L(strip(n.a))+'}{'+L(strip(n.b))+'}';
  case 'mul':{const a=L(n.a),b=L(n.b);
    const needDot=/[0-9]$/.test(a)&&/^[0-9.]/.test(b)||(n.b.t==='num');
    return a+(needDot?' \\cdot ':(/[A-Za-z}]$/.test(a)&&/^[A-Za-z]/.test(b)?' ':''))+b}
  case 'pow':{let base=L(n.a);if(['sum','mul','div','neg','chain'].includes(n.a.t))base='\\left('+base+'\\right)';
    if(n.a.t==='call'&&FN[n.a.f]){return FN[n.a.f]+'^{'+L(strip(n.b))+'}\\left('+n.a.a.map(L).join(', ')+'\\right)'}
    return '{'+base+'}^{'+L(strip(n.b))+'}'}
  case 'prime':return L(n.a)+primes(n.p);
  case 'fact':return L(n.a)+'!';
  case 'par':return n.br==='('?'\\left('+L(n.a)+'\\right)':'\\left['+L(n.a)+'\\right]';
  case 'abs':return '\\left|'+L(strip(n.a))+'\\right|';
  case 'sqrt':return n.n?'\\sqrt['+L(n.n)+']{'+L(strip(n.a))+'}':'\\sqrt{'+L(strip(n.a))+'}';
  case 'int':{const [f,v,a,b]=n.a;const lim=a!==undefined?'_{'+L(a)+'}^{'+L(b)+'}':'';return '\\int'+lim+' '+L(f)+'\\,d'+(v?L(v):'x')}
  case 'big':{const [f,v,a,b]=n.a;const s=n.op==='sum'?'\\sum':'\\prod';return s+(v?'_{'+L(v)+'='+L(a)+'}^{'+L(b)+'}':'')+' '+L(f)}
  case 'lim':{const [f,v,a]=n.a;return '\\lim_{'+L(v)+' \\to '+L(a)+'} '+L(f)}
  case 'deriv':{const [f,v,k]=n.a;const o=k?'^{'+L(k)+'}':'';return '\\frac{d'+o+'}{d'+L(v||{t:'id',v:'x',p:0})+o+'}'+(f.t==='id'?L(f):'\\left('+L(f)+'\\right)')}
  case 'call':{const f=FN[n.f]?FN[n.f]:idL(n.f);return f+'\\left('+n.a.map(L).join(', ')+'\\right)'}
 }return ''}
const SUP={'⁰':'0','¹':'1','²':'2','³':'3','⁴':'4','⁵':'5','⁶':'6','⁷':'7','⁸':'8','⁹':'9','⁻':'-','ⁿ':'n'},SUB={'₀':'0','₁':'1','₂':'2','₃':'3','₄':'4','₅':'5','₆':'6','₇':'7','₈':'8','₉':'9'};
function norm(s){
  s=String(s||'');
  s=s.replace(/[\u200b\u00a0]/g,' ').replace(/[–—]/g,'-').replace(/⁄/g,'/').replace(/[’′]/g,"'").replace(/″/g,"''");
  s=s.replace(/([A-Za-z]+)([⁰¹²³⁴⁵⁶⁷⁸⁹⁻ⁿ]+)/g,(m,letters,sup)=>{const power='^('+[...sup].map(c=>SUP[c]).join('')+')';return letters.length>1&&!FN[letters.toLowerCase()]?letters.slice(0,-1)+'*'+letters.slice(-1)+power:letters+power});
  s=s.replace(/([⁰¹²³⁴⁵⁶⁷⁸⁹⁻ⁿ]+)/g,m=>'^('+[...m].map(c=>SUP[c]).join('')+')');
  s=s.replace(/([₀-₉]+)/g,m=>[...m].map(c=>SUB[c]).join(''));
  s=s.normalize('NFKC').replace(/⁄/g,'/');
  s=s.replace(/√\s*\(/g,'sqrt(').replace(/∛\s*\(/g,'root(3,').replace(/√\s*([A-Za-z0-9]+)/g,'sqrt($1)')
     .replace(/π/g,' pi ').replace(/∞/g,' inf ').replace(/θ/g,' theta ').replace(/α/g,' alpha ').replace(/β/g,' beta ').replace(/λ/g,' lambda ').replace(/Δ/g,' Delta ')
     .replace(/≠/g,'!=').replace(/→/g,'->').replace(/⇒/g,'=>').replace(/\bpm\b|\+-/g,'±');
  s=s.replace(/(?<![A-Za-z])([0-9]*)([a-df-z]?)e([0-9]+[a-z]?)(?![A-Za-z0-9])/g,(m,n,c,x)=>(n?n+'*':'')+(c?c+'*':'')+'e^('+x+')');
  s=s.replace(/\)([0-9])(?=\s*(?:[(\[=+\-*\/]|$))/g,')^$1');
  s=s.replace(/^\s*\$+|\$+\s*$/g,'');
  return s.trim()}
function polish(l){return l.replace(/\\left\(([A-Za-z0-9_{}\\ ,']{1,14})\\right\)/g,(m,x)=>/\\frac|\\sum|\\int/.test(x)?m:'('+x+')')}
function toLatex(s){s=norm(s||'');if(!s)return '';if(/\\[a-zA-Z]/.test(s))return s;try{return polish(L(parse(s)))}catch(e){return s}}

/* Portapapeles de IA: recupera LaTeX o MathML antes de usar texto plano. */
const MATH_SYMBOLS={'α':'\\alpha','β':'\\beta','γ':'\\gamma','δ':'\\delta','ε':'\\epsilon','θ':'\\theta','λ':'\\lambda','μ':'\\mu','ν':'\\nu','ξ':'\\xi','π':'\\pi','ρ':'\\rho','σ':'\\sigma','τ':'\\tau','φ':'\\phi','χ':'\\chi','ψ':'\\psi','ω':'\\omega','Γ':'\\Gamma','Δ':'\\Delta','Θ':'\\Theta','Λ':'\\Lambda','Σ':'\\Sigma','Φ':'\\Phi','Ψ':'\\Psi','Ω':'\\Omega','∞':'\\infty','∂':'\\partial','∇':'\\nabla','−':'-','±':'\\pm','∓':'\\mp','×':'\\times','÷':'\\div','·':'\\cdot','≤':'\\le','≥':'\\ge','≠':'\\ne','≈':'\\approx','≡':'\\equiv','→':'\\to','←':'\\leftarrow','↔':'\\leftrightarrow','⇒':'\\Rightarrow','⇔':'\\Leftrightarrow','∑':'\\sum','∏':'\\prod','∫':'\\int','∬':'\\iint','∭':'\\iiint','√':'\\sqrt{}','∈':'\\in','∉':'\\notin','⊂':'\\subset','⊆':'\\subseteq','∪':'\\cup','∩':'\\cap','∀':'\\forall','∃':'\\exists','∅':'\\varnothing','°':'^\\circ','…':'\\ldots','⋯':'\\cdots','′':"'",'″':"''"};
function escapeLatexText(value){return String(value||'').replace(/\\/g,'\\textbackslash ').replace(/([#$%&_{}])/g,'\\$1')}
function mathIdentifier(value){const s=String(value||'').normalize('NFKC').trim();if(MATH_SYMBOLS[s])return MATH_SYMBOLS[s];if(FN[s.toLowerCase()])return FN[s.toLowerCase()];if(/^[A-Za-z0-9]$/.test(s))return s;return '\\mathrm{'+escapeLatexText(s)+'}'}
function mathChildren(node){return [...node.children].filter(child=>!['annotation','annotation-xml'].includes(child.localName.toLowerCase()))}
function mathMLNode(node){
 if(!node)return '';const tag=node.localName.toLowerCase(),children=mathChildren(node),parts=children.map(mathMLNode),text=(node.textContent||'').normalize('NFKC').trim();
 if(['math','mrow','mstyle','merror','mpadded','maction'].includes(tag))return parts.join('');
 if(tag==='semantics')return parts[0]||'';
 if(tag==='mi')return mathIdentifier(text);
 if(tag==='mn')return text;
 if(tag==='mo'){if(/[\u2061\u2062]/.test(text))return '';if(text==='\u2063')return ',';if(text==='\u2064')return '+';return MATH_SYMBOLS[text]||({'¬':'\\neg','∧':'\\wedge','∨':'\\vee','⊕':'\\oplus','⊗':'\\otimes','∝':'\\propto','∼':'\\sim','≅':'\\cong','≪':'\\ll','≫':'\\gg','|':'|','∥':'\\parallel'}[text]||text)}
 if(tag==='mtext')return '\\text{'+escapeLatexText(text)+'}';
 if(tag==='mspace')return /^(1|2)em$/.test(node.getAttribute('width')||'')?'\\quad':'\\;';
 if(tag==='mfrac')return '\\frac{'+(parts[0]||'')+'}{'+(parts[1]||'')+'}';
 if(tag==='msqrt')return '\\sqrt{'+parts.join('')+'}';
 if(tag==='mroot')return '\\sqrt['+(parts[1]||'')+']{'+(parts[0]||'')+'}';
 if(tag==='msup')return '{'+(parts[0]||'')+'}^{'+(parts[1]||'')+'}';
 if(tag==='msub')return '{'+(parts[0]||'')+'}_{'+(parts[1]||'')+'}';
 if(tag==='msubsup')return '{'+(parts[0]||'')+'}_{'+(parts[1]||'')+'}^{'+(parts[2]||'')+'}';
 if(tag==='munderover')return '{'+(parts[0]||'')+'}_{'+(parts[1]||'')+'}^{'+(parts[2]||'')+'}';
 if(tag==='munder')return '\\underset{'+(parts[1]||'')+'}'+'{'+(parts[0]||'')+'}';
 if(tag==='mover'){const accent={'¯':'\\bar','ˉ':'\\bar','^':'\\hat','ˆ':'\\hat','→':'\\vec','⃗':'\\vec','˙':'\\dot','¨':'\\ddot','˜':'\\tilde'}[children[1]?.textContent?.trim()];return accent?accent+'{'+(parts[0]||'')+'}':'\\overset{'+(parts[1]||'')+'}'+'{'+(parts[0]||'')+'}'}
 if(tag==='mfenced'){const fence=v=>({'(':'(',')':')','[':'[',']':']','{':'\\{','}':'\\}','|':'|','':'.'}[v]??v);const open=fence(node.getAttribute('open')??'('),close=fence(node.getAttribute('close')??')'),separator=node.getAttribute('separators')||',';return '\\left'+open+parts.join(separator[0]===','? ',\\;':separator[0]||',')+'\\right'+close}
 if(tag==='mtable')return '\\begin{aligned}'+children.map(mathMLNode).join(' \\\\ ')+'\\end{aligned}';
 if(tag==='mtr')return parts.join(' & ');
 if(tag==='mtd')return parts.join('');
 if(tag==='menclose')return (node.getAttribute('notation')||'').includes('box')?'\\boxed{'+parts.join('')+'}':'\\cancel{'+parts.join('')+'}';
 if(tag==='mphantom')return '\\phantom{'+parts.join('')+'}';
 return parts.join('')||escapeLatexText(text);
}
function mathMLToLatex(math){return cleanLatexSource(mathMLNode(math))}
function cleanLatexSource(value){
 let s=String(value??'').replace(/[\u200b\u00a0]/g,' ').trim();
 s=s.replace(/^```(?:latex|tex|math)?\s*/i,'').replace(/\s*```$/,'').trim();
 const wrappers=[[/^\$\$([\s\S]+)\$\$$/,'$1'],[/^\$([\s\S]+)\$$/,'$1'],[/^\\\(([\s\S]+)\\\)$/,'$1'],[/^\\\[([\s\S]+)\\\]$/,'$1']];
 for(const [pattern,replacement] of wrappers){if(pattern.test(s)){s=s.replace(pattern,replacement).trim();break}}
 if(/^\[[\s\S]*\\[A-Za-z]+[\s\S]*\]$/.test(s))s=s.slice(1,-1).trim();
 return s.replace(/\\displaystyle/g,'').trim();
}
function formulaFromHtml(html){
 if(!html)return '';const doc=new DOMParser().parseFromString(html,'text/html');
 const annotations=[...doc.querySelectorAll('annotation[encoding*="tex" i],annotation[encoding*="latex" i],[data-latex],[data-formula],[data-math]')];
 for(const node of annotations){const value=node.getAttribute('data-latex')||node.getAttribute('data-formula')||node.getAttribute('data-math')||node.textContent;const latex=cleanLatexSource(value);if(latex)return latex}
 const maths=[...doc.querySelectorAll('math')].filter(node=>!node.parentElement?.closest('math'));
 if(maths.length){const converted=maths.map(mathMLToLatex).filter(Boolean);if(converted.length)return converted.join('\\qquad')}
 const scripts=[...doc.querySelectorAll('script[type*="math/tex"]')];if(scripts.length)return cleanLatexSource(scripts.map(node=>node.textContent).join(' \\qquad '));
 return '';
}
function looksLikeFormula(value){const s=cleanLatexSource(value);if(!s||s.length>12000)return false;if(/\\[A-Za-z]+/.test(s))return true;return /[=<>_^±√∑∏∫∞πθαβλΔ²³⁻₀₁₂₃₄₅₆₇₈₉≤≥≠≈]/.test(s)}
function formulaFromPlainText(value){
 const text=String(value||'').trim();if(!text)return '';
 const delimited=[/\$\$([\s\S]+?)\$\$/,/\\\[([\s\S]+?)\\\]/,/\\\(([\s\S]+?)\\\)/,/\$([^$\n]+)\$/];
 for(const pattern of delimited){const match=text.match(pattern);if(match&&match[1].trim())return cleanLatexSource(match[1])}
 const clean=cleanLatexSource(text);return looksLikeFormula(clean)?toLatex(clean):'';
}
function formulaFromClipboard(data){
 if(!data)return '';
 for(const type of ['application/x-latex','text/latex','application/x-tex']){const value=data.getData(type);if(value)return cleanLatexSource(value)}
 for(const type of ['application/mathml+xml','application/xml','text/xml']){const value=data.getData(type);if(value){const doc=new DOMParser().parseFromString(value,'text/xml'),math=doc.querySelector('math');if(math)return mathMLToLatex(math)}}
 const fromHtml=formulaFromHtml(data.getData('text/html'));if(fromHtml)return fromHtml;
 return formulaFromPlainText(data.getData('text/plain'));
}

/* TEXT_MODEL_START */
function normalizePlainText(value){return String(value??'').replace(/\r\n?/g,'\n').replace(/\u0000/g,'')}
/* TEXT_MODEL_END */

/* ================== Estado ================== */
const cv=document.getElementById('cv'),ctx=cv.getContext('2d'),layer=document.getElementById('layer'),board=document.getElementById('board'),sheet=document.getElementById('sheet'),viewport=document.getElementById('viewport'),selectionActions=document.getElementById('selectionActions');
let pages=[{bg:'grid',items:[]}],cur=0,tool='pen',color='#1d2b4f',size=3,fontFamily='Arial, sans-serif',textColor='#1d2b4f',textBold=false;
const SHEET_MIN_WIDTH=1400,SHEET_MIN_HEIGHT=990,ZOOM_MIN=.3,ZOOM_MAX=2,ZOOM_STEP=.1;
let undoS=[],redoS=[],sel=[],uid=1;
const COLORS=['#1d2b4f','#d6303c','#2f6fde','#1f9d55','#e08a00','#8a3ffc','#ffffff'];
const P=()=>pages[cur];
function snap(){undoS.push(JSON.stringify({pages,cur}));if(undoS.length>100)undoS.shift();redoS=[]}
function restore(s){const o=JSON.parse(s);pages=o.pages;cur=Math.min(o.cur,pages.length-1);sel=[];renderAll()}
function undo(){if(!undoS.length)return;redoS.push(JSON.stringify({pages,cur}));restore(undoS.pop())}
function redo(){if(!redoS.length)return;undoS.push(JSON.stringify({pages,cur}));restore(redoS.pop())}

/* ================== Render ================== */
let W,H,dpr,zoom=1;
function updateZoomControl(){document.getElementById('zoomValue').textContent=Math.round(zoom*100)+'%';document.getElementById('zoomOut').disabled=zoom<=ZOOM_MIN;document.getElementById('zoomIn').disabled=zoom>=ZOOM_MAX}
function resize(){dpr=window.devicePixelRatio||1;W=window.sheetW||SHEET_MIN_WIDTH;H=SHEET_MIN_HEIGHT;sheet.style.width=W+'px';sheet.style.height=H+'px';sheet.style.transform='scale('+zoom+')';viewport.style.width=(W*zoom)+'px';viewport.style.height=(H*zoom)+'px';const q=Math.min(4,dpr*Math.max(1,zoom));cv.width=Math.round(W*q);cv.height=Math.round(H*q);ctx.setTransform(q,0,0,q,0,0);updateZoomControl();draw()}
function setZoom(value){const next=Math.round(Math.max(ZOOM_MIN,Math.min(ZOOM_MAX,value))*100)/100;if(next===zoom)return;const cx=(board.scrollLeft+board.clientWidth/2)/zoom,cy=(board.scrollTop+board.clientHeight/2)/zoom;zoom=next;resize();board.scrollLeft=cx*zoom-board.clientWidth/2;board.scrollTop=cy*zoom-board.clientHeight/2}
function drawBg(c,bg,w,h){
  const dark=bg==='black'||bg==='darkgrid';
  c.fillStyle=dark?(bg==='black'?'#1f2a24':'#1c2230'):'#ffffff';c.fillRect(0,0,w,h);
  if(bg==='grid'||bg==='darkgrid'){const s=24;
    for(let x=0;x<w;x+=s){c.strokeStyle=(x/s)%5===0?(dark?'rgba(255,255,255,.12)':'rgba(70,130,200,.28)'):(dark?'rgba(255,255,255,.05)':'rgba(70,130,200,.12)');c.lineWidth=1;c.beginPath();c.moveTo(x+.5,0);c.lineTo(x+.5,h);c.stroke()}
    for(let y=0;y<h;y+=s){c.strokeStyle=(y/s)%5===0?(dark?'rgba(255,255,255,.12)':'rgba(70,130,200,.28)'):(dark?'rgba(255,255,255,.05)':'rgba(70,130,200,.12)');c.beginPath();c.moveTo(0,y+.5);c.lineTo(w,y+.5);c.stroke()}}
  if(bg==='lined'){c.strokeStyle='rgba(70,130,200,.3)';c.lineWidth=1;for(let y=60;y<h;y+=32){c.beginPath();c.moveTo(0,y+.5);c.lineTo(w,y+.5);c.stroke()}c.strokeStyle='rgba(220,60,60,.4)';c.beginPath();c.moveTo(70.5,0);c.lineTo(70.5,h);c.stroke()}
}
function drawItem(c,it){
  c.save();c.lineCap='round';c.lineJoin='round';c.strokeStyle=it.color;c.fillStyle=it.color;c.lineWidth=it.size;
  if(it.type==='stroke'){if(it.hl){c.globalAlpha=.35;c.lineCap='butt'}
    const p=it.pts;c.beginPath();c.moveTo(p[0][0],p[0][1]);
    if(p.length===1)c.lineTo(p[0][0]+.1,p[0][1]);
    for(let k=1;k<p.length-1;k++){const mx=(p[k][0]+p[k+1][0])/2,my=(p[k][1]+p[k+1][1])/2;c.quadraticCurveTo(p[k][0],p[k][1],mx,my)}
    if(p.length>1)c.lineTo(p[p.length-1][0],p[p.length-1][1]);c.stroke()}
  else if(it.type==='shape'){const {x1,y1,x2,y2}=it;c.beginPath();
    if(it.kind==='line'||it.kind==='arrow'){c.moveTo(x1,y1);c.lineTo(x2,y2);c.stroke();
      if(it.kind==='arrow'){const a=Math.atan2(y2-y1,x2-x1),L=10+it.size*3;c.beginPath();c.moveTo(x2,y2);c.lineTo(x2-L*Math.cos(a-.4),y2-L*Math.sin(a-.4));c.moveTo(x2,y2);c.lineTo(x2-L*Math.cos(a+.4),y2-L*Math.sin(a+.4));c.stroke()}}
    else if(SHAPE_PATHS[it.kind]){SHAPE_PATHS[it.kind](c,Math.min(x1,x2),Math.min(y1,y2),Math.abs(x2-x1),Math.abs(y2-y1),it)}
    else if(it.kind==='rect'){c.strokeRect(Math.min(x1,x2),Math.min(y1,y2),Math.abs(x2-x1),Math.abs(y2-y1))}
    else if(it.kind==='circle'){c.ellipse((x1+x2)/2,(y1+y2)/2,Math.abs(x2-x1)/2,Math.abs(y2-y1)/2,0,0,Math.PI*2);c.stroke()}
    else if(it.kind==='axes'){const l=Math.min(x1,x2),r=Math.max(x1,x2),t=Math.min(y1,y2),b=Math.max(y1,y2),cx=(l+r)/2,cy=(t+b)/2;
      const ar=(xa,ya,xb,yb)=>{c.beginPath();c.moveTo(xa,ya);c.lineTo(xb,yb);c.stroke();const a=Math.atan2(yb-ya,xb-xa);c.beginPath();c.moveTo(xb,yb);c.lineTo(xb-10*Math.cos(a-.45),yb-10*Math.sin(a-.45));c.moveTo(xb,yb);c.lineTo(xb-10*Math.cos(a+.45),yb-10*Math.sin(a+.45));c.stroke()};
      ar(l,cy,r,cy);ar(cx,b,cx,t);
      const st=24;c.lineWidth=Math.max(1,it.size/2);
      for(let x=cx+st;x<r-12;x+=st){c.beginPath();c.moveTo(x,cy-4);c.lineTo(x,cy+4);c.stroke()}
      for(let x=cx-st;x>l+4;x-=st){c.beginPath();c.moveTo(x,cy-4);c.lineTo(x,cy+4);c.stroke()}
      for(let y=cy-st;y>t+12;y-=st){c.beginPath();c.moveTo(cx-4,y);c.lineTo(cx+4,y);c.stroke()}
      for(let y=cy+st;y<b-4;y+=st){c.beginPath();c.moveTo(cx-4,y);c.lineTo(cx+4,y);c.stroke()}
      c.font='italic 16px serif';c.fillText('x',r-12,cy+20);c.fillText('y',cx+8,t+14)}}
  c.restore()}
function bbox(it){
  if(it.type==='stroke'){let a=1e9,b=1e9,c=-1e9,d=-1e9;for(const [x,y] of it.pts){a=Math.min(a,x);b=Math.min(b,y);c=Math.max(c,x);d=Math.max(d,y)}const m=it.size/2+2;return {x:a-m,y:b-m,w:c-a+2*m,h:d-b+2*m}}
  if(it.type==='shape'){const m=it.size/2+2;return {x:Math.min(it.x1,it.x2)-m,y:Math.min(it.y1,it.y2)-m,w:Math.abs(it.x2-it.x1)+2*m,h:Math.abs(it.y2-it.y1)+2*m}}
  const el=document.getElementById('el'+it.id);if(!el)return {x:it.x,y:it.y,w:10,h:10};
  return {x:it.x,y:it.y,w:el.offsetWidth*it.scale,h:el.offsetHeight*it.scale}}
function draw(){
  ctx.clearRect(0,0,W,H);drawBg(ctx,P().bg,W,H);
  for(const it of P().items)if(it.type==='stroke'||it.type==='shape')drawItem(ctx,it);
  if(tmp)drawItem(ctx,tmp);
  if(areaBox){ctx.save();ctx.setLineDash([6,4]);ctx.strokeStyle='#d6303c';ctx.strokeRect(areaBox.x,areaBox.y,areaBox.w,areaBox.h);ctx.restore()}
  if(marq){ctx.save();ctx.setLineDash([5,4]);ctx.strokeStyle='#2f6fde';ctx.fillStyle='rgba(47,111,222,.07)';ctx.fillRect(marq.x,marq.y,marq.w,marq.h);ctx.strokeRect(marq.x,marq.y,marq.w,marq.h);ctx.restore()}
  if(sel.length){const b=selBox();ctx.save();ctx.setLineDash([5,4]);ctx.strokeStyle='#2f6fde';ctx.lineWidth=1.2;ctx.strokeRect(b.x,b.y,b.w,b.h);ctx.setLineDash([]);ctx.fillStyle='#fff';ctx.fillRect(b.x+b.w-6,b.y+b.h-6,12,12);ctx.strokeRect(b.x+b.w-6,b.y+b.h-6,12,12);ctx.restore()}
  updateSelectionActions();
}
function renderLayer(){
  layer.innerHTML='';
  for(const it of P().items){
    if(!['formula','text','image'].includes(it.type))continue;
    const d=document.createElement('div');d.id='el'+it.id;d.className=it.type==='formula'?'fx':it.type==='image'?'img':'txt';
    d.style.left=it.x+'px';d.style.top=it.y+'px';d.style.transform='scale('+it.scale+')';d.style.color=it.color||'#1d2b4f';
    if(it.type==='formula'){d.style.fontSize=(it.fs||34)+'px';try{katex.render('\\displaystyle '+it.latex,d,{throwOnError:false,displayMode:true,strict:false})}catch(e){d.textContent=it.src}}
    else if(it.type==='image'){d.style.width=it.w+'px';d.style.height=it.h+'px';const img=document.createElement('img');img.src=it.src;img.alt='Imagen de ecuación matemática';img.draggable=false;d.appendChild(img)}
    else{d.style.fontSize=it.fs+'px';d.style.fontFamily=it.font||'Arial, sans-serif';d.style.fontWeight=it.bold?'700':'400';if(it.width){d.style.width=it.width+'px';d.style.whiteSpace='pre-wrap';d.style.overflowWrap='anywhere'}d.textContent=it.text}
    layer.appendChild(d)}}
function renderAll(){renderLayer();draw();updPg()}
function selBox(){let a=1e9,b=1e9,c=-1e9,d=-1e9;for(const it of sel){const r=bbox(it);a=Math.min(a,r.x);b=Math.min(b,r.y);c=Math.max(c,r.x+r.w);d=Math.max(d,r.y+r.h)}return {x:a,y:b,w:c-a,h:d-b}}
function updateSelectionActions(){const show=sel.length>0&&tool==='select',image=sel.length===1&&sel[0].type==='image'?sel[0]:null;selectionActions.style.display=show?'flex':'none';selectionActions.setAttribute('aria-hidden',String(!show));document.getElementById('selectionProcess').style.display=show&&image?'grid':'none';document.getElementById('selectionRestore').style.display=show&&image&&image.originalSrc?'grid':'none';document.getElementById('selectionRestore').disabled=!image||!image.originalSrc||image.src===image.originalSrc;if(!show)return;const b=selBox();selectionActions.style.left=Math.max(4,b.x*zoom-46)+'px';selectionActions.style.top=Math.max(4,b.y*zoom)+'px'}

/* ================== Geometría ================== */
function distSeg(px,py,x1,y1,x2,y2){const dx=x2-x1,dy=y2-y1,l=dx*dx+dy*dy;let t=l?((px-x1)*dx+(py-y1)*dy)/l:0;t=Math.max(0,Math.min(1,t));return Math.hypot(px-x1-t*dx,py-y1-t*dy)}
function hit(it,x,y,tol=6){
  if(it.type==='stroke'){const p=it.pts;if(p.length===1)return Math.hypot(p[0][0]-x,p[0][1]-y)<tol+it.size;for(let k=1;k<p.length;k++)if(distSeg(x,y,p[k-1][0],p[k-1][1],p[k][0],p[k][1])<tol+it.size/2)return true;return false}
  const b=bbox(it);return x>=b.x-tol&&x<=b.x+b.w+tol&&y>=b.y-tol&&y<=b.y+b.h+tol}
function inter(a,b){return a.x<b.x+b.w&&a.x+a.w>b.x&&a.y<b.y+b.h&&a.y+a.h>b.y}
function move(it,dx,dy){if(it.type==='stroke')it.pts=it.pts.map(([x,y])=>[x+dx,y+dy]);else if(it.type==='shape'){it.x1+=dx;it.x2+=dx;it.y1+=dy;it.y2+=dy}else{it.x+=dx;it.y+=dy}}
function scaleIt(it,ox,oy,k){const f=(x,y)=>[ox+(x-ox)*k,oy+(y-oy)*k];
  if(it.type==='stroke'){it.pts=it.pts.map(([x,y])=>f(x,y));it.size=Math.max(.5,it.size*k)}
  else if(it.type==='shape'){[it.x1,it.y1]=f(it.x1,it.y1);[it.x2,it.y2]=f(it.x2,it.y2)}
  else{[it.x,it.y]=f(it.x,it.y);it.scale*=k}}

/* ================== Puntero ================== */
let tmp=null,drawing=false,areaBox=null,marq=null,drag=null,start=null;
function pos(e){const r=board.getBoundingClientRect();return [(e.clientX-r.left+board.scrollLeft)/zoom,(e.clientY-r.top+board.scrollTop)/zoom]}
board.addEventListener('pointerdown',e=>{
  if(e.target.id==='ti'||e.target.closest('#selectionActions'))return;
  if(tiOpen){commitText();return}
  board.setPointerCapture(e.pointerId);const [x,y]=pos(e);start=[x,y];drawing=true;
  const pr=e.pressure&&e.pointerType==='pen'?e.pressure*2:1;
  if(tool==='pen'||tool==='hl'){tmp={type:'stroke',id:uid++,pts:[[x,y]],color:tool==='hl'?hlColor:color,size:tool==='hl'?size*4+6:size*pr,hl:tool==='hl'}}
  else if(SHAPE_KINDS.includes(tool)){tmp={type:'shape',kind:tool,id:uid++,x1:x,y1:y,x2:x,y2:y,color,size,fill:window.shapeFill||0}}
  else if(tool==='eraser'){snap();eraseAt(x,y)}
  else if(tool==='area'){areaBox={x,y,w:0,h:0}}
  else if(tool==='text'){drawing=false;openText(x,y)}
  else if(tool==='select'){
    if(sel.length){const b=selBox();if(Math.abs(x-(b.x+b.w))<12&&Math.abs(y-(b.y+b.h))<12){snap();drag={mode:"resize",ox:b.x,oy:b.y,w0:b.w,h0:b.h,last:1};return}
      if(x>=b.x&&x<=b.x+b.w&&y>=b.y&&y<=b.y+b.h){snap();drag={mode:'move',lx:x,ly:y};return}}
    const items=P().items;let h=null;for(let k=items.length-1;k>=0;k--)if(hit(items[k],x,y)){h=items[k];break}
    if(h){sel=e.shiftKey?[...sel,h]:[h];if(h.groupId){const groupItems=items.filter(it=>it.groupId===h.groupId);sel=Array.from(new Set([...sel,...groupItems]))}snap();drag={mode:'move',lx:x,ly:y};draw()}
    else{sel=[];marq={x,y,w:0,h:0};draw()}}
});
board.addEventListener('pointermove',e=>{
  if(!drawing)return;const [x,y]=pos(e);
  if(tmp&&tmp.type==='stroke'){const ev=e.getCoalescedEvents?e.getCoalescedEvents():[e];for(const c of ev){const [cx,cy]=pos(c);tmp.pts.push([cx,cy])}draw()}
  else if(tmp&&tmp.type==='shape'){tmp.x2=x;tmp.y2=y;if(e.shiftKey&&tool!=='line'&&tool!=='arrow'&&tool!=='darrow'&&tool!=='axes'){const d=Math.max(Math.abs(x-tmp.x1),Math.abs(y-tmp.y1));tmp.x2=tmp.x1+Math.sign(x-tmp.x1||1)*d;tmp.y2=tmp.y1+Math.sign(y-tmp.y1||1)*d}draw()}
  else if(tool==='eraser')eraseAt(x,y);
  else if(areaBox||marq){const b={x:Math.min(start[0],x),y:Math.min(start[1],y),w:Math.abs(x-start[0]),h:Math.abs(y-start[1])};if(areaBox)areaBox=b;else marq=b;draw()}
  else if(drag){if(drag.mode==='move'){const dx=x-drag.lx,dy=y-drag.ly;drag.lx=x;drag.ly=y;sel.forEach(it=>move(it,dx,dy))}
    else{const k=Math.max(.1,Math.max((x-drag.ox)/drag.w0,(y-drag.oy)/drag.h0||0,(x-drag.ox)/drag.w0));const step=k/drag.last;drag.last=k;sel.forEach(it=>scaleIt(it,drag.ox,drag.oy,step))}
    renderLayer();draw()}
});
function up(){
  if(!drawing)return;drawing=false;
  if(tmp){const big=tmp.type==='stroke'||Math.hypot(tmp.x2-tmp.x1,tmp.y2-tmp.y1)>3;if(big){snap();P().items.push(tmp)}tmp=null}
  if(areaBox){if(areaBox.w>2){snap();const b=areaBox;P().items=P().items.filter(it=>!inter(bbox(it),b));renderLayer()}areaBox=null}
  if(marq){sel=P().items.filter(it=>inter(bbox(it),marq));marq=null}
  drag=null;draw();updPg()}
board.addEventListener('pointerup',()=>up());board.addEventListener('pointercancel',()=>up());
function eraseAt(x,y){const n=P().items.length;P().items=P().items.filter(it=>!hit(it,x,y,8));if(P().items.length!==n){renderLayer();draw()}}
board.addEventListener('dblclick',e=>{const [x,y]=pos(e);const items=P().items;
  for(let k=items.length-1;k>=0;k--){const it=items[k];if((it.type==='formula'||it.type==='text')&&hit(it,x,y)){if(it.type==='formula')openFx(it);else{editingText=it;openText(it.x,it.y,it.text)}return}}});

/* ================== Texto ================== */
const ti=document.getElementById('ti');let tiOpen=false,editingText=null;
function syncTextControls(){document.getElementById('textColor').value=textColor;document.getElementById('textBold').setAttribute('aria-pressed',String(textBold));ti.style.color=textColor;ti.style.fontWeight=textBold?'700':'400'}
function openText(x,y,val=''){tiOpen=true;if(editingText){textColor=editingText.color||textColor;textBold=Boolean(editingText.bold)}ti.style.display='block';ti.style.left=x+'px';ti.style.top=y+'px';ti.style.fontFamily=editingText?(editingText.font||fontFamily):fontFamily;ti.style.width=editingText?.width?editingText.width+'px':'';ti.textContent=val;syncTextControls();setTimeout(()=>{ti.focus();document.getSelection().selectAllChildren(ti);document.getSelection().collapseToEnd()},0)}
function commitText(){if(!tiOpen)return;tiOpen=false;const v=normalizePlainText(ti.innerText).replace(/\n$/,'');ti.style.display='none';
  snap();
  if(editingText){if(v.trim()){editingText.text=v;editingText.font=ti.style.fontFamily||fontFamily;editingText.color=textColor;editingText.bold=textBold}else P().items=P().items.filter(i=>i!==editingText);editingText=null}
  else if(v.trim())P().items.push({type:'text',id:uid++,x:parseFloat(ti.style.left),y:parseFloat(ti.style.top),text:v,fs:24,scale:1,color:textColor,font:ti.style.fontFamily||fontFamily,bold:textBold});
  renderAll()}
function insertPlainText(text){const selection=window.getSelection();if(!selection)return;if(!selection.rangeCount){ti.focus();document.getSelection().selectAllChildren(ti);document.getSelection().collapseToEnd()}const range=selection.getRangeAt(0);range.deleteContents();const node=document.createTextNode(text);range.insertNode(node);range.setStartAfter(node);range.collapse(true);selection.removeAllRanges();selection.addRange(range)}
function pasteTextOnBoard(value){const text=normalizePlainText(value);if(!text.trim())return;if(tiOpen)commitText();snap();const width=Math.max(260,Math.min(560,W-80)),x=Math.max(16,Math.min(W-width-16,board.scrollLeft/zoom+40)),y=Math.max(16,board.scrollTop/zoom+40);const it={type:'text',id:uid++,x,y,text,fs:24,scale:1,color:textColor,font:fontFamily,bold:textBold,width};P().items.push(it);sel=[it];setTool('select');renderAll();notice('Texto pegado en la hoja')}
ti.addEventListener('paste',e=>{const text=e.clipboardData?.getData('text/plain');if(text){e.preventDefault();e.stopPropagation();insertPlainText(normalizePlainText(text))}});
ti.addEventListener('keydown',e=>{if(e.key==='Escape'){ti.textContent='';editingText=null;tiOpen=false;ti.style.display='none'}if(e.key==='Enter'&&(e.ctrlKey||e.metaKey))commitText();e.stopPropagation()});

/* ================== Fórmulas ================== */
const modal=document.getElementById('modal'),fin=document.getElementById('fin'),prev=document.getElementById('prev'),lat=document.getElementById('latex'),fcol=document.getElementById('fcol');
let editingFx=null;
function openFx(it){editingFx=it||null;fin.value=it?it.src:'';fcol.value=it?it.color:(color==='#ffffff'?'#1d2b4f':color);document.getElementById('fsize').value=it?(it.fs||34):34;sizeButtons.forEach(b=>b.setAttribute('aria-pressed',String(+b.dataset.fsize===+document.getElementById('fsize').value)));document.getElementById('formulaTitle').textContent=it?'∑ Editar fórmula matemática':'∑ Fórmula matemática';document.getElementById('fok').textContent=it?'Guardar cambios':'Insertar en la pizarra';modal.classList.add('open');upd();setTimeout(()=>{mathField.reflow();mathField.focus()},0)}
function upd(){const l=toLatex(fin.value);lat.textContent=l?'LaTeX: '+l:'';prev.style.color=fcol.value;try{katex.render(l?'\\displaystyle '+l:'\\text{Vista previa}',prev,{throwOnError:false,displayMode:true,strict:false})}catch(e){prev.textContent=e.message}syncVisualEditor();syncFormulaOptions()}
fin.addEventListener('input',upd);
const fstat=document.getElementById('fstat'),ffile=document.getElementById('ffile'),fphoto=document.getElementById('fphoto');
function shrink(file){return new Promise((res,rej)=>{const img=new Image();img.onload=()=>{const m=1600,k=Math.min(1,m/Math.max(img.width,img.height));const c=document.createElement('canvas');c.width=Math.round(img.width*k);c.height=Math.round(img.height*k);const g=c.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,c.width,c.height);g.drawImage(img,0,0,c.width,c.height);URL.revokeObjectURL(img.src);res(c.toDataURL('image/jpeg',0.9))};img.onerror=rej;img.src=URL.createObjectURL(file)})}
async function fromPhoto(file){
  if(!file)return;if(!modal.classList.contains('open'))openFx();
  if(location.protocol==='file:'){fstat.textContent='La lectura de fotos funciona en la versión en línea de la pizarra.';return}
  fphoto.disabled=true;fstat.textContent='Leyendo la fórmula…';
  try{const image=await shrink(file);const r=await fetch('/api/foto-latex',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({image})});
    const j=await r.json().catch(()=>({}));
    if(!r.ok||!j.latex){fstat.textContent=j.error||'No se pudo leer la imagen';return}
    fin.value=j.latex;upd();fstat.textContent='¡Listo! Revisa y pulsa Insertar.'}
  catch(e){fstat.textContent='No se pudo leer la imagen'}
  finally{fphoto.disabled=false;ffile.value=''}}
fphoto.addEventListener('click',()=>ffile.click());
ffile.addEventListener('change',()=>fromPhoto(ffile.files[0]));
/* Imágenes de ecuaciones: ampliación, contraste, nitidez y fondo transparente. */
async function decodeImageFile(file){
 if(!file||!file.type.startsWith('image/'))throw new Error('El archivo no es una imagen');
 if(file.type==='image/svg+xml')throw new Error('Usa una imagen PNG, JPG, WebP o GIF');
 if(window.createImageBitmap){try{return await createImageBitmap(file)}catch(e){}}
 return new Promise((resolve,reject)=>{const img=new Image(),url=URL.createObjectURL(file);img.onload=()=>{URL.revokeObjectURL(url);resolve(img)};img.onerror=()=>{URL.revokeObjectURL(url);reject(new Error('No se pudo abrir la imagen'))};img.src=url});
}
function imageToCanvas(source,maxSide=2200){
 const sw=source.naturalWidth||source.width,sh=source.naturalHeight||source.height;if(!sw||!sh)throw new Error('Imagen vacía');
 const k=Math.min(1,maxSide/Math.max(sw,sh)),c=document.createElement('canvas');c.width=Math.max(1,Math.round(sw*k));c.height=Math.max(1,Math.round(sh*k));const g=c.getContext('2d',{willReadFrequently:true});g.imageSmoothingEnabled=true;g.imageSmoothingQuality='high';g.drawImage(source,0,0,c.width,c.height);if(source.close)source.close();return c;
}
function loadImageUrl(src){return new Promise((resolve,reject)=>{const img=new Image();img.onload=()=>resolve(img);img.onerror=()=>reject(new Error('No se pudo abrir la imagen'));img.src=src})}
function clampByte(value){return Math.max(0,Math.min(255,Math.round(value)))}
function median(values){values.sort((a,b)=>a-b);return values[Math.floor(values.length/2)]||0}
function enhanceEquationImage(base){
 const originalSrc=base.toDataURL('image/png'),originalWidth=base.width,originalHeight=base.height,maxSide=Math.max(base.width,base.height);
 let scale=maxSide<650?3:maxSide<1400?2:1;scale=Math.max(1,Math.min(scale,2800/maxSide,Math.sqrt(12000000/(base.width*base.height))));
 const c=document.createElement('canvas');c.width=Math.max(1,Math.round(base.width*scale));c.height=Math.max(1,Math.round(base.height*scale));const g=c.getContext('2d',{willReadFrequently:true});g.imageSmoothingEnabled=true;g.imageSmoothingQuality='high';g.drawImage(base,0,0,c.width,c.height);
 const source=g.getImageData(0,0,c.width,c.height),output=g.createImageData(c.width,c.height),src=source.data,dst=output.data,w=c.width,h=c.height;dst.set(src);
 // Máscara de enfoque suave: define mejor los bordes sin cambiar la ecuación.
 if(w*h<=6000000){const amount=.16;for(let y=1;y<h-1;y++)for(let x=1;x<w-1;x++){const i=(y*w+x)*4;for(let channel=0;channel<3;channel++){const j=i+channel,neighbors=src[j-4]+src[j+4]+src[j-w*4]+src[j+w*4];dst[j]=clampByte((1+4*amount)*src[j]-amount*neighbors)}}}
 const samples=[],step=Math.max(1,Math.floor(Math.min(w,h)/90));for(let x=0;x<w;x+=step){samples.push((x*4),((h-1)*w+x)*4)}for(let y=0;y<h;y+=step){samples.push((y*w)*4,(y*w+w-1)*4)}
 const bg=[0,1,2].map(channel=>median(samples.map(i=>src[i+channel]))),bgLum=.2126*bg[0]+.7152*bg[1]+.0722*bg[2],light=bgLum>=128,range=Math.max(48,(light?bgLum:255-bgLum)*.48);
 let transparent=0;for(let i=3;i<src.length;i+=Math.max(4,Math.floor(src.length/40000/4)*4))if(src[i]<16)transparent++;
 const hadTransparency=transparent>20;let removed=false,minX=w,minY=h,maxX=-1,maxY=-1,visible=0;
 const sharpened=new Uint8ClampedArray(dst);
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){const i=(y*w+x)*4,r=dst[i],green=dst[i+1],b=dst[i+2],oldAlpha=dst[i+3];let alpha=oldAlpha/255;
  if(!hadTransparency){const lum=.2126*r+.7152*green+.0722*b,contrast=light?bgLum-lum:lum-bgLum,distance=Math.hypot(r-bg[0],green-bg[1],b-bg[2]),chroma=Math.max(r,green,b)-Math.min(r,green,b);let ink=Math.max(0,Math.min(1,(contrast-5)/range));if(chroma>24)ink=Math.max(ink,Math.max(0,Math.min(1,(distance-12)/105)));alpha=Math.min(alpha,Math.pow(ink,.82));dst[i+3]=clampByte(alpha*255)}
  if(alpha>.07){visible++;minX=Math.min(minX,x);minY=Math.min(minY,y);maxX=Math.max(maxX,x);maxY=Math.max(maxY,y)}
 }
 removed=!hadTransparency;
 if(visible<Math.max(8,w*h*.00005)){dst.set(sharpened);removed=false;minX=0;minY=0;maxX=w-1;maxY=h-1}
 g.putImageData(output,0,0);
 let result=c,resultScale=scale;
 if(removed||hadTransparency){const pad=Math.round(6*scale),left=Math.max(0,minX-pad),top=Math.max(0,minY-pad),right=Math.min(w-1,maxX+pad),bottom=Math.min(h-1,maxY+pad);if(right>left&&bottom>top){result=document.createElement('canvas');result.width=right-left+1;result.height=bottom-top+1;result.getContext('2d').drawImage(c,left,top,result.width,result.height,0,0,result.width,result.height)}}
 return {src:result.toDataURL('image/png'),originalSrc,originalWidth,originalHeight,width:result.width,height:result.height,qualityScale:resultScale,removed:removed||hadTransparency};
}
function imagePosition(w,h){
 const viewW=board.clientWidth/zoom,viewH=board.clientHeight/zoom,baseX=board.scrollLeft/zoom+(viewW-w)/2,baseY=board.scrollTop/zoom+(viewH-h)/2,occupied=P().items.map(bbox),offsets=[0,40,-40,80,-80];
 for(let row=0;row<12;row++)for(const offset of offsets){const x=Math.max(12,Math.min(W-w-12,baseX+offset)),y=Math.max(12,Math.min(H-h-12,baseY+row*100)),candidate={x:x-12,y:y-12,w:w+24,h:h+24};if(!occupied.some(box=>inter(candidate,box)))return {x,y}}
 const bottom=Math.max(12,...occupied.map(box=>box.y+box.h+24));return {x:Math.max(12,Math.min(W-w-12,baseX)),y:Math.max(12,Math.min(H-h-12,bottom))};
}
async function insertBoardImage(file){
 notice('Mejorando la imagen y quitando el fondo…');const source=await decodeImageFile(file),base=imageToCanvas(source),result=enhanceEquationImage(base);
 let w=Math.max(36,Math.min(520,result.width/result.qualityScale,W-40)),h=w*result.height/result.width;const maxH=Math.max(100,Math.min(520,board.clientHeight/zoom*.65,H-40));if(h>maxH){w*=maxH/h;h=maxH}const p=imagePosition(w,h);
 snap();const it={type:'image',id:uid++,x:p.x,y:p.y,w,h,scale:1,src:result.src,originalSrc:result.originalSrc,originalWidth:result.originalWidth,originalHeight:result.originalHeight,processed:result.removed};P().items.push(it);sel=[it];setTool('select');renderAll();saveLocal('Imagen añadida',true);notice(result.removed?'Imagen añadida con fondo transparente y mayor nitidez':'Imagen añadida y mejorada; no se detectó un fondo uniforme');
}
async function insertBoardImages(files){const button=document.getElementById('imageBtn');button.disabled=true;try{for(const file of files){try{await insertBoardImage(file)}catch(e){notice(e.message||'No se pudo insertar la imagen')}}}finally{button.disabled=false;document.getElementById('imageFile').value=''}}
async function processSelectedImage(){const it=sel.length===1&&sel[0].type==='image'?sel[0]:null;if(!it)return;const button=document.getElementById('selectionProcess');button.disabled=true;notice('Procesando la imagen…');try{const original=it.originalSrc||it.src,img=await loadImageUrl(original),base=imageToCanvas(img),result=enhanceEquationImage(base),old=bbox(it),newW=old.w/it.scale,newH=newW*result.height/result.width;snap();it.originalSrc=it.originalSrc||original;it.originalWidth=result.originalWidth;it.originalHeight=result.originalHeight;it.src=result.src;it.w=newW;it.h=newH;it.y=old.y+(old.h-newH*it.scale)/2;it.processed=result.removed;renderAll();saveLocal('Imagen mejorada',true);notice(result.removed?'Fondo eliminado y nitidez mejorada':'Nitidez mejorada; conserva el fondo original')}catch(e){notice('No se pudo procesar la imagen')}finally{button.disabled=false}}
function restoreSelectedImage(){const it=sel.length===1&&sel[0].type==='image'?sel[0]:null;if(!it?.originalSrc||it.src===it.originalSrc)return;const old=bbox(it);snap();it.src=it.originalSrc;const newH=it.w*(it.originalHeight||it.h)/(it.originalWidth||it.w);it.y=old.y+(old.h-newH*it.scale)/2;it.h=newH;it.processed=false;renderAll();saveLocal('Imagen original restaurada',true);notice('Imagen original restaurada')}
function pasteFormulaOnBoard(latex){const src=cleanLatexSource(latex);if(!src)return false;if(tiOpen)commitText();snap();const fs=34,w=Math.min(360,W/3),h=70,p=imagePosition(w,h),it={type:'formula',id:uid++,x:p.x,y:p.y,src,latex:src,scale:1,fs,color:(P().bg==='black'||P().bg==='darkgrid')?'#ffffff':'#1d2b4f'};P().items.push(it);sel=[it];setTool('select');renderAll();saveLocal('Fórmula pegada',true);notice('Fórmula insertada. Haz doble clic para editarla.');return true}
document.getElementById('imageBtn').onclick=()=>document.getElementById('imageFile').click();document.getElementById('imageFile').onchange=e=>insertBoardImages([...e.target.files]);
document.getElementById('selectionProcess').onclick=processSelectedImage;document.getElementById('selectionRestore').onclick=restoreSelectedImage;
document.addEventListener('paste',e=>{
 const images=[...(e.clipboardData?.items||[])].filter(item=>item.type.startsWith('image/')).map(item=>item.getAsFile()).filter(Boolean);
 if(images.length){e.preventDefault();e.stopPropagation();if(modal.classList.contains('open'))fromPhoto(images[0]);else insertBoardImages(images);return}
 const target=e.target;if(target===ti||ti.contains(target))return;
 const latex=formulaFromClipboard(e.clipboardData);
 if(modal.classList.contains('open')){if(latex){e.preventDefault();e.stopPropagation();fin.value=latex;upd();fstat.textContent='Fórmula reconocida. Revisa la vista previa e insértala.'}return}
 if(target.closest?.('input,textarea,#historyDialog,[contenteditable="true"]'))return;
 if(latex){e.preventDefault();e.stopPropagation();pasteFormulaOnBoard(latex);return}
 const text=e.clipboardData?.getData('text/plain');if(text){e.preventDefault();e.stopPropagation();pasteTextOnBoard(text)}
},true);fcol.addEventListener('input',upd);
fin.addEventListener('keydown',e=>{e.stopPropagation();if(e.key==='Enter'&&(e.ctrlKey||e.metaKey))ok();if(e.key==='Escape')close()});
function close(){modal.classList.remove('open');editingFx=null}
function ok(){const src=fin.value.trim();if(!src){close();return}snap();
  if(editingFx){editingFx.src=src;editingFx.latex=toLatex(src);editingFx.color=fcol.value;editingFx.fs=+document.getElementById('fsize').value}
  else{const it={type:'formula',id:uid++,x:W/2-150,y:board.scrollTop+board.clientHeight/2-60,src,latex:toLatex(src),scale:1,fs:+document.getElementById('fsize').value,color:fcol.value};P().items.push(it);sel=[it];setTool('select')}
  close();renderAll()}
document.getElementById('fok').onclick=ok;document.getElementById('fcancel').onclick=close;
modal.addEventListener('pointerdown',e=>{if(e.target===modal)close()});
document.getElementById('fxBtn').onclick=()=>openFx();

/* ================== Edición visual (sin cambios al parser) ================== */
const mathElement=document.getElementById('mathEditor'),codeInput=document.getElementById('latexCode'),editorError=document.getElementById('editorError');
let mathField=null,syncingMath=false;
function syncVisualEditor(){
  const latex=toLatex(fin.value);codeInput.value=latex;
  if(mathField&&!syncingMath){syncingMath=true;try{mathField.latex(latex)}catch(e){editorError.textContent='Esta expresión puede editarse en el campo de texto o en Código LaTeX.'}finally{syncingMath=false}}
  if(latex){try{katex.renderToString(latex,{throwOnError:true,strict:false});editorError.textContent=''}catch(e){editorError.textContent='La fórmula está incompleta. Revisa los espacios antes de insertarla.'}}
  else editorError.textContent='';
}
function visualEdit(field){if(syncingMath||!field)return;syncingMath=true;fin.value=field.latex();upd();syncingMath=false}
const MQ=window.MathQuill.getInterface(2);
mathField=MQ.MathField(mathElement,{spaceBehavesLikeTab:true,autoCommands:'pi theta sqrt sum int infinity alpha beta',autoOperatorNames:'sin cos tan ln log exp lim max min',handlers:{edit:visualEdit}});
mathElement.querySelector('textarea').setAttribute('aria-label','Editar fórmula matemática');
const keyboard=[
 ['Potencia','x^{\\square}','^','type'],['Subíndice','x_{\\square}','_','type'],['Fracción','\\frac{\\square}{\\square}','\\frac','cmd'],['Raíz cuadrada','\\sqrt{\\square}','\\sqrt','cmd'],['Raíz enésima','\\sqrt[n]{\\square}','\\nthroot','cmd'],['Paréntesis','( )','(','type'],
 ['Integral','\\int_a^b','\\int','cmd'],['Integral doble','\\iint','\\int\\int','write'],['Sumatoria','\\sum','\\sum','cmd'],['Límite','\\lim','\\lim','cmd'],['Derivada','\\frac{d}{dx}','\\frac{d}{dx}','write'],['Derivada parcial','\\partial','\\partial','cmd'],['Vector','\\vec{v}','\\vec','cmd'],['Pi','\\pi','\\pi','cmd'],['Theta','\\theta','\\theta','cmd'],['Alpha','\\alpha','\\alpha','cmd'],
 ['Delta','\\Delta','\\Delta','cmd'],['Infinito','\\infty','\\infty','cmd'],['Más o menos','\\pm','\\pm','cmd'],['Producto punto','\\cdot','\\cdot','cmd'],['Multiplicación','\\times','\\times','cmd'],['Menor o igual','\\le','\\le','cmd'],['Mayor o igual','\\ge','\\ge','cmd'],['Distinto','\\ne','\\ne','cmd'],['Aproximadamente','\\approx','\\approx','cmd'],['Grados','{}^\\circ','^\\circ','write']
];
keyboard.forEach(([label,latex,value,method])=>{const b=document.createElement('button');b.type='button';b.className='btn math-key';b.title=label;b.setAttribute('aria-label',label);katex.render(latex,b,{throwOnError:false});b.addEventListener('pointerdown',e=>e.preventDefault());b.onclick=()=>{mathField.focus();if(method==='type')mathField.typedText(value);else if(method==='cmd')mathField.cmd(value);else mathField.write(value);visualEdit(mathField)};document.getElementById('formulaKeyboard').appendChild(b)});
codeInput.addEventListener('input',()=>{fin.value=codeInput.value;upd()});
mathElement.addEventListener('keydown',e=>{e.stopPropagation();if(e.key==='Enter'&&(e.ctrlKey||e.metaKey)){e.preventDefault();ok()}else if(e.key==='Escape'){e.preventDefault();close()}});
codeInput.addEventListener('keydown',e=>{e.stopPropagation();if(e.key==='Enter'&&(e.ctrlKey||e.metaKey)){e.preventDefault();ok()}else if(e.key==='Escape')close()});
modal.addEventListener('keydown',e=>{if(e.key==='Escape'){e.preventDefault();close()}});
const sizeButtons=[...document.querySelectorAll('[data-fsize]')];
sizeButtons.forEach(b=>b.onclick=()=>{document.getElementById('fsize').value=b.dataset.fsize;sizeButtons.forEach(x=>x.setAttribute('aria-pressed',String(x===b)))});
const formulaColors=[['Tinta','#1d2b4f'],['Blanco','#ffffff'],['Rojo','#d6303c'],['Azul','#2f6fde'],['Verde','#1f9d55'],['Naranja','#e08a00'],['Violeta','#8a3ffc'],['Rosa','#e83e8c'],['Turquesa','#00a888'],['Amarillo','#f5b800']];
formulaColors.forEach(([name,c])=>{const b=document.createElement('button');b.type='button';b.className='btn color-key';b.style.background=c;b.title=name;b.setAttribute('aria-label','Color '+name);b.dataset.color=c;b.onclick=()=>{fcol.value=c;upd()};document.getElementById('formulaColors').appendChild(b)});
function syncFormulaOptions(){document.querySelectorAll('[data-color]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.color===fcol.value)));mathElement.style.color=fcol.value}

/* ================== UI ================== */
function setTool(t){tool=t;document.querySelectorAll('[data-t]').forEach(b=>b.classList.toggle('on',b.dataset.t===t));if(t!=='select'){sel=[];draw()}board.style.cursor=t==='select'?'default':t==='text'?'text':'crosshair';board.style.touchAction=t==='select'?'pan-y':'none'}
document.querySelectorAll('[data-t]').forEach(b=>b.onclick=()=>setTool(b.dataset.t));
const cw=document.getElementById('colors');
COLORS.forEach((c,k)=>{const s=document.createElement('span');s.className='sw'+(k===0?' on':'');s.style.background=c;s.onclick=()=>{color=c;cw.querySelectorAll('.sw').forEach(x=>x.classList.remove('on'));s.classList.add('on');if(sel.length){snap();sel.forEach(it=>it.color=c);renderAll()}};cw.appendChild(s)});
const cp=document.createElement('input');cp.type='color';cp.title='Otro color';cp.style.cssText='width:26px;height:26px;border:0;padding:0;background:none;cursor:pointer';cp.oninput=()=>{color=cp.value};cw.appendChild(cp);
document.getElementById('size').oninput=e=>size=+e.target.value;
document.querySelectorAll('[data-bg]').forEach(b=>b.onclick=()=>{snap();P().bg=b.dataset.bg;updBg();draw()});
function updBg(){document.querySelectorAll('[data-bg]').forEach(b=>b.classList.toggle('on',b.dataset.bg===P().bg))}
function updPg(){
 document.getElementById('pg').textContent=(cur+1)+' / '+pages.length;updBg();
 document.getElementById('sheetTitle').textContent=P().name||'Hoja '+String(cur+1).padStart(2,'0');
 document.getElementById('itemCount').textContent=P().items.length+' elementos';
 document.getElementById('prevP').disabled=cur===0;document.getElementById('nextP').disabled=cur===pages.length-1;
 const list=document.getElementById('pageList');list.innerHTML='';
 pages.forEach((p,i)=>{const b=document.createElement('button');b.className='page-tab'+(i===cur?' on':'');b.setAttribute('role','tab');b.setAttribute('aria-selected',String(i===cur));b.title='Abrir hoja '+(i+1);b.innerHTML='<span class="mini-sheet"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="4" y="3" width="16" height="18" rx="2"/></svg></span><span><strong>Hoja '+String(i+1).padStart(2,'0')+'</strong><small>'+p.items.length+' elementos</small></span>';b.querySelector('strong').textContent=p.name||'Hoja '+String(i+1).padStart(2,'0');b.onclick=()=>{if(tiOpen)commitText();cur=i;sel=[];board.scrollTop=0;renderAll()};list.appendChild(b)});
}
/* PAGE_MODEL_START */
function duplicatePageData(page,nextId){const copy=JSON.parse(JSON.stringify(page));copy.items.forEach(item=>item.id=nextId());return copy}
function removePageData(collection,index){if(collection.length===1)return {pages:[{...collection[0],items:[]}],cur:0};const copy=collection.slice();copy.splice(index,1);return {pages:copy,cur:Math.max(0,index-1)}}
/* PAGE_MODEL_END */
function duplicatePage(){if(tiOpen)commitText();snap();pages.splice(cur+1,0,duplicatePageData(P(),()=>uid++));cur++;sel=[];renderAll();notice('Hoja duplicada')}
document.getElementById('dupP').onclick=duplicatePage;
function notice(message){const n=document.getElementById('notice');n.textContent=message;n.style.display='block';clearTimeout(notice.timer);notice.timer=setTimeout(()=>n.style.display='none',2400)}
document.getElementById('prevP').onclick=()=>{if(cur>0){cur--;sel=[];board.scrollTop=0;renderAll()}};
document.getElementById('nextP').onclick=()=>{if(cur<pages.length-1){cur++;sel=[];board.scrollTop=0;renderAll()}};
document.getElementById('newP').onclick=()=>{if(tiOpen)commitText();snap();pages.splice(cur+1,0,{bg:P().bg,items:[]});cur++;sel=[];board.scrollTop=0;renderAll()};
document.getElementById('delP').onclick=()=>{if(!confirm(pages.length===1?'¿Vaciar la última hoja?':'¿Eliminar esta hoja?'))return;if(tiOpen)commitText();snap();const result=removePageData(pages,cur);pages=result.pages;cur=result.cur;sel=[];renderAll();notice('Hoja eliminada')};
document.getElementById('undo').onclick=undo;document.getElementById('redo').onclick=redo;
function delSel(){if(!sel.length)return;snap();P().items=P().items.filter(i=>!sel.includes(i));sel=[];renderAll()}
function dupSel(){if(!sel.length)return;snap();const groupMap=new Map();const c=sel.map(i=>{const n=JSON.parse(JSON.stringify(i));n.id=uid++;if(n.groupId){if(!groupMap.has(n.groupId))groupMap.set(n.groupId,'grupo-'+Date.now()+'-'+n.id);n.groupId=groupMap.get(n.groupId)}move(n,20,20);return n});P().items.push(...c);sel=c;renderAll()}
document.getElementById('del').onclick=delSel;document.getElementById('dup').onclick=dupSel;
selectionActions.addEventListener('pointerdown',e=>e.stopPropagation());document.getElementById('selectionDuplicate').onclick=dupSel;document.getElementById('selectionDelete').onclick=delSel;
document.getElementById('clear').onclick=()=>{if(!P().items.length)return;snap();P().items=[];sel=[];renderAll()};
document.getElementById('tg').onclick=()=>{document.getElementById('tools').classList.toggle('hide')};
const fontFamilyInput=document.getElementById('fontFamily'),boardSizeButton=document.getElementById('boardSize'),textColorInput=document.getElementById('textColor'),textBoldButton=document.getElementById('textBold');
function applyTextFormatting(){syncTextControls();const textItems=sel.filter(it=>it.type==='text');if(editingText&&!textItems.includes(editingText))textItems.push(editingText);if(textItems.length){snap();textItems.forEach(it=>{it.color=textColor;it.bold=textBold});renderAll()}}
fontFamilyInput.addEventListener('change',()=>{fontFamily=fontFamilyInput.value;document.documentElement.style.setProperty('--font',fontFamily);ti.style.fontFamily=fontFamily;const textItems=sel.filter(it=>it.type==='text');if(editingText&&!textItems.includes(editingText))textItems.push(editingText);if(textItems.length){snap();textItems.forEach(it=>it.font=fontFamily);renderAll()}});
textColorInput.addEventListener('input',()=>{textColor=textColorInput.value;applyTextFormatting()});textBoldButton.onclick=()=>{textBold=!textBold;applyTextFormatting()};
document.getElementById('zoomOut').onclick=()=>setZoom(zoom-ZOOM_STEP);document.getElementById('zoomIn').onclick=()=>setZoom(zoom+ZOOM_STEP);document.getElementById('zoomReset').onclick=()=>setZoom(1);
function setBoardMaximized(maximized){document.body.classList.toggle('board-maximized',maximized);boardSizeButton.setAttribute('aria-pressed',String(maximized));boardSizeButton.setAttribute('aria-label',maximized?'Minimizar pizarra':'Maximizar pizarra');boardSizeButton.title=maximized?'Minimizar pizarra':'Maximizar pizarra';boardSizeButton.querySelector('span').textContent=maximized?'Minimizar':'Maximizar';requestAnimationFrame(resize)}
boardSizeButton.onclick=()=>setBoardMaximized(!document.body.classList.contains('board-maximized'));
document.addEventListener('keydown',e=>{
  if(modal.classList.contains('open')||tiOpen||document.getElementById('historyDialog')?.open)return;if(e.key==='Escape'&&document.body.classList.contains('board-maximized')){setBoardMaximized(false);return}const k=e.key.toLowerCase(),m=e.ctrlKey||e.metaKey;
  if(m&&k==='z'&&!e.shiftKey){e.preventDefault();undo()}
  else if(m&&(k==='y'||(k==='z'&&e.shiftKey))){e.preventDefault();redo()}
  else if(m&&k==='d'){e.preventDefault();dupSel()}
  else if(m&&(k==='+'||k==='=')){e.preventDefault();setZoom(zoom+ZOOM_STEP)}
  else if(m&&k==='-'){e.preventDefault();setZoom(zoom-ZOOM_STEP)}
  else if(m&&k==='0'){e.preventDefault();setZoom(1)}
  else if(k==='delete'||k==='backspace'){delSel()}
  else if(!m){({v:'select',p:'pen',h:'hl',e:'eraser',t:'text',l:'line',a:'arrow',c:'circle',r:'rect'})[k]&&setTool(({v:'select',p:'pen',h:'hl',e:'eraser',t:'text',l:'line',a:'arrow',c:'circle',r:'rect'})[k]);if(k==='f'){e.preventDefault();openFx()}}
});

/* ================== Exportar ================== */
let exporting=false,readyFile=null;
const exportDialog=document.getElementById('exportDialog'),exportStatus=document.getElementById('exportStatus'),readyButton=document.getElementById('readyDownload');
function downloadBlob(blob,filename){const url=URL.createObjectURL(blob);const a=document.createElement('a');a.href=url;a.download=filename;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),30000)}
async function deliverFile(blob,filename){const file=new File([blob],filename,{type:blob.type});if(matchMedia('(pointer:coarse)').matches&&navigator.canShare?.({files:[file]})){try{await navigator.share({files:[file],title:filename});return}catch(e){if(e.name==='AbortError')return}}downloadBlob(blob,filename)}
readyButton.onclick=()=>{if(readyFile)deliverFile(readyFile.blob,readyFile.name)};
document.getElementById('cancelExport').onclick=()=>{if(!exporting)exportDialog.close()};
exportDialog.addEventListener('cancel',e=>{if(exporting)e.preventDefault()});
async function pageImage(idx){const keepCur=cur,keepSel=sel;try{cur=idx;sel=[];renderAll();await document.fonts.ready;return await html2canvas(sheet,{backgroundColor:null,scale:2,logging:false,width:W,height:H,onclone:doc=>{const el=doc.getElementById('sheet');el.style.borderRadius='0';el.style.boxShadow='none';el.style.transform='none'}})}finally{cur=keepCur;sel=keepSel;renderAll()}}
async function exportPages(type){if(exporting)return;if(tiOpen)commitText();up();exporting=true;readyFile=null;readyButton.style.display='none';document.getElementById('cancelExport').disabled=true;document.getElementById('exportTitle').textContent=type==='png'?'Exportar hoja en PNG':'Exportar cuaderno en PDF';exportDialog.showModal();const startPage=cur;
 try{let blob,name;const list=(type==='pdf'&&window.__pdfPages&&window.__pdfPages.length)?window.__pdfPages:pages.map((_,k)=>k);window.__pdfPages=null;if(type==='png'){exportStatus.textContent='Preparando hoja '+(cur+1)+'…';const c=await pageImage(cur);blob=await new Promise((resolve,reject)=>c.toBlob(b=>b?resolve(b):reject(new Error('No se pudo crear la imagen')),'image/png'));name='pizarra-hoja-'+(startPage+1)+'.png'}else{const {jsPDF}=window.jspdf;const pdf=new jsPDF({orientation:W>H?'landscape':'portrait',unit:'px',format:[W,H],hotfixes:['px_scaling'],compress:true});for(let n=0;n<list.length;n++){const i=list[n];exportStatus.textContent='Preparando hoja '+(i+1)+' ('+(n+1)+' de '+list.length+')…';const c=await pageImage(i);if(n>0)pdf.addPage([W,H],W>H?'landscape':'portrait');pdf.addImage(c.toDataURL('image/png'),'PNG',0,0,W,H)}blob=pdf.output('blob');name='pizarra-cuaderno.pdf'}readyFile={blob,name};readyButton.style.display='inline-flex';exportStatus.textContent=type==='png'?'Tu hoja está lista.':list.length+(list.length===1?' hoja lista':' hojas listas')+' en un solo PDF.';if(!matchMedia('(pointer:coarse)').matches)downloadBlob(blob,name);
 }catch(e){exportStatus.textContent='No se pudo exportar. Inténtalo nuevamente.';console.error(e)}finally{exporting=false;document.getElementById('cancelExport').disabled=false}}
document.getElementById('png').onclick=()=>exportPages('png');document.getElementById('pdf').onclick=()=>exportPages('pdf');

window.addEventListener('resize',resize);
document.addEventListener('wheel',e=>{if(e.ctrlKey){e.preventDefault();if(board.contains(e.target))setZoom(zoom+(e.deltaY<0?ZOOM_STEP:-ZOOM_STEP))}},{passive:false});
resize();renderAll();setTool('pen');
/* HISTORY_MODEL_START */
const HISTORY_KEY='pizarra-matematica-history-v1';
function validateState(state){
 if(!state||!Array.isArray(state.pages)||!state.pages.length||!Number.isInteger(state.cur)||state.cur<0||state.cur>=state.pages.length)throw new Error('Copia de seguridad inválida');
 for(const page of state.pages){
  if(!['grid','white','lined','black','darkgrid'].includes(page.bg)||!Array.isArray(page.items))throw new Error('Hoja inválida');
  for(const item of page.items){
    if(!item||!['stroke','shape','text','formula','image'].includes(item.type)||!Number.isFinite(item.id))throw new Error('Elemento inválido');
   if(item.type==='stroke'&&(!Array.isArray(item.pts)||!item.pts.length||!item.pts.every(p=>Array.isArray(p)&&p.length===2&&p.every(Number.isFinite))))throw new Error('Trazo inválido');
   if(item.type==='shape'&&(!SHAPE_KINDS.includes(item.kind)||!['x1','x2','y1','y2'].every(k=>Number.isFinite(item[k]))))throw new Error('Figura inválida');
   if(['text','formula'].includes(item.type)&&(!Number.isFinite(item.x)||!Number.isFinite(item.y)||!Number.isFinite(item.scale)||item.scale<=0||typeof item[item.type==='text'?'text':'latex']!=='string'))throw new Error('Texto inválido');
   if(item.type==='image'&&(!['x','y','w','h','scale'].every(k=>Number.isFinite(item[k]))||item.w<=0||item.h<=0||item.scale<=0||!/^data:image\/(png|jpeg|webp|gif);base64,/i.test(item.src)||(item.originalSrc&&!/^data:image\/(png|jpeg|webp|gif);base64,/i.test(item.originalSrc))))throw new Error('Imagen inválida');
  }
 }
 return state;
}
function validateHistory(data){
 if(!data||data.version!==1||!Array.isArray(data.entries))throw new Error('Este archivo no es una copia de la pizarra');
 for(const entry of data.entries){if(!entry||typeof entry.id!=='string'||typeof entry.at!=='string'||!Number.isFinite(Date.parse(entry.at)))throw new Error('Versión inválida');validateState(entry.state)}
 return data;
}
function historyEntry(state,label,at=new Date().toISOString(),id=crypto.randomUUID()){
 return {id,at,label,state:JSON.parse(JSON.stringify(validateState(state)))};
}
function recoverNextId(collection){return Math.max(0,...collection.flatMap(p=>p.items.map(i=>i.id)))+1}
function mergeHistory(existing,incoming){const ids=new Set(existing.map(e=>e.id));return [...existing,...incoming.filter(e=>!ids.has(e.id))].sort((a,b)=>Date.parse(a.at)-Date.parse(b.at))}
/* HISTORY_MODEL_END */
const historyDialog=document.getElementById('historyDialog'),saveStatus=document.getElementById('saveStatus');
let lastContent='',historyReady=false,historyBlocked=false,lastPointerSave=0;
const HISTORY_TTL=48*36e5;
function readHistory(){const raw=localStorage.getItem(HISTORY_KEY);const d=raw?validateHistory(JSON.parse(raw)):{version:1,entries:[]};const lim=Date.now()-HISTORY_TTL;d.entries=d.entries.filter(e=>Date.parse(e.at)>=lim);return d}
function captureState(){
 const savedPages=JSON.parse(JSON.stringify(pages));
 if(tmp&&drawing)savedPages[cur].items.push(JSON.parse(JSON.stringify(tmp)));
 return {pages:savedPages,cur,uid,fontFamily,textColor,textBold,zoom,
  textDraft:tiOpen?{x:parseFloat(ti.style.left),y:parseFloat(ti.style.top),text:ti.innerText,font:ti.style.fontFamily,color:textColor,bold:textBold,editingId:editingText?.id||null}:null,
  formulaDraft:modal.classList.contains('open')?{src:fin.value,color:fcol.value,fs:+document.getElementById('fsize').value,editingId:editingFx?.id||null}:null};
}
function saveLocal(label='Guardado automático',force=false){
 if(!historyReady||historyBlocked||exporting)return false;
 try{
  const state=captureState(),content=JSON.stringify({pages:state.pages,textDraft:state.textDraft,formulaDraft:state.formulaDraft,zoom:state.zoom,fontFamily:state.fontFamily,textColor:state.textColor,textBold:state.textBold});
  if(!force&&content===lastContent)return true;
  const data=readHistory(),last=data.entries[data.entries.length-1];
  if(label==='Guardado automático'&&last&&last.label===label&&Date.now()-Date.parse(last.at)<45000)data.entries.pop();
  data.entries.push(historyEntry(state,label));while(data.entries.length>150)data.entries.shift();
  for(;;){try{localStorage.setItem(HISTORY_KEY,JSON.stringify(data));break}catch(q){if(data.entries.length<=1)throw q;data.entries.shift()}}
  lastContent=content;
  saveStatus.classList.remove('error');saveStatus.textContent='Guardado · '+new Date().toLocaleTimeString('es',{hour:'2-digit',minute:'2-digit',second:'2-digit'});
  if(historyDialog.open)renderHistory();return true;
 }catch(error){saveStatus.classList.add('error');saveStatus.textContent='No se pudo guardar';document.getElementById('historyMessage').textContent='No se pudo guardar: revisa el espacio o los permisos del navegador y descarga una copia de seguridad.';return false}
}
function applySavedState(state){
 validateState(state);tiOpen=false;ti.style.display='none';close();
 pages=JSON.parse(JSON.stringify(state.pages));cur=state.cur;uid=Math.max(recoverNextId(pages),state.uid||1);sel=[];undoS=[];redoS=[];tmp=null;drawing=false;drag=null;areaBox=null;marq=null;
 if(state.fontFamily&&[...fontFamilyInput.options].some(o=>o.value===state.fontFamily)){fontFamily=state.fontFamily;fontFamilyInput.value=fontFamily;document.documentElement.style.setProperty('--font',fontFamily)}
 textColor=/^#[0-9a-f]{6}$/i.test(state.textColor||'')?state.textColor:textColor;textBold=Boolean(state.textBold);zoom=Number.isFinite(state.zoom)?Math.max(ZOOM_MIN,Math.min(ZOOM_MAX,state.zoom)):1;syncTextControls();
 board.scrollTop=0;board.scrollLeft=0;resize();renderAll();
 if(state.textDraft){const draft=state.textDraft;editingText=P().items.find(i=>i.id===draft.editingId)||null;textColor=draft.color||textColor;textBold=Boolean(draft.bold);openText(draft.x,draft.y,draft.text);ti.style.fontFamily=draft.font||fontFamily;syncTextControls()}
 if(state.formulaDraft){const draft=state.formulaDraft;openFx(P().items.find(i=>i.id===draft.editingId)||null);fin.value=draft.src;fcol.value=draft.color;document.getElementById('fsize').value=draft.fs;upd()}
}
function renderHistory(){
 const list=document.getElementById('historyList');list.replaceChildren();
 try{
  const data=readHistory();document.getElementById('historyCount').textContent=data.entries.length+' versiones';
  if(!data.entries.length){const empty=document.createElement('div');empty.className='history-empty';empty.textContent='Aún no hay versiones guardadas';list.appendChild(empty);return}
  [...data.entries].reverse().forEach((entry,index)=>{
   const card=document.createElement('article');card.className='history-entry';
   const tag=document.createElement('span');tag.className='history-tag';tag.textContent=index===0?'Más reciente':entry.label||'Guardado automático';
   const date=document.createElement('time');date.dateTime=entry.at;date.textContent=new Date(entry.at).toLocaleString('es',{year:'numeric',month:'short',day:'numeric',hour:'2-digit',minute:'2-digit',second:'2-digit'});
   const summary=document.createElement('div');summary.className='history-summary';summary.textContent=entry.state.pages.length+' hojas · '+entry.state.pages.reduce((n,p)=>n+p.items.length,0)+' elementos'+(entry.state.textDraft||entry.state.formulaDraft?' · Borrador pendiente':'');
   const actions=document.createElement('div');actions.className='history-actions';
   const restoreButton=document.createElement('button');restoreButton.className='btn pri';restoreButton.textContent='Restaurar';restoreButton.onclick=()=>{
    if(!confirm('¿Restaurar esta versión? Tu trabajo actual se conservará en el historial.'))return;
    if(tiOpen)commitText();up();if(!saveLocal('Antes de restaurar',true))return;
    applySavedState(entry.state);saveLocal('Versión restaurada',true);historyDialog.close();notice('Versión restaurada');
   };
   const download=document.createElement('button');download.className='btn';download.textContent='↓ Copia';download.title='Descargar esta versión';download.onclick=()=>downloadBlob(new Blob([JSON.stringify({version:1,entries:[entry]},null,2)],{type:'application/json'}),'pizarra-version-'+entry.at.replace(/[:.]/g,'-')+'.json');
   const remove=document.createElement('button');remove.className='icon-btn';remove.textContent='×';remove.title='Eliminar versión';remove.setAttribute('aria-label','Eliminar versión del '+date.textContent);remove.onclick=()=>{
    if(!confirm('¿Eliminar solamente esta versión del historial?'))return;
    try{const fresh=readHistory();fresh.entries=fresh.entries.filter(e=>e.id!==entry.id);localStorage.setItem(HISTORY_KEY,JSON.stringify(fresh));renderHistory()}catch(e){notice('No se pudo eliminar la versión')}
   };
   actions.append(restoreButton,download,remove);card.append(tag,date,summary,actions);list.appendChild(card);
  });
 }catch(e){document.getElementById('historyMessage').textContent='El historial no se pudo leer. Descarga una copia antes de modificarlo.'}
}
document.getElementById('historyButton').onclick=()=>{if(tiOpen)commitText();up();saveLocal();renderHistory();historyDialog.showModal()};
document.getElementById('historyClose').onclick=()=>historyDialog.close();
document.getElementById('saveVersion').onclick=()=>{if(saveLocal('Versión manual',true))notice('Versión guardada')};
document.getElementById('exportBackup').onclick=()=>{
 try{saveLocal();const raw=localStorage.getItem(HISTORY_KEY);const data=historyBlocked&&raw?raw:JSON.stringify({version:1,entries:mergeHistory(readHistory().entries,[historyEntry(captureState(),'Copia de seguridad')])},null,2);downloadBlob(new Blob([data],{type:'application/json'}),'pizarra-historial-'+new Date().toISOString().slice(0,10)+'.json')}catch(e){notice('No se pudo descargar la copia')}
};
const backupFile=document.getElementById('backupFile');document.getElementById('importBackup').onclick=()=>backupFile.click();
backupFile.onchange=async()=>{
 const file=backupFile.files[0];if(!file)return;
 try{const incoming=validateHistory(JSON.parse(await file.text()));if(historyBlocked)throw new Error('Descarga primero el historial que no se pudo leer.');const current=readHistory();current.entries=mergeHistory(current.entries,incoming.entries);localStorage.setItem(HISTORY_KEY,JSON.stringify(current));renderHistory();notice('Copia importada; elige una versión para restaurar')}catch(e){document.getElementById('historyMessage').textContent=e.message||'No se pudo importar la copia'}finally{backupFile.value=''}
};
try{
 const data=readHistory(),latest=data.entries.at(-1);
 if(latest){applySavedState(latest.state);saveStatus.textContent='Recuperado · '+new Date(latest.at).toLocaleTimeString('es',{hour:'2-digit',minute:'2-digit'});notice('Tu último trabajo se ha recuperado')}
 const state=captureState();lastContent=JSON.stringify({pages:state.pages,textDraft:state.textDraft,formulaDraft:state.formulaDraft,zoom:state.zoom,fontFamily:state.fontFamily,textColor:state.textColor,textBold:state.textBold});
}catch(e){historyBlocked=true;saveStatus.classList.add('error');saveStatus.textContent='Historial no disponible'}
historyReady=true;
// Save synchronously after application handlers, not only when a tab closes.
['click','input','change','keydown','pointerup','pointercancel'].forEach(name=>document.addEventListener(name,()=>saveLocal()));
board.addEventListener('pointermove',()=>{if(drawing&&Date.now()-lastPointerSave>1000){lastPointerSave=Date.now();saveLocal()}});
window.addEventListener('pagehide',()=>saveLocal());
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='hidden')saveLocal()});
window.addEventListener('storage',e=>{if(e.key===HISTORY_KEY){if(historyDialog.open)renderHistory();notice('El historial se actualizó en otra pestaña')}});

