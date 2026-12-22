// Pure data adapter. Resolve intent again at tap time, using the current HA state.
const AutoCore = (() => {
  const buttonNames = {
    lock: 'Dørlås', climate: 'Klima', defrost: 'Afrimning', port: 'Ladeport',
    driver: 'Sæde V', passenger: 'Sæde H', wheel: 'Ratvarme', trunk: 'Bagklap',
    windows: 'Vinduer', lights: 'Forlygter', mirrors: 'Spejle', alarm: 'Alarm'
  };
  const sensorNames = {
    soc: 'Batteri', range: 'Rækkevidde', odometer: 'Kilometerstand',
    charge: 'Opladning', cabin: 'Kabine', pressure: 'Dæktryk'
  };
  const labels = Object.freeze({...buttonNames, cabin_temp:'Kabinetemperatur', ...sensorNames});
  const buttons = Object.freeze(Object.keys(buttonNames));
  const buttonTypes = Object.freeze([...buttons,'cabin_temp']);
  const limit = 12;
  const sensors = Object.freeze(Object.keys(sensorNames));
  const customSensors = Object.freeze(Array.from({length:6}, (_, i) => 'custom_' + (i + 1)));
  const activeCustomSensors = config => config?.free_layout?.enabled === true ? customSensors : [];
  const isSensor = (config, key) => sensors.includes(key) || activeCustomSensors(config).includes(key);
  const units = {soc:'%', range:'km', odometer:'km', charge:'', cabin:'°C', pressure:'bar'};
  const display = new Intl.NumberFormat('da-DK', {maximumFractionDigits:2});
  const normalize = value => String(value ?? '').trim().toLowerCase().replace(/[ -]+/g, '_');

  function ordered(keys, order) {
    if (!Array.isArray(order)) return keys;
    return [...new Set([...order, ...keys])].filter(key => keys.includes(key));
  }

  // The original, unsuffixed keys remain valid. A second instance gets its
  // own stable key, keeping all per-button settings intact when reordered.
  function buttonType(key) {
    if (typeof key !== 'string') return null;
    const type = key.replace(/_(?:[2-9]|1[0-2])$/, '');
    return buttonTypes.includes(type) ? type : null;
  }
  function controlKeys(config) {
    const assigned = Object.keys(config || {}).filter(k => buttonType(k) && config[k]);
    const base = buttonTypes.filter(k => assigned.includes(k));
    const extras = assigned.filter(k => !base.includes(k));
    return ordered([...base, ...extras],config?.order).slice(0,limit);
  }
  function nextButtonKey(config,type) {
    if (!buttonTypes.includes(type) || controlKeys(config).length >= limit) return null;
    for (let i=1;i<=limit;i++) {
      const key=i===1 ? type : type+'_'+i;
      if (!config?.[key]) return key;
    }
    return null;
  }
  function entityFor(config, key) {
    if ((!isSensor(config, key) && !buttonType(key)) || config?.hidden?.[key] === true ||
        (key === 'odometer' && config?.show_odometer === false)) return null;
    const entity = config?.[key];
    const pattern = customSensors.includes(key) ? /^[a-z0-9_]+\.[a-z0-9_]+$/ : /^[a-z_]+\.[a-z0-9_]+$/;
    return typeof entity === 'string' && pattern.test(entity.trim()) ? entity.trim() : null;
  }

  function labelFor(config, key, item) {
    const override = String(config?.labels?.[key] ?? '').trim();
    if (override) return override;
    if (customSensors.includes(key))
      return String(item?.attributes?.friendly_name ?? '').trim() || 'Sensor ' + key.slice('custom_'.length);
    const type = buttonType(key) || key;
    const base = type === 'cabin_temp' ? 'Kabine' : labels[type];
    const suffix = key === type ? '' : ' ' + key.slice(type.length+1);
    return base+suffix;
  }

  function measurement(key, raw) {
    const text = String(raw ?? '').trim();
    if (!/^-?\d+(?:[.,]\d+)?$/.test(text)) return null;
    const n = Number(text.replace(',', '.'));
    if (!Number.isFinite(n) || (sensors.includes(key) && key !== 'cabin' && n < 0) ||
        (key === 'soc' && n > 100)) return null;
    return n;
  }

  function customReading(key, entity, item) {
    const text = String(item?.state ?? '').trim();
    const state = normalize(text);
    if (!state || ['none','unknown','unavailable'].includes(state))
      return {value:state === 'unknown' ? 'Ukendt' : 'Utilgængelig', unit:'', active:null};
    if (/^(?:binary_)?sensor\./.test(entity) && (state === 'on' || state === 'off'))
      return {value:state === 'on' ? 'Til' : 'Fra', unit:'', active:state === 'on'};
    const n = measurement(key, text);
    return {value:n === null ? text : display.format(n),
      unit:String(item?.attributes?.unit_of_measurement ?? '').trim(), active:null};
  }

  function charging(state) {
    if (['on','yes','true','1','charging','ja','lader'].includes(state)) return [true, 'Lader'];
    if (['on_hold','paused'].includes(state)) return [false, 'På pause'];
    if (['full','fully_charged','complete','charged'].includes(state)) return [false, 'Opladet'];
    if (['off','no','false','0','idle','not_charging','disconnected','nej','lader_ikke'].includes(state))
      return [false, 'Lader ikke'];
    return [null, !state || state === 'unavailable' ? 'Utilgængelig' : 'Ukendt'];
  }

  function describe(key, domain, state) {
    if (!state || ['unavailable', 'none', 'unknown'].includes(state))
      return [null, state === 'unknown' ? 'Ukendt' : 'Utilgængelig'];
    if (['button', 'input_button'].includes(domain)) return [false, 'Aktivér', 'press'];
    if (state === 'locked') return [true, 'Låst', domain === 'lock' && 'unlock'];
    if (state === 'unlocked') return [false, 'Ulåst', domain === 'lock' && 'lock'];
    if (state === 'open') return [true, key === 'windows' ? 'Åbne' : 'Åben', domain === 'cover' && 'close_cover'];
    if (state === 'closed') return [false, key === 'windows' ? 'Lukkede' : 'Lukket', domain === 'cover' && 'open_cover'];
    if (['locking', 'unlocking', 'opening', 'closing'].includes(state))
      return [null, {locking:'Låser', unlocking:'Låser op', opening:'Åbner', closing:'Lukker'}[state]];
    if (state === 'jammed') return [null, 'Blokeret'];
    if (domain === 'alarm_control_panel') {
      if (state === 'disarmed') return [false, 'Frakoblet'];
      if (state.startsWith('armed_')) return [true, 'Tilkoblet'];
      if (state === 'triggered') return [true, 'Udløst'];
    }
    const hvac = domain === 'climate' && ['heat', 'cool', 'heat_cool', 'auto', 'dry', 'fan_only'].includes(state);
    if (state === 'on' || state === 'off' || hvac) {
      const active = state !== 'off';
      // HA's binary lock sensor reports on when the lock is open.
      if (key === 'lock' && domain === 'binary_sensor') return [!active, active ? 'Ulåst' : 'Låst'];
      let status = active ? 'Tændt' : 'Slukket';
      if (key === 'port' || key === 'trunk') status = active ? 'Åben' : 'Lukket';
      if (key === 'windows') status = active ? 'Åbne' : 'Lukkede';
      if (key === 'alarm') status = active ? 'Tilkoblet' : 'Frakoblet';
      const canSwitch = ['switch', 'light', 'input_boolean', 'climate'].includes(domain);
      return [active, status, canSwitch && (active ? 'turn_off' : 'turn_on')];
    }
    return [null, 'Ukendt'];
  }

  const isIgnition = entity => /(?:\.|_)(?:ignition|remote_?start)(?:_|$)/.test(entity);
  const isFordRemote = entity => /^switch\.fordpass_.+_ignition$/.test(entity);
  function defaultAction(entity,type) {
    if (type === 'cabin_temp') return 'temperature';
    const domain = String(entity).split('.')[0];
    if (isIgnition(entity) || ['binary_sensor','sensor','alarm_control_panel'].includes(domain)) return 'more-info';
    return ['lock','cover','button','input_button'].includes(domain) ||
      ['lock','port','trunk','windows','lights','mirrors','alarm'].includes(type) ? 'confirm' : 'toggle';
  }
  function confirmation(key, label, active, service, entity) {
    if (service === 'press') return 'Vil du aktivere knappen “' + label + '”?';
    if (isFordRemote(entity)) return active ? 'Vil du stoppe bilens fjernstart?' : 'Vil du fjernstarte bilen for at tænde klimaanlægget?';
    if (isIgnition(entity)) return active ? 'Vil du slukke bilens tænding?' : 'Vil du aktivere bilens tænding?';
    if (service === 'unlock') return 'Vil du låse “' + label + '” op?';
    if (service === 'lock') return 'Vil du låse “' + label + '”?';
    if (['port','trunk','windows'].includes(key) || service === 'open_cover' || service === 'close_cover')
      return 'Vil du ' + (active ? 'lukke ' : 'åbne ') + '“' + label + '”?';
    if (key === 'lock') return 'Vil du ændre låsen “' + label + '”?';
    if (key === 'alarm') return 'Vil du ' + (active ? 'frakoble' : 'tilkoble') + ' “' + label + '”?';
    return 'Vil du ' + (active ? 'slukke' : 'tænde') + ' for “' + label + '”?';
  }

  function resolve(hass, config, key) {
    const entity = entityFor(config, key);
    if (!entity) return null;
    const info = {entity, action: 'more-info'};
    if (isSensor(config, key)) return {intent: info};
    const domain = entity.split('.')[0];
    const state = normalize(hass?.states?.[entity]?.state);
    const type = buttonType(key);
    const label = labelFor(config, key);
    const requested = config.actions?.[key] ?? defaultAction(entity,type);
    if (type === 'cabin_temp') {
      const target = AutoTemperature.read(hass,entity);
      const intent = requested==='temperature' && target ? {entity,action:'temperature'} : info;
      const status = target?.display ?? 'Utilgængelig';
      return {control:{key,type,entity,label,active:target ? false : null,status,action:intent.action},intent};
    }
    const [active, status, service] = describe(type, domain, state);
    const ignition = isIgnition(entity);
    let intent = requested==='toggle' && !service && domain==='lock'
      ? {entity,action:'lock-unavailable'} : info;
    if ((requested === 'toggle' || requested === 'confirm') && service) {
      const confirm = requested==='confirm' || ignition ? confirmation(type, label, active, service, entity) : null;
      intent = {entity, action:'toggle', domain, service, data:{entity_id:entity}, confirm};
      const target = config.ac_targets?.[key];
      if (type==='climate' && service==='turn_on' && target) {
        const cabin = buttonType(target)==='cabin_temp' && controlKeys(config).includes(target)
          ? resolve(hass,config,target)?.intent : null;
        // Never start without a requested setpoint if the selector disappeared.
        if (cabin?.action!=='temperature') intent={entity,action:'unavailable'};
        else intent.temperature = cabin.entity;
      }
    }
    return {control:{key, type, entity, label, active, status, action:intent.action}, intent};
  }

  function read(hass, config = {}) {
    const controls = controlKeys(config).map(key => resolve(hass, config, key)?.control).filter(Boolean);
    const result = {soc:null, range:null, odometer:null, controls, sensors:[]};
    const keys = ordered([...sensors,...activeCustomSensors(config)], config?.sensor_order);
    for (const key of keys) {
      const entity = entityFor(config, key);
      if (!entity) continue;
      const item = hass?.states?.[entity];
      const label = labelFor(config, key, item);
      let value, unit = '', active = null;
      if (customSensors.includes(key)) {
        ({value, unit, active} = customReading(key, entity, item));
      } else if (key === 'charge') {
        [active, value] = charging(normalize(item?.state));
      } else {
        const n = measurement(key, item?.state);
        if (key === 'soc' || key === 'range' || key === 'odometer') result[key] = n;
        value = n === null ? '–' : display.format(n);
        unit = String(item?.attributes?.unit_of_measurement ?? '').trim() || units[key];
      }
      result.sensors.push({key, entity, label, value, unit, active});
    }
    return result;
  }

  function intent(hass,config,key) {
    if (!isSensor(config, key) && !controlKeys(config).includes(key)) return null;
    return resolve(hass,config,key)?.intent ?? null;
  }
  return {labels,buttons,buttonTypes,buttonType,controlKeys,nextButtonKey,defaultAction,
    isIgnition,isFordRemote,labelFor,sensors,customSensors,read,intent};
})();
