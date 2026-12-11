/* Preview livery 2D (peta cat) dari replay. Perkiraan, bukan salinan persis tampilan game. */
(function(root){
  var W=1024,K=W/2048,MAN=null,imgs={},UVK=[['gt86','gt86'],['180','180'],['ae86','ae86'],['e30','e30'],['e36','e36'],['fc','fc'],['fd','fd'],['is200','is200'],['jzx100','jzx100'],['miata','miata'],['r32','r32'],['s13','s13'],['s14','s14'],['s15','s15']];
  var MODES=['source-over','lighter','screen','multiply','multiply2x','lighten','darken','source-over'];
  function s16(v){return v>=32768?v-65536:v}
  function uvName(model){var m=String(model||'').toLowerCase();for(var i=0;i<UVK.length;i++)if(m.indexOf(UVK[i][0])===0)return UVK[i][1];return null}
  function parse(txt){
    var root=[],st=[root],last=null;
    txt.split('\n').forEach(function(ln){var t=ln.trim();
      if(t==='<'){st.push(last.kids);return}if(t==='>'){st.pop();return}if(t.length!==36)return;
      var h=function(a,b){return parseInt(t.slice(a,b),16)};
      last={id:h(0,4),px:s16(h(4,8)),py:s16(h(8,12)),sx:s16(h(12,16)),sy:s16(h(16,20)),rt:s16(h(20,24)),c:[h(24,26),h(26,28),h(28,30),h(30,32)],fl:h(32,36),kids:[]};
      st[st.length-1].push(last)});
    return root;
  }
  function need(nodes,set){nodes.forEach(function(n){if(n.id!==65535)set[n.id]=1;need(n.kids,set)})}
  function loadImg(src){return new Promise(function(res){if(imgs[src])return res(imgs[src]);var im=new Image();im.onload=function(){imgs[src]=im;res(im)};im.onerror=function(){res(null)};im.src=src})}
  function getMan(){return MAN?Promise.resolve(MAN):fetch('assets/manifest.json').then(function(r){return r.json()}).then(function(m){MAN=m;return m})}
  var tintCache={};
  function tinted(id,im,r,g,b){
    var k=id+'_'+r+'_'+g+'_'+b;if(tintCache[k])return tintCache[k];
    var c=document.createElement('canvas');c.width=im.width;c.height=im.height;var x=c.getContext('2d');
    x.drawImage(im,0,0);x.globalCompositeOperation='multiply';x.fillStyle='rgb('+r+','+g+','+b+')';x.fillRect(0,0,c.width,c.height);
    x.globalCompositeOperation='destination-in';x.drawImage(im,0,0);
    var n=0;for(var q in tintCache)n++;if(n>700)tintCache={};
    return tintCache[k]=c;
  }
  function draw(ctx,node,M,tint,inh,nomirror){
    var fl=node.fl;
    if(!nomirror){
      if(fl&4)draw(ctx,{id:node.id,px:node.px,py:node.py,sx:node.sx,sy:node.sy,rt:node.rt,c:node.c,fl:fl&~4,kids:node.kids},[-M[0],M[1],-M[2],M[3],-M[4]+W,M[5]],tint,inh,true);
      if(fl&2)draw(ctx,{id:node.id,px:node.px,py:node.py,sx:node.sx,sy:node.sy,rt:node.rt,c:node.c,fl:fl&~2,kids:node.kids},[M[0],-M[1],M[2],-M[3],M[4],-M[5]+W],tint,inh,true);
    }
    var a=node.rt*Math.PI/180,ca=Math.cos(a),sa=Math.sin(a),sx=node.sx/100,sy=node.sy/100;
    var la=ca*sx,lb=sa*sx,lc=-sa*sy,ld=ca*sy;
    var N=[M[0]*la+M[2]*lb,M[1]*la+M[3]*lb,M[0]*lc+M[2]*ld,M[1]*lc+M[3]*ld,M[0]*node.px+M[2]*node.py+M[4],M[1]*node.px+M[3]*node.py+M[5]];
    var own=fl>>8;
    if(node.id!==65535){
      var im=imgs['assets/d/'+node.id+'.png'];if(!im)return;
      var col=[tint[0]*node.c[0]/255,tint[1]*node.c[1]/255,tint[2]*node.c[2]/255,tint[3]*node.c[3]/255];
      if(col[3]<=0.003)return;
      var bm=own?own:inh,src=im;
      var r=Math.round(col[0]),g=Math.round(col[1]),b=Math.round(col[2]);
      if(r<255||g<255||b<255)src=tinted(node.id,im,r,g,b);
      ctx.setTransform(N[0],N[1],N[2],N[3],N[4],N[5]);ctx.globalAlpha=Math.min(1,col[3]/255);
      ctx.globalCompositeOperation=bm===4?'multiply':MODES[bm];
      ctx.drawImage(src,-im.width/2,-im.height/2);
      if(bm===4)ctx.drawImage(src,-im.width/2,-im.height/2);
      return;
    }
    var nt=(own===3||own===4)?[tint[0],tint[1],tint[2],tint[3]*node.c[3]/255]:[tint[0]*node.c[0]/255,tint[1]*node.c[1]/255,tint[2]*node.c[2]/255,tint[3]*node.c[3]/255];
    for(var i=0;i<node.kids.length;i++)draw(ctx,node.kids[i],N,nt,own?own:inh,false);
  }
  /* hasil: Promise<canvas>. txt = teks livery body dari FRLivery.format */
  function render(txt,model){
    var name=uvName(model);if(!name)return Promise.reject('nomodel');
    return getMan().then(function(m){
      if(!m.uv[name])throw 'nomodel';
      var tree=parse(txt),ids={};need(tree,ids);
      var ps=Object.keys(ids).filter(function(k){return m.decals[k]}).map(function(k){return loadImg('assets/d/'+k+'.png')});
      ps.push(loadImg('assets/uv/'+m.uv[name]));
      return Promise.all(ps).then(function(r){
        var uv=r[r.length-1];if(!uv)throw 'nomodel';
        var cv=document.createElement('canvas');cv.width=cv.height=W;var ctx=cv.getContext('2d');
        ctx.drawImage(uv,0,0,W,W);
        var d=ctx.getImageData(0,0,W,W),p=d.data;
        for(var i=0;i<p.length;i+=4){var l=(p[i]+p[i+1]+p[i+2])/3;if(l>31){p[i]=p[i+1]=p[i+2]=255}else{p[i]=p[i+1]=p[i+2]=51}}
        ctx.putImageData(d,0,0);
        var M0=[K,0,0,K,W/2,W/2];
        for(var j=0;j<tree.length;j++)draw(ctx,tree[j],M0,[255,255,255,255],0,false);
        ctx.setTransform(1,0,0,1,0,0);ctx.globalAlpha=1;ctx.globalCompositeOperation='source-over';
        return cv;
      });
    });
  }
  root.Livery2D={render:render,uvName:uvName};
})(this);
