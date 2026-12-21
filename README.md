# AutoPulse

A vehicle dashboard card for Home Assistant. Pick one of 20 layouts, add a picture of your car and arrange up to 12 controls and six readings. The default layout is **14 · Knapper**.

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
- Readings open entity details. Lock and cover commands require confirmation. Choose **Vis flere oplysninger** for a read-only control. Check which vehicle function a switch actually operates before enabling it.
- **Tilpas størrelse** adjusts the card, image, icons and text. **Ydre margener** adds 0–64 px independently on each side. Width stays within the dashboard column.
