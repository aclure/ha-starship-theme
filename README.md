# Starship: a theme for Home Assistant

Rounded color panels, capital letters and pill-shaped buttons, like the screens on a spaceship bridge. It comes with a header card, room cards and a theme picker in the same style.

![The Starship theme](docs/preview.jpg)

- Temperature gauge drawn as a pulsing engine core
- Pill buttons for lights and tiles
- Plain black background, easy on older tablets

## What you need

- A recent Home Assistant. The gauges and button styles use CSS container style queries, so use an up-to-date browser or app.
- Optional: [card-mod](https://github.com/thomasloven/lovelace-card-mod). It adds hover glow and restyles Home Assistant's own tiles in some themes.
- Optional: [House Sitter](https://github.com/aclure/ha-house-sitter). It adds the **Vacation** button to the header card.
- Optional: [Mushroom](https://github.com/piitaya/lovelace-mushroom). The themes include colors for its cards.

## Install

There are two parts: the **script** (cards and backgrounds) and the **theme file** (colors). You need both.

### 1. The script

**With the Marketplace** (recent Home Assistant)

The Marketplace is HACS, now built into Home Assistant.

1. Go to **Settings > Marketplace** and choose **Add from link**. If you don't see Marketplace in Settings, use the HACS steps below.
2. Paste this repository's address and choose **Add**. The first time, Home Assistant asks you to connect a GitHub account: it shows a code to enter on GitHub.
3. When it asks for the **Type**, choose **Dashboard**, not Theme, then **Add** again.
4. Open **Starship theme** in the list and choose **Install**. The resource is added for you.

**With HACS** (older Home Assistant)

1. Open HACS, then the three-dot menu, then **Custom repositories**.
2. Paste this repository's address, choose the type **Dashboard**, and add it.
3. Find **Starship theme** and download it. HACS adds the resource for you.

**By hand**

1. Copy `dist/ha-starship-theme.js` to `/config/www/ha-starship-theme.js`.
2. Go to **Settings > Dashboards > three-dot menu > Resources** and add `/local/ha-starship-theme.js` as a **JavaScript module**. If you don't see Resources, turn on advanced mode in your user profile.

### 2. The theme file

The Marketplace and HACS do not copy this file, so do it by hand:

1. Copy `themes/ha-starship-theme.yaml` to `/config/themes/ha-starship-theme.yaml`.
2. Make sure `configuration.yaml` has these lines:

   ```yaml
   frontend:
     themes: !include_dir_merge_named themes
   ```

3. If you had to add them, restart Home Assistant. Otherwise run the action `frontend.reload_themes`.
4. Reload the page.

## Turn it on

Add the picker to any dashboard, then tap **Starship**:

```yaml
type: custom:htp-theme-card
preview: true
```

The choice is saved in the browser, for each user, so changing the theme on a wall tablet does not change it on your phone. Choosing a theme in your Home Assistant profile also works, and replaces the choice made with the picker.

**More themes in this style:** HUD Blue, Code Rain, Red Armor and Game Day. Each has its own repository. You can install several; the picker lists the ones you have. Keep them all up to date, because they share the same cards.

## Cards

### Header: `custom:htp-hud-card`

```yaml
type: custom:htp-hud-card
climate: climate.thermostat
locks:
  - lock.front_door
  - lock.back_door
people:
  - person.alex
```

| Option | What it does |
|---|---|
| `outside` | Optional. A temperature sensor or weather entity for the round gauge. Leave it out to use the current temperature at the location set in Home Assistant |
| `climate` | Thermostat, for the Inside and HVAC readouts |
| `locks` | List of locks; shows "Secured" or how many are unlocked |
| `people` | List of people; shows Home, Away or the zone |
| `work` | Optional zone names that should read "Work", such as `person.alex: Office` |
| `alarm` | Alarm panel entity |
| `vacation` | A **Vacation** button appears by itself if [House Sitter](https://github.com/aclure/ha-house-sitter) is installed. It needs two taps to switch House Sitter on or off. Set this to `false` to hide it |
| `battery`, `battery_charging`, `battery_name` | Battery sensor, charging sensor and label, for a wall tablet for example |
| `climate_box` | Optional second climate box, for a greenhouse or garage for example: `name`, `icon`, `temperature`, `humidity`, `battery`. Leave it out and the box is not shown |
| `name` | Name used in the greeting; normally your own first name |

> **Vacation button:** the header shows it only if the [House Sitter](https://github.com/aclure/ha-house-sitter) integration is installed. House Sitter makes your home look lived in while you are away. Without it there is no button, and everything else in the theme works the same. You don't have to set anything up in the card.

### Lights by room: `custom:htp-rooms-card`

Tap a room to open its switches.

```yaml
type: custom:htp-rooms-card
title: Lights
icon: mdi:lightbulb-group
all_tiles: true
all_skip:
  - switch.aquarium
rooms:
  - name: Kitchen
    icon: mdi:silverware-fork-knife
    entities:
      - entity: light.kitchen
        name: Ceiling
      - entity: fan.kitchen
        name: Fan
        icon: mdi:fan
```

`all_tiles` adds ALL ON and ALL OFF buttons. They act on the **first tap**, on everything in the card except fans and whatever you list in `all_skip`.

### One room: `custom:htp-room-card`

```yaml
type: custom:htp-room-card
name: Bedroom
icon: mdi:bed
entities:
  - entity: light.bedroom
    name: Ceiling
```

### Frame for other cards: `custom:htp-panel-card`

```yaml
type: custom:htp-panel-card
title: Doors
icon: mdi:shield-home
cards:
  - type: tile
    entity: lock.front_door
```

## Good to know

- **Outside temperature:** without an `outside` entity, your browser asks [Open-Meteo](https://open-meteo.com) for it every 15 minutes and sends your Home Assistant location, rounded to about 1 km. Choose an `outside` entity and nothing is sent. Open-Meteo is free for non-commercial use.
- **Fonts** come from Google Fonts, so each browser contacts Google when it loads them. Without internet access, the theme uses standard fonts.
- **Colors** can be changed: they are the `htp-` values in the theme file.

## Something looks wrong

- **"Custom element doesn't exist":** the script isn't loaded. Check the resource, then reload the page without the cache (Ctrl+F5).
- **The picker says "No themes found":** the theme file isn't loaded. Check step 2.
- **Cards stay blue:** the theme file is missing or out of date.

## License

[MIT](LICENSE). This is a fan-made project and is not connected to any film, TV show or sports team.
