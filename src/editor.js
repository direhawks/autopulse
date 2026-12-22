class AutoPulseEditor extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({mode:'open'});
    this.settings = {};
    this.families = {
      control: {limit:12, order:'order', noun:'knap'},
      sensor: {order:'sensor_order', noun:'sensor'}
    };
    this.current = {control:null,sensor:null};
    this.adding = {};
    this.symbols = {...AutoCore.labels,bolt:'Lyn',car:'Bil'};
    delete this.symbols.cabin_temp;
    this.domains = {
      control: ['switch','light','input_boolean','button','input_button','climate','cover','lock','alarm_control_panel','binary_sensor','sensor'],
      cabin_temp: ['select','input_select','number','input_number','climate'],
      sensor: ['sensor','input_number','number'],
      charge: ['sensor','binary_sensor','switch','input_boolean']
    };
    this.dimensions = {
      width: ['Kortbredde',200,1200,480,'px'],
      scale_x: ['Bredde',60,150,100,'%'],
      scale_y: ['Højde',60,150,100,'%'],
      image_size: ['Bilbillede',60,120,100,'%'],
      text_size: ['Tekststørrelse',75,135,100,'%'],
      icon_size: ['Ikonstørrelse',75,135,100,'%'],
      padding: ['Indvendig afstand',0,32,16,'px'],
      radius: ['Afrundede hjørner',0,36,16,'px'],
      opacity: ['Opacitet',0,100,100,'%'],
      'appearance.margin_top': ['Top',0,64,0,'px'],
      'appearance.margin_right': ['Højre',0,64,0,'px'],
      'appearance.margin_bottom': ['Bund',0,64,0,'px'],
      'appearance.margin_left': ['Venstre',0,64,0,'px']
    };
    this.colours = {bg:'Baggrund',text:'Tekst',accent:'Aktive knapper',battery:'Batteri',distance:'Kilometertæller'};
    this.visibility = {show_image:'Bilbillede',show_labels:'Knapnavne',show_state:'Knapstatus',animate:'Animationer'};
  }

  connectedCallback() {
    if (!this.fields) this.render();
    this.sync();
  }
  setConfig(config) {
    this.settings = {...config};
    this.sync();
  }
  set hass(value) {
    this.home = value;
    if (!this.fields) return;
    this.updateImagePicker();
    this.updateSources();
    this.placement.sync();
  }
  updateImagePicker() {
    // Keep the text field available even when HA has not loaded its selector.
    if (!this.home || !customElements.get('ha-selector')) return;
    const input = this.fields.image;
    if (!this.imagePicker) {
      const picker = document.createElement('ha-selector');
      picker.name = 'image';
      picker.label = 'Bilbillede';
      picker.selector = {media:{accept:['image/*'],image_upload:true,hide_content_type:true}};
      picker.required = false;
      picker.narrow = true;
      picker.addEventListener('value-changed',event=>{
        event.stopPropagation();
        const value = event.detail?.value;
        const id = typeof value==='string' ? value : value?.media_content_id;
        if (value!=null && typeof id!=='string') return;
        // Persist the media ID, never its expiring signed URL or picker metadata.
        if ((id || '')===input.value) return;
        input.value = id || '';
        this.change(input);
      });
      this.imagePicker = picker;
    }
    const picker = this.imagePicker;
    picker.hass = this.home;
    const id = input.value.trim() || undefined;
    if (picker.value?.media_content_id!==id) picker.value = id ? {media_content_id:id} : undefined;
    if (!picker.parentElement) input.parentElement.before(picker);
  }
  commit(next) {
    this.setConfig(next);
    this.dispatchEvent(new CustomEvent('config-changed', {
      detail:{config:next}, bubbles:true, composed:true
    }));
  }
  setPart(next, key, value) {
    const [group,item] = key.split('.');
    const updated = {...next[group]};
    if (value == null || (typeof value === 'string' && !value.trim())) delete updated[item];
    else updated[item] = value;
    if (Object.keys(updated).length) next[group] = updated;
    else delete next[group];
  }
  orderFor(type) {
    if (type==='control') return AutoCore.controlKeys(this.settings);
    const keys = this.settings.free_layout?.enabled===true ? [...AutoCore.sensors,...AutoCore.customSensors] : AutoCore.sensors;
    const saved = this.settings.sensor_order;
    return Array.isArray(saved) ? [...new Set([...saved,...keys])].filter(key=>keys.includes(key)) : [...keys];
  }
  defaultIcon(key) {
    if (AutoCore.customSensors.includes(key)) return 'bolt';
    const type = AutoCore.buttonType(key);
    return type==='cabin_temp' ? 'cabin' : type || key;
  }
  unlinkTarget(next,key) {
    for (const [ac,target] of Object.entries(next.ac_targets || {})) {
      if (target===key) this.setPart(next,'ac_targets.'+ac,undefined);
    }
  }
  move(type,direction) {
    const sequence = this.orderFor(type);
    const assigned = sequence.filter(key=>this.settings[key]);
    const key = this.current[type];
    const other = assigned[assigned.indexOf(key)+(direction==='up' ? -1 : 1)];
    if (!this.settings[key] || !other) return;
    const i = sequence.indexOf(key), j = sequence.indexOf(other);
    [sequence[i],sequence[j]] = [other,key];
    this.commit({...this.settings,[this.families[type].order]:sequence});
  }
  change(field) {
    const key = field.dataset.key;
    if (Object.hasOwn(this.families,key)) {
      this.current[key] = field.value;
      this.adding[key] = !this.settings[field.value];
      this.sync();
      if (!this.settings[field.value]) this.fields[field.value].focus();
      return;
    }
    const next = {...this.settings};
    let value = field.type === 'checkbox' ? field.checked
      : field.type === 'range' ? field.valueAsNumber
      : key === 'design' ? Number(field.value)
      : key === 'odometer_max' ? (field.valueAsNumber > 0 ? field.valueAsNumber : undefined)
      : field.value;
    if (key.includes('.')) {
      if (key === 'hidden.odometer') delete next.show_odometer;
      if ((key.startsWith('hidden.') && !value) ||
          (key.startsWith('icons.') && this.defaultIcon(key.slice(6))===value)) value = undefined;
      this.setPart(next,key,value);
      const [group,slot] = key.split('.');
      if ((group==='hidden' && value) || (group==='actions' && value==='more-info')) {
        this.unlinkTarget(next,slot);
      }
    } else {
      const button = AutoCore.buttonType(key);
      if ((button || AutoCore.sensors.includes(key) || AutoCore.customSensors.includes(key)) && value !== next[key]) {
        if (button) {
          const assigned = AutoCore.controlKeys(next);
          if (value && !next[key]) {
            if (assigned.length>=this.families.control.limit) return;
            next.order = [...assigned,key];
          } else if (!value) {
            next.order = assigned.filter(k=>k!==key);
            if (!next.order.length) delete next.order;
            this.current.control = next.order?.[0] || null;
          }
          this.setPart(next,'ac_targets.'+key,undefined);
          if (button==='cabin_temp' && !value) this.unlinkTarget(next,key);
        }
        this.setPart(next,'actions.'+key,undefined);
        if (!value || !next[key]) {
          this.setPart(next,'hidden.'+key,undefined);
          if (key==='odometer') delete next.show_odometer;
        }
        if (!value) {
          if (!button && next.free_layout?.items?.[key]) {
            const items={...next.free_layout.items};
            delete items[key];
            next.free_layout={...next.free_layout,items};
          }
          if (!button) this.placement.history=[];
          for (const prop of ['labels','icons','colors']) this.setPart(next,prop+'.'+key,undefined);
        }
      }
      if (value === '' || value == null) delete next[key];
      else next[key] = value;
    }
    this.commit(next);
  }
  updateSources() {
    // Limit option lists to the two selected slots, even on large installations.
    const states = this.home?.states ?? {};
    const slots = Object.entries(this.current);
    const selection = JSON.stringify(slots.map(([,key])=>[key,this.settings[key]]));
    if (this.lastStates===states && this.lastSelection===selection) return;
    this.lastStates = states;
    this.lastSelection = selection;
    const signature = JSON.stringify([
      selection,
      Object.entries(states).map(([id,e])=>[id,e?.attributes?.friendly_name])
    ]);
    if (this.signature === signature) return;
    this.signature = signature;
    const names = Object.keys(states).map(id=>[id,states[id]?.attributes?.friendly_name || id]);
    names.sort((a,b)=>String(a[1]).localeCompare(String(b[1]),'da'));
    for (const [type,key] of slots) {
      const picker = this.fields[key];
      const current = this.settings[key] || '';
      const empty = new Option('Vælg en entitet','');
      empty.hidden = Boolean(current);
      const options = [empty];
      const domains = this.domains[AutoCore.buttonType(key) || key] ?? this.domains[type];
      const filtered = AutoCore.customSensors.includes(key) ? names : names.filter(([id])=>domains.includes(id.split('.')[0]));
      const seen = new Set(), duplicates = new Set();
      for (const [,name] of filtered) {
        if (seen.has(name)) duplicates.add(name);
        seen.add(name);
      }
      for (const [id,name] of filtered) {
        const option = new Option(duplicates.has(name) ? name+' · '+id : name,id);
        option.title = id;
        options.push(option);
      }
      if (current && !options.some(o=>o.value===current)) options.push(new Option(current,current));
      picker.replaceChildren(...options);
      picker.value = current;
      picker.title = current;
    }
  }
  syncChooser(type,set,paint) {
    const cfg = this.settings, f = this.fields, picker = f[type];
    const {noun} = this.families[type];
    const sequence = this.orderFor(type);
    const assigned = sequence.filter(k=>cfg[k]);
    const limit = type==='control' ? this.families.control.limit : sequence.length;
    const custom = AutoCore.customSensors.find(k=>!cfg[k]);
    const available = type==='control'
      ? AutoCore.buttonTypes.map(base=>AutoCore.nextButtonKey(cfg,base)).filter(Boolean)
      : sequence.filter(k=>!cfg[k] && (!AutoCore.customSensors.includes(k) || k===custom));
    const hidden = k=>cfg.hidden?.[k]===true || (k==='odometer' && cfg.show_odometer===false);
    if (!assigned.includes(this.current[type]) &&
        !(this.adding[type] && available.includes(this.current[type]))) {
      this.current[type] = assigned[0] || available[0];
    }
    const key = this.current[type];
    if (cfg[key]) this.adding[type] = false;
    const chooser = picker.closest('.chooser');
    const index = assigned.indexOf(key);
    for (const arrow of chooser.querySelectorAll('[data-move]')) arrow.hidden = index<0;
    chooser.querySelector('[data-move=up]').disabled = index<=0;
    chooser.querySelector('[data-move=down]').disabled = index<0 || index===assigned.length-1;
    chooser.querySelector('small').textContent = assigned.length+' af '+limit+' i brug';
    const choices = [
      ['På kortet',assigned.map((k,i)=>[k,(i+1)+' · '+AutoCore.labelFor(cfg,k,this.home?.states?.[cfg[k]])+(hidden(k)?' · skjult':'')])],
      ['Tilføj '+noun,available.map(k=>[k,'+ Tilføj '+(AutoCore.labels[AutoCore.buttonType(k) || k] || 'valgfri sensor')])]
    ];
    const signature = JSON.stringify(choices);
    if (picker.apChoices!==signature) {
      picker.apChoices = signature;
      picker.replaceChildren();
      for (const [title,items] of choices) {
        if (!items.length) continue;
        const group = document.createElement('optgroup');
        group.label = title;
        for (const [k,name] of items) group.append(new Option(name,k));
        picker.append(group);
      }
    }
    set(type,key);
    const slot = chooser.nextElementSibling;
    // Keep only the form for the selected instance. The instance key stays
    // stable through moves, removals and repeated additions of the same type.
    if (slot.dataset.slot!==key) {
      for (const child of slot.querySelectorAll('[data-key]')) delete f[child.dataset.key];
      slot.dataset.slot = key;
      slot.innerHTML = this.itemMarkup(type,key);
      for (const child of slot.querySelectorAll('[data-key]')) f[child.dataset.key] = child;
      const standard = this.defaultIcon(key);
      const iconPicker = f['icons.'+key];
      iconPicker.add(new Option(this.symbols[standard]+' · standard',standard));
      for (const [symbol,label] of Object.entries(this.symbols)) {
        if (symbol!==standard) iconPicker.add(new Option(label,symbol));
      }
    }
    if (key==='odometer') set('odometer_max',cfg.odometer_max ?? 30000);
    const entity = String(cfg[key]||'');
    slot.querySelector('.item-settings').hidden = !entity;
    slot.querySelector('[data-remove]').hidden = !entity;
    if (type==='sensor') {
      slot.querySelector('[data-locate]').hidden=cfg.free_layout?.enabled!==true || hidden(key);
    }
    if (!entity) return;
    set('hidden.'+key,hidden(key));
    set('labels.'+key,cfg.labels?.[key] ?? '');
    const icon = Object.hasOwn(this.symbols,cfg.icons?.[key]) ? cfg.icons[key] : this.defaultIcon(key);
    set('icons.'+key,icon);
    const tone = type==='control' ? 'accent' : ({soc:'battery',odometer:'distance',charge:'accent'})[key] || 'text';
    const color = paint('colors.'+key,cfg.colors?.[key],f[tone].value);
    const preview = slot.querySelector('.icon-sample');
    if (preview.dataset.symbol!==icon) {
      preview.innerHTML = apIcon(icon);
      preview.dataset.symbol = icon;
    }
    preview.style.color = color;
    const [r,g,b] = color.slice(1).match(/../g).map(hex=>parseInt(hex,16));
    preview.style.backgroundColor = r*.299+g*.587+b*.114<116 ? '#d9e7ef' : '#101923';
    if (type==='control') this.syncActions(slot,key,entity,assigned);
  }
  syncActions(slot,key,entity,assigned) {
    const cfg = this.settings;
    const type = AutoCore.buttonType(key);
    const domain = entity.split('.')[0];
    const temperature = type==='cabin_temp';
    const canAct = temperature ? this.domains.cabin_temp.includes(domain)
      : ['switch','light','input_boolean','button','input_button','climate','cover','lock'].includes(domain);
    const action = this.fields['actions.'+key];
    action.parentElement.hidden = !canAct;
    const ignition = AutoCore.isIgnition(entity);
    const requested = cfg.actions?.[key] ?? AutoCore.defaultAction(entity,type);
    if (!temperature) {
      const direct = action.querySelector('[value="toggle"]');
      direct.hidden = direct.disabled = ignition;
      direct.text = ['button','input_button'].includes(domain) ? 'Aktivér direkte' : 'Til/fra · direkte';
    }
    action.value = !canAct ? 'more-info' : ignition && requested==='toggle' ? 'confirm' : requested;
    if (!action.value) action.value = 'more-info';
    const hint = slot.querySelector('.action-note');
    hint.textContent = !canAct ? 'Denne entitet viser kun oplysninger.'
      : AutoCore.isFordRemote(entity) ? 'Fjernstart via FordPass kræver bekræftelse.'
      : ignition ? 'Tændingen kræver altid bekræftelse.'
      : domain==='lock' && action.value==='toggle' ? 'Et enkelt tryk låser eller låser op uden bekræftelse.' : '';
    hint.hidden = !hint.textContent;
    if (type!=='climate') return;
    const linked = this.fields['ac_targets.'+key];
    const canStart = ['climate','switch','input_boolean','light'].includes(domain);
    const targets = assigned.filter(k=>AutoCore.buttonType(k)==='cabin_temp' &&
      !cfg.hidden?.[k] && cfg.actions?.[k]!=='more-info');
    linked.parentElement.hidden = !canStart;
    linked.disabled = action.value==='more-info' || !targets.length;
    const options = [['','Ingen temperaturvælger'], ...targets.map(k=>[k,AutoCore.labelFor(cfg,k)])];
    const signature = JSON.stringify(options);
    if (linked.apOptions!==signature) {
      linked.apOptions = signature;
      linked.replaceChildren(...options.map(([id,text])=>new Option(text,id)));
    }
    linked.value = targets.includes(cfg.ac_targets?.[key]) ? cfg.ac_targets[key] : '';
    const help = slot.querySelector('.target-note');
    help.hidden = !canStart;
    help.textContent = !targets.length ? 'Tilføj en knap til kabinetemperatur for at vælge grader ved start.'
      : action.value==='more-info' ? 'Vælg en starthandling ovenfor for at kunne vælge temperatur ved start.'
      : 'Du kan vælge temperatur, når du tænder for klimaet.';
  }
  sync() {
    if (!this.fields) return;
    const cfg = this.settings, f = this.fields;
    const set = (key,value) => {
      const input = f[key];
      if (input.type === 'checkbox') input.checked = value;
      else if (input.value !== String(value)) input.value = value;
    };
    const design = AP_PALETTES[cfg.design - 1] ? Number(cfg.design) : AP_DEFAULT_DESIGN;
    set('design',design);
    set('name',cfg.name ?? '');
    set('image',typeof cfg.image==='string' ? cfg.image : cfg.image?.media_content_id ?? '');
    this.updateImagePicker();
    set('auto_width',cfg.auto_width !== false);
    set('free_layout.enabled',cfg.free_layout?.enabled===true);
    f.width.parentElement.hidden = f.auto_width.checked;
    for (const [key,[,,,initial,unit]] of Object.entries(this.dimensions)) {
      const [group,item] = key.split('.');
      set(key,(item ? cfg[group]?.[item] : cfg[key]) ?? initial);
      f[key].previousElementSibling.textContent = f[key].value+' '+unit;
    }
    const paint = (key,overridden,fallback)=>{
      const value = /^#[0-9a-f]{6}$/i.test(overridden) ? overridden : fallback;
      set(key,value);
      f[key].nextElementSibling.textContent = value.toUpperCase();
      f[key].closest('.swatch').querySelector('button').disabled = overridden == null;
      return value;
    };
    for (const key of Object.keys(this.colours)) paint(key,cfg[key],AP_PALETTES[design-1][key]);
    for (const key of Object.keys(this.visibility)) set(key,cfg[key] !== false);
    for (const type of Object.keys(this.families)) this.syncChooser(type,set,paint);
    this.updateSources();
    this.placement.sync();
  }

  render() {
    const group = (key,title,path,content) => `
      <details name="autopulse" data-section="${key}">
        <summary><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${path}"/></svg>${title}
          <svg class="arrow" viewBox="0 0 24 24" aria-hidden="true"><path d="m9 6 6 6-6 6"/></svg>
        </summary><div class="fields">${content}</div>
      </details>`;
    const attrs = key => `name="${key}" data-key="${key}"`;
    const toggle = (key,label) => `<label class="row">${label}<input type="checkbox" role="switch" ${attrs(key)}></label>`;
    const slider = key => {
      const [label,min,max] = this.dimensions[key];
      return `<label>${label}<output></output><input type="range" min="${min}" max="${max}" step="1" aria-label="${label}" ${attrs(key)}></label>`;
    };
    const select = (key,label) => `<label>${label}<select ${attrs(key)}></select></label>`;
    const reset = (label,keys) => `<button type="button" data-reset="${keys.join(' ')}">${label}</button>`;
    const swatch = ([key,label]) => `<div class="swatch">
      <label>${label}<input type="color" aria-label="${label}" ${attrs(key)}><code></code></label>
      <button type="button" title="Nulstil ${label.toLowerCase()}" aria-label="Nulstil ${label.toLowerCase()}" data-reset="${key}">
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 4v6h6M3.5 10a8.6 8.6 0 1 1 2.2 8"/></svg>
      </button></div>`;
    this.itemMarkup = (type,key) => {
      const label = AutoCore.labelFor({},key), noun = this.families[type].noun;
      const button = AutoCore.buttonType(key);
      return `
        <div><div class="slot-head">
          <label for="entity-${key}">Entitet</label>
          <button type="button" class="remove" data-remove="${key}">
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 6h16M9 6V3h6v3m-9 0 1 15h10l1-15M10 10v7m4-7v7"/></svg>Fjern ${noun}
          </button>
        </div><select ${attrs(key)} id="entity-${key}" aria-label="Entitet til ${label}"></select>
        ${button==='cabin_temp' ? '<small>Vælg bilens temperaturvælger eller klimastyring. Den målte temperatur vises under Sensorer.</small>' : ''}</div>
        <div class="fields item-settings">
          ${type==='sensor' ? '<button type="button" data-locate="'+key+'">Placér på kortet</button>' : ''}
          ${toggle('hidden.'+key,'Skjul '+noun)}
          <label>Navn<input type="text" ${attrs('labels.'+key)} placeholder="${label}" maxlength="48"></label>
          <div class="symbol"><span class="icon-sample" aria-hidden="true"></span>${select('icons.'+key,'Ikon')}</div>
          ${swatch(['colors.'+key,'Farve'])}
          ${type==='control' ? `<label>Ved tryk<select ${attrs('actions.'+key)}>
            ${button==='cabin_temp' ? '<option value="temperature">Vælg temperatur</option>'
              : '<option value="toggle">Til/fra · direkte</option><option value="confirm">Bekræft først</option>'}
            <option value="more-info">Vis flere oplysninger</option>
          </select></label><small class="action-note"></small>` : ''}
          ${button==='climate' ? select('ac_targets.'+key,'Temperaturvælger ved start af AC')+'<small class="target-note"></small>' : ''}
          ${key==='odometer' ? `<label>Øvre grænse for kilometerbjælken (km)<input type="number" min="1" step="1" ${attrs('odometer_max')}></label>` : ''}
        </div>`;
    };
    const chooser = type => {
      const {noun} = this.families[type];
      const move = (dir,title,path)=>`<button type="button" data-type="${type}" data-move="${dir}" title="${title}" aria-label="${title}">
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="${path}"/></svg></button>`;
      return `<div class="chooser">
        <div class="slot-head"><label for="pick-${type}">Vælg ${noun}</label><small></small></div>
        <div class="sequence"><select ${attrs(type)} id="pick-${type}"></select>
          ${move('up','Flyt '+noun+' op','M12 20V4m-7 7 7-7 7 7')}
          ${move('down','Flyt '+noun+' ned','M12 4v16m-7-7 7 7 7-7')}
        </div></div>
        <div class="fields item"></div>`;
    };
    const margins = Object.keys(this.dimensions).filter(k => k.startsWith('appearance.margin_'));
    const sizes = Object.keys(this.dimensions).filter(k => k !== 'opacity' && !margins.includes(k));
    const root = this.shadowRoot;
    root.innerHTML = `<style>
      :host{display:block;width:100%;min-width:0}
      *{box-sizing:border-box;min-width:0}
      [hidden]{display:none!important}
      section{color-scheme:dark;--edge:#364555;--fg:#eaf0f6;--sub:#afc0d0;--accent:#7cdec5;--field:#101923;
        display:grid;gap:9px;color:var(--fg);font:500 13px/1.4 system-ui,-apple-system,sans-serif}
      details{border-radius:13px;border:1px solid var(--edge);background:#19232e}
      summary,button,input,select{cursor:pointer}
      summary{display:flex;align-items:center;gap:11px;min-height:46px;padding:10px 13px;
        border-radius:12px;list-style:none;font-size:13.5px;font-weight:580}
      summary::-webkit-details-marker{display:none}
      svg{width:20px;flex:none;stroke:var(--accent);stroke-width:1.75;stroke-linecap:round;stroke-linejoin:round;fill:none}
      .arrow{margin-left:auto;width:17px;stroke:var(--sub)}
      details[open] .arrow{transform:rotate(90deg)}
      summary:hover,details[open] summary{color:var(--accent);background:#20353c}
      .fields{display:grid;grid-template-columns:minmax(0,1fr);gap:14px;padding:14px}
      ha-selector{display:block;width:100%;overflow-wrap:anywhere;--primary-text-color:var(--fg);--secondary-text-color:var(--sub)}
      .item,.item-settings,.placement,.place-options{padding:0;gap:12px}
      .place-menu{display:flex;align-items:end;gap:8px}
      .place-menu label{flex:1}
      .place-menu .row{align-self:center;justify-content:start}
      .place-menu button{width:auto;flex:none}
      .coords{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:18px}
      .overlap{color:#ffd69a}
      .workspace{min-width:0}
      .place-options{border-top:1px solid var(--edge);padding-top:10px}
      .placement output{font-size:12px}
      .slot-head,.sequence,.symbol,.remove{display:flex;align-items:center;gap:7px}
      .slot-head{justify-content:space-between}
      .sequence{margin-top:5px}
      .sequence select{margin:0;flex:1}
      .sequence button,.icon-sample{display:grid;place-items:center;padding:0;width:38px;height:38px;flex:none}
      .sequence svg{width:17px}
      .symbol{align-items:flex-end;gap:10px}
      .symbol label{flex:1}
      .icon-sample{border:1px solid var(--edge);border-radius:9px}
      .icon-sample svg{stroke:currentColor;width:23px}
      button.remove{display:flex;width:auto;background:none;border:0;color:#ffb5ab;padding:4px 0;font-size:12px}
      button.remove:hover{text-decoration:underline}
      .remove svg{width:15px;stroke:currentColor}
      .action-note,.target-note{margin-top:-5px}
      .row,.swatch,.swatch label{display:flex;align-items:center;gap:10px}
      .row,.swatch{justify-content:space-between}
      .row{min-height:24px;cursor:pointer}
      small{font-size:12px;line-height:1.5;color:var(--sub)}
      input,select,button{margin:0;accent-color:var(--accent);font:inherit}
      select,button,input[type=text],input[type=number]{background:var(--field);color:var(--fg);border:1px solid var(--edge);
        border-radius:9px;padding:9px 10px;width:100%;display:block}
      select,input[type=text],input[type=number]{margin-top:5px;text-overflow:ellipsis}
      input[type=text],input[type=number]{cursor:text}
      input::placeholder{color:#99abbc}
      button{color:var(--accent)}
      button:not(:disabled):hover{border-color:var(--accent)}
      button:disabled{opacity:.42;cursor:default}
      output{float:right;color:var(--accent);font-weight:620;font-variant-numeric:tabular-nums}
      input[type=range]{display:block;width:100%;margin-top:3px;height:24px}
      input[type=checkbox]{appearance:none;flex:none;width:36px;height:21px;border-radius:20px;background:#718496;padding:3px}
      input[type=checkbox]:before{display:block;content:"";background:var(--field);width:15px;height:15px;border-radius:50%}
      input:checked{background:var(--accent)}
      input:checked:before{transform:translateX(15px)}
      .swatch label{flex:1;cursor:pointer;flex-wrap:wrap}
      .swatch button{display:grid;place-items:center;width:34px;height:34px;padding:0;flex:none}
      .swatch svg{width:16px}
      .swatch code{font:500 11.5px ui-monospace,monospace;color:var(--sub)}
      input[type=color]{margin-left:auto;width:36px;height:30px;background:transparent;padding:0;border:0}
      input::-webkit-color-swatch-wrapper{padding:0}
      input::-webkit-color-swatch{border-radius:7px;border:1px solid #54616d}
      :focus-visible{outline:2px solid var(--accent);outline-offset:2px}
    </style>
    <section lang="da">
      ${group('design','Bil og design','M4 10l2-5h12l2 5M3 10h18v8H3ZM4 18v2m16-2v2M6 14h2m8 0h2',`
        ${select('design','Design')}
        <label>Bilens navn<input type="text" ${attrs('name')} placeholder="Valgfrit" maxlength="60"></label>
        <label>Billedsti i Home Assistant<input type="text" ${attrs('image')} placeholder="/local/icons/bil.jpg" spellcheck="false"></label>
        <small>Hele billedet tilpasses automatisk. Størrelsen kan finjusteres under Tilpas størrelse.</small>`)}
      ${group('placement','Placering','M12 2v20M2 12h20M8 6l4-4 4 4M8 18l4 4 4-4M6 8l-4 4 4 4m12-8 4 4-4 4',
        toggle('free_layout.enabled','Fri placering')+ApPlacement.markup())}
      ${group('size','Tilpas størrelse','M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6M3 3l6 6m6 6 6 6',`
        ${toggle('auto_width','Automatisk bredde')}
        ${sizes.map(slider).join('')}
        ${reset('Nulstil størrelse',['auto_width',...sizes])}`)}
      ${group('margins','Ydre margener','M3 3h18v18H3z M7 7h10v10H7z',`
        ${margins.map(slider).join('')}
        ${reset('Nulstil margener',margins)}`)}
      ${group('colours','Farver','M12 3a9 9 0 1 0 0 18c3 0-1-5 3-5h2a5 5 0 0 0 5-5c0-5-5-8-10-8Z M7 12h.6 M10 8h.6 M15 8h.6 M18 11h.6',`
        ${swatch(['bg',this.colours.bg])}
        ${slider('opacity')}
        ${Object.entries(this.colours).slice(1).map(swatch).join('')}
        ${reset('Nulstil farver',[...Object.keys(this.colours),'opacity'])}`)}
      ${group('visibility','Visning','M2 12Q12-3 22 12Q12 27 2 12Z M15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
        Object.entries(this.visibility).map(([k,label])=>toggle(k,label)).join(''))}
      ${group('sensors','Sensorer','M3 18a10 10 0 1 1 18 0ZM12 14l4-5M6 13h1m1-5 1 1m3-3v1m5 6h1',chooser('sensor'))}
      ${group('controls','Knapper og handlinger','M3 7h6m4 0h8M3 17h9m4 0h5M13 7a2 2 0 1 1-4 0 2 2 0 0 1 4 0M16 17a2 2 0 1 1-4 0 2 2 0 0 1 4 0',chooser('control'))}
    </section>`;
    this.fields = Object.fromEntries([...root.querySelectorAll('[data-key]')].map(e=>[e.dataset.key,e]));
    this.placement=new ApPlacement(this);
    for (const [label,first,last] of [['Første serie',1,10],['Kompakte',11,20],['Panorama',21,30]]) {
      const group=document.createElement('optgroup');
      group.label=label;
      for(let n=first;n<=last;n++)group.append(new Option(n+' · '+AP_DESIGNS[n-1]+(n===AP_DEFAULT_DESIGN?' (standard)':''),String(n)));
      this.fields.design.append(group);
    }
    const live = 'input[type="range"],input[type="color"],input[type="text"]';
    root.addEventListener('input',({target})=>{
      if (target.dataset.key && target.matches(live)) this.change(target);
    });
    root.addEventListener('change',({target})=>{
      if (target.dataset.key && !target.matches(live)) this.change(target);
    });
    root.addEventListener('click',({target})=>{
      const locate = target.closest('button[data-locate]');
      if (locate) {
        this.placement.key=locate.dataset.locate;
        this.placement.root.open=true;
        this.placement.sync();
        this.placement.root.scrollIntoView({block:'nearest'});
        return;
      }
      const move = target.closest('button[data-move]');
      if (move) return this.move(move.dataset.type,move.dataset.move);
      const remove = target.closest('button[data-remove]');
      if (remove) {
        const picker = this.fields[remove.dataset.remove];
        picker.value = '';
        this.change(picker);
        picker.focus();
        return;
      }
      const reset = target.closest('button[data-reset]');
      if (!reset) return;
      const next = {...this.settings};
      for (const key of reset.dataset.reset.split(' ')) {
        if (key.includes('.')) this.setPart(next,key,undefined);
        else delete next[key];
      }
      this.commit(next);
    });
    root.addEventListener('toggle',({target})=>{
      if (target.matches('details[open]')) {
        if (target.dataset.section==='design') this.updateImagePicker();
        for (const other of root.querySelectorAll('details[open]')) if (other !== target) other.open = false;
      }
    },true);
  }
}
if (!customElements.get('autopulse-editor')) customElements.define('autopulse-editor',AutoPulseEditor);
