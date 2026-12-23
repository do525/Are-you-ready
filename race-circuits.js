/* Alle afstanden in meters. De host berekent dezelfde stappen als de oefenrace. */
window.Circuits=(()=>{
  const HALF=6.4,LAPS=2;
  const clamp=(n,min,max)=>Math.min(max,Math.max(min,n));
  const types=[
    ['Bliksem','#ff414e',32,16,8,'Allround'],
    ['IJsstraal','#43c7ff',30,19,9.3,'Scherpe bochten'],
    ['Donder','#ffcb32',34,13,7.1,'Hoge topsnelheid'],
    ['Kikkerkick','#20da99',29,22,9.8,'Snelle start'],
    ['Komeet','#b276ff',33,15,8.5,'Sportief'],
    ['Vuurpijl','#ff8225',35,12,6.8,'Voor lange stukken']
  ].map(([name,color,speed,accel,grip,style])=>({name,color,speed,accel,grip,style}));
  // Gesloten Catmull-Rom-bochten, daarna op afgelegde afstand bemonsterd.
  function geometry(nodes){
    const path=[],lengths=[];let total=0;
    const at=i=>nodes[(i+nodes.length)%nodes.length];
    for(let i=0;i<nodes.length;i++){
      const points=[at(i-1),at(i),at(i+1),at(i+2)];
      for(let j=0;j<64;j++){
        const t=j/64;
        const coord=k=>{
          const [a,b,c,d]=points.map(v=>v[k]);
          return b+.5*t*((c-a)+t*((2*a-5*b+4*c-d)+t*(3*b-3*c+d-a)));
        };
        path.push({x:coord(0),z:coord(1)});
      }
    }
    path.push(path[0]);
    path.forEach((p,i)=>{
      if(i)total+=Math.hypot(p.x-path[i-1].x,p.z-path[i-1].z);
      lengths.push(total);
    });
    function pos(s){
      s=((s%total)+total)%total;
      let a=0,b=path.length-1;
      while(b-a>1){const m=(a+b)>>1;if(lengths[m]<=s)a=m;else b=m;}
      const p=path[a],q=path[b],ds=lengths[b]-lengths[a],dx=(q.x-p.x)/ds,dz=(q.z-p.z)/ds;
      return {x:p.x+(s-lengths[a])*dx,z:p.z+(s-lengths[a])*dz,dx,dz,nx:dz,nz:-dx};
    }
    function curve(s){
      const a=pos(s-7),b=pos(s+7);
      return (b.dx*a.dz-b.dz*a.dx)/14;
    }
    return {length:total,pos,curve,path};
  }
  const tracks=[
    ['Neonkust',1,'#27efdf','#11aabc','#354568',[[0,0],[0,105],[46,166],[139,156],[205,91],[193,12],[103,-56],[20,-63]]],
    ['Suikerstad',1,'#ff73be','#ffb19b','#714273',[[0,0],[0,87],[56,149],[134,132],[216,148],[266,75],[207,3],[130,32],[56,-64],[5,-67]]],
    ['IJsbreker',2,'#67f0ff','#bcdefc','#5271ad',[[0,0],[0,115],[58,168],[148,152],[235,97],[259,22],[217,-36],[158,-5],[84,-85],[12,-81]]],
    ['Rode kloof',2,'#ffb040','#ef9555','#754558',[[0,0],[0,123],[64,153],[139,80],[205,160],[281,136],[299,49],[241,-12],[113,-24],[35,-87]]],
    ['Junglesprong',2,'#b4ee36','#48aa61','#325055',[[0,0],[0,100],[74,156],[154,144],[213,202],[294,162],[266,97],[167,67],[232,-32],[142,-67],[89,-6],[5,-65]]],
    ['Paarse pieken',3,'#c686ff','#8855be','#493269',[[0,0],[0,95],[83,212],[177,197],[123,112],[205,68],[318,123],[354,40],[257,-31],[169,-13],[92,-113],[10,-80]]],
    ['Lavavallei',3,'#ff652d','#c7422e','#402f48',[[0,0],[0,111],[64,164],[144,98],[127,217],[230,235],[296,162],[249,99],[331,-12],[226,-49],[182,17],[70,-80],[9,-88]]],
    ['Sterrenstad',3,'#43dafb','#36235e','#251c54',[[0,0],[0,135],[64,200],[156,219],[202,163],[135,108],[225,61],[309,177],[393,117],[353,49],[403,-35],[283,-70],[162,-16],[86,-96],[8,-79]]]
  ].map(([name,level,edge,ground,road,nodes],index)=>{
    const g=geometry(nodes),n=5+level;
    const pads=Array.from({length:n},(_,i)=>({s:Math.round((i+.54)*g.length/n),lane:((i*2+index+1)%3-1)*3.3,jump:(i+index)%4===2||index===4&&i%2===1}));
    return {index,name,level,edge,ground,road,pads,...g};
  });
  const ordered=cars=>[...cars].sort((a,b)=>a.finish&&b.finish?a.finish-b.finish:a.finish?-1:b.finish?1:b.distance-a.distance);
  function grid(players){
    return players.map((p,i)=>({...p,color:types[p.kart].color,distance:-Math.floor(i/3)*4.2,lane:[0,-3.65,3.65][i%3],
      glass:100,parked:false,stopping:false,blocked:false,speed:0,side:0,energy:100,finish:0,air:0,push:0,drift:0,turn:0,slip:0,lapTime:0}));
  }
  function cpu(car,t){
    // Elke computerrijder kiest zijn eigen moment voor de drinkstop.
    if(car.glass>0 && car.distance>=t.length*(.71+(car.kart%3)*.28)){
      return car.parked?{drink:true}:{stop:true};
    }
    const pad=t.pads.find(p=>p.s>(car.distance+t.length)%t.length);
    const bend=t.curve(car.distance+14), style=car.skill;
    const aim=pad&&pad.s-(car.distance+t.length)%t.length<23*style&&Math.sin(pad.s+car.kart)<style-.5?pad.lane:
      Math.sin(car.distance*.044+car.kart)*2.1+clamp(bend*75,-2.5,2.5);
    const steer=(aim-car.lane)*.4-car.side*.104+bend*13;
    return {left:steer<-.34,right:steer>.34,gas:car.speed<(14+style*14),boost:car.energy>76&&Math.abs(bend)<.003&&style>.77};
  }
  function drive(car,keys,t,dt,all){
    const axis=Number.isFinite(keys.steer)?clamp(keys.steer,-1,1):0;
    const m=types[car.kart],dir=keys.left||keys.right?Number(!!keys.right)-Number(!!keys.left):axis;
    const prev=car.distance, bend=t.curve(prev+3);
    const off=Math.abs(car.lane)>HALF, drift=keys.drift&&!off&&car.speed>12&&Math.abs(bend)>.0035&&dir*bend>0;
    car.push=Math.max(0,car.push-dt);car.air=Math.max(0,car.air-dt);
    if(drift)car.drift=Math.min(1.7,car.drift+dt);
    else if(!keys.drift||off){
      if(!off&&car.drift>.32)car.push=Math.max(car.push,.42+car.drift*.68);
      car.drift=0;
    }
    const tow=all.some(o=>o!==car&&!o.finish&&o.distance-prev>2&&o.distance-prev<14&&Math.abs(o.lane-car.lane)<1.55);
    car.slip=clamp(car.slip+(tow?dt:-dt*2),0,1.3);
    const turbo=keys.boost&&!keys.brake&&!off&&car.energy>=1&&car.speed>4;
    car.turbo=!!turbo;
    car.energy=clamp(car.energy+(turbo?-31:keys.boost?0:6)*dt,0,100);
    const high=car.push>0||turbo;
    const max=off?16:m.speed+(high?12:car.slip>.8?4:0);
    const accel=keys.brake?-35:keys.gas||high?m.accel+(high?14:0):-7;
    car.speed=clamp(car.speed+(car.speed>max&&!keys.brake?-22:accel)*dt,0,Math.max(max,car.speed));
    car.turn+=(dir-car.turn)*(1-Math.exp(-dt*12));
    const roll=clamp(car.speed/17,0,1);
    const outward=clamp(bend*car.speed*car.speed*(.118+t.level*.026),-5.3,5.3);
    const steering=car.turn*m.grip*(drift?1.19:1);
    car.side+=((steering-outward)*roll-car.side)*(1-Math.exp(-dt*(t.index===2?4:8)));
    car.lane=clamp(car.lane+car.side*dt,-HALF-1.6,HALF+1.6);
    car.distance+=car.speed*dt*clamp(1+car.lane*bend,.86,1.12);
    for(const pad of t.pads){
      const at=pad.s+Math.max(0,Math.floor(prev/t.length))*t.length;
      if(prev<at&&car.distance>=at&&Math.abs(car.lane-pad.lane)<1.8){
        car.push=pad.jump?1.36:.97;
        if(pad.jump)car.air=.76;
        car.energy=Math.min(100,car.energy+14);
      }
    }
  }
  // Alleen de simulatie van de spelleider verandert de inhoud van het glas.
  const STOP_MARGIN=4;
  function park(car){
    car.parked=true;
    car.stopping=car.turbo=false;
    car.speed=car.side=car.turn=car.drift=car.slip=car.push=0;
  }
  function advance(car,keys,t,dt,all){
    const limit=t.length*LAPS-STOP_MARGIN;
    if(car.glass>0){
      // Reken ook met de buitenkant van een bocht bij het bepalen van de remweg.
      if(limit-car.distance<=car.speed**2*1.12/(2*35))car.blocked=true;
      if(car.parked){
        if(keys.drink){
          const level=car.glass-40*dt;
          car.glass=level<.0001?0:level;
          if(!car.glass)car.parked=car.blocked=false;
          return;
        }
        if(!keys.resume||car.blocked||keys.brake||keys.stop)return;
        car.parked=false;
      }
      if(keys.stop||car.blocked)car.stopping=true;
    }
    drive(car,car.stopping?{brake:true}:keys,t,dt,all);
    if(car.glass>0){
      if(car.distance>=limit){
        car.distance=limit;
        car.blocked=car.stopping=true;
        car.speed=0;
      }
      if(!car.speed&&!car.air&&(car.stopping||keys.brake||keys.gas===false))park(car);
    }
  }
  function tick(s,dt,keys){
    const t=tracks[s.track];s.elapsed+=dt;
    for(const car of s.cars){
      if(car.finish||car.dnf)continue;
      const prev=car.distance;
      advance(car,car.bot?cpu(car,t):keys(car),t,dt,s.cars);
      if(prev<t.length&&car.distance>=t.length)car.lapTime=s.elapsed;
      if(car.glass===0&&car.distance>=t.length*LAPS){
        car.finish=s.elapsed-(car.distance-t.length*LAPS)/Math.max(.001,car.distance-prev)*dt;
        car.distance=t.length*LAPS;car.speed=car.turn=car.air=car.push=car.drift=0;
        if(!s.deadline)s.deadline=s.elapsed+25;
      }
    }
    if(s.elapsed>(s.deadline||175))for(const car of s.cars)if(!car.finish){car.dnf=true;car.speed=0;}
    // Zacht uit elkaar duwen bij zijcontact. Met een sprong kun je over iemand heen.
    for(let i=0;i<s.cars.length;i++)for(let j=i+1;j<s.cars.length;j++){
      const a=s.cars[i],b=s.cars[j];
      if(a.parked||b.parked||a.air||b.air||a.finish||b.finish||Math.abs(a.distance-b.distance)>2.35)continue;
      const gap=b.lane-a.lane;
      if(Math.abs(gap)<2.05){
        const nudge=(gap<0?-1:1)*(2.05-Math.abs(gap))*.35;
        a.lane=clamp(a.lane-nudge,-HALF-1.6,HALF+1.6);
        b.lane=clamp(b.lane+nudge,-HALF-1.6,HALF+1.6);
      }
    }
    s.tick++;
    return s.cars.every(c=>c.finish||c.dnf);
  }
  return {tracks,types,HALF,LAPS,STOP_MARGIN,grid,tick,ordered,clamp};
})();
