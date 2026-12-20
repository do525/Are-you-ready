/* Neon Kart Race: baanversiering, voertuigen en overzichtskaart. */
(function(){
  function polygon(ctx,points,color){
    if(points.some(p=>!p))return;
    ctx.beginPath();ctx.moveTo(points[0].x,points[0].y);
    points.slice(1).forEach(p=>ctx.lineTo(p.x,p.y));ctx.closePath();ctx.fillStyle=color;ctx.fill();
  }
  window.drawNeonScenery=(ctx,proj,geom,focus,t,half)=>{
    const step=22,base=Math.floor(focus/step);
    const props=[];
    for(let n=base-1;n<=base+8;n++){
      const p=geom.pos(n*step),seed=Math.abs(Math.sin(n*17.37));
      for(const side of [-1,1]){
        const off=side*(half+4+seed*3);
        const point=proj(p.x+p.nx*off,p.z+p.nz*off,0);
        if(point)props.push({d:point.d,p,side,n,seed,point});
      }
    }
    props.sort((a,b)=>b.d-a.d);
    for(const o of props){
      const {p,side,n,seed,point}=o;
      if(point.d<4)continue;
      const scale=Math.min(120,Math.max(1,Math.abs(point.y)*.035+12)/(1+point.d*.015));
      const x=point.x,y=point.y;
      ctx.save();
      ctx.fillStyle='#132038';ctx.fillRect(x-scale*.16,y-scale*.9,scale*.32,scale*.9);
      ctx.fillStyle=t.edge;ctx.shadowColor=t.edge;ctx.shadowBlur=scale*.2;
      ctx.fillRect(x-scale*.11,y-scale*.82,scale*.22,scale*.12);
      ctx.shadowBlur=0;ctx.fillStyle='#7d9bb4';ctx.fillRect(x-scale*.22,y-scale*.96,scale*.44,scale*.07);
      if(Math.abs(n)%3===0){
        const off=side*(half+17+seed*11),q=proj(p.x+p.nx*off,p.z+p.nz*off,0);
        if(q){
          const h=scale*(2.5+seed*3),w=scale*.8,bx=q.x-w/2,by=q.y-h;
          polygon(ctx,[{x:bx,y:q.y},{x:bx,y:by},{x:bx+w,y:by-w*.2},{x:bx+w,y:q.y}], '#24304f');
          polygon(ctx,[{x:bx+w,y:q.y},{x:bx+w,y:by-w*.2},{x:bx+w*1.35,y:by},{x:bx+w*1.35,y:q.y-w*.14}], '#151d37');
          ctx.fillStyle=t.edge;
          for(let row=1;row<8;row++)for(let col=0;col<3;col++){
            if((row*7+col*3+Math.abs(n))%4===0)continue;
            ctx.globalAlpha=.4+seed*.5;ctx.fillRect(bx+w*(.12+col*.26),by+h*row/9,w*.14,h*.035);
          }
          ctx.globalAlpha=1;
          ctx.fillStyle='#f9d971';ctx.fillRect(bx+w*.15,by-h*.035,w*.7,h*.025);
        }
      }
      ctx.restore();
    }
    for(let n=base+1;n<=base+7;n++){
      if(((n%4)+4)%4!==0)continue;
      const p=geom.pos(n*step),at=(off,y)=>proj(p.x+p.nx*off,p.z+p.nz*off,y);
      const l=at(-half-1,0),r=at(half+1,0),lt=at(-half-1,6),rt=at(half+1,6);
      if(!l||!r||!lt||!rt)continue;
      ctx.save();ctx.strokeStyle='#25334f';ctx.lineWidth=Math.max(2,lt.d?18/lt.d:3);
      ctx.beginPath();ctx.moveTo(l.x,l.y);ctx.lineTo(lt.x,lt.y);ctx.lineTo(rt.x,rt.y);ctx.lineTo(r.x,r.y);ctx.stroke();
      ctx.strokeStyle=t.edge;ctx.shadowColor=t.edge;ctx.shadowBlur=7;ctx.lineWidth=Math.max(1,7/lt.d);
      ctx.beginPath();ctx.moveTo(lt.x,lt.y);ctx.lineTo(rt.x,rt.y);ctx.stroke();ctx.restore();
    }
  };
  window.drawNeonKart=(ctx,v,car,width,focal,uid)=>{
    const s=Math.max(5,Math.min(focal*2.7/v.d,width*.34)),x=v.x,y=v.y;
    ctx.save();ctx.translate(x,y);
    ctx.fillStyle='#0008';ctx.beginPath();ctx.ellipse(0,0,s*.66,s*.13,0,0,Math.PI*2);ctx.fill();
    for(const side of [-1,1]){
      const xx=side*s*.44;
      ctx.fillStyle='#101421';ctx.beginPath();ctx.ellipse(xx,-s*.13,s*.14,s*.23,0,0,Math.PI*2);ctx.fill();
      ctx.fillStyle='#72819c';ctx.beginPath();ctx.ellipse(xx,-s*.13,s*.055,s*.12,0,0,Math.PI*2);ctx.fill();
    }
    polygon(ctx,[{x:-s*.39,y:-s*.28},{x:-s*.27,y:-s*.49},{x:s*.26,y:-s*.49},{x:s*.42,y:-s*.28},{x:s*.32,y:-s*.06},{x:-s*.32,y:-s*.06}],car.color);
    polygon(ctx,[{x:-s*.39,y:-s*.28},{x:-s*.27,y:-s*.37},{x:s*.27,y:-s*.37},{x:s*.42,y:-s*.28},{x:s*.30,y:-s*.18},{x:-s*.30,y:-s*.18}],'#ffffff40');
    ctx.fillStyle='#151c31';ctx.fillRect(-s*.22,-s*.48,s*.44,s*.12);
    ctx.fillStyle='#e7eaf3';ctx.beginPath();ctx.arc(0,-s*.57,s*.19,0,Math.PI*2);ctx.fill();
    ctx.fillStyle='#223453';ctx.fillRect(-s*.16,-s*.60,s*.32,s*.11);
    ctx.fillStyle=car.color;ctx.fillRect(-s*.33,-s*.14,s*.66,s*.07);
    ctx.fillStyle='#ff537b';ctx.shadowColor='#ff305a';ctx.shadowBlur=s*.18;
    ctx.fillRect(-s*.30,-s*.19,s*.12,s*.07);ctx.fillRect(s*.18,-s*.19,s*.12,s*.07);
    ctx.shadowBlur=0;
    if(car.uid!==uid&&v.d<65){ctx.font='bold '+Math.max(10,Math.min(19,s*.2))+'px sans-serif';ctx.textAlign='center';ctx.fillStyle='#fff';ctx.fillText(car.name,0,-s*.88);}
    ctx.restore();
  };
  const maps=new WeakMap();
  window.drawNeonMap=(ctx,geom,cars,w,h)=>{
    let m=maps.get(geom);
    if(!m){
      const pts=Array.from({length:100},(_,i)=>geom.pos(geom.length*i/100));
      const xs=pts.map(p=>p.x),zs=pts.map(p=>p.z),minX=Math.min(...xs),minZ=Math.min(...zs);
      m={pts,minX,minZ,dx:Math.max(...xs)-minX,dz:Math.max(...zs)-minZ};maps.set(geom,m);
    }
    const size=Math.min(w*.23,120),height=size*.72,left=w-size-10,top=10;
    if(size<50)return;
    const pos=p=>({x:left+7+(p.x-m.minX)/m.dx*(size-14),y:top+7+(p.z-m.minZ)/m.dz*(height-14)});
    ctx.save();ctx.fillStyle='#0d142bdc';ctx.fillRect(left,top,size,height);ctx.strokeStyle='#7195bd';ctx.strokeRect(left,top,size,height);
    ctx.beginPath();m.pts.forEach((p,i)=>{const q=pos(p);if(!i)ctx.moveTo(q.x,q.y);else ctx.lineTo(q.x,q.y);});
    ctx.closePath();ctx.strokeStyle='#88a8bb';ctx.lineWidth=Math.max(2,w/500);ctx.stroke();
    cars.forEach(c=>{const p=pos(geom.pos(c.distance));ctx.fillStyle=c.color;ctx.beginPath();ctx.arc(p.x,p.y,Math.max(2,w/280),0,Math.PI*2);ctx.fill();});
    ctx.restore();
  };
})();
