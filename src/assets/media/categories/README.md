# Category artwork

Transparent 512×512 photorealistic PNGs generated for this project (studio
product photos with the background removed; one unique image per category,
never reused): `grid.png` («همه» — mixed objects), `sport.png` (dumbbell),
`barber.png` (scissors + comb), `beauty.png` (makeup set), `massage.png`
(rolled towels + oil bottle), `fitness.png` (sneakers + jump rope),
`health.png` (stethoscope), `car.png`, `auto-care.png` (spray bottle, sponge,
cloth), `home-services.png` (toolbox).

Seed records (`src/mocks/home.json`) point at these per category;
`categoryArtworkById` in `src/lib/categoryArtwork.ts` is the fallback for
records without an image, and the icon-keyed artwork remains the fallback for
admin-created categories. Admin category editing can replace any image with
an uploaded PNG.
