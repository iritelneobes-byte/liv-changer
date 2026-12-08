/* Mobil 3D low-poly ringan: Canvas 2D, tanpa library, gambar ulang hanya saat digeser. */
(function(root){
  function extrude(prof,w,taper){ // prof: [[x,y]...] sisi; taper(y)->skala lebar
    var n=prof.length,F=[],L=[],R=[];
    prof.forEach(function(p){var s=taper?taper(p[1]):1;L.push([p[0],p[1],w*s]);R.push([p[0],p[1],-w*s])});
    F.push({v:L,k:'cap'});F.push({v:R.slice().reverse(),k:'cap'});
    for(var i=0;i<n;i++){var j=(i+1)%n;F.push({v:[L[i],R[i],R[j],L[j]],k:'e'+i})}
    return F;
  }
  function wheel(cx,cz,r,wd){
    var F=[],N=10,o=cz>0?1:-1,a=[],b=[];
    for(var i=0;i<N;i++){var t=i/N*Math.PI*2,x=cx+Math.cos(t)*r,y=r+Math.sin(t)*r;a.push([x,y,cz+o*wd]);b.push([x,y,cz-o*wd*0.2])}
    var O=[cx,r,cz-o*.3];F.push({v:a,c:'tire',o:O});
    var h=[];for(i=0;i<N;i++){var t2=i/N*Math.PI*2;h.push([cx+Math.cos(t2)*r*.62,r+Math.sin(t2)*r*.62,cz+o*(wd+.005)])}
    F.push({v:h,c:'rim',o:O,top:1});
    for(i=0;i<N;i++){var j=(i+1)%N;F.push({v:[a[i],a[j],b[j],b[i]],c:'tire',o:[cx,r,cz]})}
    return F;
  }
  function build(){
    var body=[[-2.2,.28],[-2.26,.56],[-2.12,.74],[-.95,.86],[1.25,.9],[2.12,.86],[2.22,.6],[2.18,.3]];
    var cab=[[-.95,.86],[-.22,1.32],[.82,1.32],[1.32,.9]];
    var F=[];
    extrude(body,.86,null).forEach(function(f){f.c='paint';f.o=[0,.55,0];F.push(f)});
    extrude(cab,.8,function(y){return y>1.2?.86:1}).forEach(function(f){
      f.c=f.k==='cap'?'glass':(f.k==='e0'||f.k==='e2')?'glass':f.k==='e3'?'none':'paint';
      f.o=[.2,1.0,0];if(f.c!=='none')F.push(f)});
    // lampu
    F.push({v:[[-2.235,.6,.82],[-2.235,.6,.5],[-2.18,.7,.5],[-2.18,.7,.82]],c:'head',o:[0,.55,0],top:1});
    F.push({v:[[-2.235,.6,-.5],[-2.235,.6,-.82],[-2.18,.7,-.82],[-2.18,.7,-.5]],c:'head',o:[0,.55,0],top:1});
    F.push({v:[[2.2,.62,-.82],[2.2,.62,-.45],[2.15,.78,-.45],[2.15,.78,-.82]],c:'tail',o:[0,.55,0],top:1});
    F.push({v:[[2.2,.62,.45],[2.2,.62,.82],[2.15,.78,.82],[2.15,.78,.45]],c:'tail',o:[0,.55,0],top:1});
    [[-1.4,.84],[-1.4,-.84],[1.4,.84],[1.4,-.84]].forEach(function(p){F=F.concat(wheel(p[0],p[1],.34,.07))});
    return F;
  }
  var MESH=build(),LIGHT=norm([-.35,.85,.45]);
  MESH.forEach(function(f){var n=norm(cross(sub(f.v[1],f.v[0]),sub(f.v[2],f.v[0]))),c=[0,0,0];f.v.forEach(function(p){c[0]+=p[0];c[1]+=p[1];c[2]+=p[2]});c=c.map(function(x){return x/f.v.length});
    var d=sub(c,f.o);if(n[0]*d[0]+n[1]*d[1]+n[2]*d[2]<0){n=[-n[0],-n[1],-n[2]]}f.n=n;f.cen=c});
  function norm(v){var l=Math.hypot(v[0],v[1],v[2])||1;return[v[0]/l,v[1]/l,v[2]/l]}
  function sub(a,b){return[a[0]-b[0],a[1]-b[1],a[2]-b[2]]}
  function cross(a,b){return[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]}
  function View(cv,rgb,o){
    o=o||{};var ctx=cv.getContext('2d'),yaw=o.yaw!==undefined?o.yaw:-.75,pitch=o.pitch!==undefined?o.pitch:.32,me=this;
    var base={paint:rgb,glass:[46,58,74],tire:[14,16,20],rim:[200,200,195],head:[245,192,74],tail:[196,68,58]};
    function shade(c,d){var k=.38+.62*Math.max(0,d);return'rgb('+(c[0]*k|0)+','+(c[1]*k|0)+','+(c[2]*k|0)+')'}
    this.draw=function(){
      var dpr=Math.min(2,window.devicePixelRatio||1),W=cv.clientWidth,H=cv.clientHeight;
      if(cv.width!==W*dpr){cv.width=W*dpr;cv.height=H*dpr}
      ctx.setTransform(dpr,0,0,dpr,0,0);ctx.clearRect(0,0,W,H);
      var cy=Math.cos(yaw),sy=Math.sin(yaw),cp=Math.cos(pitch),sp=Math.sin(pitch),S=Math.min(W/5.2,H/2.6);
      function rot(p){var x=p[0]*cy+p[2]*sy,z=-p[0]*sy+p[2]*cy,y=p[1]-.6;return[x,y*cp-z*sp,y*sp+z*cp]}
      function prj(q){var f=8/(8-q[2]);return[W/2+q[0]*S*f,H*.55-q[1]*S*f]}
      var gy=rot([0,0,0]),gp=prj(gy);
      ctx.fillStyle='rgba(0,0,0,.5)';ctx.beginPath();ctx.ellipse(gp[0],gp[1],S*(1.6+.8*Math.abs(cy)),S*(.25+.55*Math.abs(sy))*Math.max(.3,sp*1.8),0,0,7);ctx.fill();
      var list=[];
      MESH.forEach(function(f){
        var n=rot([f.n[0],f.n[1]+.6,f.n[2]]);if(n[2]<=0.01&&!f.top)return;if(f.top&&n[2]<=0)return;
        var P=f.v.map(function(p){return prj(rot(p))}),d=rot(f.cen)[2]+(f.top?.02:0);
        list.push({P:P,d:d,c:shade(base[f.c],f.n[0]*LIGHT[0]+f.n[1]*LIGHT[1]+f.n[2]*LIGHT[2]),g:f.c==='glass'});
      });
      list.sort(function(a,b){return a.d-b.d});
      list.forEach(function(t){ctx.beginPath();ctx.moveTo(t.P[0][0],t.P[0][1]);for(var i=1;i<t.P.length;i++)ctx.lineTo(t.P[i][0],t.P[i][1]);ctx.closePath();ctx.fillStyle=t.c;ctx.fill();ctx.strokeStyle=t.g?'rgba(255,255,255,.18)':'rgba(0,0,0,.18)';ctx.lineWidth=.6;ctx.stroke()});
    };
    var raf=0;function req(){if(!raf)raf=requestAnimationFrame(function(){raf=0;me.draw()})}
    var px=null,py=null;
    cv.addEventListener('pointerdown',function(e){px=e.clientX;py=e.clientY;cv.setPointerCapture(e.pointerId)});
    cv.addEventListener('pointermove',function(e){if(px===null)return;yaw-=(e.clientX-px)*.012;pitch=Math.max(.05,Math.min(.75,pitch+(e.clientY-py)*.006));px=e.clientX;py=e.clientY;req()});
    cv.addEventListener('pointerup',function(){px=null});cv.addEventListener('pointercancel',function(){px=null});
    this.get=function(){return{yaw:yaw,pitch:pitch}};
    this.set=function(y,p){yaw=y;if(p!==undefined)pitch=p;me.draw()};
    me.draw();
  }
  root.Car3D=View;
})(this);
