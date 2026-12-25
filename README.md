<!-- readme-standard: 2026-11-02 -->
<div align="center">

<img src="assets/banner.svg" width="100%" alt="Wilson's Lawn Maintenance on GitHub Pages: an arch of thirteen stones in lawn greens lights from both sides inward until its keystone is reached.">

# Wilson's Lawn Maintenance: the front door

*The business's own website on GitHub: a yard you can mow or plow, the work in pictures, how to reach Jeff, and plain guides for any lawn or driveway.*

![Status](https://img.shields.io/badge/Status-live-65a30d?style=flat-square)
[![Licence](https://img.shields.io/badge/Licence-MIT_%2B_CC_BY--SA-365314?style=flat-square)](./LICENSE)
[![Live](https://img.shields.io/badge/Live-wilsonslawnmaintenance.github.io-4d7c0f?style=flat-square)](https://wilsonslawnmaintenance.github.io/)
[![Facebook](https://img.shields.io/badge/The_business-Facebook-65a30d?style=flat-square)](https://www.facebook.com/WilsonslawnmaintenancePA/)
![For](https://img.shields.io/badge/For-customers_and_the_crew-64748b?style=flat-square)

<img src="assets/icons/map-pin.svg" width="16" height="16" alt=""> **You are here:** Wilson's Lawn Maintenance › `wilsonslawnmaintenance.github.io` · public · `main` is the working branch

</div>

## <img src="assets/icons/compass.svg" width="24" height="24" alt=""> TL;DR

1. <img src="assets/icons/sprout.svg" width="16" height="16" alt=""> **What this is.** A small website for Wilson's Lawn Maintenance, at [wilsonslawnmaintenance.github.io](https://wilsonslawnmaintenance.github.io/). Nothing to sign in to.
2. <img src="assets/icons/users-round.svg" width="16" height="16" alt=""> **Who it is for.** Customers (the work, and how to reach Jeff), anyone with a lawn or a driveway (three guides) and the crew (what to read first).
3. <img src="assets/icons/footprints.svg" width="16" height="16" alt=""> **Do this first.** Open [the front page](https://wilsonslawnmaintenance.github.io/) and move the mouse over the yard.

Jeff, this one is yours. It says only what is already public: the work you do, where, and how to reach you. To book a job,
nothing changes: people call **(717) 825-8432**, email **Wilsonj84321@gmail.com**, or message the business on
[Facebook](https://www.facebook.com/WilsonslawnmaintenancePA/).

## <img src="assets/icons/door-open.svg" width="24" height="24" alt=""> The pages

| Page | What it holds |
| --- | --- |
| [`/`](https://wilsonslawnmaintenance.github.io/) | The yard the visitor works, what the business does, how to reach it, and the way to everything else |
| [`/work/`](https://wilsonslawnmaintenance.github.io/work/) | The two earlier websites brought together: services in the business's own words, its photographs, five answers, and what to have ready for a quote |
| [`/lawn/`](https://wilsonslawnmaintenance.github.io/lawn/) | Your lawn this month: a card for each month in south-central Pennsylvania, with a picture that changes with the season. Each point names its public source |
| [`/snow/`](https://wilsonslawnmaintenance.github.io/snow/) | Ready for snow: before the storm, clearing safely, where to pile it, going easy on the salt |
| [`/ride/`](https://wilsonslawnmaintenance.github.io/ride/) | The ride: mow a whole lawn, plow a parking lot, or see both jobs in five steps from the driver's seat. The front page offers it once the yard is done |
| [`/hire/`](https://wilsonslawnmaintenance.github.io/hire/) | What to ask before hiring anyone for yard work, and what Pennsylvania law says |
| [`/employees/`](https://wilsonslawnmaintenance.github.io/employees/) | The check-in for the crew: five things to read in order, the procedures, and how to ask for access. No sign-in, no forms |
| [`/give/`](https://wilsonslawnmaintenance.github.io/give/) | How to book the business, and a place kept for anyone who would simply like to give. It takes no order and no payment |
| [`/es/`](https://wilsonslawnmaintenance.github.io/es/) | The same eight pages in Spanish. Translated by an AI helper and not yet reviewed by a person; every page says so at its top |
| `404.html` | A friendly wrong turn, with the way back |

## <img src="assets/icons/layers.svg" width="24" height="24" alt=""> How it is built

- **No build step.** Every file is served as it is. Edit, commit, push to `main`; GitHub Pages publishes from the root of `main`.
- **One stylesheet,** [`site.css`](./site.css), in the business's greens (`365314`, `4d7c0f`, `65a30d`) with a dark mode that follows the visitor's device.
- **The yard** is [`yard/yard.js`](./yard/yard.js), with no library. The season comes from the date in New York time; the colours of each season are in `LOOK` at the top, and the words round it in `SAY`. The flat colour behind the headline (`--sky-0` in `site.css`) must match the first `sky` colour there. With reduced motion it is drawn once, finished.
- **It has two looks**, and the visitor switches between them. *Real* is a drawn 3D scene in plain WebGL 2 ([`yard/scene3d.js`](./yard/scene3d.js): the machines, the house, the trees, the snow and the light). *Blocks* is the first look, kept; a browser without WebGL 2 shows it by itself. Steering by keyboard: arrow keys or W A S D, Shift for slow, Space to change machine in winter, Tab to move on.
- **The ride** goes two ways, both drawn by the same `scene3d.js`, and it never starts by itself. A card shows how to drive before the start, and again from the button in the corner or the key H.
  - *Drive it* is [`ride/free.js`](./ride/free.js): a whole lawn on the mower, and a parking lot in the plow truck. How each machine moves is [`ride/drive.js`](./ride/drive.js), numbers only: the mower turns on the spot, the truck steers only while it rolls. Check those rules with `node ride/check-drive.js`.
  - *Five steps* is [`ride/ride.js`](./ride/ride.js), which also reads the keys and the round buttons for both. Its words are the two lists in [`ride/index.html`](./ride/index.html), one `<li>` a step, and nowhere else: change them there.
  - With reduced motion each key is one short move, shown as a still.
- **Spanish** is written, not kept by hand: [`es/write-es.py`](./es/write-es.py) makes each page under `/es/` from the English page and one list of sentences, [`es/es.json`](./es/es.json). Change the English page, add the new sentence to the list, run `python3 -I es/write-es.py`, then the same with `--check`. The words the scripts write (the yard, the ride, the months, the quote, the cookie) have their Spanish beside the English in each script.
- **The bar at the foot** of the window is plain HTML in every page (`.foot-bar`): the cookie, the phone number, the ride, what changed, GitHub. [`nav/nav.js`](./nav/nav.js) adds how far down the page you are: the strip under the menu is mown as the page is read, a ring fills round the button that goes back up, and *More below* shows while a long page is at its top.
- **The cookie's card** (v1.2 of the shared pattern) has two round buttons of its own, up and down, whenever the card is taller than its window.
- **Where every fact and picture comes from:** [`PROVENANCE.md`](./PROVENANCE.md). A new claim about the business needs a page of the business's behind it.
- **Icons are [Lucide](https://lucide.dev) (ISC),** written into each page as inline SVG.
- **The lawn card's words** live in [`lawn/lawn.js`](./lawn/lawn.js), one block per month: change a sentence there and push. They stay general on purpose: no products, no promises. The page points to [Penn State Extension](https://extension.psu.edu/) for anyone who wants the full guides.
- **The give page** is written from one file, [`give/give.json`](./give/give.json), by [`give/write-give.py`](./give/write-give.py); the link in the foot of every page opens the same words as a window ([`give/give.js`](./give/give.js)). Change a word in `give.json`, run `python3 -I give/write-give.py`, then the same with `--check`. The rule at the top of that file does not bend: only Jeff supplies a way to give, and each line names the page it was read on and the day.
- **Look before you push:** `python3 -m http.server` in this folder, then open `http://localhost:8000/`.

## <img src="assets/icons/shield-check.svg" width="24" height="24" alt=""> What it never does

No sign-in, nothing that sends, no cookies, no analytics, and no outside requests at all. It keeps only what [`cookie/remembers.js`](./cookie/remembers.js) lists, on the visitor's own device: the look last picked for the yard. The lawn page keeps a chosen month only in the address (`#month=apr`). No prices, no reviews and no crew names are written here: those are Jeff's to say.

## <img src="assets/icons/git-pull-request.svg" width="24" height="24" alt=""> Suggest a change

Noticed something? Open an [issue](../../issues) or a pull request against `main`; Christopher reads them and a person with the role merges (with a merge commit, never a squash). Not on GitHub? Just tell Jeff, or Christopher. Commit subjects start with one gitmoji ([GITMOJI.md](https://github.com/drasticstatic/my-template/blob/main/GITMOJI.md)); run `sh scripts/install-hooks.sh` once per clone.

<sub>The front door follows the living [README standard](https://github.com/drasticstatic/my-template/blob/main/README-STANDARD.md). Code MIT ([`LICENSE`](./LICENSE)); words CC BY-SA 4.0 ([`LICENSE-CONTENT`](./LICENSE-CONTENT)); the business's name and marks are its own ([`TRADEMARKS.md`](./TRADEMARKS.md)). Icons: Lucide (ISC). Kept ready by the drasticstatic lab, a brother's gift.</sub>
