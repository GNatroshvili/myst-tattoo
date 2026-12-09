# MakeHuman sources

The files here come from MakeHuman
(https://github.com/makehumancommunity/makehuman, the `makehuman/data/`
folder). MakeHuman's assets, these among them, are dedicated to the public
domain under CC0 1.0: see `LICENSE.md` and `LICENSE.ASSETS.md`, copied from the
same repository. MakeHuman's program code is AGPL; none of it is used here.

They are the source of the site's two 3D figures, a man and a woman:
`npm run figure` (`scripts/make-figure.mjs`) shapes, poses and rounds the base
mesh, cuts its skin into the pain map's zones and writes
`public/models/figure-male.bin`, `figure-female.bin` and `eye.webp`, which are
what the site loads (`components/three/body.ts`). None of the files here is
served.

The marks of the piercing map are points on these two figures' skin. A figure
built to another shape (other targets, another pose) needs them put again, in
the admin panel or in `backend/src/scripts/piercing-map-data.js`.

| File | From `makehuman/data/` | What it is |
| --- | --- | --- |
| `base.obj` | `3dobjs/` | the base mesh (hm08), neutral, with its helper vertices |
| `caucasian-male-young.target`, `caucasian-female-young.target` | `targets/macros/` | what makes the neutral base a young man or a young woman |
| `male-…-idealproportions.target`, `female-…-idealproportions.target` | `targets/macros/proportions/` | the proportions of each |
| `female-…-averagecup-maxfirmness.target` | `targets/breast/` | the woman's chest |
| `default.mhskel`, `default_weights.mhw` | `rigs/` | the bones and how much of each vertex follows each bone: the pose is made with them |
| `high-poly.obj`, `high-poly.mhclo` | `eyes/high-poly/` | the eyes and how they are fitted to the head |
| `brown_eye.png` | `eyes/materials/` | the picture the eyes are drawn with |

The hair of the head, the brows and the lashes are not MakeHuman's: the script
grows them strand by strand.
