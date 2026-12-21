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
  const labels = Object.freeze({...buttonNames, ...sensorNames});
  const buttons = Object.freeze(Object.keys(buttonNames));
  const sensors = Object.freeze(Object.keys(sensorNames));
  const units = {soc:'%', range:'km', odometer:'km', charge:'', cabin:'°C', pressure:'bar'};
  const display = new Intl.NumberFormat('da-DK', {maximumFractionDigits:2});
  const normalize = value => String(value ?? '').trim().toLowerCase().replace(/[ -]+/g, '_');

  function ordered(keys, order) {
    if (!Array.isArray(order)) return keys;
    return [...new Set([...order, ...keys])].filter(key => keys.includes(key));
  }

  function entityFor(config, key) {
    if (!Object.hasOwn(labels, key) || config?.hidden?.[key] === true ||
        (key === 'odometer' && config?.show_odometer === false)) return null;
    const entity = config?.[key];
    return typeof entity === 'string' && /^[a-z_]+\.[a-z0-9_]+$/.test(entity.trim()) ? entity.trim() : null;
  }

  function labelFor(config, key) {
    return String(config?.labels?.[key] ?? '').trim() || labels[key];
  }

  function measurement(key, raw) {
    const text = String(raw ?? '').trim();
    if (!/^-?\d+(?:[.,]\d+)?$/.test(text)) return null;
    const n = Number(text.replace(',', '.'));
    if (!Number.isFinite(n) || (key !== 'cabin' && n < 0) || (key === 'soc' && n > 100)) return null;
    return n;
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

  function confirmation(key, label, active, service, ignition, requested) {
    if (service === 'press') return 'Vil du aktivere knappen “' + label + '”?';
    if (ignition) return active ? 'Vil du slukke bilens tænding?' : 'Vil du aktivere bilens tænding?';
    if (service === 'unlock') return 'Vil du låse op?';
    if (service === 'lock') return 'Vil du låse?';
    const target = {port:'ladeporten', trunk:'bagklappen', windows:'vinduerne'}[key];
    if (target || service === 'open_cover' || service === 'close_cover')
      return 'Vil du ' + (active ? 'lukke ' : 'åbne ') + (target || '“' + label + '”') + '?';
    if (key === 'lock') return 'Vil du ændre låsens tilstand?';
    if (key === 'alarm') return active ? 'Vil du frakoble alarmen?' : 'Vil du tilkoble alarmen?';
    if (key === 'mirrors' || key === 'lights' || requested === 'confirm')
      return 'Vil du ' + (active ? 'slukke' : 'tænde') + ' for “' + label + '”?';
    return null;
  }

  function resolve(hass, config, key) {
    const entity = entityFor(config, key);
    if (!entity) return null;
    const info = {entity, action: 'more-info'};
    if (sensors.includes(key)) return {intent: info};
    const domain = entity.split('.')[0];
    const state = normalize(hass?.states?.[entity]?.state);
    const [active, status, service] = describe(key, domain, state);
    const label = labelFor(config, key);
    const ignition = /(?:\.|_)(?:ignition|remote_?start)(?:_|$)/.test(entity);
    const requested = config.actions?.[key] ?? (ignition ? 'more-info' : 'toggle');
    let intent = info;
    if ((requested === 'toggle' || requested === 'confirm') && service) {
      const confirm = confirmation(key, label, active, service, ignition, requested);
      intent = {entity, action:'toggle', domain, service, data:{entity_id:entity}, confirm};
    }
    return {control:{key, entity, label, active, status, action:intent.action}, intent};
  }

  function read(hass, config = {}) {
    const controls = ordered(buttons, config?.order).map(key => resolve(hass, config, key)?.control).filter(Boolean);
    const result = {soc:null, range:null, odometer:null, controls, sensors:[]};
    for (const key of ordered(sensors, config?.sensor_order)) {
      const entity = entityFor(config, key);
      if (!entity) continue;
      const item = hass?.states?.[entity];
      const label = labelFor(config, key);
      let value, unit = '', active = null;
      if (key === 'charge') {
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

  return {labels, buttons, sensors, read, intent:(hass, config, key) => resolve(hass, config, key)?.intent ?? null};
})();
