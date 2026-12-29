# Where to change what

Each page and feature has its own file. Find what you want to change below, edit that file, and then:

- **Text or layout (`.html`):** restart the site (on the server, `bash deploy/redeploy.sh`).
- **Sizes or styles (`.css` in `static/src/`):** run `npm run build:css` on the PC first. It rebuilds
  `static/css/site.css`, which is the file the site actually uses. Then upload as usual.

Content the owner edits in the dashboard (pieces, collections, transformations, the home headline,
the About text, the shop's address, phone and hours, the promotion) is saved in `data/db.json`,
not in these files. Change it in the dashboard at `/admin`.

## Pages

| Page | Address | Text and layout | Sizes |
|---|---|---|---|
| Home | `/` | `pages/home/index.html` (puts the sections in order) | `static/src/pages/home.css` |
| · top of the page, "Newly designed" card | | `pages/home/hero.html` | `.home-hero`, `.home-updates`, `.home-showcase` in `home.css` |
| · promotion banner | | `pages/home/promotion.html`, banner itself: `components/promotion_banner.html` | |
| · four reasons strip | | `pages/home/trust_strip.html` (words in the list at the top) | |
| · transformations slider | | `pages/home/transformations.html` | `static/src/pages/transformations.css` |
| · "What our customers say" (quotes, Google rating) | | `pages/home/reviews.html`; rating in the dashboard → Home & About | `.reviews-*` in `home.css` |
| · "How your jewel comes to life" steps | | `pages/home/bespoke_process.html` (words in the list at the top) | |
| · "Meet the designer" | | `pages/home/meet_the_designer.html`; words, facts and photo in the dashboard → Home & About | `.story-*` in `home.css` |
| · collections tiles | | `pages/home/collections.html`, tiles: `components/collection_tiles.html` | |
| Collections | `/collections` | `pages/collections.html` | |
| One collection | `/collections/rings` | `pages/collection_detail.html`, piece card: `components/piece_card.html` | |
| One piece | `/pieces/halo-ring-3fc2c9c6` | `pages/piece_detail.html` | `static/src/pages/piece.css` |
| New & Festive | `/arrivals` | `pages/new_and_festive.html` | |
| Transformations | `/transformations` | `pages/transformations.html`, one transformation: `components/transformation_card.html` | `static/src/pages/transformations.css` |
| Request a design | `/request` | `pages/request_design.html` (the three steps are in the list at the top) | |
| Page not found / error | | `pages/error.html` | |

## On every page

| What | Text and layout | Sizes and styles |
|---|---|---|
| Menu at the top | `partials/site_header.html` (menu links in the list at the top) | |
| About and Visit the boutique (bottom of every public page) | `partials/about_and_shop.html` | |
| Footer | `partials/site_footer.html` | |
| "Get updates" card (interest choices: `INTERESTS` in `utils/defaults.py`) | `partials/updates_signup_card.html` | `static/src/features/updates-signup.css` |
| WhatsApp button in the corner | `partials/whatsapp_button.html` (message: `whatsapp_text` block in `layouts/base.html`) | `static/src/features/whatsapp-button.css` |
| Link previews (WhatsApp, Facebook) and Google data | `layouts/base.html` (default photo: `static/img/share-default.jpg`); shop data: `utils/seo.py` | |
| Promotion countdown ("Ends in 3 days") | `components/promotion_banner.html`; end date in the dashboard → Promotion | `.promo-countdown` in `home.css` |
| Gold shimmer while photos load | | `static/src/features/image-loading.css` |
| Menu underline for the current page | `partials/site_header.html` | `static/src/components/navigation.css` |
| Page frame (`<head>`, fonts, scripts) | `layouts/base.html` | |
| Logo, page titles, section headings, icons | `components/ui.html` | |
| Photos that open the full-screen viewer | `components/photos.html` | |
| Sliders (arrows and dots) | `components/carousel.html` | `static/src/components/sliders.css` |
| Title and heading font sizes (`.h1`, `.h2`, `.eyebrow`, `.lead`) | | `static/src/components/typography.css` |
| Buttons | | `static/src/components/buttons.css` |
| Cards, framed photos | | `static/src/components/cards.css` |
| Section spacing and bands | | `static/src/components/sections.css` |
| Form fields | | `static/src/components/forms.css` |
| Page width (1120px) and the colours | | `tailwind.config.js` (`maxWidth.wrap`, `colors`) |

## Common size changes

| Change | File | Class |
|---|---|---|
| Height of the 01–04 transformation photos | `static/src/pages/transformations.css` | `.tf-photo` (`h-36` = 144px on phones, `lg:h-40` = 160px on desktop) |
| Step heading size ("The request", ...) | `static/src/pages/transformations.css` | `.tf-step-heading` |
| Step number size (01, 02, ...) | `static/src/pages/transformations.css` | `.tf-step-number` |
| Width of a step on phones | `static/src/pages/transformations.css` | `.tf-step` (`w-[80%]`) |
| Width of the "Newly designed" card | `static/src/pages/home.css` | `.home-showcase` (`max-w-[360px]`) |
| Space above and below the top of the home page | `static/src/pages/home.css` | `.home-hero` (`py-12`, `lg:py-14`) |
| Height of "Latest from the atelier" | `static/src/pages/home.css` | `.home-updates-list` |
| Width of the "Get updates" card | `static/src/features/updates-signup.css` | `.updates-card` (`sm:w-[340px]`) |

Sizes are written with Tailwind names: `h-36` is 144px (each step is 4px), `text-[17px]` is 17px,
`max-w-[360px]` is 360px. A prefix limits a size to larger screens: `sm:` from 640px, `md:` from 768px
(tablet), `lg:` from 1024px (desktop), `xl:` from 1280px.

## Owner pages (`/admin`)

| What | File |
|---|---|
| Login | `owner/login.html` |
| Dashboard frame and tab buttons | `owner/dashboard.html` |
| Each tab | `owner/tabs/requests.html`, `new_transformation.html`, `transformations.html`, `pieces.html`, `collections.html`, `home_and_about.html`, `promotion.html`, `updates_list.html` |
| Phone notifications box | `owner/partials/notifications_panel.html` |
| Install the owner app (`/app`) | `owner/install_app.html` |
| Preview of a transformation | `owner/transformation_preview.html` |

## Scripts and Python

| What | File |
|---|---|
| Behaviour of a site feature (viewer, sliders, showcase, request form, updates card) | `static/js/site/<feature>.js`, shared helpers in `static/js/site/core.js` |
| Owner dashboard behaviour | `static/js/owner/<feature>.js`, shared helpers in `static/js/owner/core.js` |
| Which script files each page loads | `utils/assets.py` |
| Data collected for each public page | `routes/pages.py` |
| Form and dashboard endpoints (`/api/...`) | `routes/api/<feature>.py` |
| Owner page routes | `routes/owner_pages.py` |
| Uploaded photos and clips, their smaller copies, `/sw.js`, `/health` | `routes/files.py`, `utils/photo_sizes.py` |
| `/robots.txt` and `/sitemap.xml` | `routes/seo.py` |
| Budget choices on the request form | `utils/defaults.py` (`BUDGETS`) |
| Promotion end dates | `utils/campaigns.py` |
| Default content for a new site | `utils/defaults.py` |
