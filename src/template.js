const AP_DEFAULT_DESIGN=14;
const AP_NEW_THEMES=[...AP_WEST,...AP_EAST];
const AP_DESIGNS=['Nordlys','Klassisk','Instrumentbord','Lyst studie','Genveje','Teknisk tegning','Kompakt','Solnedgang','Energiring','Sport','Storebælt','Dobbelt spor','Isblå','Knapper','Mini','Aftenglød','Batteri','Urskiver','Sandsten','Rally',...AP_NEW_THEMES.map(t=>t.name)];
const AP_PALETTES=[
  ['#0a151f','#f4faff','#69f5d6','#6affcd','#75cfff'],
  ['#1d1d1d','#f2f2f2','#51c9f8','#ff820c','#00b8fa'],
  ['#12161e','#fafcff','#72ccff','#6ae1d2','#77baff'],
  ['#e9e9e5','#202524','#167366','#27796b','#336a77'],
  ['#211f2c','#f5efff','#c4afff','#bca8ff','#91cafa'],
  ['#113d66','#ecf9ff','#80eeff','#74ffdf','#afdaff'],
  ['#152022','#f3fcfa','#70dcc6','#77e8bc','#62cde6'],
  ['#201924','#fff5e7','#ffb686','#ffd599','#ffc1bb'],
  ['#111c1a','#ecfff9','#a8f3b2','#b3f69e','#5ad5c1'],
  ['#18181a','#f7f6f7','#ff6262','#fa464d','#d5d9de'],
  ['#0b172b','#f4f9ff','#71e5fc','#72f2d6','#78caf1'],
  ['#1e1f21','#f5f5f6','#ffb04e','#ff8a24','#28b7f9'],
  ['#e7f2f6','#142d3e','#127894','#0a7e8d','#43839d'],
  ['#1c1b29','#f7f3ff','#cebcff','#c6afff','#acbde2'],
  ['#151c21','#eff5f9','#70e3c1','#7ae7be','#98b5c3'],
  ['#251820','#fff6eb','#ffb586','#ffe0ac','#f3ba9a'],
  ['#102322','#e8fbf2','#a5efab','#b4f595','#b5deca'],
  ['#13171c','#fffbf2','#ffd196','#f6ad56','#73d0f0'],
  ['#eee7dd','#392c27','#9b4e30','#aa5c39','#795945'],
  ['#191c1e','#f6f8f6','#d3ff40','#d3ff40','#ccdbde'],
  ...AP_NEW_THEMES.map(t=>t.palette)
].map(([bg,text,accent,battery,distance])=>({bg,text,accent,battery,distance}));
const apEsc = v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function apNum(v,def,min,max) {return Number.isFinite(+v)&&v!=null?Math.min(max,Math.max(min,+v)):def}
function apTemplate(hass, config, imageMarkup, state=AutoCore.read(hass,config)){
  const c=config,d=Math.round(apNum(c.design,AP_DEFAULT_DESIGN,1,AP_DESIGNS.length)),pal=AP_PALETTES[d-1],esc=apEsc;
  const {controls,sensors}=state;
  const colors=Object.keys(pal).map(k=>`--${k}:${/^#[\da-f]{6}$/i.test(c[k])?c[k]:pal[k]}`).join(';');
  const css=`${colors};--ts:${apNum(c.text_size,100,75,135)/100};--is:${apNum(c.icon_size,100,75,135)/100};--img:${apNum(c.image_size,100,60,120)/100};--sy:${apNum(c.scale_y,100,60,150)/100};--pad:${apNum(c.padding,16,0,32)}px;--radius:${apNum(c.radius,16,0,36)}px;--alpha:${apNum(c.opacity,100,0,100)}%;--count:${Math.max(1,controls.length)}`;
  const order=[...new Set([...(Array.isArray(c.sensor_order)?c.sensor_order:[]),...AutoCore.sensors])].filter(k=>AutoCore.sensors.includes(k));
  const slots=Object.fromEntries(AutoCore.sensors.map((k,i)=>[k,sensors.find(t=>t.key===order[i])]));
  const perc=key=>key==='soc'?state.soc/100:key==='odometer'?Math.min(1,state.odometer/apNum(c.odometer_max,30000,1,1e9)):null;
  const activeColor=k=>/^#[\da-f]{6}$/i.test(c.colors?.[k])?c.colors[k]:'';
  const skin=k=>activeColor(k)?` style="--local:${activeColor(k)};--accent:var(--local)"`:'';
  function icon(k,active=true,base=k) {
    const symbol=base==='cabin_temp'?'cabin':base==='lock'&&active===false?'unlock':base;
    return apIcon(Object.hasOwn(AP_ICONS,c.icons?.[k])?c.icons[k]:symbol);
  }
  function val(k){
    const t=slots[k];
    return t?`${esc(t.value)}${t.unit?`<small>${esc(t.unit)}</small>`:''}`:'';
  }
  function info(k,body,cls=''){
    const t=slots[k]; if(!t)return '';
    const description=esc([t.label,t.value,t.unit].filter(Boolean).join(' '));
    return `<button type="button" class="info ${k} ${cls}${t.active?' energized':''}${activeColor(t.key)?' painted':''}${t.key==='charge'?' words':''}"${skin(t.key)} data-key="${t.key}" title="${description}" aria-label="${description}">${body}</button>`;
  }
  const glyph=k=>slots[k]?icon(slots[k].key):'';
  const caption=k=>esc(slots[k]?.label);
  // Large readings can move into narrower headline or dial slots.
  const strong=k=>slots[k]?`<strong style="--chars:${Math.max(1,String(slots[k].value+(slots[k].unit||'')).length)}">${val(k)}</strong>`:'';
  const badge=k=>info(k,`${glyph(k)}<b>${val(k)}</b>`,'badge');
  const big=(k,sub=false)=>info(k,`${sub?`<em>${glyph(k)}${caption(k)}</em>`:glyph(k)}${strong(k)}`,'headline');
  const metrics=(...keys)=>`<div class="metrics">${keys.map(k=>info(k,`<span class="caption">${glyph(k)}${caption(k)}</span><strong>${val(k)}</strong>`)).join('')}</div>`;
  const track=(key='soc',cls='')=>{
    const t=slots[key],p=perc(t?.key);
    if(!t||p==null)return '';
    return `<div class="track ${cls} ${t.key==='odometer'?'trip':'power'}"><i style="width:${p*100}%;${activeColor(t.key)?`background:${activeColor(t.key)}`:''}"></i></div>`;
  };
  const powerbar=(style='')=>track('soc',style);
  const title=c.name?`<span class="name">${esc(c.name)}</span>`:'';
  const car=c.show_image!==false&&imageMarkup?`<div class="vehicle">${imageMarkup}</div>`:'';
  const stage=(extra='',bg='')=>`<div class="stage">${bg}${extra}${car}</div>`;
  const odo=badge('odometer');
  const panel=(first,second,cls='')=>`<div class="panel ${cls}">${first}${second}</div>`;
  const box=(content,cls='')=>`<div class="readings ${cls}">${content}</div>`;
  const line=content=>`<div class="inline">${content}</div>`;
  const primary=()=>line(badge('soc')+badge('range'));
  const across=()=>line(badge('soc')+badge('range')+odo);
  function control(t){
    const {key,active,status,label}=t;
    const type=active===null?'offline':active?'on':'off';
    const name=esc(label),desc=esc(status);
    const lab=c.show_labels===false?'':`<span class="label">${name}</span>`;
    const ss=c.show_state===false?'':`<span class="status">${desc}</span>`;
    return `<button type="button" class="control ${t.type} ${type}${activeColor(key)?' painted':''}"${skin(key)} data-key="${key}" aria-label="${name} · ${desc}" title="${name} · ${desc}"${t.action==='toggle'&&active!==null?` aria-pressed="${active}"`:''}><span class="ic">${icon(key,active,t.type)}</span>${lab||ss?`<span class="ct">${lab}${ss}</span>`:''}<span class="switch"></span></button>`;
  }
  const row=(arr,cls)=>arr.length?`<div class="controls ${cls}" style="--n:${arr.length}">${arr.map(control).join('')}</div>`:'';
  function keys(arr=controls,max=6,style=''){
    if(!arr.length)return '';
    const adj=apNum(c.text_size,100,75,135)>113||apNum(c.icon_size,100,75,135)>120;
    const fit=n=>Math.ceil(arr.length/Math.ceil(arr.length/Math.min(max,n)));
    const columns=fit(adj?4:max),medium=fit(adj?3:4),narrow=fit(3);
    return `<div class="controls padgrid ${style} ${max===4?'widekeys':''} ${adj?'roomy':''}" style="--n:${columns};--mid:${medium};--narrow:${narrow}">${arr.map(control).join('')}</div>`;
  }
  const minor=(which=['charge','cabin','pressure'],cls='')=>{
    const list=which.filter(k=>slots[k]);
    if(!list.length)return '';
    return `<div class="smallstats ${cls}" style="--length:${list.length}">${list.map(k=>info(k,`${glyph(k)}<span><em>${caption(k)}</em><b>${val(k)}</b></span>`,'readout')).join('')}</div>`;
  };
  function dial(k,ring=false) {
    if(!slots[k])return '';
    const p=perc(slots[k].key);
    const arc=ring?360:256, rotation=ring?-90:90+(360-arc)/2;
    const ticks=Array.from({length:41},(_,i)=>`<path d="M92 50H${i%5?94:96}" stroke="currentColor" opacity="${i%5?.4:.9}" stroke-width="${i%5?.7:1.15}" transform="rotate(${rotation+arc*i/40} 50 50)"/>`).join('');
    const svg=`<svg aria-hidden="true" class="dialring" viewBox="0 0 100 100"><g fill="none" stroke-width="${ring?5:4}" stroke-linecap="round" transform="rotate(${rotation} 50 50)"><circle cx="50" cy="50" r="38" stroke="var(--faint)" pathLength="360" stroke-dasharray="${arc} 360"/>${p?`<circle class="meter" cx="50" cy="50" r="38" stroke="currentColor" pathLength="360" stroke-dasharray="${arc*p} 360"/>`:''}</g>${ring?'':ticks}</svg>`;
    return info(k,`${svg}<span>${glyph(k)}${strong(k)}<em>${caption(k)}</em></span>`,'dial');
  }
  const rest=minor();
  let body='';
  const scene=AP_NEW_THEMES[d-21]?.scene || ({1:apScenes[0],8:apScenes[1],11:AP_PANORAMAS[0],16:AP_PANORAMAS[1]})[d] || '';
  if (c.free_layout?.enabled===true) {
    body=apFreeStage(c,sensors,scene,car,icon,activeColor)+keys();
  } else switch(d){
    case 1:
      body=stage(`<div class="nighthead"><div>${title}${big('range')}</div><div>${badge('soc')}${powerbar('seg')}</div></div><div class="mileage">${odo}</div>`,apScenes[0])+rest+keys();
      break;
    case 2:
      body=keys(controls,4,'flush')+stage()+`<div class="twotracks"><div>${badge('soc')}${powerbar()}${badge('range')}</div>${odo?`<div>${odo}${track('odometer')}</div>`:''}</div>`+rest;
      break;
    case 3:
      body=`<div class="instruments">${dial('soc')}${dial('odometer')}${info('range',`${glyph('range')}${strong('range')}<em>${caption('range')}</em>`,'centerreadout')}</div>`+stage()+rest+keys();
      break;
    case 4:
      body=`<div class="studio"><div class="sweep"></div><div class="studioleft">${title}${stage()}</div>${metrics('range','soc','odometer')}</div>`+rest+keys();
      break;
    case 5:
      body=`<div class="board"><div class="boardcar">${title}${stage()}${primary()}${powerbar()}${odo}</div>${minor(undefined,'vertical')}</div>`+keys(controls,3,'toggles');
      break;
    case 6:{
      const head=controls.slice(0,3),tail=controls.slice(3,6);
      if(!c.order&&head.length===3&&head[0].type==='lock'&&head[2].type==='defrost')head.reverse();
      if(!c.order&&tail[0]?.type==='port')tail.push(tail.shift());
      body=`<div class="schematic">${row(head,'upper')}${stage()}${row(tail,'lower')}</div>`+metrics('soc','range','odometer')+rest+keys(controls.slice(6));
      break;}
    case 7:
      body=`<div class="compacttop">${stage()}<div class="quick"><div>${badge('range')}${badge('soc')}</div>${powerbar()}${odo}</div></div>`+rest+keys(controls,4,'flush');
      break;
    case 8:
      body=stage(metrics('range','soc','odometer'),apScenes[1])+rest+keys();
      break;
    case 9:
      body=`<div class="eco"><div>${dial('soc',true)}</div><div class="ecocar">${stage()}<div class="ecodata">${badge('range')}${odo}</div></div></div>`+rest+keys();
      break;
    case 10:
      body=`<div class="race"><div class="topline">${badge('soc')}${odo}${badge('range')}</div>${powerbar('rev')}${stage('<div class="streaks"></div>')}</div>`+rest+keys();
      break;
    case 11:
      body=panel(AP_PANORAMAS[0]+stage(),box(line(big('range')+badge('soc'))+powerbar('blocks')+odo),'coast')+rest+keys(controls,4,'flush');
      break;
    case 12:
      body=keys(controls,6,'keys')+panel(box(primary()+powerbar()+odo+track('odometer')),stage())+rest;
      break;
    case 13:
      body=panel(dial('soc',true)+stage(),box(big('range',true)+odo))+rest+keys();
      break;
    case 14:
      body=panel(box(line(badge('charge')+odo)+stage()+primary()+powerbar()+minor(['cabin','pressure'],'embedded')),row(controls.slice(0,4),'tiles'))+keys(controls.slice(4),4,'mini-tile');
      break;
    case 15:
      body=panel(stage(),box(across()+powerbar('pinstripe')+minor(undefined,'embedded')))+keys(controls,6,'micro');
      break;
    case 16:
      body=panel(AP_PANORAMAS[1]+box(line(big('soc')+badge('range'))+powerbar()+odo),stage(),'coast')+rest+keys(controls,6,'pills');
      break;
    case 17:
      body=panel(box(big('soc',true)+powerbar('cells')+minor(['charge'],'embedded'),'batterybox'),box(line(badge('range')+odo)+stage()+minor(['cabin','pressure'],'embedded'),'garage'))+keys(controls,6,'recessed');
      break;
    case 18:
      body=panel(dial('soc')+box(stage()+big('range')),dial('odometer'))+rest+keys(controls,4,'flush');
      break;
    case 19:
      body=panel(row(controls.slice(0,2),'sidekeys')+box(minor(['charge'],'embedded')+stage()+across()),row(controls.slice(2,4),'sidekeys'))+minor(['cabin','pressure'])+keys(controls.slice(4),4,'mini-tile');
      break;
    case 20:
      body=panel(box(big('range',true)+line(badge('soc')+odo)+powerbar('stripe')),stage('<div class="speedlines"></div>'))+rest+keys(controls,4,'flush');
      break;
    default: {
      const parts={stage,box,line,big,badge,dial,minor,metrics,primary,across,odo,rest,powerbar,title,keys,controls,row,track,scene,panel};
      body=d<26 ? apWest(d,parts) : apEast(d,parts);
    }
  }
  const charging=sensors.find(t=>t.key==='charge')?.active;
  return `<div class="ap filled d${d} ${d>10?'slim':''} ${charging?'charging':''} ${car?'':'noimage'} ${c.animate===false?'still':''}" style="${css}">${body}</div>`;
}
