/* Het stuur en het glas horen bij de lokale speler. De spelleider berekent de race. */
window.RaceControls=(()=>{
  const wheelIcon=`<svg aria-hidden="true" viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="3">
    <circle cx="16" cy="16" r="13"/><path d="M4 13Q16 10 28 13M16 16V29"/><circle cx="16" cy="15" r="4"/></svg>`;
  const selector=`<div class="nr-driving"><div class="nr-steering" role="group" aria-label="Besturing">
    <button data-steering="arrows"><svg aria-hidden="true" viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"><path d="M11 8L3 16L11 24M21 8L29 16L21 24"/></svg>Pijltjes</button>
    <button data-steering="wheel">${wheelIcon}Stuur</button>
  </div>
    <button data-pedals type="button" aria-label="Pedalen, zelf gas geven" title="Zelf gas geven en remmen">
      Pedalen <span aria-hidden="true"></span>
    </button>
  </div>`;
  const wheel=`<div class="nr-wheel" role="slider" tabindex="0" aria-label="Stuurwiel, sleep naar links of rechts" aria-valuemin="-100" aria-valuemax="100" aria-valuenow="0">
    <svg viewBox="0 0 128 128" aria-hidden="true">
      <defs>
        <linearGradient id="nr-rim" x2="0" y2="1"><stop stop-color="#655786"/><stop offset=".34" stop-color="#332649"/><stop offset="1" stop-color="#1b102d"/></linearGradient>
        <linearGradient id="nr-spokes" x2="0" y2="1"><stop stop-color="#f8f6ff"/><stop offset=".27" stop-color="#9f9cbc"/><stop offset=".7" stop-color="#564971"/><stop offset="1" stop-color="#bab4cf"/></linearGradient>
        <linearGradient id="nr-grip" x2="0" y2="1"><stop stop-color="#ff7095"/><stop offset=".4" stop-color="#ff327c"/><stop offset="1" stop-color="#9b114b"/></linearGradient>
      </defs>
      <circle cx="64" cy="64" r="52" stroke="#120922" stroke-width="23" fill="#130c2a66"/>
      <path d="M12 52Q64 39 116 52V70L87 72Q72 74 72 117H56Q55 74 41 72L12 70Z" stroke="#150d28" stroke-width="4" fill="url(#nr-spokes)"/>
      <path d="M29 56L42 55V64L29 63ZM99 56L86 55V64L99 63ZM61 89H67V106H61Z" fill="#241938"/>
      <g fill="none">
        <circle cx="64" cy="64" r="52" stroke="url(#nr-rim)" stroke-width="18"/>
        <path d="M24 31A52 52 0 0 0 19 90M104 31A52 52 0 0 1 109 90" stroke="url(#nr-grip)" stroke-width="19"/>
        <path d="M16 31A58 58 0 0 1 112 31" stroke="#fff" opacity=".36" stroke-width="2"/>
        <path d="M20 38L7 58M12 60L8 66M17 71L12 80M108 38L121 58M116 60L120 66M111 71L116 80" stroke="#471736" stroke-width="3" stroke-linecap="round" opacity=".5"/>
        <path d="M59 12H69" stroke="#ffd649" stroke-width="18"/>
        <path d="M59 5H69" stroke="#fff4b1" stroke-width="3"/>
      </g>
      <circle cx="64" cy="64" r="22" stroke="#110720" stroke-width="3" fill="url(#nr-rim)"/>
      <circle cx="64" cy="64" r="17" stroke="#ffcc43" stroke-width="2" fill="#251836"/>
      <path d="M64 51H73L66 61H74L60 78L62 67H54Z" fill="#ffda3e"/>
    </svg>
  </div>`;
  const glass=`<button class="nr-glass" hidden type="button" aria-label="Stoppen voor een drinkpauze">
    <span class="nr-cup" aria-hidden="true"><i></i></span>
    <span><b>Stoppen</b><small>100%</small></span>
  </button>`;

  function connectWheel(el,onSteer){
    let pointer=null,startX,centerX,centerY,radius,startAngle,axis=0;
    function set(value){
      axis=Math.max(-1,Math.min(1,value));
      const amount=Math.round(axis*100);
      el.style.setProperty('--angle',amount*1.12+'deg');
      el.setAttribute('aria-valuenow',amount);
      onSteer(amount/100);
    }
    function reset(){
      pointer=null;
      el.classList.remove('dragging');
      set(0);
    }
    const angle=e=>Math.atan2(e.clientX-centerX,centerY-e.clientY);
    el.onpointerdown=e=>{
      if(pointer!==null||e.button!==0)return;
      e.preventDefault();
      pointer=e.pointerId;
      el.setPointerCapture(pointer);
      el.classList.add('dragging');
      const box=el.getBoundingClientRect();
      radius=box.width/2;startX=e.clientX;
      centerX=box.left+radius;centerY=box.top+radius;
      // Draai aan de rand of veeg horizontaal over het midden.
      startAngle=Math.hypot(startX-centerX,e.clientY-centerY)>radius*.63?angle(e):null;
    };
    el.onpointermove=e=>{
      if(e.pointerId!==pointer)return;
      if(startAngle===null){set((e.clientX-startX)/(radius*.84));return;}
      const next=angle(e),diff=next-startAngle;
      startAngle=next;
      set(axis+Math.atan2(Math.sin(diff),Math.cos(diff))/(112*Math.PI/180));
    };
    el.onpointerup=el.onlostpointercapture=el.onpointercancel=e=>{if(e.pointerId===pointer)reset();};
    return {reset,showKeys:direction=>{
      if(pointer===null){
        el.style.setProperty('--angle',direction*80+'deg');
        el.setAttribute('aria-valuenow',direction*100);
      }
    }};
  }

  function gauge(button){
    const action=button.querySelector('b'),value=button.querySelector('small');
    let last='';
    return (car,waiting,drinking)=>{
      const level=Math.ceil(car.glass);
      const mode=!level?'empty':car.parked?'parked':car.stopping||waiting?'stopping':'drive';
      const label={drive:'Stoppen',stopping:'Remmen',parked:'Drinken',empty:'Leeg ✓'}[mode];
      const key=mode+level+drinking;
      if(last===key)return;
      last=key;
      button.dataset.mode=mode;
      button.classList.toggle('drinking',drinking&&mode==='parked');
      button.style.setProperty('--water',level+'%');
      action.textContent=label;
      value.textContent=level+'%';
      button.setAttribute('aria-label',(mode==='parked'?'Houd vast om te drinken':label)+', glas '+level+'% vol');
    };
  }
  return {selector,wheel,glass,connectWheel,gauge};
})();
