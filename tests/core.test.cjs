const test = require('node:test');
const assert = require('node:assert/strict');
const {readFileSync} = require('node:fs');
const {join} = require('node:path');
const {runInNewContext} = require('node:vm');
const {read, intent, labels, buttons, sensors, customSensors, nextButtonKey, controlKeys, buttonType, labelFor, defaultAction} = runInNewContext(['temperature','core'].map(file=>readFileSync(join(__dirname, '../src/'+file+'.js'), 'utf8')).join('\n') + '\nAutoCore');

const config = {
  soc: 'sensor.battery', range: 'sensor.range', odometer: 'sensor.distance',
  charge: 'sensor.charging', lock: 'lock.doors', climate: 'switch.vehicle_ignition',
  defrost: 'switch.defrost', port: 'cover.port'
};
function vehicle(changes = {}, ids = config) {
  const values = {soc: '89.0', range: '321', odometer: '14954', charge: 'No',
    lock: 'locked', climate: 'off', defrost: 'on', port: 'closed', ...changes};
  return {states: Object.fromEntries(Object.entries(values).map(([key,state]) => [ids[key], {state}]))};
}

test('reads vehicle values in the requested order and hides omitted controls', () => {
  const result = read(vehicle(), {...config, port: '', labels: {lock:'Døre'}});
  assert.deepEqual([result.soc, result.range, result.odometer], [89, 321, 14954]);
  assert.deepEqual(Array.from(result.controls, c => c.label), ['Døre', 'Klima', 'Afrimning']);
  assert.deepEqual(Array.from(result.controls, c => c.status), ['Låst', 'Slukket', 'Tændt']);
  assert.deepEqual(Array.from(result.controls, c => c.active), [true, false, true]);
  assert.equal(read().controls.length, 0);
  assert.equal(intent(vehicle(), config, 'bogus'), null);
});

test('numeric zero is preserved and invalid measurements are absent', () => {
  for (const soc of ['101', '-0.1', 'unavailable', '', '88%', null, undefined]) {
    assert.equal(read(vehicle({soc}), config).soc, null);
  }
  const {soc, range, odometer} = read(vehicle({soc:0, range: '321,1', odometer:'unknown'}), config);
  assert.deepEqual([soc,range,odometer], [0,321.1,null]);
});

test('missing, unknown, moving and jammed locks never issue service calls', () => {
  for (const hass of [{}, ...['unavailable', 'unknown', 'locking', 'jammed', 'unlocking'].map(lock => vehicle({lock}))]) {
    const control = read(hass, config).controls.find(c => c.key === 'lock');
    assert.equal(control.active, null);
    assert.equal(control.action, 'more-info');
    assert.deepEqual({...intent(hass, config, 'lock')}, {entity:config.lock, action:'more-info'});
  }
});

test('sensors and charging never allow an override to control a device', () => {
  for (const charge of ['sensor.charging', 'switch.charging', 'button.start']) {
    const c = {...config, charge, defrost:'binary_sensor.defrost', actions:{charge:'toggle',defrost:'toggle'}};
    const h = vehicle({charge:'on'}, c);
    assert.equal(read(h, c).sensors.find(s => s.key === 'charge').value, 'Lader');
    assert.equal(intent(h, c, 'charge').action, 'more-info');
    assert.equal(intent(h, c, 'defrost').action, 'more-info');
  }
});

test('ignition requires deliberate opt-in and confirmation, with explicit service names', () => {
  assert.equal(intent(vehicle(), config, 'climate').action,'more-info');
  const c = {...config, actions:{climate:'toggle', defrost:'more-info'}};
  const command = intent(vehicle(), c, 'climate');
  assert.equal(command.domain, 'switch');
  assert.equal(command.service, 'turn_on');
  assert.match(command.confirm, /tænding/);
  assert.deepEqual({...command.data}, {entity_id:config.climate});
  assert.equal(intent(vehicle(), c, 'defrost').action, 'more-info');
  assert.equal(intent(vehicle(), config, 'defrost').service, 'turn_off');
});

test('explicit lock and cover services reflect the latest state, with confirmations', () => {
  const hass = vehicle();
  for (const [key, fn, next, other] of [['lock','unlock','unlocked','lock'],['port','open_cover','open','close_cover']]) {
    const cmd = intent(hass,config,key);
    assert.equal(cmd.service,fn);
    assert.ok(cmd.confirm);
    hass.states[config[key]].state = next;
    assert.equal(intent(hass,config,key).service, other);
  }
});

test('buttons and climate entities are supported, unexpected services and sensor actions are denied', () => {
  const c = {...config, port:'button.open_port', climate:'climate.car', lock:'binary_sensor.lock'};
  const h = vehicle({port:'2024-01-01T10:00:00Z', climate:'heat', lock:'on'}, c);
  assert.equal(intent(h,c,'port').service, 'press');
  assert.ok(intent(h,c,'port').confirm);
  assert.equal(intent(h,c,'climate').service,'turn_off');
  assert.equal(read(h,c).controls[0].status,'Ulåst');
  assert.equal(intent(h,c,'lock').action,'more-info');
  assert.equal(intent(h,{...c,actions:{port:'unknown.service'}},'port').action,'more-info');
});

const demo = {
  ...config, lock:'lock.doere', climate:'switch.klima', defrost:'switch.afrimning', port:'cover.ladeport',
  driver:'switch.saede_v', passenger:'switch.saede_h', wheel:'switch.ratvarme', trunk:'cover.bagklap',
  windows:'cover.vinduer', lights:'light.forlygter', mirrors:'switch.spejle', alarm:'switch.alarm',
  cabin:'sensor.cabin', pressure:'sensor.pressure'
};
const sample = {
  driver:'on', passenger:'off', wheel:'on', trunk:'closed', windows:'open', lights:'off', mirrors:'on',
  alarm:'on', cabin:'21.5', pressure:'2.60'
};
const keys = collection => Array.from(collection, item => item.key);

test('12 controls and 6 sensors have distinct defaults, units and localized readings', () => {
  const h = vehicle(sample, demo);
  const {controls, sensors: readings} = read(h, demo);
  assert.deepEqual([...buttons], ['lock','climate','defrost','port','driver','passenger','wheel','trunk','windows','lights','mirrors','alarm']);
  assert.deepEqual([...sensors], ['soc','range','odometer','charge','cabin','pressure']);
  assert.deepEqual(keys(controls), [...buttons]);
  assert.deepEqual(keys(readings), [...sensors]);
  assert.deepEqual(Array.from(controls,c=>c.label), ['Dørlås','Klima','Afrimning','Ladeport','Sæde V','Sæde H','Ratvarme','Bagklap','Vinduer','Forlygter','Spejle','Alarm']);
  assert.deepEqual(Array.from(readings,s=>s.label), ['Batteri','Rækkevidde','Kilometerstand','Opladning','Kabine','Dæktryk']);
  assert.deepEqual(Array.from(readings,s=>s.value), ['89','321','14.954','Lader ikke','21,5','2,6']);
  assert.deepEqual(Array.from(readings,s=>s.unit), ['%','km','km','','°C','bar']);
  assert.equal(Object.keys(labels).length,19);
  assert.equal(readings[3].active,false);
  for (const key of sensors) assert.equal(intent(h, demo, key).action,'more-info');
});

test('sorting, hiding, custom labels and omitted IDs apply independently to controls and sensors', () => {
  const h = vehicle(sample,demo);
  const c = {...demo, driver:'', hidden:{lock:true,cabin:true}, show_odometer:false,
    labels:{pressure:'Forhjul', alarm:'Sikring'}, order:['alarm','alarm','soc','windows','x','lock'],
    sensor_order:['pressure','charge','pressure','alarm','soc']};
  const r = read(h,c);
  assert.deepEqual(keys(r.sensors), ['pressure','charge','soc','range']);
  assert.deepEqual(keys(r.controls), ['alarm','windows','climate','defrost','port','passenger','wheel','trunk','lights','mirrors']);
  assert.equal(r.sensors[0].label,'Forhjul');
  assert.equal(r.controls[0].label,'Sikring');
  assert.equal(r.odometer,null);
  for (const key of ['lock','driver','odometer','cabin']) assert.equal(intent(h,c,key),null);
  assert.equal(read(h,{...demo,hidden:{soc:true}}).soc,null);
  assert.equal(read(h,null).sensors.length,0);
});

test('safety-sensitive actions default to confirmation, simple switches can opt in, alarm panels are info-only', () => {
  const h = vehicle(sample,demo);
  for (const key of ['lock','port','trunk','windows','lights','mirrors','alarm']) {
    assert.ok(intent(h,demo,key).confirm);
    assert.equal(intent(h,demo,key).action,'toggle');
  }
  assert.equal(intent(h,demo,'lights').service,'turn_on');
  assert.equal(intent(h,demo,'windows').service,'close_cover');
  assert.equal(intent(h,demo,'driver').confirm,null);
  assert.ok(intent(h,{...demo,actions:{driver:'confirm'}},'driver').confirm);
  const c = {...demo,alarm:'alarm_control_panel.alarm',actions:{alarm:'toggle'}};
  assert.equal(intent(vehicle({...sample,alarm:'armed_away'},c),c,'alarm').action,'more-info');
});

test('negative cabin temperatures, custom units, zero and unavailable readings', () => {
  const h = vehicle({...sample,cabin:'-4.5',pressure:'0',soc:'unknown',charge:'unavailable'},demo);
  h.states[demo.pressure].attributes = {unit_of_measurement:'psi'};
  const r = read(h,demo);
  assert.equal(r.sensors[4].value,'-4,5');
  assert.equal(r.sensors[5].unit,'psi');
  assert.equal(r.sensors[5].value,'0');
  assert.equal(r.sensors[0].value,'–');
  assert.equal(r.sensors[3].active,null);
  assert.equal(r.sensors[3].value,'Utilgængelig');
});

test('numbered keys share defaults and fill only free slots up to the configured limit', () => {
  const c={lock:'lock.first',lock_3:'lock.other',hidden:{lock:true}};
  assert.equal(nextButtonKey(c,'lock'),'lock_2');
  assert.equal(labelFor(c,'lock_2'),'Dørlås 2');
  assert.equal(buttonType('cabin_temp_12'),'cabin_temp');
  for(const k of ['cabin','lock_1','lock_0','lock_13','lock_2_3','toString','unknown'])assert.equal(buttonType(k),null);
  for(let i=2;i<=12;i++)c['lock_'+i]='lock.device_'+i;
  assert.equal(nextButtonKey(c,'climate'),null);
  assert.equal(controlKeys(c).length,12);
  assert.equal(defaultAction('lock.car','lock'),'confirm');
  assert.equal(defaultAction('switch.vehicle_ignition','climate'),'more-info');
  assert.equal(defaultAction('number.temperature','cabin_temp'),'temperature');
  assert.equal(intent(vehicle(),{...c,climate:'switch.excess',order:controlKeys(c)},'climate'),null);
});

test('a busy lock in direct mode sends no service and opens no details dialog', () => {
  const cmd=intent(vehicle({lock:'locking'}),{...config,actions:{lock:'toggle'}},'lock');
  assert.equal(cmd.action,'lock-unavailable');
  assert.equal(cmd.service,undefined);
});

test('free placement orders six independent readings without replacing any built-in slots or controls', () => {
  const c = {...demo, free_layout:{enabled:true}, custom_1:'sensor.outdoor', custom_2:'device_tracker.car',
    custom_3:'sensor.charging_speed', custom_4:'binary_sensor.cable', custom_5:'sensor.eco', custom_6:'lock.doere',
    labels:{custom_2:'Parkering'}, sensor_order:['custom_4','pressure'], actions:{custom_6:'toggle'}};
  const h = vehicle({...sample, custom_1:'-4.25', custom_2:'P-hus V', custom_3:0, custom_4:'on', custom_5:'off'}, c);
  h.states[c.custom_1].attributes = {friendly_name:'Ude', unit_of_measurement:'°C'};
  h.states[c.custom_2].attributes = {friendly_name:'Location'};
  h.states[c.custom_3].attributes = {unit_of_measurement:'kW'};
  const r = read(h,c);
  assert.deepEqual([...customSensors], ['custom_1','custom_2','custom_3','custom_4','custom_5','custom_6']);
  assert.deepEqual(keys(r.sensors), ['custom_4','pressure','soc','range','odometer','charge','cabin',...customSensors.filter(k=>k!=='custom_4')]);
  assert.deepEqual(keys(r.controls), [...buttons]);
  assert.equal(labelFor(c,'custom_1'), 'Sensor 1');
  assert.deepEqual(Array.from(customSensors,key=>{const s=r.sensors.find(t=>t.key===key);return [s.label,s.value,s.unit,s.active]}), [
    ['Ude','-4,25','°C',null], ['Parkering','P-hus V','',null], ['Sensor 3','0','kW',null],
    ['Sensor 4','Til','',true], ['Sensor 5','Fra','',false], ['Sensor 6','locked','',null]
  ]);
  for (const key of customSensors)
    assert.deepEqual({...intent(h,c,key)}, {entity:c[key],action:'more-info'});
  assert.equal(intent(h,c,'lock').service,'unlock');
});

test('custom readings cannot be tapped outside free placement, when hidden, or with invalid keys or IDs', () => {
  const c = {custom_1:'switch.ac',custom_2:'button.start',custom_3:'sensor.contact',custom_4:'bad id',
    custom_5:'sensor.charge',custom_7:'lock.door', actions:{custom_1:'toggle'}, hidden:{custom_2:true}};
  const h = vehicle({custom_1:'on', custom_3:'unknown'},c);
  for (const enabled of [false, undefined, 'true', 1]) {
    const disabled = {...c, free_layout:{enabled}};
    assert.equal(read(h,disabled).sensors.length,0);
    assert.equal(intent(h,disabled,'custom_1'),null);
  }
  c.free_layout = {enabled:true};
  assert.deepEqual(keys(read(h,c).sensors), ['custom_1','custom_3','custom_5']);
  for (const key of ['custom_2','custom_4','custom_7']) assert.equal(intent(h,c,key),null);
  assert.deepEqual({...intent(h,c,'custom_1')}, {entity:c.custom_1,action:'more-info'});
  assert.deepEqual(Array.from(read(h,c).sensors.slice(1), s=>s.value), ['Ukendt','Utilgængelig']);
  h.states[c.custom_5] = {state:'unavailable', attributes:{unit_of_measurement:'%'}};
  assert.equal(read(h,c).sensors[2].unit,'');
});
