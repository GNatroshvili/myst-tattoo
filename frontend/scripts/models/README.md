# Models

`male_base_mesh.glb` is "Male Base Mesh" by orange-juice-games
(https://orange-juice-games.itch.io/male-base-mesh), dedicated to the public
domain under CC0 1.0. This copy comes from
https://github.com/BoQsc/Godot-3D-Male-Base-Mesh (`Original/`).

It is the source of the body the site's 3D figures show: `npm run body`
(`scripts/make-body.mjs`) rounds it, cuts it into the pain map's zones and
writes `public/models/body.bin`, which is what the site loads. The `.glb`
itself is not served.
