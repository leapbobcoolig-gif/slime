# Mossjar Terrarium

A single-file pixel pet game: everything lives in `index.html`, apart from the baked music in `music/`. The player uses a phone in portrait.

## General rules
- Don't change existing music or visuals without asking first.
- Menus must not change size.
- The Fun interface is the only interface (the Basic option was removed).
- A critter may have more than one Mythic skin when the user asks for it (the snake, the lizard, the bee, the gecko and the frog have two; the cuttlefish has three).
- Likewise a critter may have more than one Special when the user asks for it (the millipede, the frog and the shark have three).
- Every sprite and accessory is procedural: built from `fb.cap` / `fb.box` shapes and lit by `composite`. No hand-placed pixel sprites.
- Glows should look like real light, not a flat tint.

## Music
- Songs are composed in code (`TRACKS`, played by `makeTrack`), but the game plays **baked recordings**: every song × mix (content, thriving, night, sad, and the menu, settings, critters, gacha, goals menus) is rendered offline into `music/<song>-<mix>.mp3` by `tools/bake-music.js` (`NPM_G=$(npm root -g) node tools/bake-music.js [song[:mix] ...]`, needs ffmpeg).
- `makeBaked` plays them as sample-accurate loops on one clock and crossfades between mixes; when a song finishes it plays the baked ring-out.
- **After changing a song or adding one, re-bake it.** If a file can't be fetched or decoded (e.g. the page opened straight from disk) the game falls back to the live engine.

## Critter skins (swatches)
Skins are bought from the swatch row in the Critters menu. Each critter gets one at a time, in this order:
1. Text concepts first.
2. Then a concept image sheet.
3. Then implementation.

| Tier | Price | What it may change |
|---|---|---|
| **Natural** | 40–60 | Real-world colour morphs of the actual species. Palette only. |
| **Vivid** (×4) | 120 | Unique, cool skins: above Natural, below Special. **Only restyles what the critter already has. Adds nothing.** |
| **Special** (×1) | 350 | The **only** tier that adds an epic new effect. Same body shape. |
| **Mythic** (×1) | 800 | Completely changes how the critter looks: shape changes, cool extras, all of it. |

### Vivid
- Themed and imaginative (Ballerina, Kimono, Tuxedo, Toy bricks…). Not natural-looking materials (wood, stone, marble), not real-world breads, not plain recolours.
- Don't reuse a theme another critter already has.
- **No shape changes.** Surface texture that makes the silhouette (fluff, fur, spines) counts as shape: a fluffy critter stays fluffy, so no turning it smooth, plastic, wooden or metal. Paint it, knit it or dress it instead.
- **Adds no effects of any kind**: no new glows, particles, puffs, animations, sounds or behaviours. Before proposing a vivid, check each idea: "does the base critter already do this?" If not, it doesn't belong in a vivid.
- **Only restyles what the critter already has.** If the base critter has an effect (glow, spore puffs, babies, flowers, runes, gills, tongue, swallow lump), the skin gives that existing thing a themed look. It never adds one the base doesn't have.
- Small costume pieces are fine (a bow, a plume, a cape), and they may have a minor effect of their own: a cape flapping, a plume swaying, a candle flame glowing. Anything bigger, like smoke or steam puffs, belongs to Special.
- **Costume pieces are the exception, not the default.** Most Vivids should be pattern and colour only. Add a piece only when the theme truly needs it, and never one that already exists as a hat or clothing item in the game (e.g. there's already a Chef hat).
- **Never remove anything the critter already has.**
- **The hermit crab's shell is the exception:** it is a borrowed house, not part of its body, so Vivids and Specials may reshape the shell (a can, a ball, a hat, a volcano). The crab itself keeps its shape; the shell keeps roughly its size and place and always has an opening the crab tucks into (the big claw still shuts it). Vivid shells still add no effects.
- **The Dino nugget's shapes are its Natural skins** (Bronto, T-rex, Stego, Trike): real nuggets come in shapes. A swatch with `shape` sets which dino it is (`save.pets.nugget.dino`); Vivids and Specials go on whichever dino was picked last, so they must work on all four. Mythics may replace the shape. Its eye always shows.

### Special
- The only tier that adds new effects. One epic effect that suits the critter, for example the Amethyst golem's crystals or the Mochi bun's starch puff.
- Not a generic glow.
- **No shape change.**

### Mythic
- Completely changes how the critter looks: new shape, new parts, cool extras.
- Should still feel like a **skin**, not a new game mechanic. Keep its behaviour close to the critter's own.
- Gets its own sound effects (add each to the SFX table and give it a `GAP` entry).

## Tanks
- Every critter has a **Tanks** page beside Colours in the Critters menu (it replaced the old "Lives in" toggle).
- **Free tanks:** Terrarium, Paludarium, Aquarium. Each critter keeps the ones that suit it.
- **Themed tanks** (300 coins each, bought once for every critter that fits): Sun Dune, Bayou, Coral Reef, Flower Field, Enchanted Grove.
  - Each runs on a base tank's rules (land, pool or all water) and bakes its own scenery on top (`THEMES` module).
  - Who fits is plain physics (`TANKS[id].kind` → `TANK_KIND`): land tanks take any critter that can live on land (amphibians too), the Bayou takes swimmers (amphibians, the kraken, sea critters), the Coral Reef takes open-water critters (sea critters and the kraken). No hand-picked theme lists.
  - Themed tanks are alive: wind in the grass, swaying flowers, butterflies, blowing sand, footstep puffs, a rolling tumbleweed, dragonflies, spore puffs, reef bubbles (`THEMES.update` / `drawUnder` / `drawOver`).
  - Buying one adds its song to the music shuffle (`songOwned`): Warm Windowsill, Bayou Drift, Sea Glass, Dandelion Wind, Odd Bodies.
  - Settings → Sound has a Playlist: chips switch owned songs in or out of the shuffle (`save.set.songsOff`, `songOn`); at least one stays on.
  - In the Bayou only the big lily pads (r ≥ 12) are land; smaller pads drift off when a swimmer bumps them, and float over a diving critter.
- New scenery is laid out on purpose (composition): one main feature a third of the way in, a leading line, bigger things framing the edges, an open middle, and things grouped in families. Nothing overlaps anything else.
- Every sprite has an outline in a deep shade of its own colour (the critter rule), never near-black. New painters name it with `olOf`.
- Anything that moves (butterflies, dragonflies, the tumbleweed, reef fish and polyps) is built from capsules every frame (`LFB` + `composite` with `THEME_PAINTER`, or `WATER_PAINTER` under water). Static ground details may stay as baked pixels.
- Logs and hides show only the end facing the viewer (the lower one on screen), cut square, with the hollow on hides (`THEMES.logEnd`).

## Testing
Smoke tests live outside the repo in the session scratchpad. Run them with `NPM_G=$(npm root -g) node X.js`:
- `roster.js`, `live.js`, `mythlive.js` for the critters and skins; `lizskins.js` for the lizard's skins (gargoyles setting to stone and waking, the prism, the Colours page); `pufskins.js` for the pufferfish's skins (every tank, startled, the submarine's torpedoes and grab, the frost, the Colours page); `snailskins.js` for the snail's skins (the meadow snail's trail flowers, the teapot hiding and whistling, the Colours page); `beeskins.js` for the bee's skins (the honey bee's jiggle and drips, the drone's laser scan, the hive's swarm going out and coming home, grabbing, the Colours page); `chamskins.js` for the chameleon's skins (every skin startled and held, the glitch's bursts, the ninja's smoke-bomb vanish and chain strike, the Colours page); `cutskins.js` for the cuttlefish's skins (every skin in the aquarium, bayou and reef, its patterns, the skins' ink colours, the magician's vanishing double, the UFO's warp, the ammonite hiding, the piñata's burst, the Colours page); `crabskins.js` for the hermit crab's skins (every shell in the terrarium, dune and paludarium, hiding behind the claw or the hatch, the volcano's eruption, the pirate ship's broadside and sails, grabbing, the Colours page); `millskins.js` for the millipede's skins (every skin in the terrarium, dune and grove by day and night, curled, the firecrackers popping and rolling fresh, the comet's tail and ring, the lanterns flaring, the bone serpent's jaw and rattle, grabbing, the Colours page); `geckoskins.js` for the gecko's skins (every skin in the terrarium, dune and grove by day and night, licking, wagging and spooked, the bubble gecko's buds and bursts, the basilisk's frill and blazing eyes, the astronaut's jetpack, grabbing, the Colours page); `dragonskins.js` for the bearded dragon's skins (every skin in the terrarium, dune and grove by day and night, basking, head-bobbing and puffing its beard, the solar flare charging and flaring, the hydra's five heads rearing and squabbling, grabbing, the Colours page); `frogskins.js` for the frog's skins (every skin in the terrarium, dune and paludarium, hopping, landing and spooked, each skin's own eye colour, the money toad's coins and ingots, the lotus trail and petals, the pop rocks fizz-bomb, the anglerfrog's lure and plankton, the swamp king's bellow and fireflies, grabbing, the Colours page); `sharkskins.js` for the shark's skins (every skin in the aquarium, bayou and reef by day and night, cruising, rolled belly-up with each skin's own roll, spooked, chomping, the speedboat riding on top of the water with its wake, spray and propeller, the neon runner's light trail, the lantern shark's flash, the waterspout's lightning, spray and whip and its whirlpool when rolled, grabbing, the Colours page, the sounds); `tielmanta.js` for the cockatiel and the manta ray (every tank by day and night, eating, spooked, petted, held and dropped, the cockatiel's dance, shower, preening and wing stretch, the manta's banking, the Colours page, the sounds) `nugget.js` for the Dino nugget (every shape, every land tank, eating, flopping over and peeking, dunking in sauce and its footprints, petted, held and dropped, asleep on its napkin, buying shapes on the Colours page, the sounds);
- `sndtest.js` for the sounds;
- `tanks.js` for the tanks (every fitting critter in every themed tank, reef taps, bayou pads, the Tanks page), `muscheck.js` for the songs (live engine), `baked.js` for the baked music (served over http).
