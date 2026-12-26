# MUSS2 content

Explicit installation registers native custom maps and item/model overrides for this version.
The map folders are world+1, following the supplied MapManager.cpp. Terrain flags, heights,
mapping, placements and model textures come from the official client. Existing parsers and
asset conversion libraries are used unchanged. Disabled native effect calls stay disabled.

`install.ts` registers the native common item metadata, explicit model overrides, chrome
colours, five custom wings, cape attachments and NPC526. `appearance.ts` reproduces the
native custom-wing ordinal bits while leaving stock mini-wing/Fenrir bits intact.
`../data/assets.ts` records exact on-disk paths for the native GLBs and World87/89/90 raw
terrain/tile files; these maps must not borrow nonexistent Season6 terrain. Other game
versions do not call this installer.

Four configured BMDs and eight textures absent from the official client were recovered
from historical source for web conversion only. The delivery records their hashes and
provenance. `ceffect.ts` now ports the nine assignments from the supplied CustomCloak.cpp,
including the native default for effect59. `ceffect_trace.json` captures196 actual C++
frames across pulse/atlas/scroll boundaries. Mesh passes replace the base draw and attached
sprites follow valid bones, are hidden for icon targets and are disposed with the model.
The unregistered native bitmap32614 is not replaced with invented art.
Waterring uses a byte-identical alias of the native waternecklace texture for its missing
gem material. The archive search found no original waterring texture; this is documented
resource reuse, not a claim of recovering the original art. Model geometry/UVs stay intact.
The historical TranPhai deletion stays intact. Registering its CEffect bindings does not
restore its models or make removed equipment available. Converted model count is not a
claim of complete native visual/particle equivalence.
The four historical wing IDs absent from the current common table receive visual paths only. Their equipment stats and eligibility are not invented; those remain with the server/native definitions.

wing_lights.json contains 64 visible flare registrations on equipped wings 150, 151 and 152 from the supplied CustomEffectStatic table. The duplicate dynamic entries have zero initial size in the native call and do not create a second visible flare.

login and castle reproduce the S3 camera, the 2-part sky, mounted Dark Lord, clouds, spinning rings and falling fire. Object66 must retain its skinned planes. Missing Object83 has no placeholder. pc_fx owns the Hellfire and Lightning timing and light changes. Color grading, smoke drift and the sky edge are visual approximations.

The Classic profile adds Flame's single-sheet emitter and a 59-tick Twister with independent UV phase. Crywolf changes feed a disposable terrain light subscription.

Inferno steps its ring intensity at 25 Hz. Ice Storm uses one chip or tongue per fall tick on each of ten paths. Both use the existing release action. The improved tiers still use the shared recipes.


## Web 0.12

quest_fx.ts maps WSclient.cpp 9907-10047 to the reward-specific paired flare paths, ground circle, salute and third-class model layers. The browser scales additive coverage for overlapping shells. The offline preview only draws the effects and plays the sound.

## Web 0.13

siege_fx.ts follows the native 25 tick catapult velocity, lift and gravity update. A shortened demonstration arc is used only with offline preview. The two stone meshes, crater and shockwave come from the supplied PC assets.

Desktop Muss2 draws maps 86, 88 and 89 from the native height, mapping and
attribute files. These worlds have no shipped mini_map.ozt. Both the corner
panel and Tab use the same drawing. Tile Y runs across the image and tile X
runs down. The HUD applies camera rotation once. The positions in maps.ts
are for offline previews only. The selection scene uses its own class scales.

## Desktop display and skill lighting

The desktop profile reads the boom, height backoff, angle and field of view from the supplied CGMCameraWorld and MoveMainCamera defaults. The main view uses 432 of 480 logical lines. The camera maps this rectangle onto the full drawing buffer, preserving the area behind the HUD. Existing saved field-of-view and rendering preferences still apply. Additional display samples stop at 2x or 3840 by 2160 pixels. The original HUD and map title are positioned independently of the 3D render scale.

pc_lighting.ts follows the 25 Hz light samples in MoveEffect. Energy Ball uses its remaining lifetime. Ice uses the native negative ground contribution. Twister emits one smoke puff per tick, braking it to 40 percent of its previous speed. The funnel intensity of 0.4 is a browser compensation for overlapping additive faces. The mobile profile retains its former lighting, projection, controls and preview pages.

## Desktop V56 0.26

In desktop Classic, each timed skill light takes its envelope sample at 25 Hz.
Flickering projectile lights end with the source. Poison, Power Wave and
Twister share a fixed ring of smoke cards per cast. The wave mesh, light
and smoke advance by 60 cm per tick. Smoke outlives the emitter. Other
profiles continue to use their existing effects.
