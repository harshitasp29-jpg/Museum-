# Museum of Zoological Sciences — College of Biological Sciences

An interactive, offline-capable university zoology museum website built from `Zoology_Museum_Design.md` using plain HTML, CSS and JavaScript (no build step, no framework, no server-side dependencies).

**Live website:** https://harshitasp29-jpg.github.io/Museum-/

## Run and preview locally

### Option 1 — Open directly (simplest)
Double-click **`index.html`** in this folder, or open it in Chrome / Edge / Firefox:

```
C:\Users\HP\Documents\index.html
```

Everything — galleries, search, quizzes, virtual tour, interactives and QR code generation — works offline from `file://`.

### Option 2 — Serve locally (recommended for sharing / QR testing)
Open PowerShell in this folder and run:

```powershell
powershell -ExecutionPolicy Bypass -File scripts\serve.ps1
```

Then open **http://localhost:8765/** in your browser. Press `Ctrl+C` in the PowerShell window to stop the server. To use another port, add `-Port 9000`.

> **QR codes:** each specimen page generates a QR code for its current URL. To make labels scannable from a phone on the same Wi-Fi, serve the folder and open `http://<your-computer-IP>:8765/` (allow port 8765 through Windows Firewall), or publish the folder to GitHub Pages / any static host.

## What is included

- **Orientation & Foundations Hall** — classification tree, five foundation displays
- **Invertebrate Gallery** — 11 colour-coded sections: Protozoa, Porifera, Cnidaria, Ctenophora, Platyhelminthes, Nematoda, Annelida, Arthropoda, Mollusca, Echinodermata, Hemichordata
- **Vertebrate Gallery** — Protochordates, Pisces, Amphibia, Reptilia, Aves, Mammalia
- **Special Biology Galleries** — Cell Biology, Evolution & Origin of Life, Animal Diversity, Comparative Anatomy, Ecology & Biodiversity, Economic Zoology
- **154 labelled specimen records** (136 unique scientific names) with common name, scientific name, classification, identifying characters, habitat, importance, educational notes, conservation status and photographs
- **Interactive tools** — global search and live-filtered catalogue, QR-ready specimen detail pages, 45 syllabus-mapped quiz questions across 21 topics, 10-stop virtual tour (arrow keys supported), organelle filter, peppered-moth natural selection simulation, food-web chain builder
- **142 local photographs** (136 specimen images + 6 banner images), photography credited in `assets/images/CREDITS.txt`

## Project structure

```
index.html              Main page shell, header/nav, footer
css/styles.css          Responsive museum theme (desktop/tablet/mobile + print)
js/app.js               Hash router, views, search, QR generation, event handling
js/interactives.js      Special gallery renderers, quiz engine, virtual tour, interactives
js/data/core.js         Specimen registry, gallery metadata, colour themes
js/data/invertebrates.js
js/data/vertebrates.js
js/data/special.js
js/data/exhibits.js     Organelles, timeline, ecosystems, tour stops, quiz bank
js/vendor/qrcode.min.js Local QR code generator
assets/logo.svg         Museum crest
assets/images/          Local zoological photographs + CREDITS.txt
scripts/serve.ps1       Local static preview server
scripts/fetch-images*.ps1  Image sourcing scripts (reference)
```

Photographs are sourced from Wikipedia and Wikimedia Commons; see `assets/images/CREDITS.txt` for per-image attribution and source URLs.
