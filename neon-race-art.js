/* Circuit en achtervolgingscamera. Voertuigen en bestuurders komen uit race-models.cjs. */
window.KartArt=(()=>{
  const {clamp,HALF,tracks}=Circuits;
  const asset=name=>'assets/spotlight/'+name+'.webp';
  function load(name){const im=new Image();im.src=asset(name);return im;}
  const karts=load('karts'),heads=load('rijders'),worlds=[];
  const image=i=>worlds[i]??=load('circuit-'+i);
  function paint(driver,kart){
    return `<span class="nr-model" aria-hidden="true" style="--vehicle:${kart*20}%">
      <span class="nr-head" style="--face-x:${(driver%5)*200/9}%;--face-y:${Math.floor(driver/5)*20}%"></span></span>`;
  }
  function mapPath(t){
    if(t.outline)return t.outline;
    const xs=t.path.map(p=>p.x),ys=t.path.map(p=>p.z),l=Math.min(...xs),b=Math.max(...ys);
    const dx=Math.max(...xs)-l,dz=b-Math.min(...ys),scale=Math.min(106/dx,72/dz);
    const point=p=>[60+(p.x-l-dx/2)*scale,44+(b-p.z-dz/2)*scale];
    const path=new Path2D();t.path.forEach((v,i)=>{if(i%4===0)path.lineTo(...point(v));});path.closePath();
    return t.outline={path,point};
  }
  function map(ctx,t,w,cars=[],uid){
    const {path,point}=mapPath(t);
    ctx.save();ctx.scale(w/120,w/120);
    ctx.lineJoin='round';
    ctx.lineWidth=10;ctx.strokeStyle='#130d30bc';ctx.stroke(path);
    ctx.lineWidth=6;ctx.strokeStyle=cars.length?'#fdfaff':t.edge;ctx.stroke(path);
    ctx.lineWidth=2;ctx.strokeStyle='#ffffffb5';ctx.stroke(path);
    const [x,y]=point(t.pos(0));
    ctx.fillStyle='#ffda47';ctx.fillRect(x-5,y-3,10,6);
    for(const c of [...cars].sort((a,b)=>Number(a.uid===uid)-Number(b.uid===uid))){
      const mine=c.uid===uid;
      ctx.beginPath();ctx.arc(...point(t.pos(c.distance)),mine?6:4,0,Math.PI*2);
      ctx.fillStyle=mine?'#ffde40':c.color;ctx.fill();ctx.strokeStyle=mine?'#311333':'#fff';ctx.lineWidth=1.6;ctx.stroke();
    }
    ctx.restore();
  }
  function preview(canvas,i){map(canvas.getContext('2d'),tracks[i],canvas.width);}
  function fill(ctx,points,color){
    if(points.some(p=>!p))return;
    ctx.fillStyle=color;ctx.beginPath();
    for(const p of points)ctx.lineTo(p.x,p.y);
    ctx.closePath();ctx.fill();
  }
  function sky(ctx,w,h,t,focus,horizon){
    const im=image(t.index);
    ctx.fillStyle=t.ground;ctx.fillRect(0,0,w,h);
    if(!im.naturalWidth)return;
    const yaw=Math.atan2(focus.dx,focus.dz);
    const dw=Math.max(w*1.15,horizon*4.12),dh=horizon*1.05;
    const x=(w-dw)*(.5-.42*Math.sin(yaw));
    ctx.drawImage(im,x,0,dw,dh);
    const glow=ctx.createLinearGradient(0,horizon*.91,0,horizon*1.12);
    glow.addColorStop(0,t.ground+'00');glow.addColorStop(.71,t.ground);glow.addColorStop(1,t.ground);
    ctx.fillStyle=glow;ctx.fillRect(0,horizon*.91,w,horizon*.23);
  }
  function prop(ctx,x,y,r,t,i){
    if(r<1)return;
    ctx.save();ctx.translate(x,y);ctx.scale(r,r);
    const ellipse=(x,y,w,h,color,angle=0)=>{
      ctx.fillStyle=color;ctx.beginPath();ctx.ellipse(x,y,w,h,angle,0,Math.PI*2);ctx.fill();
    };
    ellipse(.18,0,1.08,.23,'#191a463d');
    ctx.fillStyle='#503550';ctx.fillRect(-.13,-2,.26,2);
    if(t.index===0||t.index===4){
      const wood=ctx.createLinearGradient(-.2,0,.2,0);wood.addColorStop(0,'#67364a');wood.addColorStop(.55,'#dd8047');wood.addColorStop(1,'#ffb751');
      ctx.fillStyle=wood;ctx.fillRect(-.17,-2.16,.33,2.1);
      for(let j=0;j<7;j++){ctx.fillStyle='#65394366';ctx.fillRect(-.17,-2.1+j*.309,.33,.06);}
      for(const side of [-1,1])for(let j=0;j<3;j++){
        ctx.save();ctx.translate(0,-2.23);ctx.scale(side,1);ctx.rotate(-.8+j*.56);
        const leaf=ctx.createLinearGradient(0,-.8,0,.42);
        leaf.addColorStop(0,'#c7fc39');leaf.addColorStop(.5,j===2?'#009c65':'#65db26');leaf.addColorStop(1,'#007750');
        ctx.fillStyle=leaf;ctx.beginPath();ctx.moveTo(0,0);ctx.bezierCurveTo(.36,-.87,1.42,-.8,1.84,.32);
        ctx.quadraticCurveTo(1,-.28,0,.19);ctx.fill();
        ctx.beginPath();ctx.moveTo(0,0);ctx.quadraticCurveTo(.96,-.76,1.84,.32);
        ctx.strokeStyle='#e7ffd05a';ctx.lineWidth=.043;ctx.stroke();ctx.restore();
      }
      ellipse(-.11,-2.17,.23,.26,'#904327');ellipse(.19,-2.07,.2,.26,'#ad592e');
    }else if(t.index===1){
      ctx.fillStyle='#fff3c0';ctx.fillRect(-.113,-1.92,.226,1.94);
      ellipse(0,-2.24,1,1,'#e93481');
      ctx.strokeStyle='#ffedd9';ctx.lineWidth=.21;ctx.beginPath();
      for(let q=0;q<15;q+=.33)ctx.lineTo(Math.cos(q)*q*.061,-2.24+Math.sin(q)*q*.061);
      ctx.stroke();
    }else if(t.index===3||t.index===7){
      const high=2+Math.abs(i%5)*.8;
      ctx.fillStyle=t.index===3?'#a14336':'#201847';ctx.fillRect(-.88,-high,1.76,high);
      ctx.fillStyle=t.index===3?'#f99549':'#554397';ctx.fillRect(.31,-high,.57,high);
      ctx.fillStyle=t.edge;
      for(let j=1;j<high*2;j++)ctx.fillRect(-.87,-j*.47,1.04,.138);
    }else{
      for(let j=-1;j<2;j++){
        ctx.save();ctx.translate(j*.43,0);ctx.rotate(j*.31);
        const y=j?-1.98:-3.24;
        fill(ctx,[{x:-.53,y:-.04},{x:-.43,y:y*.68},{x:0,y},{x:.46,y:y*.68},{x:.54,y:0}],t.edge);
        fill(ctx,[{x:0,y:0},{x:0,y},{x:.46,y:y*.68},{x:.54,y:0}],'#2809496b');
        fill(ctx,[{x:-.43,y:y*.68},{x:0,y},{x:0,y:y*.54}],'#fff9');ctx.restore();
      }
    }
    ctx.restore();
  }
  function road(ctx,t,D,project,f,w){
    const step=2, base=Math.floor(D/step),off=(p,x,h=0)=>project(p.x+p.nx*x,p.z+p.nz*x,h);
    const half=HALF;
    const lane=(p,q,a,b,color,h=0)=>fill(ctx,[off(p,a,h),off(p,b,h),off(q,b,h),off(q,a,h)],color);
    const near=base-6;
    for(let i=base+76;i>=near;i--){
      const m=i*step,p=t.pos(m+step+.025),q=t.pos(m);
      const stripe=(i&2)!==0;
      lane(p,q,-half-1.6,half+1.6,stripe?'#fff5cd':t.edge);
      lane(p,q,-half-.16,half+.16,'#fff9ea');
      lane(p,q,-half,half,t.road);
      if(i&1)lane(p,q,-half,half,'#15132613');
      for(const x of [-4,0,4])lane(p,q,x-.88,x+.88,'#0a0a210d');
      if(i%5<2)for(const x of [-2.2,2.2])lane(p,q,x-.064,x+.064,'#fffae7bc');
      const abs=(m+t.length*2)%t.length;
      if(abs<3.99)for(let k=0;k<14;k++)lane(p,q,-half+k*half/7,-half+(k+1)*half/7,(k+i)%2?'#f7f3ff':'#211738');
      for(const side of [-1,1]){
        const v=side*(half+1.68);
        fill(ctx,[off(p,v),off(p,v,.72),off(q,v,.72),off(q,v)],stripe?'#221738':'#393253');
        lane(p,q,v-.14,v+.14,t.edge,.72);
        if(i%3===0)fill(ctx,[off(p,v,.28),off(p,v,.43),off(q,v,.43),off(q,v,.28)],'#fff9e2');
      }
    }
    for(const pad of t.pads){
      const delta=(pad.s-D+t.length*2+10)%t.length-10;
      if(delta>135)continue;
      const center=D+delta,p=t.pos(center+2.25),q=t.pos(center-2.25),x=pad.lane;
      lane(p,q,x-1.64,x+1.64,pad.jump?'#f02482':'#ffb20c');
      for(let j=-1;j<=1;j++){
        const a=t.pos(center+j*1.35+.7),b=t.pos(center+j*1.35-.13),c=t.pos(center+j*1.35-.69);
        for(const v of [-1.4,1.4])fill(ctx,[off(a,x),off(b,x+v),off(c,x+v),off(b,x)],'#fffbdc');
      }
    }
    for(let i=Math.floor((D+120)/12);i>=(D-9)/12;i--){
      const p=t.pos(i*12);
      for(const side of [-1,1]){
        const point=off(p,side*(half+5+Math.abs(i%4)));
        if(point&&point.d>4&&point.x>-w*.15&&point.x<w*1.15)prop(ctx,point.x,point.y,f*1.92/point.d,t,i);
        const bend=t.curve(i*12+4);
        if(side*bend<-.013){
          const sign=off(p,side*(half+2.32),1.6);
          if(sign&&sign.d>4){
            const r=f*1.74/sign.d;ctx.save();ctx.translate(sign.x,sign.y);ctx.scale(-side*r,r);
            ctx.fillStyle='#221434';ctx.fillRect(-.07,0,.14,.94);ctx.fillStyle='#ffdc3c';
            ctx.beginPath();ctx.roundRect(-.78,-.44,1.56,.88,.13);ctx.fill();
            ctx.strokeStyle='#301432';ctx.lineWidth=.075;ctx.stroke();
            ctx.lineWidth=.16;
            for(const x of [-.51,0]){ctx.beginPath();ctx.moveTo(x,-.29);ctx.lineTo(x+.34,0);ctx.lineTo(x,.29);ctx.stroke();}
            ctx.restore();
          }
        }
      }
    }
    const start=Math.ceil((D-9)/t.length)*t.length;
    if(start-D<99){
      const a=t.pos(start),l=off(a,-half-1,6.6),r=off(a,half+1,6.6);
      if(l&&r&&l.d>4&&r.d>4){
        for(const v of [-half-1,half+1])fill(ctx,[off(a,v-.24),off(a,v+.24),off(a,v+.24,7),off(a,v-.24,7)],'#251c41');
        fill(ctx,[l,r,off(a,half+1,5.08),off(a,-half-1,5.08)],'#211432');
        for(let i=0;i<20;i++)for(let j=0;j<2;j++){
          const x=(i/10-1)*(half+1),y=5.1+j*.74,b=x+(half+1)*.1;
          if((i+j)%2)fill(ctx,[off(a,x,y),off(a,b,y),off(a,b,y+.74),off(a,x,y+.74)],'#fffbea');
        }
      }
    }
  }

  function racer(ctx,car,v,f,h,now,own,reduced){
    const size=f*3.71/v.d;
    const jump=car.air?Math.sin(car.air/.76*Math.PI):0;
    ctx.save();ctx.translate(v.x,v.y);
    ctx.fillStyle='#0c052877';ctx.beginPath();ctx.ellipse(0,0,size*.354,size*.1,0,0,Math.PI*2);ctx.fill();
    ctx.translate(0,-size*(jump*.37+.81));
    const turn=car.turn||0;
    if(!reduced)ctx.rotate(turn*.043);
    if((car.push>0||car.turbo||car.slip>.8)&&!car.finish){
      for(const side of [-1,1]){
        const end=(reduced?.96:1.04+Math.sin(now*.043)*.054)*size;
        const x=side*size*.089;
        ctx.fillStyle=car.turbo?'#60f3ff':'#ff922f';ctx.beginPath();
        ctx.moveTo(x-size*.055,size*.69);ctx.lineTo(x+size*.055,size*.69);ctx.lineTo(x,end);ctx.fill();
        ctx.fillStyle='#fffccf';ctx.beginPath();ctx.ellipse(x,size*.795,size*.032,size*.084,0,0,Math.PI*2);ctx.fill();
      }
    }
    const idx=Math.abs(turn)<.22?1:car.drift>.22?3:2;
    ctx.save();if(turn>0)ctx.scale(-1,1);
    if(karts.naturalWidth)ctx.drawImage(karts,idx*380,car.kart*380,380,380,-size*.5,0,size,size);
    const head=car.driver*2+1;
    if(heads.naturalWidth)ctx.drawImage(heads,(head%10)*210,Math.floor(head/10)*210,210,210,-size*.28,size*.035,size*.56,size*.56);
    ctx.restore();
    if(car.drift>.05&&!reduced)for(let i=0;i<14;i++){
      const n=(now*.003+i*.15)%1;
      ctx.fillStyle=car.drift>.32?'#ffe04c':'#72faff';
      ctx.fillRect(size*((i%2?.28:-.28)-turn*n*.16),size*(.74+n*.23),size*.021,size*.043);
    }
    ctx.restore();
    if(v.d<54)return {name:car.name,own,x:v.x,y:v.y-size*(jump*.37+.81),size};
  }
  function drawNames(ctx,labels,h,w){
    const used=[];
    ctx.save();ctx.textAlign='center';ctx.textBaseline='middle';
    // Reserveer eerst plaats voor de eigen naam en stapel overlappende labels.
    for(const label of labels.reverse()){
      const {own,name,size}=label;
      const font=clamp(size*.097,Math.max(h*.023,11),h*.042);
      ctx.font='1000 '+font+'px Nunito, sans-serif';
      const text=name.length>15?name.slice(0,14)+'…':name;
      const box=Math.min(ctx.measureText(text).width+font*1.7,font*11,w*.36);
      const x=clamp(label.x,box/2+3,w-box/2-3);
      let y=label.y-font*.42;
      const hit=()=>used.some(b=>Math.abs(x-b.x)<(b.box+box)*.5+3&&Math.abs(y-b.y)<(b.font+font)*.94);
      while(y>h*.17&&hit())y-=font*1.92;
      if(y<h*.15||hit())continue;
      if(y<label.y-font){
        ctx.strokeStyle='#ffffffad';ctx.lineWidth=1.5;ctx.beginPath();
        ctx.moveTo(x,y);ctx.lineTo(label.x,label.y+font*.56);ctx.stroke();
      }
      used.push({x,y,box,font});
      ctx.fillStyle=own?'#ffde47':'#19132def';ctx.beginPath();ctx.roundRect(x-box/2,y-font*.84,box,font*1.68,font*.8);ctx.fill();
      ctx.fillStyle=own?'#251439':'white';ctx.fillText(text,x,y,box-font);
    }
    ctx.restore();
  }
  function frame(canvas,s,uid,now,delay=0){
    const dpr=Math.min(2,window.devicePixelRatio||1,1536/Math.max(1,canvas.clientWidth));
    const w=Math.max(1,Math.round(canvas.clientWidth*dpr)),h=Math.max(1,Math.round(canvas.clientHeight*dpr));
    if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h;}
    const ctx=canvas.getContext('2d'),t=tracks[s.track],mine=s.cars.find(c=>c.uid===uid)||Circuits.ordered(s.cars)[0];
    const distance=c=>Math.min(t.length*Circuits.LAPS-(c.glass>0?Circuits.STOP_MARGIN:0),
      c.distance+(s.phase==='racing'&&!c.finish?c.speed*delay:0));
    const D=distance(mine),cam=t.pos(D-13),look=t.pos(D+3);
    const mag=Math.hypot(look.x-cam.x,look.z-cam.z),fx=(look.x-cam.x)/mag,fz=(look.z-cam.z)/mag;
    const horizon=h*.38-clamp(64*dpr-h*.13,0,20*dpr),f=clamp(w*.79,h*.76,h*1.4);
    const ox=cam.x+cam.nx*mine.lane*.7,oz=cam.z+cam.nz*mine.lane*.7;
    const project=(x,z,y=0)=>{
      const dx=x-ox,dz=z-oz,d=dx*fx+dz*fz;
      return d<.45?null:{x:w*.5+(dx*fz-dz*fx)*f/d,y:horizon+(5.77*h-f*y)/d,d};
    };
    sky(ctx,w,h,t,look,horizon);
    road(ctx,t,D,project,f,w);
    const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
    if(!reduced&&(mine.turbo||mine.push>0)){
      ctx.strokeStyle='#fff8bf9c';ctx.lineWidth=2*dpr;ctx.beginPath();
      for(let j=0;j<24;j++){
        const a=j*2.4,r=.31+(now*.001+j*.14)%1*.55;
        ctx.moveTo(w*(.5+Math.cos(a)*r),h*(.5+Math.sin(a)*r));
        ctx.lineTo(w*(.5+Math.cos(a)*(r+.09)),h*(.5+Math.sin(a)*(r+.09)));
      }ctx.stroke();
    }
    const sprites=[],labels=[];
    for(const c of s.cars){
      const delta=(distance(c)-D+3*t.length+6)%t.length-6;
      if(delta>115||delta< -1.7)continue;
      const p=t.pos(D+delta),v=project(p.x+p.nx*c.lane,p.z+p.nz*c.lane);
      if(v&&v.d>6)sprites.push({c,v});
    }
    sprites.sort((a,b)=>a.c===mine?1:b.c===mine?-1:b.v.d-a.v.d);
    for(const {c,v} of sprites){
      if(c!==mine&&Math.abs(c.lane-mine.lane)<2.4&&v.d<17)continue;
      if(v.x<0||v.x>w)continue;
      const label=racer(ctx,c,v,f,h,now,c===mine,reduced);
      if(label)labels.push(label);
    }
    drawNames(ctx,labels,h,w);
    const width=Math.min(w*.24,h*.32,161*dpr);
    ctx.save();ctx.translate(w-width-12*dpr,11*dpr);
    ctx.fillStyle='#180c2b9c';ctx.beginPath();ctx.roundRect(0,0,width,width*.74,13*dpr);ctx.fill();
    map(ctx,t,width,s.cars,mine.uid);ctx.restore();
    return mine;
  }
  return {paint,frame,preview,asset,image};
})();