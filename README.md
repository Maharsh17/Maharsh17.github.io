# Maharsh Jani

A personal portfolio inside a playable Grove Street scene. Static HTML and a
bundled Three.js runtime need no framework, dependency install or build step.

The homepage loads the original CJ artwork, then opens Grove Street with a
short recruiter introduction and a direct resume link. Explore as CJ or use
Projects, Experience, Writings, About and Contact in the navigation. Content
opens over the street, and Return restores the same character and camera.
Escape closes content. Browser Back and Forward follow section history.

Writings links to [Substack](https://substack.com/@janimaharsh) and the local
technical blog. Project and experience selectors support keyboard arrows,
Home and End. Each section also has a standalone URL. If WebGL or a scene
asset fails, the recruiter overview and portfolio links remain available.

## Run locally

```sh
python3 -m http.server 8899
```

Open <http://localhost:8899>. Any static server works.

## Check the site

```sh
./check.sh
```

Requires Node.js, Python 3, jq and curl. The checks cover required pages,
JavaScript syntax, content data, local asset references, persistent audio,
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

src/posts/              Blog Markdown sources
tools/build-blog.py     Blog generator
check.sh                Site verification
DESIGN.md               Visual and interaction decisions
docs/cheats.md          Playground cheat reference
```

Local design screenshots and agent session files are ignored. Asset sources
and conversion details are in
[the native asset notes](assets/game/world/SOURCE.md).

## Edit content

Edit project names, descriptions and ordering in `assets/data/overrides.json`.
Each project uses `research software`, `research work` or `personal` as its
category. `navLabel` supplies an optional shorter selector label, and `context`
supplies an optional subtitle. Use `noRepo` or `private` when a public
repository link should not appear.

Experience copy lives in `experience/index.html`. The recruiter introduction
and About content are in `index.html`. Substack and featured writing links
are in `writings/index.html`. Personal map locations are in
`assets/data/places.json`.

## Publish a technical post

```sh
cp src/posts/TEMPLATE.md src/posts/YYYY-MM-DD-title.md
# Edit the new source and set draft: false.
python3 tools/build-blog.py
./check.sh
```

The filename supplies the URL slug. Front matter supports `title`, `date`,
`summary` and `draft`. A post with `draft: true` is skipped. Edit Markdown
sources and the generator rather than generated files under `blog/`.

## Hosting and licenses

The site is served by GitHub Pages. `.nojekyll` preserves the static files and
`CNAME` keeps the custom domain. Keep both files when deploying.

Original site code uses AGPL-3.0. Third-party code and game content have their
own terms. See [NOTICE.md](NOTICE.md) for attribution and license boundaries.
