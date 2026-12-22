const AP_STYLE=/*STYLE*/'';
class AutoPulseCard extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({mode:'open'});
    this.shadowRoot.innerHTML='<style>'+AP_STYLE+'</style><div class="outer"><ha-card class="frame"></ha-card></div>';
    this.frame=this.shadowRoot.querySelector('.frame');
    this.frame.addEventListener('click',e=>{
      const key=e.target.closest('button[data-key]')?.dataset.key;
      if(key&&!this.designing)this.tap(key);
    });
  }
  connectedCallback(){
    this.ro=new ResizeObserver(()=>this.connectPins());
    this.ro.observe(this.frame);
  }
  disconnectedCallback(){this.ro?.disconnect();this.dialog?.close()}
  connectPins(){
    const scene=this.frame.querySelector('.schematic');
    const vehicle=scene?.querySelector('.vehicle');
    if(!vehicle)return;
    const box=scene.getBoundingClientRect(),car=vehicle.getBoundingClientRect();
    if(!box.width||!car.height)return;
    const points={defrost:[.349,.217],climate:[.485,.195],lock:[.737,.392],port:[.845,.352],driver:[.45,.54],passenger:[.63,.54],wheel:[.375,.345],trunk:[.96,.4],windows:[.601,.21],lights:[.058,.44],mirrors:[.35,.31],alarm:[.5,.75],cabin_temp:[.54,.34]};
    const segments=[...scene.querySelectorAll('.control')].map(btn=>{
      const rect=btn.getBoundingClientRect(),[u,v]=points[AutoCore.buttonType(btn.dataset.key)];
      const top=btn.parentElement.classList.contains('upper');
      const x=rect.x+rect.width/2-box.x,y=(top?rect.bottom:rect.y)-box.y;
      const ex=car.x-box.x+car.width*u,ey=car.y-box.y+car.height*v;
      const dy=Math.sign(ey-y)*Math.min(Math.abs(ey-y)*.57,Math.abs(ex-x));
      const color=getComputedStyle(btn).color;
      return `<g stroke="${color}"><path d="M${x} ${y} V${ey-dy} L${ex} ${ey}" fill="none" stroke-width="1.25" opacity=".8"/><circle cx="${ex}" cy="${ey}" r="5.6" fill="${color}" opacity=".28"/><circle cx="${ex}" cy="${ey}" r="2.7" fill="${color}"/></g>`;
    }).join('');
    scene.querySelector('.leaders')?.remove();
    scene.insertAdjacentHTML('beforeend',`<svg class="leaders" aria-hidden="true" viewBox="0 0 ${box.width} ${box.height}">${segments}</svg>`);
  }
  static getConfigElement(){return document.createElement('autopulse-editor')}
  static getStubConfig(){return {design:AP_DEFAULT_DESIGN,auto_width:true}}
  getGridOptions(){return {columns:12,rows:'auto'}}
  getCardSize(){return Math.ceil(this.getBoundingClientRect().height/50)||6}
  setConfig(config) {this.config={...config};this.refresh()}
  set hass(v){this.home=v;this.refresh()}
  // Only keep resolved media URLs in memory. An older response must never
  // replace a later selection made while the editor is open.
  picture(c){
    const raw=typeof c.image==='string'?c.image:c.image?.media_content_id;
    const src=c.show_image===false?'':String(raw||'').trim();
    const media=src.startsWith('media-source://');
    if(src!==this.photo?.source || (media && Date.now()>this.photo.expires)){
      const photo=this.photo={source:src,url:media?'':src,expires:Infinity};
      if(media){
        Promise.resolve().then(()=>this.home.callWS({
          type:'media_source/resolve_media',media_content_id:src
        })).then(result=>{
          photo.url=result.url;
          photo.expires=Date.now()+23*60*60*1000;
        }).catch(()=>{
          photo.expires=Date.now()+60000;
        }).finally(()=>{if(this.photo===photo)this.refresh()});
      }
    }
    return /^(\/(?![\/\\])|https?:\/\/)/i.test(this.photo.url)?this.photo.url:'';
  }
  refresh(){
    if(!this.home||!this.config||this.dragging)return;
    const c=this.config;
    this.frame.parentElement.style.padding=['top','right','bottom','left'].map(k=>apNum(c.appearance?.['margin_'+k],0,0,64)+'px').join(' ');
    const width=c.auto_width===false?`${apNum(c.width,480,200,1200)}px`:'100%';
    this.frame.style.width=`calc(${width} * ${apNum(c.scale_x,100,60,150)/100})`;
    const src=this.picture(c);
    const state=AutoCore.read(this.home,c);
    const id=JSON.stringify([c,state,src]);
    if(this.last===id)return;
    this.last=id;
    const image=src?`<img alt="${apEsc(c.name||'Bil')}" referrerpolicy="no-referrer" src="${apEsc(src)}">`:'';
    const key=this.shadowRoot.activeElement?.dataset.key;
    if(!this.photo.source && !state.controls.length && !state.sensors.length){
      this.frame.innerHTML='<div class="setup">'+apIcon('car')+'<strong>AutoPulse</strong><span>Vælg et bilbillede, en knap eller en sensor i kortets indstillinger.</span></div>';
      return;
    }
    this.frame.innerHTML=apTemplate(this.home,c,image,state);
    const img=this.frame.querySelector('.vehicle img');
    if(img)img.addEventListener('error',()=>{
      if(!this.frame.contains(img))return;
      img.parentElement.innerHTML='<span class="fallback" role="img" aria-label="Billedet kunne ikke vises">'+apIcon('car')+'</span>';
    },{once:true});
    this.connectPins();
    if(key)this.frame.querySelector(`[data-key="${key}"]`)?.focus({preventScroll:true});
  }
  notify(message){
    this.dispatchEvent(new CustomEvent('hass-notification',{detail:{message},bubbles:true,composed:true}));
  }
  chooseTemperature(target,cmd,key){
    const dialog=document.createElement('dialog');
    this.dialog=dialog;
    dialog.className='ap-temperature';
    dialog.setAttribute('aria-labelledby','temperature-title');
    const start=!!cmd.temperature;
    const ignition=start && AutoCore.isIgnition(cmd.entity);
    const heading=start?'Kabinetemperatur':AutoCore.labelFor(this.config,key);
    const cta=start && AutoCore.isFordRemote(cmd.entity)?'Fjernstart':ignition?'Aktivér tænding':start?'Start AC':'Anvend';
    dialog.innerHTML=`
      <form method="dialog">
        <h2 id="temperature-title">${apIcon('cabin')}${apEsc(heading)}</h2>
        <p>${apEsc(cmd.confirm || (start?'Vælg temperaturen, inden AC starter.':'Vælg den ønskede temperatur i bilen.'))}</p>
        <div class="temp-controls">
          <button type="button" class="minus" aria-label="Forrige temperatur">−</button>
          <output aria-live="polite"></output>
          <button type="button" class="plus" aria-label="Næste temperatur">+</button>
        </div>
        <div class="temp-input"></div>
        <div class="temp-actions">
          <button type="button" class="cancel">Annuller</button>
          <button type="submit" class="apply" value="apply">${cta}</button>
        </div>
      </form>`;
    const q=s=>dialog.querySelector(s);
    const field=document.createElement(target.options?'select':'input');
    const number=new Intl.NumberFormat('da-DK',{maximumFractionDigits:4});
    const label=v=>target.options
      ? AutoTemperature.optionLabel(this.home,cmd.temperature||cmd.entity,v,target.unit)
      : number.format(Number(v))+' '+target.unit;
    field.setAttribute('aria-label','Ønsket temperatur');
    if(target.options){
      for(const value of target.options)field.add(new Option(label(value),value));
    }else{
      field.type='range';
      field.min=target.min;field.max=target.max;field.step=target.step;
    }
    field.value=target.value;
    q('.temp-input').append(field);
    function update(){
      q('output').textContent=target.options?field.selectedOptions[0].text:label(field.value);
      q('.minus').disabled=target.options?field.selectedIndex<=0:field.valueAsNumber<=target.min;
      q('.plus').disabled=target.options?field.selectedIndex>=field.options.length-1:field.valueAsNumber+target.step>target.max+1e-8;
    }
    for (const [selector,delta] of [['.minus',-1],['.plus',1]]){
      q(selector).onclick=()=>{
        if(target.options)field.selectedIndex+=delta;
        else field.stepUp(delta);
        update();
      };
    }
    field.oninput=field.onchange=update;
    update();
    q('.cancel').onclick=()=>dialog.close();
    this.shadowRoot.append(dialog);
    return new Promise(resolve=>{
      dialog.onclose=()=>{
        this.dialog=null;
        dialog.remove();
        resolve(dialog.returnValue==='apply'?field.value:null);
      };
      dialog.showModal();
    });
  }
  async tap(key){
    const intent=()=>AutoCore.intent(this.home,this.config,key);
    const cmd=intent();
    if(!cmd||this.pending)return;
    if(cmd.action==='more-info'){
      this.dispatchEvent(new CustomEvent('hass-more-info',{bubbles:true,composed:true,detail:{entityId:cmd.entity}}));
      return;
    }
    const unavailable='Temperaturvælgeren er utilgængelig. Kontrollér kabineknappen.';
    if(cmd.action==='lock-unavailable')return this.notify('Låsen er ikke klar. Vent på en opdateret låsestatus.');
    if(cmd.action==='unavailable')return this.notify(unavailable);
    const current=()=>JSON.stringify(cmd)===JSON.stringify(intent());
    const send=job=>this.home.callService(job.domain,job.service,job.data);
    this.pending=true;
    try{
      const selector=cmd.temperature || (cmd.action==='temperature'?cmd.entity:null);
      if(selector){
        const target=AutoTemperature.read(this.home,selector);
        if(!target)return this.notify(unavailable);
        const value=await this.chooseTemperature(target,cmd,key);
        if(value==null||!this.isConnected)return;
        if(!current())return this.notify('Bilens tilstand er ændret. Prøv igen.');
        const job=AutoTemperature.command(this.home,selector,value);
        if(!job)return this.notify(unavailable);
        // Wait for the accepted setpoint before sending a separate AC start.
        await send(job);
        if(!cmd.temperature||!this.isConnected)return;
      }else if(cmd.confirm&&!window.confirm(cmd.confirm))return;
      if(current())await send(cmd);
    }catch{
      this.notify('Handlingen mislykkedes. Tjek bilens forbindelse.');
    }finally{
      this.pending=false;
    }
  }
}
if(!customElements.get("autopulse-card"))customElements.define("autopulse-card",AutoPulseCard);
window.customCards=window.customCards||[];
if(!window.customCards.some(card=>card.type==='autopulse-card'))window.customCards.push({type:'autopulse-card',name:'AutoPulse',description:'Status og betjening af din bil.'});
