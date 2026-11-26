# Notice

No single license covers this project. Each part carries its own.

| Part | Location | License |
|---|---|---|
| Original work | `assets/js/`, `assets/css/`, `assets/data/`, `content/`, `templates/`, page markup, `tools/`, `check.sh` | AGPL-3.0, see `LICENSE` |
| MapLibre GL JS 4.7.1 | `assets/vendor/maplibre/` | BSD-3-Clause, © MapLibre contributors |
| GTA SA menu recreation | `assets/vendor/menu/` | **none declared**, © J33sus |
| Notification library | `assets/vendor/notify/` | **none declared**, © J33sus |
| Decoded game textures | `assets/game/` | Rockstar Games, all rights reserved |

`LICENSE` covers row 1 only. It cannot grant rights to work it does not own.

**The two unlicensed rows matter most.** No LICENSE file means all rights
reserved, so no redistribution right exists whatever this repo's own license
says, and those two are the visual foundation of the site. Options: ask the
author to add a license, replace them, or keep the site private.

## Vendored code, modified

- `assets/vendor/notify/js/gtasa-notification*.js` - sound paths rewritten for this
  layout; `Audio.play()` rejections caught, since browsers block audio before
  a user gesture and the original threw on every page load.
- `assets/vendor/menu/js/gtasamenu*.js` - unmodified, but no longer loaded.
  `assets/js/menu-sound.js` replaces it.

## Runtime services

`map/index.html` loads a MapTiler style. Map data © MapTiler and © OpenStreetMap
contributors, attributed in the map control. Development geocoding used
Nominatim, © OpenStreetMap contributors.

## Original San Andreas scene reference

`assets/game/screens/grove-street.jpg` is Rockstar Games' original PC-era
Grove Street screenshot, published in the original San Andreas Steam gallery
(app 12120, image 0000003308). It remains visible while the 3D scene loads and provides the fallback
background. Rockstar Games retains all rights to the screenshot.

## Native 3D neighborhood

`assets/game/world/` contains native San Andreas world geometry, collision,
textures, radar artwork, CJ geometry and skeleton, clothing textures and
movement keyframes. Rockstar Games retains all rights to this game content.
Source locations and conversion details are in `assets/game/world/SOURCE.md`.

`assets/lib/gta-engine.js` bundles Three.js 0.187.0, including its Octree and
Capsule helpers. Three.js is MIT licensed. The full license is retained in
`assets/lib/THREE-LICENSE.txt`. The portfolio's scene and controller code are
original work. No web-gta engine source is bundled.

## Loading artwork

`assets/game/loading/cj.webp` converts a 1600 by 1200 CJ illustration mirrored
in GTABoom's San Andreas PSN article to WebP. It preserves the source artwork
and proportions. CSS crops the illustration for each viewport. Rockstar Games
retains all rights to the GTA artwork and marks.

https://media.gtaboom.com/media/images/07/dd/Sa3.jpg
