# San Andreas portfolio

Grove Street is the homepage and the primary visual experience. Keep the native
scene, CJ, character animations, loading illustration and bundled game fonts.
There is no pause menu. Information opens over the street, with enough of the
world visible to preserve the place the visitor was exploring.

## Mission briefings

Projects, Experience, Writings, About and Contact open over the world. Use the original
outlined gameplay lettering and amber mission title, with a compact selection
list on the left and a wider unboxed reading area on the right. A close
three-quarter shot of CJ fills the left part of the scene. Dark cinematic
framing and outlined white text keep the content readable. Remove solid sidebar backgrounds, repeated row
dividers, outlined close boxes and long stacked project descriptions.

Projects starts with LM dashboard and lists ten real builds. Show one project's
original description and its public repository link when available. Experience
uses five named organizations and shows the selected role's real metadata and
accomplishments. Remember each section's selection. Use accessible tabs with
arrow, Home and End navigation and a focusable detail area. Selecting a project
or role updates only the detail, never the scene or route.

On phones, use a horizontally scrollable selection row above the detail area.
Details begin directly below the selector without a large empty gap. Long
roles scroll within the detail area. Landscape phones return to a compact two-column composition.
Keep all actions at least 44px high. Body text is Futura at 15px on desktop and
14px on phones. Main headings use native Pricedown at 900 weight. Use amber
for selection and metadata, with outlined white lettering over the street.

About is a short factual profile with education and links to Experience, Blog,
My places and Audio. There is no Controls help tab. Contact shows the actual email, LinkedIn and
GitHub. Keep reading surfaces compact and remove decorative fact-row dividers.
My places keeps its dedicated map. Resume and Return have visible text labels.
Do not invent project screenshots, game rewards, ratings or portfolio metrics.

Markdown under content/ is the content source. HTML layouts live under
templates/. tools/build.py generates standalone pages and the home templates. The shared briefing renderer also works on direct Project and
Experience URLs. Preserve the standalone resume download. A native dialog owns
focus and background input protection. The canvas, scene and music stay alive.
Closing resumes the same CJ and camera and returns keyboard focus to gameplay.
A marker stays disarmed until CJ leaves it. Escape only closes content. Back
and Forward follow section routes, and Return goes to the home history entry.

Orbit the native camera into a close three-quarter shot over 650ms. Use the
existing collision tree to choose an unobstructed angle. Hold CJ in the native
idle animation and hide marker geometry. Reframe CJ toward the left on wide
screens and use the right side for reading. Keep position, heading, player yaw,
pitch and zoom unchanged. Return smoothly to the gameplay view. Stop the shot
animation once settled and while hidden, and cancel it on disposal. Reduced
motion uses static camera changes.

Fade briefings in over 420ms and out over 220ms, with 80ms for reduced motion.
Do not slide a drawer across the world. Closing content is inert until exit
finishes. Reverse an interrupted close safely and preserve history depth.
Abort superseded page requests and provide Try again inside the same readable
help surface. Render a valid static world frame even if content opens before
scene loading finishes.

## Grove Street arrival

Keep the Grove Street sunset screenshot visible for at least 1.8 seconds on fast
loads. Its progress bar reflects actual asset downloads and preparation.
Failed WebGL or assets open the usable overview. Loading normally fades through
black into Grove Street, with CJ already grounded and in an idle pose.

Maharsh's name, education and graduation date lead the introduction. Stack the
incoming Apple internship and current NSF AI INVITE research role beneath it.
Use a 52px Pricedown name, cream education at 17px and white role sentences at
15px, with no separate employer highlights. On phones use 15px education and
14px role sentences. Follow with one conversational interests line at 13px.
Resume uses the native pale amber with dark text and a small directional arrow.
Keep the native fonts and a light dark scrim that dissolves into the street,
without a solid card around the introduction. All copy lives in content/profile.md.
Moving, dragging the camera or opening content fades the copy out over 320ms and
collapses its grid row over 550ms. Keep a smaller name and direct Resume link.
Do not move focus when the copy recedes. Preload the existing fonts.

Show one silent Welcome, CJ help message after the introduction recedes.
Use the existing counter service's returned ordinal, retaining the first number
locally for returning visitors. Local previews only read the counter. If the
service fails, show the welcome without a fabricated number. Fade the message
out after six seconds. Welcome and cheat feedback share a single compact,
upper-left help slot below the name and Resume link. Use white Futura on a
translucent black rectangle, with no oversized title or amber heading. Cheat
activation and deactivation replace the current message and last four seconds.
If a cheat is already displayed, wait before showing the first welcome.
Keep the slot clear of the phone HUD and bottom controls. Respect reduced motion.

## Scene and input

Use the native Grove Street geometry and CJ skeleton, vest, jeans, sneakers
and ped.ifp clips. WASD or arrows move relative to the following camera, Shift
sprints and Space jumps. Dragging rotates the camera. Touch uses a movement
stick and Jump button, plus Open near a marker. Keep only the brief movement
hint on the gameplay screen.

Three markers serve Projects, Experience and Contact. Place them on a radius
10 metre equilateral triangle around spawn at X 0, Z -12. Projects is at X 5,
Z -3.339746, Experience at X -10, Z -12 and Contact at X 5, Z -20.660254.
Each pair is 17.320508 metres apart. Sample all three road heights from the
collision tree. Spawn yaw 3.65 faces Projects. Use a 93.75 metre radar window on desktop and a 62.5 metre window on touch
so the three blips remain distinct. Projects uses the larger amber label.
Try a lower projected label height when the high label meets the phone HUD.

Use heavy outlined Pricedown and Futura in gameplay. The local minimap stays
at bottom left. The clock, fist, health bar, money decoration and wanted stars
stay at top right. Money, health, armour and stars now reflect the session cheat state. The
clock starts at 06:00 and advances one game minute per real second of active
play, using simulation speed. Pause it while reading or hidden. They do not represent portfolio metrics. Hide
navigation, identity, marker labels and game HUD while reading content, leaving CJ and
the street visible. Keep the movement hint brief and contextual descriptions
near markers. Never add an always-visible rule list.

The local Three.js bundle includes Octree and Capsule helpers. Native collision
uses five physics substeps and a stair probe. Stop rendering when content is
open or the document is hidden. Resume without rebuilding the scene. Dispose
GPU resources only when leaving the home runtime for a separate page. Asset
sources and conversion details are in assets/game/world/SOURCE.md.

Keep movement within local X -24 to 24 and Z -38 to 5.5. Clamp CJ at the edge
without resetting the camera. Nearby scenery within a 65 metre extent is
packaged, with fog and a 90 metre camera far plane. Mobile renders at one device
pixel per CSS pixel. The scene has 133 placements. World, character and radar
downloads total about 3.5 MB.

After animation sampling, update CJ's shoulder helper bones from the upper
arms and clavicles, halving relative X rotation. Preserve the original animation
while correcting shoulder and vest deformation.

## Verification

Use Chrome through MCP to inspect desktop, phone and landscape layouts. Test
marker entry, same-canvas return, frozen controls, Back and Forward, rapid close
and switch, slow scene loading, failed fetch and retry, nested Blog links, audio,
focus, reduced motion, camera return and the WebGL fallback. Run scoped axe checks and the
project's check.sh. Automated results complement visual and keyboard inspection.

## Visual sources inspected

The closer character framing and outlined subtitle treatment were checked
against the original Catalyst cutscene screenshot at
https://gtwfilesie-thumb.grandtheftwiki.com/Catalyst-GTASA.png/800px-Catalyst-GTASA.png.
The portfolio reading layout is an adaptation of those game elements.


- Original PC opening sequence, GTA Series Videos:
  https://www.youtube.com/watch?v=TTB6eEHCAko (storyboard sheets inspected)
- Original-game walkthrough, GTA Series Videos:
  https://www.youtube.com/watch?v=ZaqpcybxUqs (first three gameplay storyboard
  sheets inspected; this recording includes widescreen and distance fixes)
- PC pause menu reference:
  https://i.imgur.com/O9awjKF.png
- Original PC audio settings reference:
  https://images.steamusercontent.com/ugc/1663481341086240805/DED3DDCBC39D95096318D587C9D5668F75D64A94/
- Rockstar original PC screenshots, Steam app 12120:
  https://store.steampowered.com/api/appdetails?appids=12120

Figma: https://www.figma.com/design/tyHZkOyRDzOC0pyfBt9jfD
The Figma Starter MCP quota was exhausted during the rejected cinematic revision;
that file does not represent this final implementation.

The local figma_bridge server is installed for Codex. Its development plugin
is staged under ~/.codex/tools/figma-bridge/release/plugin/manifest.json. It
needs Figma Desktop and an open plugin before canvas access is available.


## Cheat behavior

Use the ten documented PC codes in docs/cheats.md. Cheating changes shared
session state and movement physics, not just a notification. Keep typed codes
out of fields, content panels, composition and held-key repeats. Never add a
Controls or cheat-menu tab. Use a short native-style activation message.

HESOYAM adds repeatable money and restores health and armour. Wanted codes
update six individually lit stars. Explicit wanted-raising codes override
never-wanted state. Super jump reaches ten times the normal height. Jetpack
ascent, descent and the existing bounded movement use original geometry,
texture and Jetpack_Idle. Unprotected high falls update health and can play
KO_shot_front, display Wasted and respawn at the street. The invulnerability
adaptation protects the available fall damage. Game speed ranges from 0.25x
to 4x and affects movement, gravity and clips. UI transition timing stays
independent. Native jetpack assets add about 20 KB.

## Native atmosphere and scenery

Keep the original Grove Street and CJ assets. Start with the original Los Santos 6AM
sky palette and interpolate the bundled timecycle as the game clock advances.
Use distant native cloud rasters and a restrained native sun corona. Sun
position and scene lighting follow game time. Preserve baked building shading. Soft warm daylight shapes
CJ and the native jetpack. Use anisotropic filtering for street textures and
native pedestrian and vehicle shadow rasters to ground them.

A single original forest-green Greenwood sits parked near the driveway with a
collision hull. It is scenery. The bounded playground and its three evenly
spaced destinations remain unchanged. Avoid adding vehicle controls or traffic.
Use the original jetpack cloud particle texture for a warm exhaust core and
pale blue gas. Pool a small fixed number of sprites and reduce it on phones.
Checkpoint columns fade toward the top. Their projected text avoids both the
HUD and CJ's on-screen silhouette. The added assets total about 115 KB.

Attach the jetpack to CJ's animated Spine1 frame with the original local
offset and rotation. Preserve the native mesh and animation. F or Enter
removes it on the ground. Touch offers Up with Land in flight, switching
Land to Exit on the ground. Keep one short contextual equipment hint.

Wanted stars use the original font2 atlas glyph, gaining stars from the right.
New stars flash briefly and settle. Use a compact native help box for Cheat
activated or Cheat deactivated, fading over four seconds. Cash counts to its
actual balance over 800ms. Reduced motion shows settled cash and stars.

## Portfolio copy and Writings

Writings is a fifth item in the world dock and panel navigation. Keep the three
physical destination markers. Its real /writings/ page also opens in the
existing cinematic reading sheet. Lead with Maharsh’s Substack and a direct
profile link, followed by the existing technical article and the blog archive.
Use the verified education and technology focus. Do not invent posts, dates or
a publishing schedule. External Substack links open a labeled new tab.

Keep About personal and brief, using the existing engineering work, UIUC
education and the verified Substack bio. Project titles should explain the
work before using internal abbreviations. Experience details use short
paragraphs, preserving role names, dates, outcomes and resume access. Keep
Writings selected while reading the blog or a technical article.

## Corner HUD polish

Keep a circular native minimap at bottom left. It turns with the camera, with
an upright player indicator relative to that view and the original north icon
moving around its rim. Keep destination symbols upright. Use a 93.75 metre
window on desktop and a 62.5 metre window on touch, with a 256px canvas and
bilinear filtering. Preserve the native neighborhood map and original blips.

Keep the original Bounce artwork in the bottom-right theme control. Show the
San Andreas track label and Play theme or Pause theme state, with a clear SVG
play/pause icon. A slim blue line shows real track progress. Keep it compact,
keyboard accessible and clear of the radar, hints and navigation on phones.
Do not add autoplay or change the existing theme and volume behavior.

## Content authoring

Keep personal copy in content/ Markdown, separate from templates/ layouts and
assets/js behavior. One source file represents each project or experience.
Generate the same static entries for direct reading and in-world selection.
Use stable content IDs for remembered selection and front matter for labels,
ordering, context and public links. Derive recruiter highlights from featured
experience files, and feature the newest published technical post in Writings.

Generated HTML is committed for the existing static Pages deployment. Validate
metadata and Markdown before changing outputs. Check generated freshness and
draft removal through the shared build command and tests. Preserve the visual
composition and all game behavior during content editing.
