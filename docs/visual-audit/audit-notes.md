# Your Music Visual Audit

Date: 2026-07-07

## Scope

- Product surface: `your-music` Vue/Vite music app.
- Screens reviewed:
  - `01-home-current.png`: entry page.
  - `02-home-app-current.png`: `/home` first viewport.
  - `current-assets-contact-sheet.jpg`: current Jiangnan banner and cover assets.

## Evidence

- Current app homepage screenshot: `docs/visual-audit/02-home-app-current.png`.
- Current asset contact sheet: `docs/visual-audit/current-assets-contact-sheet.jpg`.
- CSS evidence:
  - `.hero__image` uses `opacity: 0.78` and `filter: saturate(0.72) brightness(0.84) contrast(0.94)`.
  - `.layout::before` uses `filter: blur(16px) saturate(0.68) brightness(0.56) contrast(1.06)`.
  - The global theme leans heavily on deep green backgrounds and low-alpha glass surfaces.
- Image-stat sample:
  - `jiangnan-banner-2.png`: brightness `73.6/255`, saturation `37.9/255`.
  - `02-home-app-current.png`: brightness `62.6/255`, saturation `43.2/255`.

## Findings

1. The current direction is coherent, but too compressed emotionally.
   The brand reads as Jiangnan, poetic, and calm, yet most images are rain, night, mist, or gray-green water. That makes the product feel narrow: more like "melancholy rainy night" than a full music platform.

2. The CSS darkens images that are already dark.
   Banner assets are low to medium brightness, then the UI adds opacity reduction, brightness reduction, low saturation, scrims, and blurred background overlays. The result is a double-darkening effect.

3. The cover images are scenic, but not distinct enough as playlist covers.
   Several covers share the same fog/water/willow/moon vocabulary. At card size they collapse into similar gray-green thumbnails, so users must rely on text instead of image recognition.

4. Text contrast is mostly readable, but the background competes with the UI.
   The interface has many translucent surfaces over detailed imagery. This creates atmosphere, but it also lowers clarity around the search dock, notice strip, sidebar, and hero.

5. The entry page is stronger than the app homepage.
   The entry page uses a clearer image with greenery and open water, so it feels more premium and inviting. The app homepage falls back into the heavier rainy style.

## Recommendations

1. Shift the art direction from "rainy Jiangnan night" to "clear Jiangnan morning".
   Keep canals, stone bridges, white walls, willows, lotus, and warm lantern details, but raise midtones and use cleaner air.

2. Relax image filters.
   Try `.hero__image` around `opacity: 0.92`, `saturate(0.95)`, `brightness(1.02)`, `contrast(1.02)`. Keep scrims only where text actually sits.

3. Use fewer background image layers behind content.
   Let the page background be calmer, and reserve detailed imagery for the hero/banner and cover cards.

4. Make covers more collectible.
   Give each playlist a distinct subject: lotus morning, bridge reflection, tea room window, boat at sunrise, garden rain afterglow, lantern market evening. Avoid reusing only foggy canals.

5. Add one lighter accent family.
   Keep the current gold, but introduce ivory, celadon, water blue, and fresh leaf green to stop the UI from reading as one deep green wash.

## Generated Direction

I generated two preview assets with Image Gen:

- A clearer morning Jiangnan homepage banner.
- A brighter square playlist cover with lotus, bridge, water, and warm daylight.

These are exploratory previews only. If selected, copy the final asset into `public/jiangnan` and update the corresponding mock data or CSS reference.
