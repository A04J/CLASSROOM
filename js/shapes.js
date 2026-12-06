/* Catálogo de formas y color de resaltado (se carga antes de app.js). */
(function(){
  function poly(pts,open){return function(c,x,y,w,h){c.beginPath();pts.forEach(function(p,i){c[i?'lineTo':'moveTo'](x+p[0]*w,y+p[1]*h)});if(!open)c.closePath();c.stroke()}}
  function reg(n,rot){var a=[];for(var i=0;i<n;i++){var t=rot+i*2*Math.PI/n;a.push([.5+.5*Math.cos(t),.5+.5*Math.sin(t)])}return a}
  var star=[];for(var i=0;i<10;i++){var r=i%2?.2:.5,t=-Math.PI/2+i*Math.PI/5;star.push([.5+r*Math.cos(t)*1,.5+r*Math.sin(t)*1])}
  var P={
    triangle:poly([[.5,0],[1,1],[0,1]]),rtriangle:poly([[0,0],[1,1],[0,1]]),diamond:poly([[.5,0],[1,.5],[.5,1],[0,.5]]),
    pentagon:poly(reg(5,-Math.PI/2)),hexagon:poly(reg(6,0)),star:poly(star),parallelogram:poly([[.25,0],[1,0],[.75,1],[0,1]]),
    trapezoid:poly([[.2,0],[.8,0],[1,1],[0,1]]),cross:poly([[.35,0],[.65,0],[.65,.35],[1,.35],[1,.65],[.65,.65],[.65,1],[.35,1],[.35,.65],[0,.65],[0,.35],[.35,.35]]),
    check:poly([[.05,.55],[.38,.9],[.95,.1]],true),
    rrect:function(c,x,y,w,h){c.beginPath();c.roundRect?c.roundRect(x,y,w,h,Math.min(w,h)*.22):c.rect(x,y,w,h);c.stroke()},
    heart:function(c,x,y,w,h){c.beginPath();c.moveTo(x+.5*w,y+.92*h);c.bezierCurveTo(x+.02*w,y+.55*h,x+.08*w,y+.02*h,x+.5*w,y+.28*h);c.bezierCurveTo(x+.92*w,y+.02*h,x+.98*w,y+.55*h,x+.5*w,y+.92*h);c.stroke()},
    cylinder:function(c,x,y,w,h){var e=h*.14;c.beginPath();c.ellipse(x+w/2,y+e,w/2,e,0,0,Math.PI*2);c.moveTo(x,y+e);c.lineTo(x,y+h-e);c.ellipse(x+w/2,y+h-e,w/2,e,0,Math.PI,0,true);c.lineTo(x+w,y+e);c.stroke()},
    cube:function(c,x,y,w,h){var d=Math.min(w,h)*.3;c.beginPath();c.rect(x,y+d,w-d,h-d);c.moveTo(x,y+d);c.lineTo(x+d,y);c.lineTo(x+w,y);c.lineTo(x+w,y+h-d);c.lineTo(x+w-d,y+h);c.moveTo(x+w-d,y+d);c.lineTo(x+w,y);c.stroke()},
    darrow:function(c,x,y,w,h,it){var a=Math.atan2(it.y2-it.y1,it.x2-it.x1),L=10+it.size*3;c.beginPath();c.moveTo(it.x1,it.y1);c.lineTo(it.x2,it.y2);[[it.x2,it.y2,1],[it.x1,it.y1,-1]].forEach(function(p){var b=a+(p[2]<0?Math.PI:0);c.moveTo(p[0],p[1]);c.lineTo(p[0]-L*Math.cos(b-.4),p[1]-L*Math.sin(b-.4));c.moveTo(p[0],p[1]);c.lineTo(p[0]-L*Math.cos(b+.4),p[1]-L*Math.sin(b+.4))});c.stroke()}
  };
  window.SHAPE_PATHS=P;
  window.SHAPE_LABELS={line:'Línea',arrow:'Flecha',darrow:'Flecha doble',circle:'Círculo / elipse',rect:'Rectángulo',rrect:'Rectángulo redondeado',triangle:'Triángulo',rtriangle:'Triángulo rectángulo',diamond:'Rombo',pentagon:'Pentágono',hexagon:'Hexágono',star:'Estrella',parallelogram:'Paralelogramo',trapezoid:'Trapecio',cross:'Cruz',check:'Check',heart:'Corazón',cylinder:'Cilindro',cube:'Cubo',axes:'Plano cartesiano'};
  window.SHAPE_KINDS=Object.keys(window.SHAPE_LABELS);
  window.hlColor='#ffff00';
})();
