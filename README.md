# Glass Dashboard

A frosted-glass, mobile-first card pack for Home Assistant. Every card has a visual editor, so nothing needs YAML.

> Every screen from the design is now covered: Home, rooms, Heating & Energy and Security.

## Cards

A card with one main action does it when you tap anywhere on it (a room tile opens its room, a camera opens the cameras pop-up). Cards with several different buttons, like the thermostat or media player, keep them separate.

### Home header · `custom:glass-home-header`

The top of Home. It has today's date, "Good evening, Alex" and your avatar with a dot that's green when you're home. Below that, one room's temperature is the big number (the decimal is greyed), with chips for the room, the temperature outside and the humidity.

```yaml
type: custom:glass-home-header
area: living_room        # optional, default the first room with a sensor
person: person.alex      # optional, default the signed-in user
```

### Favourites · `custom:glass-favourites`

The things you reach for most, as tiles three across under a "Favourites" heading. The row runs off the edge of the screen and scrolls sideways. A light that's on takes its light colour, anything else that's on goes dark, and off is glass. Tap to switch one, or to run a scene or script; hold for its pop-up.

```yaml
type: custom:glass-favourites
entities: [light.living_room_hue, light.living_room_bookshelf, scene.relax]
title: Favourites   # optional heading
style: pills        # optional: one row of chips instead of tiles
icon_style: ring    # optional: the icon in a ring (default: on its own)
```

### Heating & Energy tiles · `custom:glass-energy-tiles`

Two tiles side by side:

- **Heating:** what the thermostat is set to, how warm the room is and what it's doing.
- **Energy:** power right now, a dot chart of the last 12 hours (from Home Assistant's history) and what today has cost.

```yaml
type: custom:glass-energy-tiles
climate: climate.living_room
power: sensor.house_power
cost_entities: [sensor.electricity_cost_today, sensor.gas_cost_today]   # optional
cost_label: elec + gas                                                  # optional
navigation_path: /glass/energy                                          # optional
```

### Status chips · `custom:glass-status-chips`

One scrolling row of chips that sum up the house:

- **an open door or window** (first, in peach, only while something is open). It opens your Security view.
- **lights on**. It opens the **Lights** pop-up: how many are on, *All off* (then *Undo*), On / All / Offline filters, and every light by room. Tap a light to switch it.
- **room temperatures**, from coldest to warmest room ("Rooms 15–23°"). It opens **Room temperatures**:
  - the house average, and the weather outside
  - a tile per room, sorted by room or coldest or warmest, with a Cold / Cool / Comfy / Warm / Hot pill and a humidity scale
  - only Cold, Warm and Hot rooms get a faint coloured corner
- **low batteries**: any battery under 40%. It opens **Batteries**: every battery from lowest up, with an icon that shows the charge. Tiles under 40% turn dark, and phones are listed separately.

```yaml
type: custom:glass-status-chips
security_path: /glass/security   # optional
energy_path: /glass/energy       # optional, linked from Room temperatures
exclude_areas: [server_room]     # optional
light_fill: colour   # optional: the Lights pop-up’s rows fill with each light’s own colour (default: warm)
```

### Goodnight · `custom:glass-goodnight`

A late-evening card. It appears between 22:00 and 05:00 while lights are still on in the chosen rooms or a door is open, and stays hidden otherwise. **Slide** the green knob across to switch those lights off, or to run your own script instead. The card then says it's done and mentions any door that's still open. **Tap the tick** to put the lights back on.

By default it covers your lowest floor. Pick rooms, a script and the times in its editor. A keyboard press on the knob also confirms.

```yaml
type: custom:glass-goodnight
areas: [living_room, hallway, kitchen, office]   # optional
script: script.goodnight                         # optional
show_after: "22:00"                              # optional
show_until: "05:00"                              # optional
```

### Now playing · `custom:glass-now-playing`

Only appears while something is playing or paused, and shows the most recent player. It has the artwork, where it's playing ("Apple TV · Plex · Living Room"), the title, a progress bar and play/pause. Tap the card to open that room's view, or Home Assistant's player controls.

```yaml
type: custom:glass-now-playing
entities: [media_player.living_room_apple_tv, media_player.sonos_living_room]  # optional, default all
room_path: /glass/{area}                                                       # optional
```

### Around the house · `custom:glass-around`

Things that only matter for a while:

- **Bins** show from two days before collection until noon on the day. The tile has the day, a coloured dot per bin, "2 days / Tomorrow / Today", and when the next other bin is due. It works with one Waste Collection Schedule sensor per bin, or one sensor with the upcoming dates.
- **3D printer** shows while printing (progress, time left, print name) and for two hours after ("Done"). Tap it for the **printer pop-up**: progress, time left and when it'll be done, the layer, the chamber camera and light, nozzle / bed / AMS humidity, and Pause / Resume / Stop (Stop asks twice). Anything not set here (camera, light, temperatures, buttons, layers) is found on the printer's device by the Bambu Lab integration's names.

The two tiles share the row. One on its own spans the row, and with neither the card hides.

```yaml
type: custom:glass-around
bins: [sensor.green_bin, sensor.red_bin, sensor.grey_bin, sensor.blue_bin]
printer_status: sensor.p1s_print_status
printer_progress: sensor.p1s_print_progress
printer_remaining: sensor.p1s_remaining_time
printer_task: sensor.p1s_task_name
printer_name: P1S
```

### Menu · `custom:glass-menu`

The bottom menu: Home, Rooms, Energy and Security. The screen you're on is the dark pill with its name, and the others are icons. Tapping another slides the pill across; it's always the same width, so only the icons it jumps over move. It floats over the bottom of the screen. Any view in the same dashboard that isn't Home, Energy or Security counts as a room, and **Rooms** reopens the last room you viewed on that device. Leave out a path to hide that item.

```yaml
type: custom:glass-menu
home_path: /glass/home
rooms_path: /glass/living_room
energy_path: /glass/energy
security_path: /glass/security
```

### Rooms · `custom:glass-rooms`

Every area in your home as a room tile, grouped by floor with a Down / Up / Outside style switcher. It reads your Home Assistant areas and floors, so new rooms appear on their own. There's nothing to set up.

Add `favourites` to put a **Favourites** tab first, with those rooms in the order you list them.

```yaml
type: custom:glass-rooms
favourites: [living_room, office, bedroom]   # optional
exclude_areas: [server_room]   # optional
room_path: /glass/{area}       # optional: open a view per room
```

### Room tile · `custom:glass-room-tile`

One area on its own. It shows:

- how many of its lights are on ("4 of 6"), with a dot per light
- one line of context: an open door or window first (the tile turns peach), otherwise the temperature and humidity, then a door, media player or motion sensor
- a bulb button that turns all the room's lights off, or all on

A light group (such as a Hue room) isn't counted twice when its lights are in the room too. For the temperature, the tile uses the sensor chosen for the area in **Settings › Areas**. If none is chosen, it uses the room's own climate sensor, not one built into another device such as a 3D printer.

```yaml
type: custom:glass-room-tile
area: living_room
navigation_path: /glass/living   # optional
exclude_entities: [light.p1s_chamber_light]  # optional
```

## Room screen cards

Put these on one view per room. The room header's switcher moves between them.

### Room header · `custom:glass-room-header`

A full-width switcher of every room: pinned ones first, then the rest. It scrolls sideways and fades at the edge. Below it are the room's name, a big "4/6 on", its temperature and humidity, and what's on ("TV on · Apple TV playing").

```yaml
type: custom:glass-room-header
area: living_room
room_path: /glass/{area}
pinned: [living_room, bedroom, office]   # optional
show: lights      # optional: the big number is lights (default), temperature, power, sensor or none
sensor: sensor.p1s_print_progress   # for show: sensor
```

**Room options:** tap the room's name to open it. It has:

- quick actions for the room's lights (All off, Dim to 30%, Warm white)
- **Show on this screen**: a switch per light, to hide ones you never use from the room screen
- **Pin to Home**: shows the room first on Home and in the switcher
- the room's devices, with any low battery flagged
- a link to the area in Home Assistant

Your choices are saved in Home Assistant against your user, so they follow you across devices.

### Brightness · `custom:glass-brightness`

A big slider for a light or group (drag to 0 to switch off), with Warm / Neutral / Cool / Colour presets for lights that support them. Colour opens Home Assistant's colour picker.

```yaml
type: custom:glass-brightness
entity: light.living_room_hue
lamps: true         # optional: the group's own lights underneath
lamps_style: auto   # optional: tiles, rows, or auto (tiles, rows when the card is narrow)
```

### Room lights · `custom:glass-room-lights`

Every light in the room as a light tile, two across. New lights appear on their own.

```yaml
type: custom:glass-room-lights
area: living_room
exclude_entities: [light.p1s_chamber_light]   # optional
light_fill: colour   # optional: rows fill with each light’s own colour (default: warm)
```

### Scenes · `custom:glass-scenes`

Scene tiles three across, coloured by name (Energise, Read, Relax, Nightlight…). The one you ran last is ringed. Words every scene shares, such as the room's name, are dropped.

```yaml
type: custom:glass-scenes
title: Hue scenes
entities: [scene.living_room_energise, scene.living_room_read, scene.living_room_relax]
look: glass        # optional: glass tiles, like Favourites (default: colour)
```

### Thermostat row · `custom:glass-thermostat-row`

A room's heating target with − and + buttons. Quick taps are sent together.

```yaml
type: custom:glass-thermostat-row
entity: climate.living_room
```

### Media · `custom:glass-media`

A room's player with play/pause, and its other devices as buttons ("TV · On", "PS5 · Off"). Dark for a TV, light for music.

```yaml
type: custom:glass-media
entity: media_player.living_room_apple_tv
buttons: [media_player.living_room_tv, media_player.living_room_ps5]
style: dark   # or light
```

### 3D printer · `custom:glass-printer`

While printing, and for two hours after, it's the full card. It has the chamber camera with a Chamber light button, a progress ring, time left and when it'll end, the print's name, and nozzle / bed / AMS humidity. Otherwise it's one compact row ("Idle · last print 2 days ago") that opens the full card when tapped. Adding it pre-fills the usual Bambu Lab sensor names.

Four optional sensors add a third line under the print's name, "Layer 16 of 37 · 2.23 g · 0.75 m": `current_layer`, `total_layers`, `print_weight` and `print_length`.

### Room climate · `custom:glass-room-climate`

The room's temperature and humidity as two tiles, each with its band pill (Cold, Cool, Comfy, Warm, Hot; Dry, Comfy, Damp). In a bedroom the temperature says whether it's right for sleep.

```yaml
type: custom:glass-room-climate
area: bedroom
temperature_band: true   # optional: hide the temperature pill with false
humidity_band: true      # optional: hide the humidity pill with false
```

### Power switches · `custom:glass-switch-rows`

Smart plugs as rows with a switch. Each row shows what the plug is drawing and has used ("2.2 W now · 3.69 kWh total"), found from the plug's own sensors.

```yaml
type: custom:glass-switch-rows
entities: [switch.office_pc, switch.office_monitor_plug]
```

### Room alert · `custom:glass-room-alert`

Appears only when a smart bulb is offline because the wall switch or plug that powers it is off, with a **Power on** button.

```yaml
type: custom:glass-room-alert
light: light.office_ceiling
switch: switch.office_ceiling_mains
```

## Heating & Energy screen cards

### Screen title · `custom:glass-title`

A screen's title in the pack's style ("Heating & Energy").

### Thermostat dial · `custom:glass-thermostat-dial`

The big thermostat: a half-circle dial. Drag the knob, use − and +, or the arrow keys. The target is in the middle with "Now 18.0° · warming up", and the heating modes (Heat / Off) are underneath. Quick changes are sent together.

```yaml
type: custom:glass-thermostat-dial
entity: climate.living_room
show_presets: true   # optional: the thermostat's presets (Comfort, Eco…) under the controls, when it has any
```

### Temperature by room · `custom:glass-room-temps`

Every room with a temperature sensor as a row: its humidity, a cold → comfort → warm scale with a marker, and the temperature. Tap anywhere on it for the room temperatures pop-up.

### Electricity today · `custom:glass-electricity`

Today's cost in big type, the kWh used, how that compares with yesterday by the same time, and a 24-hour dot chart. The chart fills up to now and stays faint after, using Home Assistant's history of your energy sensor (kWh today, or a meter total). Tap anywhere on it for the details.

```yaml
type: custom:glass-electricity
energy: sensor.electricity_today
cost: sensor.electricity_cost_today   # optional
```

### Stat tiles · `custom:glass-stat-tiles`

Small number tiles, three across, worded the way you'd say them: "£1.36", "20.4p per kWh", "612". Make one dark to stand out.

```yaml
type: custom:glass-stat-tiles
tiles:
  - entity: sensor.gas_cost_today
    name: Gas
    secondary: sensor.gas_today
    icon: flame
  - entity: sensor.electricity_rate
    icon: zap
  - entity: sensor.octoplus_points
    icon: gift
    dark: true
```

## Security screen cards

### Doors · `custom:glass-doors`

A tile per door: peach while open with how long ("Open for 12 min"), glass when shut ("Shut since 18:05"). Give it a title and it heads the screen, with one pill for the whole house ("1 door open" / "All doors shut"). With no entities chosen it shows every door and window sensor.

```yaml
type: custom:glass-doors
title: Security
entities: [binary_sensor.front_door_contact, binary_sensor.back_door_contact]   # optional
```

### Camera · `custom:glass-camera`

A camera picture that refreshes every 10 seconds, with a Recording / Live badge. Underneath are its name, when it last saw motion and when the doorbell last rang, and a Motion / Clear pill. Stack one per camera.

Tap anywhere on the card to open the **cameras pop-up**:

- one camera big, as live video (WebRTC, or HLS where the browser plays it) when Home Assistant can stream it, otherwise a picture refreshing every 2 seconds
- **< >** or a swipe to go round every camera card on the screen, looping back to the first
- **Cycle cameras** (on by default) moves to the next camera every 10 seconds, with a progress line
- **Recent**: the camera's latest detections (person, vehicle, ring, motion…) from its event entities, each with its snapshot when the camera is UniFi Protect
- the camera's light (e.g. the porch light)
- the expand button on the picture opens our **full-screen view**: black, edge to edge, turning with the phone, with < > to switch cameras and the light at the bottom

```yaml
type: custom:glass-camera
entity: camera.doorbell
motion_entity: binary_sensor.doorbell_motion   # optional
ding_entity: binary_sensor.doorbell_ding       # optional
light: light.front_porch                       # optional, switchable from the pop-up
heading: Cameras                               # optional, on the first one
```

## Building blocks

### Tile · `custom:glass-light-tile`

One light, switch, scene or script. The same tile Brightness's lamps, Favourites, Doors and Room lights are built from.

- a light that's on shows its real colour: a colour bulb its own colour, softened; a white bulb warm white (under 4000K) or cool white (4000K and up); anything else soft yellow
- anything else that's on (a switch, fan, thermostat, media playing) is dark
- a scene or script stays glass, with its room under the name
- off is pale glass; something unavailable fades to half and can't be tapped
- a sensor, which has nothing to switch, says "Can't be a tile"

The brightness, or "3 on · 78%" for a light group, sits in grey under the name. **Tap** to toggle (or run a scene or script), **hold** for its pop-up. A tile narrower than a quarter of the screen takes the small style by itself.

```yaml
type: custom:glass-light-tile
entity: light.office
name: Office        # optional
icon: lamp          # optional, any icon from the pack
style: small        # optional: tile (default), small (92 high) or row (56 high)
icon_style: plain   # optional: ring (default) or plain, the icon on its own
```

## Install

### HACS (recommended)

1. In HACS, open the **⋮** menu and choose **Custom repositories**.
2. Add `https://github.com/leham789/ha-glass-dashboard` with the type **Dashboard**.
3. Find **Glass Dashboard** in HACS, download it, then reload your browser.
4. Edit a dashboard, choose **Add card** and search for **Glass**.

### Manual

Download `ha-glass-dashboard.js` from the latest release, put it in `/config/www/`, and add it as a dashboard resource: `/local/ha-glass-dashboard.js`, type **JavaScript module**.

## Pop-ups in place of Home Assistant's

Tapping something on a card opens our own pop-up instead of Home Assistant's more-info dialog, in the same glass style, light and dark:

- **Media players:** artwork, seek bar, shuffle · previous · play / pause · next · repeat, volume, and the speakers it can play on. Only the controls the player supports show.
- **Lights:** brightness, White (colour temperature) and Colour for the modes the bulb supports, its effects, and for a group the lights inside it.
- **Thermostats:** the dial with presets, and the last 24 hours of room temperature, target and when the heating ran.
- **Sensors** (temperature, energy, batteries, bins, doors and windows): the reading, its history for 24 hours or 7 days, and three facts from it.
- **People:** home, a zone or away, since when, today's timeline and the phone's battery.
- **Switches and plugs:** on / off, what a plug is using now and today, and today's timeline.
- **3D printer** (from the printer tile): progress, camera, temperatures, and Pause / Resume / Stop.
- **Energy** (from Energy today): today's cost and use against yesterday, use each hour with yesterday's as ticks or each of the last 7 days, and a few facts.
- **Cameras:** the full-screen view.

Anything else (scenes, scripts, covers, locks…) still opens Home Assistant's own dialog, as do pop-ups opened from outside these cards (HA's search, the logbook).

Every card that opens a pop-up can give it its own name, icon and icon colour, in the **Pop-up (optional)** group at the end of its editor. Leave them empty and the pop-up picks its own:

```yaml
popup_name: Reading lamp
popup_icon: lamp             # any icon from the icon set
popup_icon_colour: peach     # lime, peach, lilac, blue, amber or grey
```

## Motion and haptics

The cards move a little, always to show what changed, never for decoration. Nothing bounces.

- **Moving around:** pages change at once, so it stays snappy. In the menu the dark pill slides to the tab you tap; in the room switcher the highlight slides to the room.
- **Pressing:** whatever you press shrinks slightly and comes back.
- **Lights:** turning one on spreads its colour out from where you tapped; off fades it away.
- **Thermostats:** the target rolls up or down to its new value.
- **Pop-ups:** slide up, and swipe away like an iOS sheet: pull down anywhere on one while it's scrolled to the top (or by its top bar), and let go past a quarter of the way or with a flick.
- **Things to notice:** Motion, an open door and a finished print glow softly at the edge for about 30 seconds, then rest.

If your phone or computer is set to reduce motion, all of this becomes plain fades.

**Haptics** come through the Home Assistant app (iPhone and Android), and as a short buzz in Chrome on Android: a light tap when you switch something, a tick for each tenth of a slider or each thermostat step, a firmer bump at a slider's ends, and a double tap when a scene or Goodnight runs. They follow the **Vibrate** setting in your Home Assistant profile. Safari and computers have none.

## Sensors that stop reporting

A Zigbee sensor that drops off often keeps its last value in Home Assistant, so a room can say 18.0° for hours after the sensor died. The cards treat a sensor as **not reporting** once Home Assistant hasn't heard from it for longer than it should. The defaults by sensor type:

| Type | Not reporting after |
| --- | --- |
| Temperature, humidity, pressure | 2 hours |
| Door, window and garage contacts | 12 hours (many Zigbee contacts only check in every few hours while nothing opens) |
| Battery | 24 hours |

**Zigbee2MQTT users:** turn on the **Last seen** sensors for the truest times. In Zigbee2MQTT, Settings → Advanced → Last seen = `ISO_8601`; then in Home Assistant enable each device's **Last seen** entity (it's off by default). The cards use it whenever a device has one. Without it they fall back to Home Assistant's own update times, which reset when Home Assistant restarts, so a sensor that died weeks ago can read "Last heard yesterday".

If a sensor is fine but reports less often than that, raise its limit with `quiet_hours` on any card that shows readings (status chips, doors, room header, room climate, By room). It applies to the whole dashboard, by type or for one sensor:

```yaml
quiet_hours:
  door: 24                         # every door and window contact
  binary_sensor.back_door: 48      # just this one
```

A sensor that's not reporting keeps its last reading, greyed, with a grey "Not reporting" pill and when it was last heard. It's left out of averages, the temperature range on Home and "Coldest room". A door or window contact that's gone quiet never says open or shut. While anything is quiet, Home shows a grey "1 sensor not reporting" chip that opens a list of them.

## Theming

The cards follow Home Assistant's light and dark mode on their own. When HA's dark theme is on (your profile's theme setting, or "Auto" with a dark device), every card and pop-up switches to its dark colours, with no set-up needed.

Every colour, radius and size is a CSS variable starting with `--glass-`, so you can override them from a Home Assistant theme. For example:

```yaml
glass-light-default: "#FFE8A3"
glass-radius-tile: 24px
```

## Development

```bash
npm install
npm run dev     # preview the cards with mock data at /dev/index.html
npm run build   # writes dist/ha-glass-dashboard.js and design/tokens.css
```

`src/tokens.ts` is the one place colours, radii and spacing are defined. The build also writes `design/tokens.css` from it, which the design canvas uses, so the design and the cards always match (publish that file to the canvas after changing a token).

## Credits

Icons are from [Lucide](https://lucide.dev) (ISC licence). The font is [Outfit](https://fonts.google.com/specimen/Outfit) (SIL Open Font License). It's bundled into the pack, so nothing is loaded from Google.
