/* Museum of Zoological Sciences — main application, router and UI helpers */
(function () {
  var M = window.Museum;
  var UI = window.MuseumUI || (window.MuseumUI = {});
  var main = document.getElementById('main');
  var header = document.getElementById('site-header');
  var nav = document.getElementById('main-nav');
  var menuToggle = document.getElementById('menu-toggle');
  var searchToggle = document.getElementById('search-toggle');
  var searchPanel = document.getElementById('search-panel');
  var searchInput = document.getElementById('global-search');
  var searchResults = document.getElementById('search-results');
  var toastEl = document.getElementById('toast');

  var lastRoute = '';
  var collectionState = { q: '', gallery: 'all', section: 'all', status: 'all', limit: 24 };
  var observer = null;
  var toastTimer = null;

  /* ------------------ Helpers ------------------ */
  UI.esc = function (s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c];
    });
  };
  function esc(s) { return UI.esc(s); }

  UI.toast = function (msg) {
    toastEl.textContent = msg;
    toastEl.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toastEl.classList.remove('show'); }, 2600);
  };

  function parseRoute() {
    var raw = (location.hash || '#/').replace(/^#/, '');
    var parts = raw.split('?');
    var path = parts[0] || '/';
    var params = {};
    if (parts[1]) {
      parts[1].split('&').forEach(function (pair) {
        var kv = pair.split('=');
        if (kv[0]) params[decodeURIComponent(kv[0])] = decodeURIComponent((kv[1] || '').replace(/\+/g, ' '));
      });
    }
    return { path: path, params: params };
  }

  function sectionImage(section) {
    var first = M.specimens.find(function (s) { return s.section === section && s.image; });
    return first ? first.image : 'assets/images/hero-museum.jpg';
  }

  function statusClass(status) {
    return 'status-' + String(status || 'Not Evaluated').replace(/[^A-Za-z]+/g, '-').replace(/-$/, '');
  }

  function truncate(text, n) {
    if (!text) return '';
    return text.length > n ? text.slice(0, n).trim().replace(/[,;.\s]+$/, '') + '…' : text;
  }

  UI.specimenCard = function (s) {
    var section = M.getSection(s.section);
    var classification = String(s.classification || '').split(';')[0].trim();
    return `<article class="specimen-card reveal">
      <div class="specimen-media">
        <img src="${esc(s.image)}" alt="${esc(s.common)} (${esc(s.scientific)})" loading="lazy">
        <span class="badge">${esc(section ? section.label : (s.group || s.gallery))}</span>
        <span class="status-badge ${statusClass(s.status)}">${esc(s.status)}</span>
      </div>
      <div class="specimen-body">
        <div class="common">${esc(s.common)}</div>
        <div class="sci">${esc(s.scientific)}</div>
        <div class="class-line">${esc(classification)} · ${esc(s.characteristics ? truncate(s.characteristics, 72) : '')}</div>
        <div class="traits">${esc(truncate(s.characteristics, 132))}</div>
        <div class="card-actions">
          <a class="link-arrow" href="#/specimen/${esc(s.id)}">View specimen →</a>
          <span style="font-size:.72rem;color:var(--muted)">QR-ready</span>
        </div>
      </div>
    </article>`;
  };

  function pageBanner(opts) {
    return `<section class="page-banner" style="background-image:url('${esc(opts.image || 'assets/images/hero-museum.jpg')}')">
      <div class="container">
        <div class="breadcrumb">${opts.breadcrumb || '<a href="#/">Home</a>'}</div>
        <div class="eyebrow">${esc(opts.eyebrow)}</div>
        <h1>${esc(opts.title)}</h1>
        <p>${esc(opts.lead)}</p>
      </div>
    </section>`;
  }

  function gatewayPanel(g) {
    return `<div class="gateway" style="--section-accent:${g.colour}">
      <div class="gateway-top"><h2>${esc(g.label)}</h2><span class="subtitle">${esc(g.subtitle)}</span></div>
      <p>${esc(g.gateway)}</p>
      <div class="gateway-facts">
        <div class="gateway-fact"><span>Body plan</span><strong>${esc(g.bodyPlan)}</strong></div>
        <div class="gateway-fact"><span>Symmetry</span><strong>${esc(g.symmetry)}</strong></div>
        <div class="gateway-fact"><span>Body cavity</span><strong>${esc(g.coelom)}</strong></div>
        <div class="gateway-fact"><span>Germ layers</span><strong>${esc(g.germLayers)}</strong></div>
      </div>
    </div>`;
  }

  function sectionTabs(parent, activeId) {
    return `<div class="section-tabs">${M.galleryList.filter(function (g) { return g.parent === parent; }).map(function (g) {
      var count = M.specimens.filter(function (s) { return s.section === g.id; }).length;
      return `<a class="tab-btn ${g.id === activeId ? 'active' : ''}" href="#/gallery/${g.id}">${esc(g.label)} <span class="count">${count}</span></a>`;
    }).join('')}</div>`;
  }

  function detailTaxonomy(s) {
    var parts = String(s.classification || '').split(';').map(function (p) { return p.trim(); });
    var kingdom = s.section === 'protozoa' ? 'Protista (Protozoa)' : (s.scientific === 'Glossopteris sp.' ? 'Plantae' : 'Animalia');
    var rows = [['Kingdom', kingdom], ['Phylum / Group', parts[0] || '—']];
    if (parts[1]) rows.push(['Class', parts[1]]);
    if (parts[2]) rows.push(['Order', parts[2]]);
    if (parts[3]) rows.push(['Family', parts[3]]);
    var section = M.getSection(s.section);
    if (section) rows.push(['Gallery', (section.parent === 'invertebrates' ? 'Invertebrate' : 'Vertebrate') + ' Gallery — ' + section.label]);
    if (s.group) rows.push(['Collection', s.group]);
    return rows.map(function (r) { return `<div><span>${esc(r[0])}</span><strong>${esc(r[1])}</strong></div>`; }).join('');
  }

  /* ------------------ Views ------------------ */
  function home() {
    var featured = ['protozoa', 'porifera', 'arthropoda', 'pisces', 'aves', 'mammalia'];
    return `
      <section class="hero">
        <div class="container hero-inner">
          <div class="hero-kicker">College of Biological Sciences · B.Sc. Zoology Teaching Museum</div>
          <h1>Museum of <span>Zoological Sciences</span></h1>
          <p class="hero-lead">A prestigious university natural history museum where classification, form and function come alive through realistic specimens, giant 3D models, interactive panels and QR-linked scientific labels.</p>
          <div class="hero-actions">
            <a class="btn btn-gold" href="#/invertebrates">Explore Museum →</a>
            <a class="btn btn-outline" href="#/tour">Take Virtual Tour</a>
          </div>
        </div>
        <div class="hero-meta">
          <div class="container hero-stats">
            <div class="hero-stat"><strong>10</strong><span>Exhibition Zones</span></div>
            <div class="hero-stat"><strong>${M.specimens.length}+</strong><span>Labelled Specimens</span></div>
            <div class="hero-stat"><strong>17</strong><span>Taxonomic Sections</span></div>
            <div class="hero-stat"><strong>${M.quizzes.length}</strong><span>Quiz Questions</span></div>
          </div>
        </div>
      </section>

      <section class="section">
        <div class="container split-feature">
          <div>
            <div class="eyebrow">Welcome to the Museum</div>
            <h2>Where the animal kingdom is arranged as a living textbook</h2>
            <p>Following the museum's looped taxonomic route — from single-celled Protozoa to mammals — students move through glass cabinets, specimen jars, wooden display shelves, dioramas and illuminated model plinths designed specifically for undergraduate B.Sc. coursework.</p>
            <p>Every specimen carries a standard academic label: common name, italicised <em>scientific name</em>, full classification, identifying characteristics, habitat, educational notes and conservation status.</p>
            <ul class="check-list">
              <li>Giant illuminated 3D models of Amoeba, Paramecium, Euglena and cells</li>
              <li>Articulated human, fish, frog, bird and rabbit skeletons with skull series</li>
              <li>Interactive food-web wall, evolution timeline and organelle stations</li>
              <li>QR-code-ready specimen pages for self-guided study and field revision</li>
            </ul>
            <div style="display:flex;gap:12px;flex-wrap:wrap">
              <a class="btn btn-ink" href="#/foundations">Start at Orientation Hall</a>
              <a class="btn btn-ghost" href="#/collection">Browse Specimen Collection</a>
              <a class="btn btn-ghost" href="#/quiz">Test Your Knowledge</a>
            </div>
          </div>
          <div class="feature-image reveal">
            <img src="assets/images/hero-specimens.jpg" alt="Zoological specimens and butterfly collection">
          </div>
        </div>
      </section>

      <section class="section alt">
        <div class="container">
          <div class="section-head">
            <div class="eyebrow">The Taxonomic Journey</div>
            <h2>Featured Galleries</h2>
            <p>Begin with microscopic life and progress through the animal phyla and vertebrate classes, following the museum's physically colour-coded route.</p>
          </div>
          <div class="grid grid-3">
            ${featured.map(function (id, i) {
              var g = M.getSection(id);
              var count = M.specimens.filter(function (s) { return s.section === id; }).length;
              return `<a class="gallery-card reveal" style="--card-accent:${g.colour}" href="#/gallery/${g.id}">
                <div class="card-media"><img src="${esc(sectionImage(id))}" alt="${esc(g.label)}" loading="lazy"></div>
                <div class="card-body">
                  <div class="card-index">Gallery ${String(i + 1).padStart(2, '0')} · ${count} specimens</div>
                  <h3>${esc(g.label)}</h3>
                  <p>${esc(g.subtitle)}</p>
                  <span class="card-link">Enter exhibit →</span>
                </div>
              </a>`;
            }).join('')}
          </div>
          <div class="text-center" style="margin-top:34px">
            <a class="btn btn-gold" href="#/invertebrates">View all Invertebrate Sections</a>
            <a class="btn btn-ghost" href="#/vertebrates" style="margin-left:10px">View Vertebrate Gallery</a>
          </div>
        </div>
      </section>

      <section class="section">
        <div class="container">
          <div class="section-head"><div class="eyebrow">Beyond Taxonomy</div><h2>Special Biology Galleries</h2><p>Six interdisciplinary halls connecting cell structure, deep time, comparative osteology, biodiversity and economic zoology to the core B.Sc. curriculum.</p></div>
          <div class="grid grid-3">
            ${M.specialGalleries.map(function (g) {
              return `<a class="special-card reveal" style="--card-accent:${g.colour}" href="#/special/${g.id}">
                <span class="icon">${g.icon}</span>
                <div class="sub">${esc(g.subtitle)}</div>
                <h3>${esc(g.label)}</h3>
                <p>${esc(g.description)}</p>
                <span class="link-arrow">Enter gallery →</span>
              </a>`;
            }).join('')}
          </div>
        </div>
      </section>

      <section class="cta-band">
        <div class="container split-feature" style="gap:40px">
          <div>
            <div class="eyebrow">QR-Code-Ready Specimen Catalogue</div>
            <h2>Every cabinet label links to a full scientific record</h2>
            <p>Scan a label in the gallery — or search the catalogue here — to open a specimen's classification, diagnostic characters, habitat, educational notes, conservation status and a shareable page URL.</p>
            <div style="display:flex;gap:12px;flex-wrap:wrap">
              <a class="btn btn-gold" href="#/collection">Open Specimen Catalogue</a>
              <a class="btn btn-outline" href="#/tour">Start Virtual Walkthrough</a>
            </div>
          </div>
          <div class="place-grid">
            <div class="place-item"><span>Classification</span><strong>Kingdom → Phylum → Class → Order → Family</strong></div>
            <div class="place-item"><span>Standard Label</span><strong>Common name · Scientific name · Traits · Importance</strong></div>
            <div class="place-item"><span>Student Tools</span><strong>Search · Quizzes · Food-web &amp; cell interactives</strong></div>
            <div class="place-item"><span>Ethics</span><strong>CITES &amp; Wildlife Protection Act compliant</strong></div>
            <div class="place-item"><span>Accessibility</span><strong>Bilingual labels · Audio guide · Tactile bench</strong></div>
            <div class="place-item"><span>Learning Lab</span><strong>30 study seats · Digital reference corner</strong></div>
          </div>
        </div>
      </section>`;
  }

  function galleryOverview(parent) {
    var isInv = parent === 'invertebrates';
    var sections = M.galleryList.filter(function (g) { return g.parent === parent; });
    var first = sections[0];
    var firstSpecimens = M.specimens.filter(function (s) { return s.section === first.id; });
    return pageBanner({
      image: isInv ? 'assets/images/asterias-rubens.jpg' : 'assets/images/panthera-tigris-tigris.jpg',
      breadcrumb: '<a href="#/">Home</a> / ' + (isInv ? 'Invertebrate Gallery' : 'Vertebrate Gallery'),
      eyebrow: isInv ? 'Amber Theme · 11 Exhibit Sections' : 'Deep Blue Theme · 6 Exhibit Sections',
      title: isInv ? 'Invertebrate Gallery' : 'Vertebrate Gallery',
      lead: isInv
        ? 'Invertebrate Worlds — 95% of animal life, organised phylogenetically from Protozoa and Porifera through Arthropoda, Mollusca, Echinodermata and Hemichordata.'
        : 'The Chordate Story — from Amphioxus and sea squirts to fishes, amphibians, reptiles, birds and mammals, with habitat dioramas and comparative anatomy panels.'
    }) + `
      <section class="section">
        <div class="container">
          <div class="section-head"><div class="eyebrow">Clickable Animal Categories</div><h2>${isInv ? 'Eleven' : 'Six'} phylogenetic sections</h2><p>Each section has a gateway panel summarising body plan, symmetry, coelom and germ layers, followed by labelled specimens and models.</p></div>
          <div class="grid grid-3">
            ${sections.map(function (g, i) {
              var count = M.specimens.filter(function (s) { return s.section === g.id; }).length;
              return `<a class="gallery-card reveal" style="--card-accent:${g.colour}" href="#/gallery/${g.id}">
                <div class="card-media"><img src="${esc(sectionImage(g.id))}" alt="${esc(g.label)}" loading="lazy"></div>
                <div class="card-body">
                  <div class="card-index">Section ${String.fromCharCode(65 + i)} · ${count} specimens</div>
                  <h3>${esc(g.label)}</h3>
                  <p>${esc(g.subtitle)}</p>
                  <span class="card-link">Explore ${esc(g.label)} →</span>
                </div>
              </a>`;
            }).join('')}
          </div>

          <div style="margin-top:64px" id="section-explorer">
            <div class="section-head"><div class="eyebrow">Section Explorer</div><h2>${esc(first.label)} — gateway &amp; specimens</h2></div>
            ${sectionTabs(parent, first.id)}
            ${gatewayPanel(first)}
            <div class="grid grid-3">${firstSpecimens.map(UI.specimenCard).join('')}</div>
          </div>
        </div>
      </section>`;
  }

  function gallerySection(id) {
    var g = M.getSection(id);
    if (!g) return notFound();
    var list = M.specimens.filter(function (s) { return s.section === id; });
    return pageBanner({
      image: sectionImage(id),
      breadcrumb: `<a href="#/">Home</a> / <a href="#/${g.parent}">${g.parent === 'invertebrates' ? 'Invertebrate Gallery' : 'Vertebrate Gallery'}</a> / ${esc(g.label)}`,
      eyebrow: (g.parent === 'invertebrates' ? 'Invertebrate Gallery' : 'Vertebrate Gallery') + ' · Exhibit Section',
      title: g.label,
      lead: g.subtitle + ' — ' + g.gateway
    }) + `
      <section class="section">
        <div class="container">
          ${sectionTabs(g.parent, g.id)}
          ${gatewayPanel(g)}
          <div class="section-head" style="margin-bottom:24px">
            <div class="eyebrow">Specimens &amp; Models</div>
            <h2>${esc(g.label)} Collection (${list.length})</h2>
          </div>
          <div class="grid grid-3">${list.map(UI.specimenCard).join('')}</div>
          <div class="text-center" style="margin-top:32px"><a class="btn btn-ghost" href="#/quiz?topic=${encodeURIComponent(g.label)}">Take the ${esc(g.label)} Quiz →</a></div>
        </div>
      </section>`;
  }

  function specialOverview() {
    return pageBanner({
      image: 'assets/images/hero-cell.jpg',
      breadcrumb: '<a href="#/">Home</a> / Special Biology Galleries',
      eyebrow: 'Interdisciplinary Halls',
      title: 'Special Biology Galleries',
      lead: 'Six dedicated teaching galleries covering Cell Biology, Evolution, Animal Diversity, Comparative Anatomy, Ecology & Biodiversity and Economic Zoology.'
    }) + `
      <section class="section">
        <div class="container">
          <div class="grid grid-3">
            ${M.specialGalleries.map(function (g) {
              var count = M.specimens.filter(function (s) { return s.section === g.id; }).length;
              return `<a class="special-card reveal" style="--card-accent:${g.colour}" href="#/special/${g.id}">
                <span class="icon">${g.icon}</span>
                <div class="sub">${esc(g.subtitle)}</div>
                <h3>${esc(g.label)}</h3>
                <p>${esc(g.description)}</p>
                <span class="link-arrow">Enter gallery · ${count} records →</span>
              </a>`;
            }).join('')}
          </div>
          <div class="gateway" style="margin-top:48px;--section-accent:#b68b4c">
            <div class="gateway-top"><h2>Student Learning Lab &amp; Amenities</h2><span class="subtitle">Section 11 of the Museum Plan</span></div>
            <p>Supporting self-guided and faculty-led study with a 30-seat study nook, reference keys and microscopes, a digital reference corner, a 40-seat lecture alcove and a safe "Touch & Learn" bench.</p>
            <div class="gateway-facts">
              <div class="gateway-fact"><span>Study Nook</span><strong>30 seats · magnifiers · identification keys</strong></div>
              <div class="gateway-fact"><span>Digital Corner</span><strong>Virtual dissection · IUCN · GBIF · NCBI</strong></div>
              <div class="gateway-fact"><span>Lecture Alcove</span><strong>40 seats · pre- &amp; post-tour briefings</strong></div>
              <div class="gateway-fact"><span>Accessibility</span><strong>Bilingual &amp; Braille labels · audio guides</strong></div>
            </div>
          </div>
        </div>
      </section>`;
  }

  function filteredSpecimens() {
    var q = collectionState.q.trim().toLowerCase();
    return M.specimens.filter(function (s) {
      if (collectionState.gallery !== 'all' && s.gallery !== collectionState.gallery) return false;
      if (collectionState.section !== 'all' && s.section !== collectionState.section) return false;
      if (collectionState.status !== 'all' && s.status !== collectionState.status) return false;
      if (q) {
        var hay = [s.common, s.scientific, s.classification, s.characteristics, s.habitat, s.group].join(' ').toLowerCase();
        if (hay.indexOf(q) < 0) return false;
      }
      return true;
    });
  }

  function collection(params) {
    if (params && params.q) collectionState.q = params.q;
    var results = filteredSpecimens();
    var shown = results.slice(0, collectionState.limit);
    var statuses = [];
    M.specimens.forEach(function (s) { if (statuses.indexOf(s.status) < 0) statuses.push(s.status); });
    statuses.sort();
    return pageBanner({
      image: 'assets/images/hero-specimens.jpg',
      breadcrumb: '<a href="#/">Home</a> / Specimen Collection',
      eyebrow: 'Searchable Scientific Catalogue',
      title: 'Specimen Collection',
      lead: 'Every specimen with common name, italicised scientific name, classification, identifying characteristics, habitat, educational information, conservation status and a QR-ready detail page.'
    }) + `
      <section class="section">
        <div class="container">
          <div class="toolbar">
            <input type="search" id="collection-search" placeholder="Search by common or scientific name…" value="${esc(collectionState.q)}" aria-label="Search specimens">
            <select id="filter-gallery" aria-label="Filter by gallery">
              <option value="all">All galleries</option>
              <option value="invertebrates" ${collectionState.gallery === 'invertebrates' ? 'selected' : ''}>Invertebrate Gallery</option>
              <option value="vertebrates" ${collectionState.gallery === 'vertebrates' ? 'selected' : ''}>Vertebrate Gallery</option>
              <option value="special" ${collectionState.gallery === 'special' ? 'selected' : ''}>Special Biology Galleries</option>
            </select>
            <select id="filter-section" aria-label="Filter by section">
              <option value="all">All sections</option>
              ${M.galleryList.concat(M.specialGalleries).map(function (s) {
                return `<option value="${esc(s.id)}" ${collectionState.section === s.id ? 'selected' : ''}>${esc(s.label)}</option>`;
              }).join('')}
            </select>
            <select id="filter-status" aria-label="Filter by conservation status">
              <option value="all">All IUCN statuses</option>
              ${statuses.map(function (st) { return `<option value="${esc(st)}" ${collectionState.status === st ? 'selected' : ''}>${esc(st)}</option>`; }).join('')}
            </select>
            <span class="count-label" id="collection-count">${results.length} of ${M.specimens.length} specimens</span>
          </div>
          <div id="collection-grid" class="grid grid-3">
            ${shown.length ? shown.map(UI.specimenCard).join('') : '<div class="empty-state" style="grid-column:1/-1"><h3>No specimens match your search</h3><p>Try a different common or scientific name, or reset the filters.</p></div>'}
          </div>
          ${results.length > shown.length ? `<div class="text-center" style="margin-top:32px"><button type="button" class="btn btn-ink" data-action="load-more">Load more specimens (${results.length - shown.length} remaining)</button></div>` : ''}
        </div>
      </section>`;
  }

  function specimenDetail(id) {
    var s = M.specimens.find(function (x) { return x.id === id; });
    if (!s) return notFound();
    var idx = M.specimens.indexOf(s);
    var prev = M.specimens[(idx - 1 + M.specimens.length) % M.specimens.length];
    var next = M.specimens[(idx + 1) % M.specimens.length];
    var related = M.specimens.filter(function (x) { return x.section === s.section && x.id !== s.id; }).slice(0, 3);
    var section = M.getSection(s.section);
    return `
      <section class="section" style="padding-top:calc(var(--header-h) + 34px)">
        <div class="container">
          <div class="breadcrumb" style="color:var(--brass-dark);margin-bottom:22px">
            <a href="#/">Home</a> / <a href="#/collection">Specimen Collection</a> /
            ${section ? `<a href="#/gallery/${section.id}">${esc(section.label)}</a> / ` : `<a href="#/special/${s.section}">${esc(s.group || s.section)}</a> / `}
            <span>${esc(s.common)}</span>
          </div>

          <div class="detail-hero">
            <div class="detail-photo"><img src="${esc(s.image)}" alt="${esc(s.common)} — ${esc(s.scientific)}"></div>
            <div class="detail-intro">
              <div class="eyebrow">${esc(section ? section.label : (s.group || 'Museum Collection'))} · Specimen Record</div>
              <h2 id="detail-title">${esc(s.common)}</h2>
              <div class="sci">${esc(s.scientific)}</div>
              <div class="chips">
                <span class="chip accent">${esc(String(s.classification || '').split(';')[0].trim())}</span>
                <span class="chip ${statusClass(s.status)}">${esc(s.status)}</span>
                <span class="chip">${esc(s.display)}</span>
              </div>
            </div>
          </div>

          <div class="detail-content">
            <div>
              <div class="detail-block"><h4>Identifying Characteristics</h4><p>${esc(s.characteristics)}</p></div>
              <div class="detail-block"><h4>Habitat &amp; Distribution</h4><p>${esc(s.habitat)}</p></div>
              <div class="detail-block"><h4>Importance (Ecological / Economic / Medical)</h4><p>${esc(s.importance)}</p></div>
              <div class="detail-block"><h4>Educational Information for B.Sc. Students</h4><p>${esc(s.education)}</p></div>
              ${s.peculiarities ? `<div class="detail-block"><h4>Peculiarities &amp; Field Notes</h4><p>${esc(s.peculiarities)}</p></div>` : ''}
              ${s.fieldImage ? `<div class="detail-block"><h4>Field Observation Photograph</h4><figure style="margin:0"><img src="${esc(s.fieldImage)}" alt="${esc(s.fieldImageAlt || (s.common + ' field photograph'))}" style="width:100%;max-width:420px;max-height:560px;object-fit:contain;background:#f4efe4;border-radius:10px;border:1px solid #d8cfc0;display:block;margin:0 auto"><figcaption class="image-credit" style="margin-top:8px">${esc(s.fieldImageCaption || 'Field photograph (aligned).')}</figcaption></figure></div>` : ''}
              <div class="detail-block"><h4>Gallery Display</h4><p>${esc(s.display)}</p></div>
              <div class="detail-nav">
                <a class="btn btn-ghost btn-sm" href="#/specimen/${esc(prev.id)}">← ${esc(prev.common)}</a>
                <a class="btn btn-ghost btn-sm" href="#/specimen/${esc(next.id)}">${esc(next.common)} →</a>
              </div>
            </div>
            <aside>
              <div class="detail-block">
                <h4>Scientific Classification</h4>
                <div class="taxonomy-list">${detailTaxonomy(s)}</div>
              </div>
              <div class="qr-box">
                <h4>Scan for this specimen page</h4>
                <div id="qr-target"></div>
                <small>QR-ready label · opens this exact scientific record</small>
                <div style="display:flex;gap:8px;justify-content:center;flex-wrap:wrap">
                  <button type="button" class="btn btn-ink btn-sm" data-action="copy-link">Copy link</button>
                  <button type="button" class="btn btn-ghost btn-sm" data-action="print-page">Print label</button>
                </div>
              </div>
              <p class="image-credit">Photo: Wikipedia / Wikimedia Commons (see assets/images/CREDITS.txt)</p>
            </aside>
          </div>

          ${related.length ? `<div style="margin-top:44px;border-top:1px solid var(--line);padding-top:34px">
            <div class="section-head"><div class="eyebrow">Continue Exploring</div><h2>More from ${esc(section ? section.label : (s.group || 'this collection'))}</h2></div>
            <div class="grid grid-3">${related.map(UI.specimenCard).join('')}</div>
          </div>` : ''}
        </div>
      </section>`;
  }

  function notFound() {
    return `<section class="section"><div class="container empty-state"><h2>Exhibit not found</h2><p>The page or specimen you requested does not exist in this catalogue.</p><a class="btn btn-ink" href="#/">Return to Museum Entrance</a></div></section>`;
  }

  /* ------------------ Header, search, animation ------------------ */
  function updateHeader() {
    var y = window.scrollY || document.documentElement.scrollTop;
    header.classList.toggle('scrolled', y > 40);
    if (location.hash === '#/' || !location.hash) header.classList.add('at-top');
    else header.classList.remove('at-top');
  }

  function setActiveNav(path) {
    var key = 'home';
    if (path === '/foundations') key = 'foundations';
    else if (path.indexOf('/invertebrates') === 0 || path.indexOf('/gallery/') === 0) {
      var g = M.getSection(path.split('/gallery/')[1]);
      key = g ? g.parent : 'invertebrates';
    } else if (path.indexOf('/vertebrates') === 0) key = 'vertebrates';
    else if (path.indexOf('/special') === 0 || path.indexOf('/specimen/') === 0) {
      key = path.indexOf('/specimen/') === 0 ? 'collection' : 'special';
    } else if (path.indexOf('/collection') === 0) key = 'collection';
    else if (path.indexOf('/quiz') === 0) key = 'quiz';
    else if (path.indexOf('/tour') === 0) key = 'tour';
    document.querySelectorAll('[data-nav]').forEach(function (a) {
      a.classList.toggle('active', a.getAttribute('data-nav') === key);
    });
  }

  function revealInit() {
    var els = main.querySelectorAll('.reveal');
    if (observer) observer.disconnect();
    if (!('IntersectionObserver' in window)) {
      els.forEach(function (el) { el.classList.add('visible'); });
      return;
    }
    observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) { e.target.classList.add('visible'); observer.unobserve(e.target); }
      });
    }, { threshold: 0.08, rootMargin: '0px 0px 40px 0px' });
    els.forEach(function (el) { observer.observe(el); });
  }

  function initQR() {
    var target = document.getElementById('qr-target');
    if (!target || typeof QRCode === 'undefined') return;
    target.innerHTML = '';
    try {
      new QRCode(target, {
        text: location.href,
        width: 138, height: 138,
        colorDark: '#0d1d26', colorLight: '#ffffff',
        correctLevel: QRCode.CorrectLevel.M
      });
    } catch (e) { target.textContent = 'QR code unavailable'; }
  }

  function renderSearchResults(q) {
    q = q.trim().toLowerCase();
    if (!q) { searchResults.innerHTML = ''; return; }
    var matches = M.specimens.filter(function (s) {
      return (s.common + ' ' + s.scientific + ' ' + s.classification).toLowerCase().indexOf(q) >= 0;
    }).slice(0, 8);
    if (!matches.length) { searchResults.innerHTML = '<div class="search-result"><small>No matching specimens. Press Enter to search the full catalogue.</small></div>'; return; }
    searchResults.innerHTML = matches.map(function (s) {
      return `<a class="search-result" href="#/specimen/${esc(s.id)}">
        <img src="${esc(s.image)}" alt="" loading="lazy">
        <span><strong>${esc(s.common)} — <em>${esc(s.scientific)}</em></strong><small>${esc(String(s.classification).split(';')[0])} · ${esc(s.status)}</small></span>
      </a>`;
    }).join('');
  }

  function updateCollectionFromControls() {
    var q = document.getElementById('collection-search');
    var gal = document.getElementById('filter-gallery');
    var sec = document.getElementById('filter-section');
    var st = document.getElementById('filter-status');
    collectionState.q = q ? q.value : '';
    collectionState.gallery = gal ? gal.value : 'all';
    collectionState.section = sec ? sec.value : 'all';
    collectionState.status = st ? st.value : 'all';
    collectionState.limit = 24;
    UI.render();
    var newQ = document.getElementById('collection-search');
    if (newQ) { newQ.focus(); newQ.setSelectionRange(newQ.value.length, newQ.value.length); }
  }

  UI.render = function () {
    var route = parseRoute();
    var path = route.path;
    var html;

    if (path === '/' || path === '') html = home();
    else if (path === '/invertebrates') html = galleryOverview('invertebrates');
    else if (path === '/vertebrates') html = galleryOverview('vertebrates');
    else if (path.indexOf('/gallery/') === 0) html = gallerySection(path.slice(9));
    else if (path === '/special') html = specialOverview();
    else if (path.indexOf('/special/') === 0) {
      var key = path.slice(9);
      html = M.views[key] ? M.views[key]() : notFound();
    }
    else if (path === '/foundations') html = M.views.foundations();
    else if (path === '/collection') html = collection(route.params);
    else if (path.indexOf('/specimen/') === 0) html = specimenDetail(decodeURIComponent(path.slice(10)));
    else if (path === '/quiz') html = M.views.quiz();
    else if (path === '/tour') html = M.views.tour();
    else html = notFound();

    main.innerHTML = html;
    setActiveNav(path);
    if (path !== lastRoute) {
      window.scrollTo({ top: 0, behavior: 'instant' });
      lastRoute = path;
    }
    revealInit();
    if (path.indexOf('/specimen/') === 0) initQR();
    if (path === '/tour' && M.updateMoth) { /* tour has no moth panel */ }
  };

  /* ------------------ Global event listeners ------------------ */
  document.addEventListener('click', function (e) {
    // Delegated interactive actions from interactives.js and collection buttons
    var btn = e.target.closest('[data-action]');
    if (btn) {
      if (btn.tagName === 'A') e.preventDefault();
      var action = btn.getAttribute('data-action');
      var value = btn.getAttribute('data-value');
      if (action === 'load-more') { collectionState.limit += 24; UI.render(); return; }
      if (action === 'copy-link') {
        var url = location.href;
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(url).then(function () { UI.toast('Specimen link copied to clipboard'); });
        } else { UI.toast('Copy the URL from your browser address bar'); }
        return;
      }
      if (action === 'print-page') { window.print(); return; }
      if (M.handleInteractiveAction && M.handleInteractiveAction(action, value)) return;
    }

    // Close mobile menu on link click
    if (e.target.closest('#main-nav a')) {
      nav.classList.remove('open');
      menuToggle.setAttribute('aria-expanded', 'false');
    }
    // Close search panel when clicking a result or outside
    if (e.target.closest('#search-results a')) {
      searchPanel.hidden = true;
      searchToggle.setAttribute('aria-expanded', 'false');
    } else if (!searchPanel.hidden && !e.target.closest('#search-panel') && !e.target.closest('#search-toggle')) {
      searchPanel.hidden = true;
      searchToggle.setAttribute('aria-expanded', 'false');
    }
  });

  document.addEventListener('input', function (e) {
    if (e.target.id === 'global-search') renderSearchResults(e.target.value);
    if (e.target.id === 'collection-search') {
      collectionState.q = e.target.value;
      collectionState.limit = 24;
      // Live filter without losing focus
      var results = filteredSpecimens();
      var grid = document.getElementById('collection-grid');
      if (grid) {
        grid.innerHTML = results.length
          ? results.slice(0, collectionState.limit).map(UI.specimenCard).join('')
          : '<div class="empty-state" style="grid-column:1/-1"><h3>No specimens match your search</h3><p>Try a different common or scientific name.</p></div>';
        var cnt = document.getElementById('collection-count');
        if (cnt) cnt.textContent = results.length + ' of ' + M.specimens.length + ' specimens';
        revealInit();
      }
    }
  });

  document.addEventListener('change', function (e) {
    if (['filter-gallery', 'filter-section', 'filter-status'].indexOf(e.target.id) >= 0) updateCollectionFromControls();
  });

  searchInput.addEventListener('keydown', function (e) {
    if (e.key === 'Enter') {
      var q = searchInput.value.trim();
      if (q) {
        searchPanel.hidden = true;
        searchToggle.setAttribute('aria-expanded', 'false');
        location.hash = '#/collection?q=' + encodeURIComponent(q);
      }
    } else if (e.key === 'Escape') {
      searchPanel.hidden = true;
      searchToggle.setAttribute('aria-expanded', 'false');
    }
  });

  searchToggle.addEventListener('click', function () {
    searchPanel.hidden = !searchPanel.hidden;
    searchToggle.setAttribute('aria-expanded', String(!searchPanel.hidden));
    if (!searchPanel.hidden) searchInput.focus();
  });

  menuToggle.addEventListener('click', function () {
    nav.classList.toggle('open');
    menuToggle.setAttribute('aria-expanded', String(nav.classList.contains('open')));
  });

  window.addEventListener('scroll', updateHeader, { passive: true });
  window.addEventListener('hashchange', function () {
    var route = parseRoute();
    if (route.path === '/quiz' && route.params.topic && route.params.topic !== (UI._lastQuizTopic || '')) {
      UI._lastQuizTopic = route.params.topic;
      M.startQuiz(route.params.topic);
    } else {
      UI.render();
    }
  });

  document.addEventListener('keydown', function (e) {
    if (parseRoute().path === '/tour' && !e.target.matches('input,select,textarea')) {
      if (e.key === 'ArrowRight') M.handleInteractiveAction('tour-next');
      if (e.key === 'ArrowLeft') M.handleInteractiveAction('tour-prev');
    }
    if (e.key === 'Escape' && !document.getElementById('specimen-modal').hidden) {
      document.getElementById('specimen-modal').hidden = true;
    }
  });

  // Graceful fallback for any image that cannot be loaded
  document.addEventListener('error', function (e) {
    if (e.target && e.target.tagName === 'IMG' && !e.target.dataset.fallback) {
      e.target.dataset.fallback = '1';
      e.target.src = 'data:image/svg+xml;utf8,' + encodeURIComponent(
        '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 400"><rect width="600" height="400" fill="#1d3b48"/><circle cx="300" cy="190" r="72" fill="none" stroke="#b68b4c" stroke-width="3"/><path d="M300 118c40 0 72 32 72 72 0 44-36 76-80 76-38 0-68-28-68-64 0-34 26-60 60-60 28 0 50 22 50 48 0 24-18 42-42 42-20 0-36-16-36-34" fill="none" stroke="#dfc290" stroke-width="3"/><text x="300" y="335" text-anchor="middle" font-family="Georgia,serif" font-size="22" fill="#dfc290">Museum of Zoological Sciences</text></svg>'
      );
    }
  }, true);

  updateHeader();
  UI.render();
})();
