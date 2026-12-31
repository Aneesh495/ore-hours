# Art and sound

The game uses original generated media. The two images were created with the built-in ImageGen tool and encoded as WebP using cwebp. The Sound tool generated the instrumental loop and action effect. LAME encoded the two WAV files as MP3. The game loads these assets directly from the embedded file. No external songs, game footage, sprites or datasets are used.

## Mine scene

Wide 2.25:1 panoramic pixel art environment for an original 2D mining game. Full bleed, no UI, no text. A beautifully detailed side-on cross section of a deep underground cavern in a copper mine. Crisp handcrafted 16-bit pixel art, chunky visible pixels, deliberate clusters of highlights, sophisticated muted indigo and slate purple rocks with luminous orange copper seams, petrol teal shadows and amber lights. One large focal point in the center at x 54% y 57%: an adorable squat heavy industrial mustard yellow and dark steel tracked mining machine with a round brass crank wheel, a huge silver conical auger pointing right biting into a wall of glowing orange copper ore, throwing orange pixel sparks. To the left of the machine, one tiny miner with a red scarf and a lit helmet. A single continuous horizontal platform at y 75% with rails, ore cart at left, timber supports, hanging cables, lamps. On the right a stone furnace glowing molten amber. In the background beautiful atmospheric blue-green cavern perspective, distant mine shafts and scaffolds. The top quarter is dark shadowy rock. Bottom edge rocky shadow. Cinematic lighting, legible silhouettes, cozy underground, genuine indie pixel art. No borders, letters, numbers, logos or lettering of any kind.

[Scene](../assets/copper.webp)

## Crew portraits

Original game sprite sheet, square 1024 by 1024. Four equally sized square portrait tiles in a precise edge-to-edge 2x2 grid. Full bleed, NO borders, NO gutters, NO text. Gorgeously detailed retro chunky 16-bit pixel art like an indie mining RPG. Each quadrant is a close-up bust portrait of a different original miner facing the viewer, warm lantern light from one side, chest up, ornate clothing, expressive faces, clear silhouettes, dark navy and teal cavern background. Each face well centered within its quadrant. Top left Ivo, a burly brown-skinned toolsmith with a big black beard and bronze goggles on his forehead. Top right Mara, an older woman with curly gray hair, a high yellow collar and a steel bridge-building helmet. Bottom left Nell, a glassworker with shoulder-length blue-black hair, round teal glasses, and an orange apron. Bottom right Pip, the young mine foreman with a thick red scarf, round copper helmet with glowing headlamp and a lively smile. Cohesive palette of indigo, teal, warm amber. No frames or letters.

[Portrait sheet](../assets/crew.webp)

## Sound

- Shift, 42 seconds. Instrumental looping soundtrack for a cozy underground mining game. Warm analog chiptune and gentle mallets at 80 bpm, a soft rhythmic wooden clack and mellow bass groove, shimmering celesta motif over a relaxed subterranean pad. Spacious and steady. A short melodic variation in the middle returns to the opening pulse. Soft seamless loop seam, no vocals.
- Crank, 1.1 seconds. One short tactile hand crank of a heavy brass gear on an old mining drill, tight ratcheting clack and a small gravel crunch at the end, close up dry, quiet tail, single video game action sound, isolated, no music.

[Shift](../assets/shift.mp3) · [Crank](../assets/crank.mp3)

## References

The timing model follows the general event-ordering problem described in [SimPy time and scheduling](https://simpy.readthedocs.io/en/latest/topical_guides/time_and_scheduling.html) at revision f43816490. The [Godot 2D guide](https://docs.godotengine.org/en/stable/tutorials/2d/index.html) informed the layered presentation. The browser game uses native DOM, CSS and JavaScript.

The design centers on processing a finite stream of ore. The neighboring projects [Apex Terrain](https://github.com/Aneesh495/apexterrain/blob/acd4caab719028d6014549113147071dd3985bca/README.md) and [Kinweave](https://github.com/Aneesh495/kinweave/blob/5f33adf2bc08fe461a08b31a39f56a1511156edd/README.md) have separate source trees. No source or media was incorporated from either project.

The build uses esbuild 0.27.4 under MIT. Browser automation uses playwright-core 1.61.1 under Apache-2.0. The lockfile pins package hashes. The runtime does not ship these development tools.
