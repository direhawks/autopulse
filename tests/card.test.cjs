const test = require('node:test');
const assert = require('node:assert/strict');
const {readFileSync} = require('node:fs');
const {join} = require('node:path');
const {runInNewContext} = require('node:vm');

// Evaluate the same scripts as the card bundle without constructing a browser DOM.
const scripts = ['temperature', 'core', 'icons', 'scenes', 'panoramas', 'west', 'east', 'layout', 'template', 'placement', 'editor', 'card'];
const source = scripts.map(name => readFileSync(join(__dirname, '../src', name + '.js'), 'utf8')).join('\n');
const elements = new Map();
const window = {};
const render = runInNewContext(source + '\napTemplate', {
  window, HTMLElement: class {}, CustomEvent: class {
    constructor(type, options) { this.type = type; Object.assign(this, options); }
  },
  customElements: {get: name => elements.get(name), define: (name, ctor) => elements.set(name, ctor)}
});
const Card = elements.get('autopulse-card');
const controls = ['lock', 'climate', 'defrost', 'port', 'driver', 'passenger', 'wheel', 'trunk', 'windows', 'lights', 'mirrors', 'alarm'];
const sensors = ['soc', 'range', 'odometer', 'charge', 'cabin', 'pressure'];
const domains = {lock:'lock', port:'cover', trunk:'cover', windows:'cover', lights:'light'};
const values = {lock:'locked', port:'closed', trunk:'closed', windows:'open', soc:'72', range:'235', odometer:'12345', charge:'yes', cabin:'20.5', pressure:'2.3'};
const entities = Object.fromEntries([...controls, ...sensors].map(key => {
  const domain = sensors.includes(key) ? 'sensor' : domains[key] || 'switch';
  return [key, domain + '.vehicle_' + key];
}));
function home() {
  return {states: Object.fromEntries(Object.entries(entities).map(([key, id]) => [id, {state:values[key] || 'off'}]))};
}
function keys(html, kind) {
  return (html.match(/<button\b[^>]*>/g) || [])
    .filter(tag => tag.match(/class="([^"]+)"/)[1].split(/\s+/).includes(kind))
    .map(tag => tag.match(/data-key="([^"]+)"/)[1]);
}
function button(html, key) {
  return html.match(/<button\b[^>]*>[\s\S]*?<\/button>/g).find(field => field.includes('data-key="' + key + '"'));
}

test('the card and editor register and the default layout is 14', () => {
  assert.ok(elements.has('autopulse-editor'));
  assert.equal(Card.getStubConfig().design, 14);
  assert.match(render(home(), entities), /\bd14\b/);
});

for (const [name, buttons, readings] of [
  ['full', controls, sensors],
  ['original', ['lock','climate','defrost'], ['soc','range','odometer','charge']],
  ['partial', ['windows','alarm'], ['charge','pressure']],
  ['sensor only', [], ['cabin']],
  ['control only', ['wheel'], []],
  ['empty', [], []]
]) {
  test(name + ' configuration renders exactly its fields in all 30 layouts', () => {
    const config = Object.fromEntries([...buttons, ...readings].map(key => [key, entities[key]]));
    for (let design = 1; design <= 30; design++) {
      const html = render(home(), {...config, design}, '<img alt="Vehicle">');
      assert.match(html, new RegExp('\\bd' + design + '\\b'));
      assert.doesNotMatch(html, /\b(?:NaN|undefined|Infinity)\b/);
      assert.deepEqual(keys(html, 'control').sort(), [...buttons].sort(), 'controls on design ' + design);
      assert.deepEqual(keys(html, 'info').sort(), [...readings].sort(), 'sensors on design ' + design);
    }
  });
}

test('reordering and hiding keep custom labels, icons and colors with their fields', () => {
  const html = render(home(), {
    ...entities, design: 12, order: ['alarm','wheel'], sensor_order: ['pressure','cabin'],
    hidden: {climate:true, charge:true}, show_odometer:false, show_image:false,
    labels: {alarm:'<Alarm> & "doors"', pressure:'<Tires>'},
    icons: {alarm:'bolt', pressure:'car'}, colors: {alarm:'#13579b', pressure:'#ace024'}
  }, '<img alt="Vehicle">');
  assert.deepEqual(keys(html, 'control'), ['alarm','wheel','lock','defrost','port','driver','passenger','trunk','windows','lights','mirrors']);
  assert.deepEqual(keys(html, 'info'), ['pressure','cabin','soc','range']);
  assert.doesNotMatch(html, /<img|<Alarm>|<Tires>/);
  const byKey = key => button(html,key);
  assert.match(byKey('alarm'), /&lt;Alarm&gt; &amp; &quot;doors&quot;/);
  assert.match(byKey('alarm'), /ico-bolt/);
  assert.match(byKey('alarm'), /#13579b/);
  assert.match(byKey('pressure'), /&lt;Tires&gt;/);
  assert.match(byKey('pressure'), /ico-car/);
  assert.match(byKey('pressure'), /#ace024/);
});

test('all 30 themes anchor readings by key across reordering with 12 sensors and 12 controls', () => {
  const h = home();
  const extra = Array.from({length:6}, (_, i) => 'custom_' + (i+1));
  const items = {vehicle:{x:55,y:45}, soc:{x:5,y:80,style:'pill'}, custom_3:{x:92,y:35,size:120}};
  const cfg = {...entities, free_layout:{enabled:true,items}, labels:{custom_3:'Forhjul'},
    icons:{custom_3:'pressure'}, colors:{custom_3:'#abc123'}};
  for (const key of extra) {
    cfg[key] = 'sensor.' + key;
    h.states[cfg[key]] = {state:'2.5',attributes:{unit_of_measurement:'bar'}};
  }
  for (let design=1; design<=30; design++) {
    const order = design%2 ? sensors : [...sensors].reverse();
    const html = render(h, {...cfg, design, sensor_order:order}, '<img alt="Vehicle">');
    assert.match(html, new RegExp('\\bd' + design + '\\b'));
    assert.deepEqual(keys(html,'info'), [...order,...extra]);
    assert.deepEqual(keys(html,'control'), controls);
    assert.match(html, /data-object="vehicle"[^>]*--x:55%;--y:45%/);
    assert.match(button(html,'soc'), /free-pill[^>]*--x:5%;--y:80%/);
    const tire = button(html,'custom_3');
    assert.match(tire, /--x:92%;--y:35%;--size:1\.2;--tone:#abc123/);
    assert.match(tire, /ico-pressure/);
    assert.match(tire, /Forhjul 2,5 bar/);
  }
});

test('free placement hides removed objects, bounds coordinates and escapes custom fields', () => {
  const h = home();
  h.states['sensor.extra'] = {state:'A & <B>',attributes:{unit_of_measurement:'<U>'}};
  const html = render(h, {soc:entities.soc, custom_1:'sensor.extra', custom_2:'sensor.hidden',
    charge:entities.charge, hidden:{charge:true,custom_2:true}, show_image:false,
    labels:{custom_1:'<Label> "x"'}, icons:{custom_1:'bad-icon'}, colors:{custom_1:'#ffffff;bad-color'},
    free_layout:{enabled:true, height:'100;bad-height', items:{
      soc:{x:-2,y:101,size:999}, custom_1:{style:'text" bad-style',x:'5;bad-x',y:Infinity,size:-5}
    }}}, '<img alt="Vehicle">');
  assert.deepEqual(keys(html,'info'), ['soc','custom_1']);
  assert.doesNotMatch(html, /bad-|<img|<Label>|<B>|<U>|Infinity|NaN/);
  assert.match(button(html,'soc'), /--x:0%;--y:100%;--size:1\.6/);
  const extra = button(html,'custom_1');
  assert.match(extra, /free-tile[^>]*--x:100%;--y:0%;--size:0\.6/);
  assert.match(extra, /&lt;Label&gt; &quot;x&quot; A &amp; &lt;B&gt; &lt;U&gt;/);
  assert.match(extra, /ico-bolt/);
});

test('disabling free placement restores the automatic template with saved positions intact', () => {
  const h = home();
  const free_layout = {enabled:false,items:{soc:{x:30,y:50,style:'text'}}};
  for (const design of [14,16,21,30]) {
    const cfg = {...entities, design};
    assert.equal(render(h,{...cfg, free_layout, custom_1:'sensor.extra'}), render(h,cfg));
    const restored = render(h,{...cfg,free_layout:{...free_layout, enabled:true}});
    assert.match(button(restored,'soc'), /free-text[^>]*--x:30%;--y:50%/);
  }
});

test('sensor taps open Home Assistant details and only a confirmed, current lock action calls a service', async () => {
  const calls = [], events = [];
  const card = Object.create(Card.prototype);
  card.config = entities;
  card.home = home();
  card.home.callService = (domain, service, data) => calls.push([domain, service, data.entity_id]);
  card.dispatchEvent = event => events.push(event);
  await card.tap('charge');
  assert.equal(events.length, 1);
  assert.equal(events[0].type, 'hass-more-info');
  assert.equal(events[0].detail.entityId, entities.charge);
  window.confirm = () => false;
  await card.tap('lock');
  window.confirm = () => { card.home.states[entities.lock].state = 'unlocked'; return true; };
  await card.tap('lock');
  assert.deepEqual(calls, []);
  window.confirm = () => true;
  await card.tap('lock');
  assert.deepEqual(calls, [['lock', 'lock', entities.lock]]);
});

test('each layout keeps twelve instances independent, with an independent sensor named cabin', () => {
  const keys = Array.from({length:12},(_,i)=>i ? 'lock_'+(i+1) : 'lock');
  const config = {order:[...keys].reverse(), cabin:'sensor.vehicle_cabin', icons:{lock_2:'car'}};
  const h = home();
  keys.forEach((key,i)=>{
    config[key]='lock.zone_'+i;
    h.states[config[key]]={state:i%2?'unlocked':'locked'};
  });
  for(let design=1; design<=30; design++){
    const html=render(h,{...config,design});
    const buttons=[...html.matchAll(/class="control lock [^"]*"[^>]*data-key="([^"]+)"/g)];
    assert.deepEqual(buttons.map(b=>b[1]),config.order);
    assert.ok(html.includes('ico-car'));
    assert.ok(html.includes('ico-unlock'));
    assert.ok(html.includes('data-key="cabin"'));
  }
});

test('direct locks use the right instance in both directions and ignore the confirmation preference on siblings', async ()=>{
  const card=Object.create(Card.prototype);
  card.home=home();
  card.config={lock:entities.lock,lock_2:'lock.rear',actions:{lock:'confirm',lock_2:'toggle'}};
  card.home.states['lock.rear']={state:'locked'};
  const calls=[],prompts=[];
  window.confirm=message=>{prompts.push(message);return false};
  card.home.callService=(d,s,v)=>calls.push([d,s,v.entity_id]);
  await card.tap('lock_2');
  card.home.states['lock.rear'].state='unlocked';
  await card.tap('lock_2');
  assert.equal(prompts.length,0);
  await card.tap('lock');
  assert.equal(prompts.length,1);
  assert.deepEqual(calls,[['lock','unlock','lock.rear'],['lock','lock','lock.rear']]);
});

test('stale or cancelled setpoints and failed temperature changes never start the AC', async ()=>{
  for(const scenario of ['cancel','invalid','unavailable','fail','stale','already-on','ok']){
    const card=Object.create(Card.prototype);
    const calls=[];
    card.isConnected=true;
    card.config={climate:'switch.ac',cabin_temp:'select.target',ac_targets:{climate:'cabin_temp'}};
    card.home={states:{'switch.ac':{state:'off'},'select.target':{state:'20',attributes:{options:['20','21']}}}};
    card.notify=()=>{};
    if(scenario==='unavailable')card.home.states['select.target'].state='unavailable';
    card.chooseTemperature=async()=>{
      if(scenario==='stale')card.home.states['switch.ac'].state='on';
      return scenario==='cancel'?null:scenario==='invalid'?'29':'21';
    };
    card.home.callService=async(d,s)=>{
      calls.push(s);
      if(scenario==='fail')throw new Error('Rejected');
      if(scenario==='already-on')card.home.states['switch.ac'].state='on';
    };
    await card.tap('climate');
    const expected=scenario==='ok'?['select_option','turn_on']:
      ['fail','already-on'].includes(scenario)?['select_option']:[];
    assert.deepEqual(calls,expected,scenario);
  }
});
