// The interactive canvas lives only inside the visual editor. Its card never
// executes vehicle actions, even when a pointer release generates a click.
class ApPlacement {
  static markup() {
    const range=(key,title,min,max)=>`<label>${title}<output></output>
      <input type="range" min="${min}" max="${max}" step="1" data-place="${key}" aria-label="${title}"></label>`;
    return `<small class="auto-hint">Flyt sensorer og bilbillede frit, og tilføj op til seks ekstra målinger. Slår du funktionen fra, gemmes dine placeringer.</small>
      <div class="placement fields" hidden>
        <div class="place-menu">
          <label>Startopstilling<select data-place="preset">
            <option value="edges">Langs kanterne</option><option value="sides">På siderne</option>
            <option value="top">Over bilen</option><option value="bottom">Under bilen</option>
          </select></label>
          <button type="button" data-place-action="undo" title="Fortryd seneste ændring">↶ Fortryd</button>
        </div>
        <small>Træk i bilen eller en måling. Vælg et felt nedenfor for at finjustere det.</small>
        <div class="workspace"></div>
        <small class="overlap" role="status" hidden></small>
        <div class="place-menu">
          <label class="row">Fastgør til gitter<input type="checkbox" role="switch" data-place="snap"></label>
          <button type="button" data-place-action="add">+ Sensor</button>
        </div>
        <div class="place-options fields">
          <div class="place-menu">
            <label>Placér<select data-place="target"></select></label>
            <label>Visning<select data-place="style"><option value="tile">Navn og værdi</option><option value="pill">Kompakt</option><option value="text">Uden baggrund</option></select></label>
          </div>
          <div class="coords">${range('x','Vandret',0,100)}${range('y','Lodret',0,100)}</div>
          ${range('size','Størrelse',60,160)}
          <button type="button" data-place-action="reset">Nulstil valgt felt</button>
        </div>
        ${range('height','Højde på billedfelt',75,180)}
        <button type="button" data-place-action="clear">Nulstil opstilling</button>
      </div>`;
  }
  constructor(editor) {
    this.editor=editor;
    this.root=editor.shadowRoot.querySelector('[data-section="placement"]');
    this.history=[];
    this.fields=Object.fromEntries([...this.root.querySelectorAll('[data-place]')].map(e=>[e.dataset.place,e]));
    this.root.addEventListener('toggle',()=>this.sync());
    this.root.addEventListener('click',event=>{
      const action=event.target.closest('[data-place-action]')?.dataset.placeAction;
      if(action==='undo' && this.history.length) this.save(this.history.pop(),false);
      if(action==='clear') this.save({enabled:true});
      if(action==='reset') {
        const items={...this.config.items};
        delete items[this.key];
        this.save({...this.config,items});
      }
      if(action==='add') {
        const section=editor.shadowRoot.querySelector('[data-section="sensors"]');
        const key=AutoCore.customSensors.find(k=>!editor.settings[k]);
        if(!key)return;
        section.open=true;
        editor.fields.sensor.value=key;
        editor.change(editor.fields.sensor);
      }
    });
    this.root.addEventListener('change',({target})=>{
      const key=target.dataset.place;
      if(key==='target')this.select(target.value);
      if(key==='style')this.update({style:target.value});
      if(key==='snap')this.paint();
      if(key==='preset'){
        const items={};
        for(const [id,item] of Object.entries(this.config.items || {})){
          const {x,y,...settings}=item || {};
          if(Object.keys(settings).length)items[id]=settings;
        }
        this.save({...this.config,preset:target.value,items});
      }
      this.sliding=null;
    });
    this.root.addEventListener('input',({target})=>{
      const key=target.dataset.place;
      if(!key||target.type!=='range')return;
      const remember=this.sliding!==key;
      this.sliding=key;
      if(key==='height')this.save({...this.config,height:target.valueAsNumber},remember);
      else this.update({[key]:target.valueAsNumber},remember);
    });
  }
  get config(){return this.editor.settings.free_layout || {}}
  save(layout,remember=true){
    if(remember){
      this.history.push(this.config);
      if(this.history.length>24)this.history.shift();
    }
    const next={...layout};
    if(!Object.keys(next.items || {}).length)delete next.items;
    this.editor.commit({...this.editor.settings,free_layout:next});
  }
  update(change,remember=true){
    const items={...this.config.items};
    items[this.key]={...items[this.key],...change};
    this.save({...this.config,items},remember);
  }
  createPreview(){
    const card=this.card=document.createElement('autopulse-card');
    card.designing=true;
    card.frame.classList.add('designing');
    this.root.querySelector('.workspace').append(card);
    const frame=card.frame;
    // Home Assistant may resolve media-source images after the first render.
    frame.addEventListener('load',event=>{
      if(event.target.matches('img') && card===this.card)this.sync();
    },true);
    frame.addEventListener('pointerdown',e=>this.begin(e));
    frame.addEventListener('pointermove',e=>this.move(e));
    frame.addEventListener('pointerup',e=>this.finish(e,true));
    for(const name of ['pointercancel','lostpointercapture'])frame.addEventListener(name,e=>this.finish(e,false));
    frame.addEventListener('click',e=>{
      const el=e.target.closest('[data-object]');
      if(el)this.select(el.dataset.object);
    });
    frame.addEventListener('keydown',e=>{
      const object=e.target.closest('[data-object]');
      if(!object)return;
      if(e.key==='Escape'&&this.drag)return this.finish(this.drag,false);
      const delta={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[e.key];
      if(!delta||this.drag)return;
      e.preventDefault();
      const key=this.key=object.dataset.object;
      const item=this.layout.items[key],step=e.shiftKey?5:1;
      this.update({x:apNum(item.x+delta[0]*step,50,0,100),y:apNum(item.y+delta[1]*step,50,0,100)});
      frame.querySelector('[data-object="'+key+'"]')?.focus({preventScroll:true});
    });
  }
  sync(){
    if(this.drag)return;
    const enabled=this.config.enabled===true;
    this.root.querySelector('.placement').hidden=!enabled;
    this.root.querySelector('.auto-hint').hidden=enabled;
    if(!enabled || !this.root.open) {
      this.card?.remove();
      this.card=null;
      return;
    }
    if(!this.card)this.createPreview();
    const settings=this.editor.settings,hass=this.editor.home || {states:{}};
    const sensors=AutoCore.read(hass,settings).sensors;
    this.layout=apLayout(settings,sensors);
    const card=this.card;
    card.home=hass;
    card.setConfig({...settings,auto_width:true,scale_x:100,appearance:{}});
    const options=sensors.map(t=>[t.key,t.label]);
    const vehicle=card.frame.querySelector('.free-car');
    if(vehicle) {
      vehicle.tabIndex=0;
      vehicle.setAttribute('role','button');
      vehicle.setAttribute('aria-label','Bilbillede');
      options.push(['vehicle','Bilbillede']);
    }
    this.root.querySelector('.place-options').hidden=!options.length;
    this.root.querySelector('[data-place-action=undo]').disabled=!this.history.length;
    this.root.querySelector('[data-place-action=add]').disabled=AutoCore.customSensors.every(k=>settings[k]);
    const signature=JSON.stringify(options);
    if(signature!==this.signature) {
      this.signature=signature;
      this.fields.target.replaceChildren(...options.map(([id,text])=>new Option(text,id)));
    }
    this.fields.preset.value=this.layout.preset;
    this.setRange('height',this.layout.height);
    this.select(options.some(([k])=>k===this.key) ? this.key : options[0]?.[0]);
  }
  select(key){
    this.key=key;
    const item=this.layout.items[key];
    if(item) {
      this.fields.target.value=key;
      this.fields.style.parentElement.hidden=key==='vehicle';
      this.fields.style.value=item.style;
      for(const field of ['x','y','size'])this.setRange(field,item[field]);
    }
    this.paint();
  }
  setRange(key,value){
    const field=this.fields[key];
    field.value=value;
    field.previousElementSibling.textContent=field.value+' %';
  }
  paint(){
    const frame=this.card.frame;
    frame.querySelector('.free-zone')?.classList.toggle('snap',this.fields.snap.checked);
    const boxes=[];
    for(const object of frame.querySelectorAll('[data-object]')) {
      object.classList.toggle('chosen',object.dataset.object===this.key);
      if(object.dataset.object!=='vehicle')boxes.push(object.getBoundingClientRect());
    }
    const warn=this.root.querySelector('.overlap');
    warn.hidden=!boxes.some((a,i)=>boxes.slice(i+1).some(b=>a.left<b.right-1&&b.left<a.right-1&&a.top<b.bottom-1&&b.top<a.bottom-1));
    warn.textContent=warn.hidden?'':'To målinger overlapper. Vælg feltet i listen for at flytte det.';
  }
  begin(event){
    const object=event.target.closest('[data-object]');
    if(!object||event.button!==0||this.drag||!event.isPrimary)return;
    event.preventDefault();
    object.focus({preventScroll:true});
    this.select(object.dataset.object);
    const zone=object.parentElement.getBoundingClientRect(),box=object.getBoundingClientRect();
    this.drag={pointerId:event.pointerId,object,start:this.layout.items[this.key],
      x:event.clientX,y:event.clientY,width:zone.width-box.width,height:zone.height-box.height};
    this.card.dragging=true;
    object.setPointerCapture(event.pointerId);
  }
  move(event){
    const d=this.drag;
    if(!d||event.pointerId!==d.pointerId)return;
    const step=this.fields.snap.checked?5:1;
    const coord=(axis,delta,travel)=>{
      const value=travel>0 ? d.start[axis]+delta*100/travel : d.start[axis];
      const result=apNum(Math.round(value/step)*step,0,0,100);
      d.object.style.setProperty('--'+axis,result+'%');
      this.setRange(axis,result);
      return result;
    };
    d.next={x:coord('x',event.clientX-d.x,d.width),y:coord('y',event.clientY-d.y,d.height)};
  }
  finish(event,commit){
    const d=this.drag;
    if(!d||event.pointerId!==d.pointerId)return;
    this.drag=null;
    this.card.dragging=false;
    if(d.object.hasPointerCapture(d.pointerId))d.object.releasePointerCapture(d.pointerId);
    if(commit&&d.next&&(d.start.x!==d.next.x||d.start.y!==d.next.y))this.update(d.next);
    else {
      this.card.last=null;
      this.sync();
    }
  }
}
