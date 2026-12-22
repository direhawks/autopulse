# AutoPulse

A vehicle dashboard card for Home Assistant. Choose from 30 themes, add a vehicle picture and arrange up to 12 controls. Automatic layouts support six readings. Free placement adds six optional fields. The default layout is **14 · Knapper**.

![AutoPulse with a fictional vehicle, 12 controls and six readings](assets/preview.png)

## Install

In HACS, add `https://github.com/direhawks/autopulse` as a custom **Dashboard** repository. Download AutoPulse, refresh Home Assistant and add AutoPulse to your dashboard.

For manual installation, place [autopulse-card.js](https://github.com/direhawks/autopulse/releases/latest/download/autopulse-card.js) in `/config/www/` and register `/local/autopulse-card.js` as a JavaScript module.

## Configure

AutoPulse uses entities from your existing vehicle integration. The visual editor is in Danish. Under **Bil og design**, select a picture or enter a path. The whole picture fits inside its frame. Under **Sensorer** and **Knapper og handlinger**, choose only the entities you have. You can rename, reorder, hide and recolour each field.

```yaml
type: custom:autopulse-card
design: 14
image: /local/car.jpg
soc: sensor.car_battery
range: sensor.car_range
odometer: sensor.car_distance
charge: sensor.car_charging
lock: lock.car_doors
climate: switch.car_climate
defrost: switch.car_defrost
port: cover.car_charge_port
```

- Other control slots are `driver`, `passenger`, `wheel`, `trunk`, `windows`, `lights`, `mirrors` and `alarm`. The two additional readings are `cabin` and `pressure`.
- Readings open entity details. Locks and covers default to **Bekræft først**. Choose **Til/fra · direkte** for immediate control, including unlocking, or **Vis flere oplysninger** to open details. Recognised ignition switches retain their confirmation prompt. Check which vehicle function a switch actually operates before enabling it.
- **Tilpas størrelse** adjusts the card, image, icons and text. **Ydre margener** adds 0–64 px independently on each side. Width stays within the dashboard column.

## Free placement

Open **Placering** and enable **Fri placering**. Start with readings along the edges, at the sides, above the vehicle or below it. Drag the vehicle and each reading in the editor. You can also pick a field from the list and use the position or size sliders. Arrow keys move a focused field by 1%, or 5% with Shift. Optional grid snapping applies when dragging.

Choose a labelled tile, a compact badge or text without a background for each reading. An overlap warning helps locate stacked fields. **Fortryd** undoes a change in the current editing session. Switching themes keeps the positions. Turning free placement off restores the automatic layout and retains your settings.

Use **+ Sensor** to add any Home Assistant entity as a read-only value. **Placér på kortet** returns to the layout editor with that reading selected. The six optional keys are `custom_1` through `custom_6`. The control grid stays separate from the movable area. The layout editor cannot operate the vehicle.

```yaml
type: custom:autopulse-card
design: 21
image: /local/car.jpg
soc: sensor.car_battery
range: sensor.car_range
custom_1: sensor.outdoor_temperature
labels:
  custom_1: Outside
icons:
  custom_1: cabin
free_layout:
  enabled: true
  preset: edges
  height: 100
  items:
    soc: {x: 0, y: 0, size: 100, style: tile}
    range: {x: 100, y: 0, style: pill}
    vehicle: {x: 50, y: 50, size: 90}
    custom_1: {x: 50, y: 100, style: text}
```

Coordinates run from 0 to 100 across the space available to each field. At 100 the far edge aligns with the canvas boundary. Presets are `edges`, `sides`, `top` and `bottom`. The canvas height setting ranges from 75 to 180 percent, with a minimum based on the number of rows. Individual sizes range from 60 to 160 percent.

## Repeated controls and cabin temperature

Under **Knapper og handlinger**, use **Tilføj knap** to add the same type again. You can have up to 12 controls in total. Each has independent settings. In YAML, append `_2`, `_3` and so on to the original key.

Add **Kabinetemperatur** and select a writable `select`, `input_select`, `number`, `input_number` or `climate` entity. Tap it to set a target independently of the measured cabin sensor. On a climate button, **Temperaturvælger ved start af AC** optionally prompts for a target before switching on. The card sends the selected target first and skips the start command if Home Assistant rejects the change. Turning off skips the temperature picker.

```yaml
type: custom:autopulse-card
design: 16
lock: lock.car_doors
lock_2: lock.cargo
climate: switch.car_climate
cabin_temp: select.car_temperature
cabin: sensor.car_temperature
labels:
  lock_2: Bagagerum
actions:
  lock: confirm
  lock_2: more-info
  climate: toggle
ac_targets:
  climate: cabin_temp
```
