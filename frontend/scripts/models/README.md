# Models

The sources the site's 3D figures are built from. `makehuman/` holds the
MakeHuman base mesh and what shapes it into a man and a woman (CC0, see the
README there); `npm run figure` (`scripts/make-figure.mjs`) builds
`public/models/figure-male.bin` and `figure-female.bin` from it, which is what
the site loads. Nothing in this folder is served.
