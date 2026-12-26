# Vaarya

A redesign of [vaarya.com](https://www.vaarya.com): natural diamond jewelry, handmade in New York.
On the home page one diamond is reset into a ring, a pendant and a pair of studs as you scroll. Every model can be dragged to turn it.

Plain HTML, CSS and JavaScript. No build step to run it:

    python3 -m http.server 5200

## Where things are
- `js/gem.js` the diamond: 57 facets of a round brilliant, with light traced through them in the shader
- `js/pieces.js` the four models, in millimetres, made from the store's product photos (R0002A, P0002, E0002, C0006)
- `js/glide.js` one scroll moves one scene; `TRIP` is how long a move takes, `HOLD` the pause after it
- `js/stage.js` the home page scenes, camera positions, dragging and gold color
- `js/shop.js` filters and the product view; every piece has its own link (`shop.html#handle`)
- `tools/build-pages.py` writes `index.html`, `shop.html` and `care.html`. Edit the words there, then run it.
- `tools/build-catalogue.py` rebuilds `data/catalogue.json` from Shopify's public `products.json` files

`index.html?no3d` shows the version for computers without 3D. `?debug` adds `window.vaarya.jump(scene)`.

## Before it replaces the live store
- Prices and stock are a copy from 26 December 2026. They do not update by themselves; checkout stays on Shopify.
- The pages carry a `noindex` tag so search engines ignore this copy. Remove it at launch.

three.js is included under its MIT license (`vendor/three-LICENSE`). The font is Jost (SIL Open Font License).
