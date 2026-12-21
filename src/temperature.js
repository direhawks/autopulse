// A cabin target is writable. Never substitute a measured cabin temperature.
const AutoTemperature = (() => {
  const format = new Intl.NumberFormat('da-DK', {maximumFractionDigits: 4});

  function number(raw) {
    if (typeof raw === 'number') return Number.isFinite(raw) ? raw : null;
    if (typeof raw !== 'string' || !/^[+-]?\d+(?:[.,]\d+)?$/.test(raw.trim())) return null;
    const n = Number(raw.replace(',', '.'));
    return Number.isFinite(n) ? n : null;
  }

  // Keep the option ID for select_option, even when the displayed text is
  // translated. FordPass stores Celsius in the ID regardless of HA units.
  function optionLabel(hass, entity, raw, unit) {
    const state = hass.states[entity];
    const encoded = /_rcctemperature$/.test(entity) ||
      state.attributes.options.some(v => /^\d{2}_[05]$/.test(v));
    if (encoded) {
      if (raw.toLowerCase() === 'lo') return '❄|MIN';
      if (raw.toLowerCase() === 'hi') return '☀|MAX';
      if (/^\d{2}_[05]$/.test(raw)) {
        const c = Number(raw.replace('_','.'));
        const f = /^(?:°?F|℉)$/i.test(unit);
        return (f ? c * 1.8 + 32 : c).toFixed(1) + (f ? ' °F' : ' °C');
      }
    }
    const n = number(raw);
    if (n !== null) return format.format(n) + ' ' + unit;
    return hass.formatEntityState?.(state, raw) || raw;
  }

  function read(hass, entity) {
    if (typeof entity !== 'string' ||
        !/^(?:select|input_select|number|input_number|climate)\.[a-z0-9_]+$/.test(entity)) return null;
    const state = hass?.states?.[entity];
    if (!state || state.state == null || ['', 'unknown', 'unavailable'].includes(state.state)) return null;
    const domain = entity.split('.')[0];
    const a = state.attributes || {};
    const unit = String(a.unit_of_measurement || a.temperature_unit ||
      hass?.config?.unit_system?.temperature || '°C').trim();
    const display = n => format.format(n) + ' ' + unit;

    if (domain === 'select' || domain === 'input_select') {
      // Service calls require the exact option, including spaces, case and units.
      const {options} = a, value = state.state;
      if (!Array.isArray(options) || !options.includes(value) ||
          !options.every(option => typeof option === 'string')) return null;
      return {value, options:[...options], unit, display:optionLabel(hass,entity,value,unit)};
    }

    const climate = domain === 'climate';
    const fahrenheit = /^(?:°?F|℉)$/i.test(unit);
    const value = number(climate ? a.temperature : state.state);
    const min = number((climate ? a.min_temp : a.min) ?? (fahrenheit ? 60 : 16));
    const max = number((climate ? a.max_temp : a.max) ?? (fahrenheit ? 86 : 30));
    const step = number((climate ? a.target_temp_step : a.step) ?? (fahrenheit ? 1 : 0.5));
    if ([min, max, step, value].includes(null) || min >= max || step <= 0 ||
        value < min || value > max) return null;
    return {value, min, max, step, unit, display:display(value)};
  }

  function command(hass, entity, raw) {
    // Re-read options and bounds at submission time in case the vehicle changed mode.
    const target = read(hass, entity);
    if (!target) return null;
    const domain = entity.split('.')[0];
    if (target.options) {
      if (!target.options.includes(raw)) return null;
      return {domain, service:'select_option', data:{entity_id:entity, option:raw}};
    }
    const value = number(raw);
    if (value === null || value < target.min || value > target.max) return null;
    const ticks = (value - target.min) / target.step;
    if (!Number.isFinite(ticks) || Math.abs(ticks - Math.round(ticks)) > 1e-7) return null;
    if (domain === 'climate')
      return {domain, service:'set_temperature', data:{entity_id:entity, temperature:value}};
    return {domain, service:'set_value', data:{entity_id:entity, value}};
  }

  return {read, command, optionLabel};
})();
