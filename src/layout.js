// Coordinates refer to the free travel of each object. At 100% its far edge
// touches the canvas edge, even if its width or the dashboard column changes.
function apLayout(config, sensors) {
  const saved=config.free_layout || {};
  const preset=['sides','top','bottom'].includes(saved.preset) ? saved.preset : 'edges';
  const n=sensors.length, rows=Math.ceil(n/3);
  const height=apNum(saved.height,100,75,180);
  const sides=preset==='sides', edge=preset==='edges';
  const base=sides ? Math.max(54,Math.ceil(n/2)*14+4) : Math.max(52,30+rows*13);
  const cardScale=apNum(config.scale_y,100,60,150)/100;
  const textScale=apNum(config.text_size,100,75,135)/100;
  // Leave room for untouched rows even at the smallest card-height setting.
  const rowHeight=4.5+6.5*textScale;
  const minRows=sides ? Math.ceil(n/2) : rows<2 ? 1 : rows===2 ? 2 : 1+(base-16)/13;
  const canvas=Math.max(40,5+rowHeight*minRows,base*height/100*cardScale);
  const items={};
  const item=(key,x,y,size=100)=>{
    const data=saved.items?.[key];
    items[key]={
      x:apNum(data?.x,Math.round(x),0,100),
      y:apNum(data?.y,Math.round(y),0,100),
      size:apNum(data?.size,size,60,160),
      style:['pill','text','tile'].includes(data?.style) ? data.style : 'tile'
    };
  };
  const spread=(index,count)=>count<2 ? 50 : 100*index/(count-1);
  const step=100*13/(base-16);
  const upper=edge ? Math.ceil(rows/2) : preset==='top' ? rows : 0;
  const offset=100*13*(upper-rows/2)/(base-26);
  const carY=sides ? 50 : Math.round(50+offset);
  const carSize=sides ? 68 : 100;
  item('vehicle',50,carY,carSize);
  // Align each panorama with the preset's wheels. Manual dragging must
  // move the car independently of the backdrop.
  const carHeight=95.2*.62*carSize/100*apNum(config.image_size,100,60,120)/100*223/584;
  const baseline=2.4+carHeight+(canvas-4.8-carHeight)*carY/100;
  sensors.forEach(({key},i)=>{
    if (sides) {
      const col=i%2;
      item(key,100*col,spread(Math.floor(i/2),Math.ceil((n-col)/2)),90);
      return;
    }
    const row=Math.floor(i/3);
    const count=Math.min(3,n-3*row);
    const y=row<upper ? row*step : 100-(rows-1-row)*step;
    item(key,spread(i%3,count),y);
  });
  return {preset,items,height,canvas,baseline};
}

function apFreeStage(config,sensors,scene,car,icon,color) {
  const {items,canvas,baseline}=apLayout(config,sensors);
  const pos=({x,y,size})=>`--x:${x}%;--y:${y}%;--size:${size/100}`;
  const photo=car ? `<div class="free-object free-car" data-object="vehicle" style="${pos(items.vehicle)}">${car}</div>` : '';
  const badges=sensors.map(({key,label,value,unit})=>{
    const item=items[key];
    const tone=color(key) || ({soc:'var(--battery)',odometer:'var(--distance)'})[key] || 'var(--accent)';
    const desc=apEsc([label,value,unit].filter(Boolean).join(' '));
    const symbol=AutoCore.customSensors.includes(key) ? 'bolt' : key;
    return `<button type="button" class="info free-object free-${item.style}" data-object="${key}" data-key="${key}"
      style="${pos(item)};--tone:${tone}" aria-label="${desc}" title="${desc}">
      ${icon(key,true,symbol)}<span>${item.style==='tile'?`<em>${apEsc(label)}</em>`:''}
      <b${color(key)?' style="color:var(--tone)"':''}>${apEsc(value)}${unit?`<small>${apEsc(unit)}</small>`:''}</b></span></button>`;
  }).join('');
  return `<div class="free-stage" style="height:${canvas}cqw;--baseline:${baseline.toFixed(2)}cqw">${scene}<div class="free-zone">${photo}${badges}</div></div>`;
}
