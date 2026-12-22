# AutoPulse

## 1.2.1

- Check for private files and generated output in CI. Publish the browser-tested bundle without rebuilding it.

## 1.2.0

- Move individual readings and the vehicle image with touch, mouse, arrow keys or sliders. Choose a starting arrangement, snap to a grid, change sizes and styles or undo edits. Automatic layouts remain the default.
- Display six extra read-only entities in free placement mode. Each keeps its own name, icon, colour and position.
- Add ten illustrated themes (21–30). All 30 themes support free placement.

## 1.1.0

- Add multiple independent controls of the same type, up to 12 per card. Existing single controls keep their keys.
- Set cabin temperature from a supported Home Assistant selector, number or climate entity. Optionally choose a temperature when starting AC.
- Display FordPass MIN, MAX and half-degree temperatures while sending the original option IDs. Label the FordPass remote-start switch explicitly.
- Honour explicit direct actions, including locking and unlocking without a confirmation dialog. Check existing `actions` settings before updating. Locks still default to confirmation. Recognised ignition switches continue to require confirmation.
- Show selected sensor icons, including the battery in layouts 16 and 17.

## 1.0.0

- Choose from 20 vehicle layouts, including 10 compact layouts. Design 14 (Knapper) is the default.
- Display a picture from Home Assistant, a local path or a URL. The whole picture fits inside its frame.
- Configure up to 12 controls and six readings. Reorder fields and change their labels, icons, colours and actions in the Danish editor.
- Adjust card size, text, icons, image scale, colours, opacity and four independent outer margins.
- Tap readings for Home Assistant details. Lock and cover commands ask for confirmation. Recognised ignition switches open details by default.

Install the dashboard card through HACS using the custom repository `direhawks/autopulse`, or register the attached JavaScript file as a module.
