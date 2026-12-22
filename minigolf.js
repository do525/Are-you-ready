(() => {
  const {register,btn,esc,person,range,act,advance,host,finish}=Festival;
  const courses=[
    ['De eerste bocht',[84,304],[515,82],[[233,180,65,220]]],
    ['De poort',[76,200],[525,200],[[256,0,66,156],[256,245,66,155]]],
    ['De slalom',[73,75],[520,315],[[175,0,48,238],[367,162,48,238]]],
    ['De bunker',[70,320],[530,75],[[152,145,294,67],[380,295,58,105],[160,0,50,62]]],
    ['De laatste lus',[72,195],[360,203],[[195,68,34,258],[214,68,262,34],[214,292,195,34],[453,72,32,144]]]
  ];
  const clamp=(v,l,h)=>Math.max(l,Math.min(v,h));
  // Vaste tijdstappen, ook wanneer een gekoppelde telefoon minder beelden per seconde tekent.
  function simulate(course,start,angle,power){
    const [, ,hole,walls]=courses[course],radius=10;
    let [x,y]=start,vx=Math.cos(angle)*power*.105,vy=Math.sin(angle)*power*.105;
    const points=[[x,y]];
    for(let i=0;i<600;i++){
      x+=vx;y+=vy;
      if(x<radius||x>600-radius){x=clamp(x,radius,600-radius);vx*=-.78;}
      if(y<radius||y>400-radius){y=clamp(y,radius,400-radius);vy*=-.78;}
      for(const [a,b,w,h] of walls){
        const dx=x-clamp(x,a,a+w),dy=y-clamp(y,b,b+h),dist=Math.hypot(dx,dy);
        if(dist>=radius||!dist)continue;
        const nx=dx/dist,ny=dy/dist,dot=vx*nx+vy*ny;
        x+=nx*(radius-dist);y+=ny*(radius-dist);
        if(dot<0){vx-=1.78*dot*nx;vy-=1.78*dot*ny;}
      }
      const speed=Math.hypot(vx,vy),dist=Math.hypot(x-hole[0],y-hole[1]);
      if(dist<15&&(speed<5.7||dist<7)){points.push(hole);return {points,sunk:true};}
      points.push([+x.toFixed(2),+y.toFixed(2)]);
      if(speed<.15)break;
      const loss=Math.max(0,1-.012-.018/speed);vx*=loss;vy*=loss;
    }
    return {points,sunk:false};
  }
  function board(d){
    const [, , [hx,hy],walls]=courses[d.hole], [x,y]=d.ball;
    return `<svg class="fp-golf" viewBox="-12 -12 624 424" aria-label="Minigolfbaan">
      <defs><pattern id="turf" width="114" height="114" patternUnits="userSpaceOnUse" patternTransform="rotate(32)">
        <rect width="114" height="114" fill="#087055"/><rect width="57" height="114" fill="#0b8062"/></pattern>
        <radialGradient id="ballLight" cx=".35" cy=".28" r=".7"><stop stop-color="#fff"/><stop offset=".7" stop-color="#fff"/><stop offset="1" stop-color="#bdd7e5"/></radialGradient>
      </defs>
      <rect width="600" height="400" rx="14" fill="url(#turf)" stroke="#77e4b7" stroke-width="12"/>
      ${walls.map(([a,b,w,h])=>`<rect x="${a}" y="${b+4}" width="${w}" height="${h}" rx="7" fill="#081e2f" />
        <rect x="${a}" y="${b}" width="${w}" height="${h}" rx="7" fill="#28405b" stroke="#90bad4" stroke-width="4"/>`).join('')}
      <circle cx="${hx}" cy="${hy}" r="35" fill="#d2ff951f"/><circle cx="${hx}" cy="${hy}" r="16" stroke="#82dda6" stroke-width="2" fill="#071729"/>
      <path d="M${hx} ${hy}v-70" stroke="white" stroke-width="4"/><path d="M${hx} ${hy-70}l45 14-45 15Z" fill="#ff4169"/>
      <path class="fp-aim" stroke="#ffea8c" stroke-dasharray="7 7" stroke-width="5" stroke-linecap="round" />
      <g class="fp-ball" transform="translate(${x} ${y})"><circle r="11" cy="4" fill="#062c32" opacity=".55"/><circle r="10" fill="url(#ballLight)"/></g></svg>`;
  }
  register('minigolf',{
    min:1,
    init(d){d.hole=0;d.shots=0;d.ball=courses[0][1];d.totals=range(d.n).map(()=>0);d.label='Hole 1 / 5';},
    view(d){
      const scores=`<div class="fp-chips">${d.totals.map((v,i)=>`<span>${person(i)} · ${v}</span>`).join('')}</div>`;
      if(d.result)return scores;
      return `<h3>${courses[d.hole][0]} · ${d.shots} / 8 slagen</h3>${board(d)}
        <div class="fp-golf-tools"><label>Richting <input aria-label="Richting" type="range" min="-180" max="180" step="1"></label>
          <label>Kracht <input aria-label="Kracht" type="range" min="5" max="100"></label>${btn('Sla!','swing','','main',!!d.flight)}</div>
          <p>${d.flight?'De bal rolt…':esc(d.note||'Sleep vanaf de bal naar achteren en laat los.')}</p>${scores}`;
    },
    mount(d,p,t,can,root){
      if(d.result)return;
      const svg=root.querySelector('svg'),ball=svg.querySelector('.fp-ball');
      if(d.flight){
        let frame;const begin=performance.now(),pts=d.flight.points;
        const animate=now=>{
          // Het eerste animatieframe kan al vóór deze slag zijn begonnen.
          const i=Math.max(0,Math.min(pts.length-1,Math.floor((now-begin)/8)));
          ball.setAttribute('transform',`translate(${pts[i].join(' ')})`);
          if(i<pts.length-1)frame=requestAnimationFrame(animate);
          else if(host())advance('land');
        };
        frame=requestAnimationFrame(animate);return ()=>cancelAnimationFrame(frame);
      }
      if(!can)return;
      const [x,y]=d.ball, [hx,hy]=courses[d.hole][2];
      const [angle,power]=root.querySelectorAll('input');
      angle.value=Math.round(Math.atan2(hy-y,hx-x)*180/Math.PI);power.value=68;
      const aim=()=>{
        t.angle=+angle.value*Math.PI/180;t.power=+power.value;
        svg.querySelector('.fp-aim').setAttribute('d',`M${x} ${y}l${Math.cos(t.angle)*t.power*1.6} ${Math.sin(t.angle)*t.power*1.6}`);
      };
      angle.oninput=power.oninput=aim;aim();
      const position=e=>new DOMPoint(e.clientX,e.clientY).matrixTransform(svg.getScreenCTM().inverse());
      let id=null;
      svg.onpointerdown=e=>{
        const pt=position(e);if(Math.hypot(x-pt.x,y-pt.y)>60)return;
        id=e.pointerId;svg.setPointerCapture(id);
      };
      const drag=e=>{
        const pt=position(e),dx=x-pt.x,dy=y-pt.y;
        angle.value=Math.round(Math.atan2(dy,dx)*180/Math.PI);power.value=Math.hypot(dx,dy)*.7;aim();
        return Math.hypot(dx,dy)>9;
      };
      svg.onpointermove=e=>{if(e.pointerId===id)drag(e);};
      svg.onpointerup=e=>{if(e.pointerId===id&&drag(e))act('shot',[t.angle,t.power]);id=null;};
      svg.onpointercancel=()=>{id=null;};
    },
    local(d,p,t,op){if(op==='swing'&&!d.flight)act('shot',[t.angle,t.power]);return true;},
    play(d,s,op,v){
      if(op==='shot'&&!d.flight&&Array.isArray(v)&&v.every(Number.isFinite)&&v.length===2&&v[1]>=5&&v[1]<=100){
        d.flight=simulate(d.hole,d.ball,...v);d.shots++;d.totals[d.turn]++;d.note='';return true;
      }
      if(op!=='land'||!d.flight)return;
      const {sunk,points}=d.flight;delete d.flight;d.ball=points.at(-1);
      if(sunk||d.shots===8){
        if(!sunk)d.totals[d.turn]++;
        d.note=sunk?`Binnen in ${d.shots} ${d.shots===1?'slag':'slagen'}!`:'Limiet bereikt · één strafslag.';
        d.turn=(d.turn+1)%d.n;if(!d.turn)d.hole++;
        if(d.hole>=courses.length){
          const best=Math.min(...d.totals);
          finish(d,range(d.n).filter(i=>d.totals[i]===best),'Einde van de baan',best+' slagen');
        }else{d.shots=0;d.ball=courses[d.hole][1];d.label=`Hole ${d.hole+1} / 5`;}
      }
      return true;
    }
  });
})();
