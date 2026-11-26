# Maharsh Jani

A personal portfolio inside a playable Grove Street scene. Markdown content builds into static HTML with Python. A bundled Three.js
runtime runs the scene without a frontend framework or package install.

The homepage loads the original CJ artwork, then opens Grove Street with a
short recruiter introduction and a direct resume link. Explore as CJ or use
Projects, Experience, Writings, About and Contact in the navigation. Content
opens over the street, and Return restores the same character and camera.
Escape closes content. Browser Back and Forward follow section history.

Writings links to [Substack](https://substack.com/@janimaharsh) and the local
technical blog. Project and experience content comes from Markdown. Their selectors support keyboard arrows,
Home and End. Each section also has a standalone URL. If WebGL or a scene
asset fails, the recruiter overview and portfolio links remain available.

## Run locally

```sh
python3 tools/build.py
python3 -m http.server 8899
```

Open <http://localhost:8899>. Any static server works.

## Check the site

```sh
./check.sh
```

Requires Node.js, Python 3.9 or newer, jq and curl. The checks cover required pages,
JavaScript syntax, content freshness, authoring tests, local asset references, persistent audio,
MapLibre dependencies and HTTP responses. The script uses port 8899 for its
temporary server and stops it afterward.

Browser verification also covers desktop and touch navigation, reading
panels, game controls, audio, reduced motion and accessibility.

## Explore Grove Street

WASD or arrow keys move CJ. Drag to look, hold Shift to sprint and press Space
to jump. Touch provides a movement stick and Jump. Walk into a destination,
press Enter nearby or use its portfolio link.

The bounded playground includes native terrain and building collision. The
three destinations are 17.32 metres apart. Traffic, combat and interiors are
not included. Ten PC cheat codes affect the playground and HUD. See
[the cheat controls](docs/cheats.md) for cash, stars, jumping, flight and speed.

The game clock advances one minute per real second of active play. It pauses
while reading or when the page is hidden. The sky and lighting follow it.
The minimap turns with the camera and tracks CJ and the three destinations.

The bottom-right theme control shows playback state and progress. Playback
starts from a user action and continues across navigation. About's Audio
section provides volume control. The track is Michael Hunter's San Andreas
theme, with the original radio artwork used as a visual reference.

## Repository layout

```text
index.html              Grove Street and recruiter overview
404.html                Missing-page fallback
projects/               Project browser
experience/             Roles and education
writings/               Substack and technical writing
blog/                   Generated blog index and articles
map/                    Personal places map
contact/                Email and profile links
quit/                   Original menu easter egg

assets/css/site.css     Site-owned styles
assets/js/              Navigation, portfolio, audio and game controllers
assets/data/            Project descriptions, map data and sky colors
assets/game/            Native game artwork, textures, models and animations
assets/lib/             Bundled Three.js and its MIT license
assets/audio/           Theme audio
assets/vendor/          Third-party menu, notifications and MapLibre

content/                Editable Markdown and map locations
templates/              HTML layouts
tools/build.py          Static content generator
tools/content_markdown.py  Markdown and front matter parser
tests/test_content.py   Authoring and build contracts
check.sh                Site verification
DESIGN.md               Visual and interaction decisions
docs/cheats.md          Playground cheat reference
```

Local design screenshots and agent session files are ignored. Asset sources
and conversion details are in
[the native asset notes](assets/game/world/SOURCE.md).

## Edit content

All personal website copy lives in `content/`. Edit `profile.md` for the
homepage and About, individual files under `projects/` and `experience/` for
those entries, and `contact.md` or `writings.md` for links and introductions.
Technical posts live under `content/posts/`. Map locations use
`content/places.json`.

Read [the editing guide](content/README.md) for examples, metadata fields,
adding entries, draft posts and image paths.

```sh
python3 tools/build.py
./check.sh
```

The builder validates sources before writing and updates all generated pages.
Writings automatically features the newest published technical post. Projects
have full HTML descriptions even without JavaScript. A previously published
post marked as a draft loses its generated page on the next build.

Layouts live in `templates/`. Edit the sources and rebuild instead of editing
generated HTML. `python3 tools/build.py --check` checks freshness without
writing files, and `check.sh` includes it alongside the content tests.

Commit source changes and rebuilt output together. GitHub Pages continues to
serve the committed static pages with its existing configuration.

## Hosting and licenses

The site is served by GitHub Pages. `.nojekyll` preserves the static files and
`CNAME` keeps the custom domain. Keep both files when deploying.

Original site code uses AGPL-3.0. Third-party code and game content have their
own terms. See [NOTICE.md](NOTICE.md) for attribution and license boundaries.
