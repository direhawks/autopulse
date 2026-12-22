const test = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const { runInNewContext } = require('node:vm');

const source = ['core','icons','scenes','panoramas','west','east','layout','template']
  .map(name => readFileSync(join(__dirname,'../src',name+'.js'),'utf8')).join('\n');
const render = runInNewContext(source+'\napTemplate');
const values = {soc:'89',range:'321',odometer:'14954',charge:'no',cabin:'21.5',pressure:'2.6'};
const config = {}, hass = {states:{}};
for (const [key,state] of Object.entries(values)) {
  config[key] = 'sensor.vehicle_'+key;
  hass.states[config[key]] = {state};
}

for (const custom of [false,true]) {
  test((custom ? 'reordered custom' : 'default')+' sensor icons appear once per reading in all layouts', () => {
    const icons = {soc:'bolt',range:'car',odometer:'wheel',charge:'port',cabin:'climate',pressure:'lights'};
    const options = custom ? {icons,colors:{soc:'#1f84db'},sensor_order:['odometer','soc','charge','range']} : {};
    for (let design=1; design<=30; design++) {
      const html = render(hass,{...config,...options,design});
      const readings = html.match(/<button\b[^>]*>[^]*?<\/button>/g);
      for (const key of Object.keys(values)) {
        const body = readings.find(s=>s.includes('data-key="'+key+'"'));
        const symbol = 'ico-'+(custom ? icons[key] : key);
        assert.deepEqual(body.match(/\bico-\w+/g),[symbol],design+' · '+key);
        if (custom && key==='soc') assert.match(body,/--local:#1f84db/);
      }
    }
  });
}
