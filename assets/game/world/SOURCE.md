# Native San Andreas assets

Rockstar Games owns the game geometry, collision, textures and animations.
These assets support the personal fan portfolio and have no separate open
source license. The site's own license does not cover them.

The source snapshot is Sir-Teo/web-gta commit
77ce6581cf943a4332e286e18b60dfd568d4d330.

https://github.com/Sir-Teo/web-gta/tree/77ce6581cf943a4332e286e18b60dfd568d4d330/public/play

The original world-start.scene.bin package supplies the Grove Street models,
placements, decoded textures and collision. grove.scene.gz retains its detailed
neighborhood models intersecting a 65 metre extent in X and Z around the
cul-de-sac and their referenced binary buffers. The compact package keeps
70 model types and 133 placements. Distant scenery, LOD replacements, unused
night colors, normals, collision shadow meshes and unrelated environment
files are omitted.

CJ comes from the same package's original player.dff, normal-body head and
hands, vest, jeans and sneaker clumps. Skin influences are mapped by HAnim
bone ID onto the original player skeleton and inverse bind matrices. The
original skin and clothing texture layers are composited and stored losslessly
as WebP. Original ped.ifp tracks supply idle, walking, running, sprinting and
jumping poses. cj.json.gz holds the converted geometry, rig and five used
clips, with coordinates rounded to six decimal places. Unused vertex normals
and unused jump-transition clips are omitted. The runtime updates the two
shoulder helpers after sampling, following CPed::ShoulderBoneRotation.

https://github.com/gta-reversed/gta-reversed/blob/master/source/game_sa/Entity/Ped/Ped.cpp

DragonFF's Python gtaLib readers were used as an offline conversion tool.
Their GPL source is not included in the browser runtime.
https://github.com/Parik27/DragonFF

radar.webp stores a lossless 96 by 96 pixel crop of the source
navigation/san-andreas.png map. Its source rectangle is X 1359 to 1455 and
Y 1149 to 1245, retaining just the neighborhood needed by the moving radar.

The scene renderer and movement controller were written for this portfolio.
No JavaScript or TypeScript from web-gta is copied into the site.

The jetpack uses the original jetpack.dff and jetpack.txd from the same source
snapshot. Archive directory offsets are 855363584 and 855353344 respectively.
The corresponding source chunks are b19135d88ff8e64578f3.bin and
9bbcc0fb3b2bfe417383.bin under public/play/world/chunks/. DragonFF decoded the
three rigid meshes and their original frame hierarchy. The Jetpac8bit128
texture is stored losslessly in jetpack.webp. Jetpack_Idle and KO_shot_front
come from the original ped.ifp. jetpack.json.gz stores their tracks alongside
the converted jetpack model. Both new files total 19,934 bytes. Runtime thrust,
collision, session cheats and HUD state are written for this portfolio.

The visual refinement uses the original particle.txd rasters cloudmasked,
cloudhigh, coronastar, shad_ped and shad_car. They are stored as small lossless
WebP images. The jetpack's effects.fxp definition supplies the cloudmasked
raster, warm core and pale blue gas reference. The runtime adapts this as a
fixed pool of sprites rather than copying the original effect engine.
The sky uses EXTRASUNNY_LA's 6AM top RGB 90,205,255 and bottom RGB 200,144,85
from timecycp.dat. The bundled timecycle now interpolates sky colors from the same active-play
clock as the HUD. Sun position and light intensity follow that time.

The parked Greenwood is the original undamaged greenwoo.dff and its referenced
greenwoo.txd and vehicle.txd textures. Its original frame matrices are applied
offline and the wheel geometry is instanced into its four dummy locations.
Damaged components and distant LOD geometry are excluded. Each original texture
is stored losslessly without replacement artwork. greenwood.json.gz and its
10 textures total 102,882 bytes. The car is scenery with a simple collision
hull, not a drivable vehicle. All source files come from the same pinned
Sir-Teo/web-gta snapshot, under public/play/vehicles/greenwood/ and
public/play/world/files/. DragonFF and Pillow performed the offline conversion.

The jetpack mount now follows the original RenderJetPack attachment to native
hierarchy index 3, CJ's Spine1, with local offset 0.1,0.08,0 and a 90 degree
Y rotation. Native jetball frame positions and the -0.15 Z exhaust offset place
the gas at the nozzle. The wanted star is cropped from the original font2
raster in fonts.txd, column 13 and row 3 in its 32 by 40 pixel glyph grid.
The resulting wanted-star.webp is the native alpha raster, not a redrawn star.

https://github.com/gta-reversed/gta-reversed/blob/master/source/game_sa/Tasks/TaskTypes/TaskSimpleJetPack.cpp
https://github.com/gta-reversed/gta-reversed/blob/master/source/game_sa/Clock.cpp
https://github.com/gta-reversed/gta-reversed/blob/master/source/game_sa/Game.cpp
https://github.com/gta-reversed/gta-reversed/blob/master/source/game_sa/Cheat.cpp
