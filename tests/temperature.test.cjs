const test = require('node:test');
const assert = require('node:assert/strict');
const {readFileSync} = require('node:fs');
const {join} = require('node:path');
const {runInNewContext} = require('node:vm');
const {read, command} = runInNewContext(
  readFileSync(join(__dirname, '../src/temperature.js'), 'utf8') + '\nAutoTemperature'
);
const home = (entity, state, attributes) => ({states:{[entity]:{state, attributes}}});

test('select and input_select keep exact vehicle options and refuse stale choices', () => {
  for (const entity of ['select.cabin', 'input_select.cabin']) {
    const options = ['Low', '21.5', '22 °C', 'High'];
    const ha = home(entity, '22 °C', {options});
    const target = read(ha, entity);
    assert.equal(target.display, '22 °C');
    assert.deepEqual([...target.options], options);
    for (const option of options) {
      const request = command(ha, entity, option);
      assert.equal(request.domain, entity.split('.')[0]);
      assert.equal(request.service, 'select_option');
      assert.deepEqual({...request.data}, {entity_id:entity, option});
    }
    assert.equal(command(ha, entity, '22'), null);
    ha.states[entity].state = '21.5';
    assert.equal(read(ha, entity).display, '21,5 °C');
    ha.states[entity].attributes.options = ['21.5', '22 °C'];
    assert.equal(command(ha, entity, 'High'), null);
  }
});

test('number and input_number validate fractional steps relative to the minimum', () => {
  for (const entity of ['number.cabin', 'input_number.cabin']) {
    const ha = home(entity, '20.1', {min:18.1, max:24.1, step:0.2, unit_of_measurement:'°C'});
    assert.equal(read(ha, entity).display, '20,1 °C');
    const request = command(ha, entity, '21,3');
    assert.equal(request.domain, entity.split('.')[0]);
    assert.equal(request.service, 'set_value');
    assert.deepEqual({...request.data}, {entity_id:entity, value:21.3});
    for (const bad of [18, 19.2, 24.2, null, '', true, '22 °C', Infinity, NaN])
      assert.equal(command(ha, entity, bad), null);
    ha.states[entity].attributes.max = 21;
    assert.equal(command(ha, entity, 21.3), null);
  }
});

test('climate changes the target while off without sending a start command', () => {
  const entity = 'climate.car';
  const attrs = {current_temperature:11, temperature:21.5, min_temp:17, max_temp:28, target_temp_step:0.5};
  const ha = home(entity, 'off', attrs);
  assert.equal(read(ha, entity).value, 21.5);
  const request = command(ha, entity, 22);
  assert.equal(request.domain, 'climate');
  assert.equal(request.service, 'set_temperature');
  assert.deepEqual({...request.data}, {entity_id:entity, temperature:22});
  assert.equal(command(ha, entity, 22.25), null);
  delete attrs.temperature;
  assert.equal(read(ha, entity), null);
  assert.equal(command(ha, entity, 22), null);
});

test('climate can use the configured unit and fallback limits', () => {
  const ha = home('climate.car', 'cool', {temperature:72});
  ha.config = {unit_system:{temperature:'°F'}};
  const target = read(ha, 'climate.car');
  assert.equal(target.display, '72 °F');
  assert.equal(target.step, 1);
  assert.equal(command(ha, 'climate.car', 73).data.temperature, 73);
});

test('missing, unavailable, read-only and malformed targets generate no commands', () => {
  for (const [entity, state, attrs] of [
    ['sensor.cabin','21',{}], ['number.missing',null,{}], ['number.car','unavailable',{}],
    ['climate.car','unknown',{temperature:21}], ['input_select.car','20',{}],
    ['number.car','21',{step:0}], ['number.car','21',{min:22, max:20}]
  ]) {
    const ha = home(entity, state, attrs);
    assert.equal(read(ha, entity), null);
    assert.equal(command(ha, entity, 21), null);
  }
  assert.equal(command({}, 'number.car', 21), null);
});

test('FordPass half degrees and both limits retain the exact select option IDs', () => {
  const entity='select.fordpass_vehicle_rcctemperature';
  const options=['lo', ...Array.from({length:29},(_,i)=>(16+i/2).toFixed(1).replace('.','_')), 'hi'];
  const hass=home(entity,'20_0',{options});
  for (const [i,raw] of options.entries()) {
    hass.states[entity].state=raw;
    const label=i===0?'❄|MIN':i===30?'☀|MAX':(15.5+i/2).toFixed(1)+' °C';
    assert.equal(read(hass,entity).display,label);
    assert.deepEqual({...command(hass,entity,raw).data},{entity_id:entity,option:raw});
    assert.equal(command(hass,entity,label),null);
  }
  hass.states[entity].state='20_5';
  hass.config={unit_system:{temperature:'°F'}};
  assert.equal(read(hass,entity).display,'68.9 °F');
  assert.equal(command(hass,entity,'20_5').data.option,'20_5');
  const renamed=home('select.target','20_5',{options:['lo','20_5','hi']});
  assert.equal(read(renamed,'select.target').display,'20.5 °C');
  assert.equal(command(renamed,'select.target','21_0'),null);
});
