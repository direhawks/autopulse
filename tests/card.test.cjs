const test = require('node:test');
const assert = require('node:assert/strict');
const {readFileSync} = require('node:fs');
const {join} = require('node:path');
const {runInNewContext} = require('node:vm');

// Evaluate the same scripts as the card bundle without constructing a browser DOM.
const scripts = ['temperature', 'core', 'icons', 'scenes', 'panoramas', 'template', 'editor', 'card'];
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
  test(name + ' configuration renders exactly its fields in all 20 layouts', () => {
    const config = Object.fromEntries([...buttons, ...readings].map(key => [key, entities[key]]));
    for (let design = 1; design <= 20; design++) {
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
  const fields = html.match(/<button\b[^>]*>[\s\S]*?<\/button>/g);
  const byKey = key => fields.find(field => field.includes('data-key="' + key + '"'));
  assert.match(byKey('alarm'), /&lt;Alarm&gt; &amp; &quot;doors&quot;/);
  assert.match(byKey('alarm'), /ico-bolt/);
  assert.match(byKey('alarm'), /#13579b/);
  assert.match(byKey('pressure'), /&lt;Tires&gt;/);
  assert.match(byKey('pressure'), /ico-car/);
  assert.match(byKey('pressure'), /#ace024/);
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
  for(let design=1; design<=20; design++){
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
