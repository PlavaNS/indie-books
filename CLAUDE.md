# Shared design

I Love All Books (PlavaNS/indie-books) and I Love Web Games (PlavaNS/game-portal) must always look the same (Marko, 30.12.2026). Every visual or layout change made on one site is made on the other in the same session. `static/assets/hero.css` is identical in both repos.

# Sponsor material

Marko 30.12.2026: always use the best images, videos and quotes we can get. We offer this as a service and profit from it. Before a sponsored or featured game goes live, fetch the largest original art, video and real quotes from the developer's own page or store listing, and check the hero at a wide screen and on a phone for blur or crop. Quotes must be real; developer quotes need the developer's yes.

# Uploaded files (30.12.2026)

The submit forms upload to the private bucket `submissions` (Supabase of the Lovable project Balls of Glory Showcase, bfa3fbfb-346f-4b51-84e6-3358c462cac3): `<uuid>/book.epub|pdf` (noted as `file:` in custom_game_inquiries.budget_note) and `<submission id>/game.zip`. To read or delete a file send the header `x-review-key` (value: `select key from private.upload_review_key`) with the publishable key. Never put that value in the repo. Uploads are untrusted: check them in an empty folder and publish nothing without review. The bucket takes at most 100 files, so delete each one after it is handled.

# Languages (30.12.2026)

es, pt, de, fr, zh are built by scripts/i18n.mjs from data/i18n/<code>.json, keyed by the exact English text. When you add a book or change visible text on the home, list, book, featured or submit pages, add the five translations in the same session, or that text shows in English. Translate yourself; no paid translation API.

# Sponsors take turns (1.1.2027)

Marko: every page load starts the Sponsored places at a random one, so each sponsor is first equally often (banner, rows, tiles, Today's 10). Paid Top spot stays ahead of the other packages. Mark every new sponsored place with data-sp and follow it with ROTATE (scripts/build.mjs). On I Love All Books his own book takes turns too.

# Selling games and books (1.1.2027)

Marko: both sites sell what developers and authors send, paid to our PayPal (contact@ilovewebgames.com). data/shop.json {"items": {slug: {"price": 4.99}}} adds the Buy button, the card price, /shop/ and the Shop menu link. The maker gets 80% after PayPal's fee, monthly from $10 (/sell/). List an item only after the maker sent price, download link or keys and PayPal address, and confirmed the rights. Keep download links and addresses out of the repo. After a payment, email the download within 24 hours. Payouts and refunds need Marko's yes. Submissions with a price have `sell=` in referrer. Before the first sale Marko checks VAT and bookkeeping with an accountant. Discounts: items.<slug>.sale {price, until}; the maker asks on /sell/ or by email. Sellers have the /seller/ dashboard (see game-portal CLAUDE.md).

# Covers (1.1.2027)

Marko: every cover is always seen whole, never cut. Change only what he asked for: the rank numbers of the Top list stay where they are (he did not ask to move them). Cards use object-fit contain; static/assets/app.js fills the rest with a darkened copy. Check this after any layout change, wide and phone.

Cover uploads (1.1.2027): see game-portal CLAUDE.md; both /sell/ pages keep the same field order and take a cover file.

## Seller prices (1.1.2027)

Marko: sellers set price and discount themselves in /seller/ (no requests). seller_items in the database is the source of the price shown and charged: app.js reads public_prices() for price tags and Buy buttons, and the BWA checkout on the escape site reads it too. Never draw a price into a cover. When you list an item, put the same price in data/shop.json and seller_items. A new sell upload mails the dashboard link by itself (database trigger seller_welcome).

# Mascot (2.1.2027)

Marko: the owls looked like a site for kids. The owl appears only in the logo, on the 404 page and after a submission. Do not put it back anywhere else, on either site.

# Logo (2.1.2027)

Marko chose A2: blue gradient heart with a white gamepad on I Love Web Games, with an open book on I Love All Books (static/favicon.svg, assets/icon-*.png, share image). No owl in the logo: he finds the owl childish. This replaces "the owl appears only in the logo" above.

# Lettered shield logo (2.1.2027, 11:42)

Marko chose the owl on a white shield: with headphones on I Love Web Games, without them and with an open book on I Love All Books. Header: static/assets/logo-shield.webp (same shield without the name banner, unreadable that small). The share image (og-v10.png / og-v8.jpg) carries the full lettered logo; favicon.svg holds the head. This replaces every earlier logo note. Header bar is 72px (Marko: "povecaj tu meni traku"). Do not run scripts/make-icons.mjs.

# Header logo with the name (2.1.2027, 12:01)

Marko: a header logo without its lettering is wrong. The header shows the full lettered shield (static/assets/logo-full.webp, 92px, 72px on phones, bar 98px / 80px) and no separate text beside it. This replaces the logo-shield notes above.

# Page texts for items on sale (2.1.2027)

Marko: sellers write About, Characters, Languages, Before you play/read and a Developer/Author note. They arrive in page_info (game_submissions, custom_game_inquiries; later changes in seller_items.page_info from /seller/). Nothing shows by itself: check the text, then copy it into data/shop.json as "info" of the item. When checking seller_requests, also look for seller_items.page_info that differs from shop.json.

# Shop and the sell banner (2.1.2027)

/shop/ is always in the menu. To list an author's book that is not one of the classics: data/shop.json items.<slug> = {"price": 4.99, "book": {"title", "author", "cat", "about"}} plus static/assets/covers/<slug>.jpg (and the same price in seller_items). That builds /books/<slug>/ with Buy now, the author page and the shop card. The "Sell your book / game" banner is sellBanner() in build.mjs on both sites (home and /sell/), art in static/assets/sell-art.webp.
