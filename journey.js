(() => {
  'use strict';

  const route = document.querySelector('#route .jl-map');
  if (!route) return;
  const select = (selector) => document.querySelector(selector);
  const buttons = (selector) => [...document.querySelectorAll(selector)];
  const write = (selector, value) => { select(selector).textContent = value; };
  const discover = (key, value) => window.Lark?.lineEvent?.(key, value);

  const stations = [
    { name:'Valewick', initials:'VW', glyph:'V', place:'Station I · Valley terminus', distance:'Mile 0', height:'1,284 ft', story:'Come early for the orchard market. The baker on Station Road wraps two plum buns in paper for the price of one before the morning train.' },
    { name:'Alder Fell', initials:'AF', glyph:'A', place:'Station II · Water stop', distance:'Mile 47', height:'3,610 ft', story:'There are five minutes here to stretch your legs and fill a bottle at the platform spring. The brass cup is on a chain. It came from the first engine.' },
    { name:'Bellweather', initials:'BW', glyph:'B', place:'Station III · Mountain terminus', distance:'Mile 106', height:'5,403 ft', story:'Follow the yellow arrows to the bell foundry. On still mornings the station clock strikes a second time, after the echo should have died away.' }
  ];

  for (const button of buttons('[data-jl-stop]')) {
    button.addEventListener('click', () => {
      const station = stations[Number(button.dataset.jlStop)];
      for (const other of buttons('[data-jl-stop]')) other.setAttribute('aria-pressed', String(other === button));
      write('.jl-stop-position', station.place);
      write('.jl-stop-name', station.name);
      write('.jl-stop-story', station.story);
      write('.jl-stop-distance', station.distance);
      write('.jl-stop-height', station.height);
      const stamp = select('.jl-stamp');
      stamp.dataset.jlStationStamp = station.glyph;
      stamp.querySelector('b').textContent = station.initials;
      stamp.querySelector('small').textContent = station.name.toUpperCase();
    });
  }

  // Draw a field-survey plate at its actual screen resolution. The contours
  // are isolines of the same height field as the engraved mountain shading.
  function drawMap() {
    const canvas = route.querySelector('canvas');
    const width = canvas.clientWidth;
    const height = canvas.clientHeight;
    if (!width || !height) return;
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(width * ratio);
    canvas.height = Math.round(height * ratio);
    const g = canvas.getContext('2d');
    if (!g) return;
    g.scale(ratio, ratio);
    const x = value => value * width;
    const y = value => value * height;
    let seed = 935324;
    const random = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296);
    const field = (u,v) => {
      const ridge = (a,b,wx,wy,w) => w * Math.exp(-(((u-a)/wx)**2 + ((v-b)/wy)**2));
      const bend = .083*Math.sin(8*u+1) + .055*Math.sin(13*u-1);
      return ridge(.42,.03,.32,.27,.79) + ridge(.67,.10,.14,.23,.72) +
        ridge(.86,1.05,.33,.42,.93) + ridge(.06,.91,.18,.19,.68) +
        ridge(.2,.14,.16,.26,.64) + ridge(.4,.74,.09,.18,.33) +
        .17*Math.sin(20*u+7*(v+bend)) + .105*Math.cos(14*(v+bend)-6*u) +
        .06*Math.sin(31*u-23*v)+.027*Math.sin(69*u+39*v) - .04*Math.cos(29*u+27*v);
    };
    g.fillStyle = '#e4e5ce';
    g.fillRect(0,0,width,height);
    const step = width < 500 ? 5 : 6;
    const cols = Math.ceil(width/step)+1, rows = Math.ceil(height/step)+1;
    const terrain = Array.from({length:rows},(_,j) => Array.from({length:cols},(_,i) => field(i*step/width,j*step/height)));
    // Marching squares, with alternating line weights on index contours.
    for (let level=-5; level<=23; level++) {
      const h = level*.064;
      const index = level%4 === 0;
      g.beginPath();
      for (let j=0;j<rows-1;j++) for (let i=0;i<cols-1;i++) {
        const vs=[terrain[j][i],terrain[j][i+1],terrain[j+1][i+1],terrain[j+1][i]];
        if (vs.every(v=>v<h)||vs.every(v=>v>=h)) continue;
        const pts=[[0,0],[1,0],[1,1],[0,1]], crosses=[];
        for(let n=0;n<4;n++){
          const m=(n+1)%4;
          if((vs[n]>=h)===(vs[m]>=h))continue;
          const t=(h-vs[n])/(vs[m]-vs[n]);
          crosses.push([(i+pts[n][0]+t*(pts[m][0]-pts[n][0]))*step,(j+pts[n][1]+t*(pts[m][1]-pts[n][1]))*step]);
        }
        for(let n=1;n<crosses.length;n+=2){g.moveTo(...crosses[n-1]);g.lineTo(...crosses[n]);}
      }
      g.lineWidth=index?.87:.47;g.strokeStyle=index?'#8b9573':'#9fa78b';g.stroke();
    }
    g.strokeStyle='#738b6b69'; g.lineWidth=.65;
    g.beginPath();
    for (let i=0;i<width*height/45;i++) {
      const u=random(),v=random(),h=field(u,v);
      if(h<.36 || field(u+.003,v)<h)continue;
      const angle=Math.atan2((field(u,v+.002)-h)/height,(field(u+.002,v)-h)/width);
      const len=1.3+random()*3.4;
      const a=x(u),b=y(v);
      g.moveTo(a,b);g.lineTo(a+Math.cos(angle)*len,b+Math.sin(angle)*len);
    } g.stroke();
    // Water and lanes use broad paper-coloured casings instead of cutting
    // through the engraved terrain contours with a flat solid band.
    const curve=(start,sections) => {
      g.beginPath();g.moveTo(x(start[0]),y(start[1]));
      for(const s of sections)g.bezierCurveTo(x(s[0]),y(s[1]),x(s[2]),y(s[3]),x(s[4]),y(s[5]));
    };
    const river=[[.12,.68,.17,.88,.255,.72],[.33,.57,.28,.55,.4,.57],[.46,.55,.46,.59,.58,.57],[.66,.54,.67,.78,.77,.73],[.84,.68,.90,.71,1.02,.52]];
    curve([-.02,.83],river);g.strokeStyle='#bccabb';g.lineWidth=Math.max(5,width/105);g.stroke();g.strokeStyle='#829e94';g.lineWidth=1;g.stroke();
    curve([.67,-.05],[[.73,.03,.582,.18,.62,.31],[.66,.42,.63,.56,.57,.57]]);g.strokeStyle='#91a99b';g.lineWidth=1.25;g.stroke();
    const r=[[.09,.82,.17,.53,.22,.65],[.28,.74,.28,.51,.38,.5],[.52,.5,.51,.29,.66,.46],[.72,.55,.83,.43,.91,.50],[.95,.55,1,.48,1.04,.45]];
    curve([-.02,.75],r);g.lineWidth=3.5;g.strokeStyle='#e8dfbc';g.stroke();g.lineWidth=.7;g.strokeStyle='#aa9774';g.stroke();
    // Small hatched settlements near each stop, and fir stands on the slopes.
    g.strokeStyle='#7b8968';g.fillStyle='#8b9176';g.lineWidth=.6;
    for(const [u,v] of [[.12,.66],[.51,.44],[.83,.56]]){
      for(let n=0;n<14;n++){
        const sx=x(u)+(random()-.5)*Math.min(width*.09,64),sy=y(v)+(random()-.5)*height*.12;
        g.save();g.translate(sx,sy);g.rotate(-.65+random());g.fillRect(0,0,2+random()*4,2+random()*2);g.restore();
      }
    }
    for(const [u,v] of [[.11,.23],[.18,.32],[.43,.83],[.62,.87],[.78,.19],[.95,.42]]){
      g.beginPath();
      for(let n=0;n<(width>650?45:20);n++){
        const sx=x(u)+(random()-.5)*width*.065,sy=y(v)+(random()-.5)*height*.125;
        g.moveTo(sx,sy-2.4);g.lineTo(sx-1.7,sy+.9);g.lineTo(sx+1.7,sy+.9);g.closePath();
      }g.stroke();
    }
    // Each station position also anchors a physical, focusable map button.
    const rail=[[.19,.6,.215,.80,.30,.64],[.35,.48,.38,.55,.428,.50],[.46,.45,.48,.43,.51,.44],[.56,.45,.53,.32,.619,.34],[.69,.35,.665,.49,.72,.51],[.765,.54,.778,.47,.83,.56]];
    curve([.12,.66],rail);g.lineCap='round';g.strokeStyle='#e6e8cc';g.lineWidth=6;g.stroke();g.strokeStyle='#4d5642';g.lineWidth=3.8;g.stroke();g.setLineDash([4,4]);g.strokeStyle='#efe7cb';g.lineWidth=1.5;g.stroke();g.setLineDash([]);g.lineCap='butt';
    // Sparse cartographic type, independent of the navigable station names.
    const textAt=(label,u,v,angle,size,col,serif=true) => {
      label = window.LarkLanguage.translate(label);
      g.save();g.translate(x(u),y(v));g.rotate(angle);g.font=(serif?'italic ':'')+size+'px '+(serif?'Georgia, serif':'monospace');
      g.textAlign='center';g.lineJoin='round';g.strokeStyle='#e3e5cfbb';g.lineWidth=2.4;g.strokeText(label,0,0);g.fillStyle=col;g.fillText(label,0,0);g.restore();
    };
    textAt('THE GREYWICK RANGE',.47,.17,-.11,width>600?11:7.8,'#5d6e56',false);
    textAt('River Vell',.34,.74,-.32,width>600?12:8.5,'#526e64');
    textAt('High Siding',.687,.43,-.04,width>600?11.5:8,'#5e604c');
    textAt('The Long Fell',.81,.86,.11,width>600?13:8.7,'#626e54');
    // Master grid and paper grain, kept light enough not to obscure the route.
    g.lineWidth=.45;g.strokeStyle='#7a8d7138';g.beginPath();
    for(let a=.055;a<1;a+=.105){g.moveTo(x(a),0);g.lineTo(x(a+.01),height);}
    for(let b=.085;b<1;b+=.205){g.moveTo(0,y(b));g.lineTo(width,y(b-.012));}g.stroke();
    for(let i=0;i<width*height/100;i++){g.fillStyle=random()>.5?'#fff9d826':'#77644812';g.fillRect(random()*width,random()*height,1.1,1.1);}
  }
  let mapWidth=0, mapHeight=0;
  const resizeMap=()=>{
    const w=route.clientWidth,h=route.clientHeight;
    if(w===mapWidth&&h===mapHeight)return;
    mapWidth=w;mapHeight=h;drawMap();
  };
  if(window.ResizeObserver)new ResizeObserver(resizeMap).observe(route);
  else window.addEventListener('resize',resizeMap);
  resizeMap();
  window.addEventListener("lark:language",drawMap);

  const rooms = {
    parlour: {fig:'Fig. 1  /  The day parlour',label:'Carriage 02 · Open saloon',title:'A seat for the scenery.',text:'Deep wool upholstery, a reading lamp, and a folding table just wide enough for a map and two cups of tea.',alt:'Illustrated cutaway of a walnut railway parlour with two upholstered seats, an alpine window and a shaded table lamp'},
    dining: {fig:'Fig. 2  /  The dining car',label:'Carriage 04 · Table service',title:'Supper on the curve.',text:'Soup is served from a wide-lipped bowl for the bend at Alder Fell. The steward leaves the table opposite laid for one, even on an empty service.',alt:'The dining carriage with russet seats, a white linen tablecloth and two place settings beneath the brass lamp'},
    sleeper: {fig:'Fig. 3  /  The night sleeper',label:'Carriage 07 · Private berth',title:'Your bed for the night.',text:'A linen pillow and a green wool blanket. Please hang your coat on the hook, not against the connecting door. There is no handle on this side.',alt:'A private sleeping compartment at dusk with a prepared striped berth and a small brass reading lamp'}
  };
  for(const button of buttons('[data-jl-room-choice]'))button.addEventListener('click',()=>{
    const id=button.dataset.jlRoomChoice, selected=rooms[id];
    for(const other of buttons('[data-jl-room-choice]'))other.setAttribute('aria-pressed',String(other===button));
    const cutaway=select('.jl-cutaway');cutaway.dataset.jlRoom=id;cutaway.setAttribute('aria-label',selected.alt);
    write('.jl-figure-caption',selected.fig);write('.jl-room-label',selected.label);write('.jl-room-title',selected.title);write('.jl-room-text',selected.text);
  });

  const times = {
    out:[['Valewick','—','17:15','2'],['Alder Fell','18:22','18:27','1'],['Bellweather','07:46¹','—','3']],
    back:[['Bellweather','—','20:10','3'],['Alder Fell','06:04¹','06:09¹','1'],['Valewick','07:16¹','—','2']],
    outCarbon:[['Valewick','—','17:15','2'],['Alder Fell','18:22','18:27','1'],['Bellweather','19:46','19:46','3'],['Bellweather again','19:46','19:46','☾']],
    backCarbon:[['Bellweather','—','20:10','3'],['Bellweather again','20:09','20:08','☾'],['Alder Fell','06:04¹','06:09¹','1'],['Valewick','—','—','—']]
  };
  let direction='out',carbon=false;
  function timetable(){
    const sheet=select('.jl-sheet'),tbody=select('.jl-departures');
    sheet.dataset.jlCarbon=String(carbon);
    select('.jl-carbon-button').setAttribute('aria-pressed',String(carbon));
    write('.jl-flip-label',carbon?'Replace the top sheet':'Lift the top sheet');
    write('.jl-sheet-number',carbon?'Retained carbon · B':'Passenger copy');
    write('.jl-ledger-note',carbon?(direction==='out'?'Both Bellweather entries carry the same crescent punch. One goes right through the page.':'The return leaves before it arrives. Beside Valewick, the clerk has written: did not pass.'):'¹ Next morning. The sleeper stands overnight at High Siding.');
    for(const btn of buttons('[data-jl-direction]'))btn.setAttribute('aria-pressed',String(btn.dataset.jlDirection===direction));
    const rows=times[direction+(carbon?'Carbon':'')].map(fields=>{
      const tr=document.createElement('tr');
      if(fields[0]==='Bellweather again')tr.className='jl-phantom';
      fields.forEach((value,i)=>{const cell=document.createElement(i===0?'th':'td');if(i===0)cell.scope='row';cell.textContent=value;tr.append(cell);});
      return tr;
    });
    tbody.replaceChildren(...rows);
  }
  for(const button of buttons('[data-jl-direction]'))button.addEventListener('click',()=>{direction=button.dataset.jlDirection;timetable();});
  select('.jl-carbon-button').addEventListener('click',()=>{carbon=!carbon;timetable();if(carbon)discover('punch','Crescent mark on the retained carbon');});

  const views=[
    ['19:49  /  Mile 108','The lamps slip past, one by one.','19:49, the last of the valley lights','Dusk in the mountain valley beyond the observation window'],
    ['19:52  /  Mile 111','A single lamp keeps pace with the train.','19:52, a light travelling beside the train','A platform light and outlines begin to show through the fading mountain scenery'],
    ['19:55  /  Mile 114','An unlisted platform. Wet boards. Every bench faces the wall.','19:55, an unlisted platform','An empty platform appears alongside the observation car'],
    ['19:46  /  Mile 106','The same brass lamp. The same green seat. Someone stands up from yours.','19:46 again, an identical carriage','An identical carriage moves up alongside the glass; a standing passenger occupies its middle window']
  ];
  const track=select('.jl-watch-track'), windowView=select('.jl-night-window'),range=select('#jl-exposure'),blind=select('.jl-draw-blind');
  let activeExposure=0,manual=false,closed=false,frame=0,foundReflection=false;
  function expose(index){
    activeExposure=index;
    const view=views[index];windowView.dataset.jlExposure=String(index);
    range.value=String(index);range.setAttribute('aria-valuetext',view[2]);
    windowView.setAttribute('aria-label',closed?'The observation blind is lowered':view[3]);
    write('.jl-watch-time',view[0]);write('.jl-watch-caption',closed?(index===3?'The fabric dents inward, once, at the height of a forehead.':'Through the cloth you hear the joints in the rail.'):view[1]);
    if(index===3&&!closed&&!foundReflection){foundReflection=true;discover('reflection','A passenger in the opposite berth');}
  }
  range.addEventListener('input',()=>{manual=true;expose(Number(range.value));});
  blind.addEventListener('click',()=>{closed=!closed;windowView.classList.toggle('jl-blind-down',closed);blind.setAttribute('aria-pressed',String(closed));blind.textContent=closed?'Raise the blind':'Lower the blind';expose(activeExposure);});
  const reduced=window.matchMedia('(prefers-reduced-motion: reduce)');
  function followTrack(){
    frame=0;
    if(manual||reduced.matches)return;
    const bounds=track.getBoundingClientRect(),vh=window.innerHeight;
    if(bounds.top>vh || bounds.bottom<0)return;
    const measured=select('.jl-watch').offsetHeight;
    const progress=(vh*.18-bounds.top)/Math.max(160,bounds.height-measured);
    const next=Math.max(0,Math.min(3,Math.floor(progress*3.8)));
    if(activeExposure!==next)expose(next);
  }
  const queue=()=>{if(!frame)frame=requestAnimationFrame(followTrack);};
  window.addEventListener('scroll',queue,{passive:true});window.addEventListener('resize',queue);queue();
})();
