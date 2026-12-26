/* Interactive special galleries, quiz engine and virtual museum tour */
(function () {
  var M = window.Museum;
  var UI = window.MuseumUI || (window.MuseumUI = {});

  function esc(s) { return UI.esc ? UI.esc(s) : String(s || '').replace(/[&<>"']/g, function (c) { return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]; }); }
  function cards(list) { return (list || []).map(function (s) { return UI.specimenCard(s); }).join(''); }
  function sectionSpecimens(section) { return M.specimens.filter(function (s) { return s.section === section; }); }

  var quizState = { topic: 'All topics', questions: [], index: 0, score: 0, answered: false };
  var tourIndex = 0;
  var cellFilter = 'All';
  var webState = { chain: 0, step: 0 };

  /* ---------------- Cell Biology ---------------- */
  function cellBiology() {
    var organelles = M.organelles.filter(function (o) {
      if (cellFilter === 'Animal') return o.present !== 'Plant';
      if (cellFilter === 'Plant') return o.present !== 'Animal';
      return true;
    });
    return `
      <section class="page-banner" style="background-image:url('assets/images/hero-cell.jpg')">
        <div class="container">
          <div class="breadcrumb"><a href="#/">Home</a> / <a href="#/special">Special Galleries</a> / Cell Biology</div>
          <div class="eyebrow">Special Gallery · Violet Theme</div>
          <h1>Cell Biology</h1>
          <p>The Building Blocks of Life — giant 3D animal and plant cell cutaways with removable, labelled organelle stations, digital microscopes and mitosis panels.</p>
        </div>
      </section>
      <section class="section">
        <div class="container">
          <div class="gateway" style="--section-accent:#6b4d96">
            <div class="gateway-top"><h2>Prokaryotic vs. Eukaryotic · Animal vs. Plant</h2><span class="subtitle">Structure → Function</span></div>
            <p>B.Sc. students compare the 1.5 m cutaway cell models and identify each organelle by structure and role. Use the filter below to compare organelles shared by both cells with those restricted to plant or animal cells.</p>
            <div class="gateway-facts">
              <div class="gateway-fact"><span>Animal cell</span><strong>Plasma membrane, centrioles, lysosomes</strong></div>
              <div class="gateway-fact"><span>Plant cell</span><strong>Cell wall, chloroplasts, central vacuole</strong></div>
              <div class="gateway-fact"><span>Shared</span><strong>Nucleus, mitochondria, ER, Golgi, ribosomes</strong></div>
              <div class="gateway-fact"><span>Endosymbiosis</span><strong>Mitochondria &amp; chloroplasts have own DNA</strong></div>
            </div>
          </div>

          <div class="section-head">
            <div class="eyebrow">Interactive Organelle Stations</div>
            <h2>Explore the labelled models</h2>
            <p>Select a view to isolate organelles present in animal cells, plant cells, or both.</p>
          </div>
          <div class="cell-toggle" role="group" aria-label="Filter organelles by cell type">
            ${['All', 'Animal', 'Plant'].map(function (f) { return `<button type="button" data-action="cell-filter" data-value="${f}" class="${cellFilter === f ? 'active' : ''}">${f === 'All' ? 'Both cells' : f + ' cell'}</button>`; }).join('')}
          </div>
          <div class="organelle-list">
            ${organelles.map(function (o) {
              return `<article class="organelle-item reveal">
                <h4>${esc(o.name)}</h4>
                <div class="present">Present in: ${esc(o.present)}</div>
                <p><strong>Structure:</strong> ${esc(o.structure)}</p>
                <p><strong>Function:</strong> ${esc(o.func)}</p>
                <p class="note">${esc(o.note)}</p>
              </article>`;
            }).join('')}
          </div>
        </div>
      </section>
      <section class="section alt">
        <div class="container">
          <div class="grid grid-3">
            <div class="evidence-card" style="--card-accent:#6b4d96"><div class="sub">Digital Microscope Station</div><h3>Onion peel &amp; cheek cells</h3><p>Live images of plant cell walls and rectangular onion epidermis alongside irregular human cheek cells with a prominent nucleus.</p></div>
            <div class="evidence-card" style="--card-accent:#6b4d96"><div class="sub">Cell Size &amp; Scale</div><h3>From organism to molecule</h3><p>Zoom through organism → organ → tissue → cell → organelle → macromolecule to appreciate the scale of biological organisation.</p></div>
            <div class="evidence-card" style="--card-accent:#6b4d96"><div class="sub">Mitosis Flip-Panel</div><h3>Prophase → Telophase</h3><p>Follow chromosome condensation, alignment at the metaphase plate, separation in anaphase and nuclear reformation in telophase.</p></div>
          </div>
          <div class="text-center" style="margin-top:30px"><a class="btn btn-ink" href="#/quiz?topic=Cell%20Biology">Take the Cell Biology Quiz →</a></div>
        </div>
      </section>`;
  }

  /* ---------------- Evolution & Origin of Life ---------------- */
  function evolution() {
    return `
      <section class="page-banner" style="background-image:url('assets/images/hero-evolution.jpg')">
        <div class="container">
          <div class="breadcrumb"><a href="#/">Home</a> / <a href="#/special">Special Galleries</a> / Evolution</div>
          <div class="eyebrow">Special Gallery · Terracotta Theme</div>
          <h1>Evolution &amp; Origin of Life</h1>
          <p>Life Through Deep Time — a 12-metre illuminated timeline from 4.6 bya to the present, fossils, transitional forms, dinosaur models and the evidence for evolution.</p>
        </div>
      </section>
      <section class="section">
        <div class="container">
          <div class="section-head"><div class="eyebrow">Evolutionary Timeline Wall</div><h2>4.6 billion years of life</h2><p>Trace the major transitions displayed along the illuminated wall of the Evolution Gallery.</p></div>
          <div class="timeline-wrap">
            ${M.timeline.map(function (t) {
              return `<div class="timeline-item reveal" style="--dot:${t.colour}">
                <div class="timeline-time">${esc(t.time)}</div>
                <h3>${esc(t.title)}</h3>
                <p>${esc(t.desc)}</p>
              </div>`;
            }).join('')}
          </div>
        </div>
      </section>
      <section class="section alt">
        <div class="container">
          <div class="section-head"><div class="eyebrow">Fossils &amp; Transitional Forms</div><h2>Read the rock record</h2><p>Original fossils and high-fidelity replicas from the palaeontology collection.</p></div>
          <div class="grid grid-3">${cards(sectionSpecimens('evolution'))}</div>
        </div>
      </section>
      <section class="section">
        <div class="container">
          <div class="section-head"><div class="eyebrow">Evidence for Evolution</div><h2>How scientists reconstruct ancestry</h2></div>
          <div class="grid grid-2">
            ${M.evolutionEvidence.map(function (e) {
              return `<article class="evidence-card reveal" style="--card-accent:${e.colour}">
                <div class="sub">${esc(e.subtitle)}</div>
                <h3>${esc(e.title)}</h3>
                <p>${esc(e.desc)}</p>
                <div class="link-arrow">Gallery exhibit: ${esc(e.exhibit)}</div>
              </article>`;
            }).join('')}
          </div>

          <div class="food-web-builder" style="margin-top:36px">
            <div class="eyebrow" style="color:var(--brass-light)">Interactive Kiosk · Natural Selection</div>
            <h3>Peppered moth (Biston betularia) simulation</h3>
            <p style="color:#c9d4d8">Change the tree bark to see which moth morph gains camouflage and survives predation better.</p>
            <div style="display:flex;gap:10px;flex-wrap:wrap;margin:18px 0">
              <button type="button" class="btn btn-gold btn-sm" data-action="moth-env" data-value="clean">Clean lichen bark</button>
              <button type="button" class="btn btn-outline btn-sm" data-action="moth-env" data-value="sooty">Soot-darkened bark</button>
            </div>
            <div id="moth-output" class="web-feedback" style="font-size:.95rem"></div>
          </div>
          <div class="text-center" style="margin-top:30px"><a class="btn btn-ink" href="#/quiz?topic=Evolution">Take the Evolution Quiz →</a></div>
        </div>
      </section>`;
  }

  /* ---------------- Animal Diversity ---------------- */
  function animalDiversity() {
    var groups = {};
    sectionSpecimens('animal-diversity').forEach(function (s) {
      (groups[s.group] = groups[s.group] || []).push(s);
    });
    var order = ['Taxidermy & Habitat Dioramas', 'Wet Collection', 'Shell Collection', 'Insect & Butterfly Collection'];
    return `
      <section class="page-banner" style="background-image:url('assets/images/hero-specimens.jpg')">
        <div class="container">
          <div class="breadcrumb"><a href="#/">Home</a> / <a href="#/special">Special Galleries</a> / Animal Diversity</div>
          <div class="eyebrow">Special Gallery · Forest Green Theme</div>
          <h1>Animal Diversity</h1>
          <p>The Living Collection — taxidermy habitat dioramas, sealed wet-preserved jars, classified shell drawers and entomology shadow boxes in classic wooden cabinetry.</p>
        </div>
      </section>
      <section class="section">
        <div class="container">
          <div class="gateway" style="--section-accent:#2e5a45">
            <div class="gateway-top"><h2>How to Read a Scientific Collection</h2><span class="subtitle">Ethics · Labelling · Preservation</span></div>
            <p>Every specimen carries an archival label with common name, italicised scientific name, classification, locality, date and collector. All specimens are ethically sourced — no protected wildlife is collected; replicas and rescued mounts are used where required.</p>
            <div class="gateway-facts">
              <div class="gateway-fact"><span>Wet collection</span><strong>70% ethanol · ground-glass jars</strong></div>
              <div class="gateway-fact"><span>Dry collection</span><strong>Silica gel · sealed shadow boxes</strong></div>
              <div class="gateway-fact"><span>Taxidermy</span><strong>Habitat dioramas &amp; replicas</strong></div>
              <div class="gateway-fact"><span>Compliance</span><strong>Wildlife Protection Act · CITES</strong></div>
            </div>
          </div>
          ${order.map(function (g) {
            return `<div class="section-head" style="margin-top:44px;margin-bottom:20px"><div class="eyebrow">Collection</div><h2>${esc(g)}</h2></div>
              <div class="grid grid-3">${cards(groups[g] || [])}</div>`;
          }).join('')}
        </div>
      </section>`;
  }

  /* ---------------- Comparative Anatomy ---------------- */
  function comparativeAnatomy() {
    var groups = {};
    sectionSpecimens('comparative-anatomy').forEach(function (s) {
      (groups[s.group] = groups[s.group] || []).push(s);
    });
    var order = ['Articulated Skeletons', 'Mammalian Skulls', 'Reptilian Skeletons'];
    var limbs = [
      { name: 'Human', role: 'Grasping & manipulation', bones: 'Humerus · Radius & Ulna · Carpals · Metacarpals · Phalanges' },
      { name: 'Whale', role: 'Swimming (flipper)', bones: 'Humerus · Radius & Ulna (flattened) · Polyphalangy' },
      { name: 'Bat', role: 'Flying (wing)', bones: 'Humerus · Radius (long) · Reduced ulna · Elongated digits II–V' },
      { name: 'Horse', role: 'Running (cursorial)', bones: 'Humerus · Radius · Fused carpals · Single digit (III)' }
    ];
    return `
      <section class="page-banner" style="background-image:url('assets/images/hero-skeleton.jpg')">
        <div class="container">
          <div class="breadcrumb"><a href="#/">Home</a> / <a href="#/special">Special Galleries</a> / Comparative Anatomy</div>
          <div class="eyebrow">Special Gallery · Ivory Theme</div>
          <h1>Comparative Anatomy</h1>
          <p>The Framework of Life — articulated human, fish, frog, bird and mammalian skeletons, skull collections and the colour-coded "From Fin to Hand" homologous limb series.</p>
        </div>
      </section>
      <section class="section">
        <div class="container">
          <div class="gateway" style="--section-accent:#8c7a5b">
            <div class="gateway-top"><h2>From Fin to Hand — Homologous Forelimbs</h2><span class="subtitle">Divergent evolution · common ancestry</span></div>
            <p>Colour-coded bones reveal the same underlying tetrapod pattern modified for grasping, swimming, flying and running. Compare this with analogous wings of birds, bats and butterflies.</p>
            <div class="grid grid-2" style="margin-top:16px">
              ${limbs.map(function (l) {
                return `<div class="gateway-fact"><span>${esc(l.name)} — ${esc(l.role)}</span><strong>${esc(l.bones)}</strong></div>`;
              }).join('')}
            </div>
          </div>
          ${order.map(function (g) {
            return `<div class="section-head" style="margin-top:44px;margin-bottom:20px"><div class="eyebrow">Osteology Collection</div><h2>${esc(g)}</h2></div>
              <div class="grid grid-3">${cards(groups[g] || [])}</div>`;
          }).join('')}

          <div class="evidence-card" style="margin-top:40px;--card-accent:#8c7a5b">
            <div class="sub">Interactive Station</div>
            <h3>Match the Skull to the Diet</h3>
            <p>Herbivores (goat, deer, rabbit) show a diastema and grinding cheek teeth; carnivores (dog, cat, tiger) show prominent canines and carnassials; omnivores (human, rat, crow) combine generalised incisors, canines and molars. Open each skull record above to inspect its dental formula.</p>
          </div>
        </div>
      </section>`;
  }

  /* ---------------- Ecology & Biodiversity ---------------- */
  function ecology() {
    var steps = M.foodChains[webState.chain].steps;
    var pool = ['Grass (Cynodon dactylon)', 'Grasshopper (Poekilocerus pictus)', 'Frog (Hoplobatrachus tigerinus)',
      'Cobra (Naja naja)', 'Eagle (Aquila nipalensis)', 'Leaf litter & dead organic matter',
      'Earthworm (Pheretima posthuma)', 'Common myna (Acridotheres tristis)', 'Hawk', 'Earthworm (Pheretima posthuma)', 'Frog (Hoplobatrachus tigerinus)'];
    pool = pool.filter(function (p, i) { return pool.indexOf(p) === i; });
    return `
      <section class="page-banner" style="background-image:url('assets/images/hero-ecology.jpg')">
        <div class="container">
          <div class="breadcrumb"><a href="#/">Home</a> / <a href="#/special">Special Galleries</a> / Ecology &amp; Biodiversity</div>
          <div class="eyebrow">Special Gallery · Sea Green Theme</div>
          <h1>Ecology &amp; Biodiversity</h1>
          <p>Web of Life — ecosystem dioramas, interactive food chains, energy pyramids, endangered species and wildlife conservation action.</p>
        </div>
      </section>
      <section class="section">
        <div class="container">
          <div class="section-head"><div class="eyebrow">Ecosystem Dioramas</div><h2>Four habitats, one biosphere</h2></div>
          <div class="grid grid-2">
            ${M.ecosystems.map(function (e) {
              return `<article class="ecosystem-card reveal" style="--card-accent:${e.colour}">
                <div class="icon">${e.icon}</div>
                <h3>${esc(e.name)}</h3>
                <div class="species">${esc(e.species)}</div>
                <p>${esc(e.features)}</p>
                <div class="link-arrow">Focus: ${esc(e.focus)}</div>
              </article>`;
            }).join('')}
          </div>
        </div>
      </section>
      <section class="section alt">
        <div class="container">
          <div class="section-head"><div class="eyebrow">Energy Flow</div><h2>Food chains &amp; the 10% law</h2></div>
          ${M.foodChains.map(function (c) {
            return `<div class="food-chain reveal" style="--card-accent:${c.colour}">
              <h3>${esc(c.type)}</h3>
              <div class="food-steps">${c.steps.map(function (st, i) {
                return `<span class="food-node">${esc(st)}</span>${i < c.steps.length - 1 ? '<span class="food-arrow">→</span>' : ''}`;
              }).join('')}</div>
              <p>${esc(c.note)}</p>
            </div>`;
          }).join('')}

          <div class="food-web-builder" style="margin-top:30px">
            <div class="eyebrow" style="color:var(--brass-light)">Interactive Food-Web Wall</div>
            <h3>Build the chain in the right order</h3>
            <p style="color:#c9d4d8">Choose the chain, then click organisms from producer to top predator.</p>
            <div style="display:flex;gap:10px;margin:14px 0">
              <button type="button" class="btn btn-sm ${webState.chain === 0 ? 'btn-gold' : 'btn-outline'}" data-action="web-chain" data-value="0">Grazing chain</button>
              <button type="button" class="btn btn-sm ${webState.chain === 1 ? 'btn-gold' : 'btn-outline'}" data-action="web-chain" data-value="1">Detritus chain</button>
              <button type="button" class="btn btn-sm btn-outline" data-action="web-reset">Reset</button>
            </div>
            <div class="web-chain" id="web-built">
              ${steps.slice(0, webState.step).map(function (s) { return `<span class="web-chip">${esc(s)}</span>`; }).join('')}
              ${webState.step > 0 && webState.step < steps.length ? '<span class="food-arrow">→</span>' : ''}
            </div>
            <div class="web-pool">
              ${pool.map(function (p) {
                var used = steps.slice(0, webState.step).indexOf(p) >= 0;
                return `<button type="button" class="web-chip ${used ? 'used' : ''}" data-action="web-pick" data-value="${esc(p)}">${esc(p)}</button>`;
              }).join('')}
            </div>
            <div class="web-feedback" id="web-feedback">${webState.step >= steps.length ? '✓ Correct! You completed the chain.' : 'Start with the producer or detritus source.'}</div>
          </div>
        </div>
      </section>
      <section class="section">
        <div class="container">
          <div class="section-head"><div class="eyebrow">IUCN Red List · Endangered Species</div><h2>Wildlife conservation</h2><p>Flagship threatened species of India and the Himalaya, with their key threats and ecological importance.</p></div>
          <div class="grid grid-3">${cards(sectionSpecimens('ecology'))}</div>
          <div class="section-head" style="margin-top:52px"><div class="eyebrow">Biodiversity Hotspots</div><h2>Where conservation matters most</h2></div>
          <div class="grid grid-4">
            ${M.hotspots.map(function (h) {
              return `<div class="evidence-card reveal" style="--card-accent:#287a68"><h3 style="font-size:1.25rem">${esc(h.name)}</h3><p>${esc(h.note)}</p></div>`;
            }).join('')}
          </div>
          <div class="evidence-card" style="margin-top:30px;--card-accent:#287a68">
            <div class="sub">Student Pledge Wall</div>
            <h3>What you can do</h3>
            <p>Reduce single-use plastics · Support habitat corridors and responsible wildlife tourism · Participate in bird counts and citizen-science surveys (e.g., iNaturalist) · Never purchase wildlife products · Report snakebite or stranded wildlife to local rescue teams.</p>
          </div>
          <div class="text-center" style="margin-top:30px"><a class="btn btn-ink" href="#/quiz?topic=Ecology">Take the Ecology Quiz →</a></div>
        </div>
      </section>`;
  }

  /* ---------------- Economic Zoology ---------------- */
  function economicZoology() {
    var groups = {};
    sectionSpecimens('economic-zoology').forEach(function (s) { (groups[s.group] = groups[s.group] || []).push(s); });
    return `
      <section class="page-banner" style="background-image:url('assets/images/hero-specimens.jpg')">
        <div class="container">
          <div class="breadcrumb"><a href="#/">Home</a> / <a href="#/special">Special Galleries</a> / Economic Zoology</div>
          <div class="eyebrow">Special Gallery · Brass Theme</div>
          <h1>Economic Zoology</h1>
          <p>Zoology in Human Welfare — sericulture, apiculture, aquaculture, pearl culture, natural products, biomedical models and biological control.</p>
        </div>
      </section>
      <section class="section">
        <div class="container">
          <div class="gateway" style="--section-accent:#8a6d2f">
            <div class="gateway-top"><h2>From Specimen to Society</h2><span class="subtitle">Sustainable use · Ethics · livelihoods</span></div>
            <p>This gallery links the classification and biology of animals to food, fibre, medicine, agriculture and conservation. Every display explicitly notes sustainable sourcing, animal welfare and legal compliance under the Wildlife Protection Act and CITES.</p>
            <div class="gateway-facts">
              <div class="gateway-fact"><span>Food &amp; aquaculture</span><strong>Carp, prawn, molluscs</strong></div>
              <div class="gateway-fact"><span>Fibre &amp; products</span><strong>Silk, honey, beeswax, lac, pearl</strong></div>
              <div class="gateway-fact"><span>Health</span><strong>Antivenom, hirudin, conotoxins</strong></div>
              <div class="gateway-fact"><span>Agriculture</span><strong>Pollination &amp; biological control</strong></div>
            </div>
          </div>
          ${Object.keys(groups).map(function (g) {
            return `<div class="section-head" style="margin-top:44px;margin-bottom:20px"><div class="eyebrow">Economic Sector</div><h2>${esc(g)}</h2></div>
              <div class="grid grid-3">${cards(groups[g])}</div>`;
          }).join('')}
        </div>
      </section>`;
  }

  /* ---------------- Orientation & Foundations Hall ---------------- */
  function foundations() {
    var panels = [
      { title: 'The Tree of Life Wall', sub: 'Illuminated cladogram', text: 'From LUCA and the three domains to the major animal phyla, showing evolutionary relationships and the taxonomic framework used throughout the museum.' },
      { title: 'Five-Kingdom / Three-Domain Panel', sub: 'Whittaker & Woese', text: 'Monera, Protista, Fungi, Plantae and Animalia compared with Bacteria, Archaea and Eukarya — with emphasis on Kingdom Animalia for B.Sc. I.' },
      { title: 'Levels of Organisation', sub: 'Protoplasmic → Cellular → Tissue → Organ → Organ-system', text: 'A visual ladder from the single-celled Protozoa (protoplasmic/cellular grade) through sponges (cellular), cnidarians (tissue), flatworms (organ) to coelomates (organ-system).' },
      { title: 'Symmetry & Body-Plan Models', sub: '3D cross-sections', text: 'Asymmetry, radial and pentaradial symmetry; acoelomate, pseudocoelomate and true coelom; protostome versus deuterostome development.' },
      { title: 'Tools of a Zoologist Vitrine', sub: 'Lab & field practice', text: 'Compound and stereo microscopes, dissection kit, field notebook, binoculars, calipers and identification keys connect gallery study with practical laboratory work.' }
    ];
    return `
      <section class="page-banner" style="background-image:url('assets/images/hero-museum.jpg')">
        <div class="container">
          <div class="breadcrumb"><a href="#/">Home</a> / Orientation &amp; Foundations Hall</div>
          <div class="eyebrow">Gallery 01 · Zone 01</div>
          <h1>Orientation &amp; Foundations Hall</h1>
          <p>Begin beneath the suspended scaled blue-whale heart model. This hall sets the context for zoology as a science and introduces the classification, body plans and tools used across the museum.</p>
        </div>
      </section>
      <section class="section">
        <div class="container">
          <div class="section-head"><div class="eyebrow">Classification Framework</div><h2>From domain to class</h2><p>The taxonomic hierarchy displayed on the entrance wall, with notes on the major grades of animal organisation.</p></div>
          <div class="timeline-wrap">
            ${M.classificationTree.map(function (c) {
              return `<div class="timeline-item reveal" style="--dot:#b68b4c">
                <div class="timeline-time">${esc(c.rank)}</div>
                <h3>${esc(c.value)}</h3>
                <p>${esc(c.note)}</p>
              </div>`;
            }).join('')}
          </div>
        </div>
      </section>
      <section class="section alt">
        <div class="container">
          <div class="section-head"><div class="eyebrow">Five Foundation Displays</div><h2>How to read the animal kingdom</h2></div>
          <div class="grid grid-2">
            ${panels.map(function (p) {
              return `<article class="evidence-card reveal" style="--card-accent:#b68b4c">
                <div class="sub">${esc(p.sub)}</div>
                <h3>${esc(p.title)}</h3>
                <p>${esc(p.text)}</p>
              </article>`;
            }).join('')}
          </div>
          <div class="text-center" style="margin-top:36px">
            <a class="btn btn-gold" href="#/invertebrates">Begin the Taxonomic Journey →</a>
            <a class="btn btn-ghost" href="#/tour" style="margin-left:10px">Continue Virtual Tour</a>
          </div>
        </div>
      </section>`;
  }

  /* ---------------- Quiz ---------------- */
  var topics = ['All topics', 'Protozoa', 'Porifera', 'Cnidaria', 'Ctenophora', 'Platyhelminthes', 'Nematoda',
    'Annelida', 'Arthropoda', 'Mollusca', 'Echinodermata', 'Hemichordata', 'Protochordata', 'Pisces', 'Amphibia',
    'Reptilia', 'Aves', 'Mammalia', 'Cell Biology', 'Evolution', 'Ecology', 'Economic Zoology'];

  function startQuiz(topic) {
    var pool = topic && topic !== 'All topics' ? M.quizzes.filter(function (q) { return q.topic === topic; }) : M.quizzes.slice();
    if (topic === 'All topics') {
      // stratified selection for a balanced 15-question round
      var chosen = [], used = {};
      pool.sort(function () { return Math.random() - 0.5; });
      pool.forEach(function (q) {
        if (chosen.length < 15 && !used[q.topic]) { chosen.push(q); used[q.topic] = 1; }
      });
      pool.forEach(function (q) { if (chosen.length < 15 && chosen.indexOf(q) < 0) chosen.push(q); });
      pool = chosen.slice(0, 15);
    } else {
      pool = pool.slice().sort(function () { return Math.random() - 0.5; });
    }
    quizState = { topic: topic || 'All topics', questions: pool, index: 0, score: 0, answered: false };
    UI.render();
  }

  function quiz() {
    var st = quizState;
    var body = '';
    if (!st.questions.length) {
      body = `<div class="quiz-card text-center"><h3>Choose a topic above to begin</h3><p>Test your B.Sc. Zoology knowledge with instant explanations for every answer.</p></div>`;
    } else if (st.index >= st.questions.length) {
      var pct = Math.round(st.score / st.questions.length * 100);
      var verdict = pct >= 80 ? 'Distinction — excellent command of zoology!' : pct >= 60 ? 'Good work — review the exhibits to strengthen your knowledge.' : 'Keep exploring the galleries and try again!';
      body = `<div class="quiz-card quiz-result">
        <div class="eyebrow" style="justify-content:center">Quiz Complete</div>
        <div class="score">${st.score} / ${st.questions.length}</div>
        <h2>${pct}% · ${verdict}</h2>
        <p style="color:var(--muted)">Topic: ${esc(st.topic)}</p>
        <div style="display:flex;gap:12px;justify-content:center;flex-wrap:wrap;margin-top:22px">
          <button type="button" class="btn btn-gold" data-action="quiz-retry">Try again</button>
          <a class="btn btn-ghost" href="#/collection">Explore specimens</a>
        </div>
      </div>`;
    } else {
      var q = st.questions[st.index];
      body = `<div class="quiz-card">
        <div class="quiz-progress"><div style="width:${(st.index / st.questions.length * 100).toFixed(1)}%"></div></div>
        <div class="quiz-meta"><span>${esc(st.topic)}</span><span>Question ${st.index + 1} of ${st.questions.length} · Score ${st.score}</span></div>
        <div class="quiz-question">${esc(q.q)}</div>
        <div class="quiz-options">
          ${q.opts.map(function (opt, i) {
            var cls = '';
            if (st.answered) {
              if (i === q.ans) cls = 'correct';
              else if (i === st.selected) cls = 'wrong';
            }
            return `<button type="button" class="quiz-option ${cls}" data-action="quiz-answer" data-value="${i}" ${st.answered ? 'disabled' : ''}>${String.fromCharCode(65 + i)}. ${esc(opt)}</button>`;
          }).join('')}
        </div>
        ${st.answered ? `<div class="quiz-explain"><strong>${st.selected === q.ans ? 'Correct.' : 'Not quite.'}</strong> ${esc(q.exp)}</div>
          <div class="quiz-actions"><button type="button" class="btn btn-ink" data-action="quiz-next">${st.index + 1 === st.questions.length ? 'See results →' : 'Next question →'}</button></div>` : ''}
      </div>`;
    }
    return `
      <section class="page-banner" style="background-image:url('assets/images/hero-museum.jpg')">
        <div class="container">
          <div class="breadcrumb"><a href="#/">Home</a> / Student Quiz</div>
          <div class="eyebrow">Interactive Learning</div>
          <h1>Student Quizzes</h1>
          <p>Self-assessment questions mapped to the B.Sc. Zoology syllabus, with instant feedback and scientific explanations.</p>
        </div>
      </section>
      <section class="section">
        <div class="container quiz-shell">
          <div class="quiz-topics">
            ${topics.map(function (t) {
              return `<button type="button" class="tab-btn ${st.topic === t ? 'active' : ''}" data-action="quiz-topic" data-value="${esc(t)}">${esc(t)}</button>`;
            }).join('')}
          </div>
          <div id="quiz-body">${body}</div>
        </div>
      </section>`;
  }

  /* ---------------- Virtual Tour ---------------- */
  function tour() {
    var stop = M.tourStops[tourIndex];
    return `
      <section class="page-banner" style="background-image:url('${stop.image}')">
        <div class="container">
          <div class="breadcrumb"><a href="#/">Home</a> / Virtual Museum Exploration</div>
          <div class="eyebrow">Walk Through the Museum</div>
          <h1>Virtual Museum Tour</h1>
          <p>Ten rooms following the museum's looped taxonomic journey — from the Orientation Hall to the Learning Lab. Use the arrows or your keyboard's ← / → keys.</p>
        </div>
      </section>
      <section class="section">
        <div class="container">
          <div class="tour-frame">
            <div class="tour-image" style="background-image:url('${stop.image}')">
              <span class="tour-zone-tag">Gallery ${stop.zone} / 10</span>
            </div>
            <div class="tour-caption">
              <h2>${esc(stop.name)}</h2>
              <div class="feature">${esc(stop.feature)}</div>
              <p>${esc(stop.blurb)}</p>
              <div class="tour-controls">
                <div class="tour-dots" role="tablist" aria-label="Tour stops">
                  ${M.tourStops.map(function (s, i) {
                    return `<button type="button" class="tour-dot ${i === tourIndex ? 'active' : ''}" data-action="tour-goto" data-value="${i}" aria-label="Go to ${esc(s.name)}"></button>`;
                  }).join('')}
                </div>
                <div class="tour-nav-btns">
                  <button type="button" class="btn btn-outline btn-sm" data-action="tour-prev" ${tourIndex === 0 ? 'disabled style="opacity:.4"' : ''}>← Previous</button>
                  <a class="btn btn-gold btn-sm" href="#${M.getSection(stop.section) ? '/gallery/' + stop.section : (M.specialGalleries.some(function (g) { return g.id === stop.section; }) ? '/special/' + stop.section : '/foundations')}">Enter this gallery →</a>
                  <button type="button" class="btn btn-outline btn-sm" data-action="tour-next" ${tourIndex === M.tourStops.length - 1 ? 'disabled style="opacity:.4"' : ''}>Next →</button>
                </div>
              </div>
            </div>
          </div>
          <div class="grid grid-3" style="margin-top:34px">
            ${M.tourStops.map(function (s, i) {
              return `<a href="#" data-action="tour-goto" data-value="${i}" class="special-card reveal" style="--card-accent:${s.theme};padding:18px 20px">
                <div class="sub" style="margin-bottom:4px">Zone ${s.zone}</div>
                <h3 style="font-size:1.22rem;margin:0">${esc(s.name)}</h3>
              </a>`;
            }).join('')}
          </div>
        </div>
      </section>`;
  }

  function updateMoth(env) {
    var out = document.getElementById('moth-output');
    if (!out) return;
    if (env === 'clean') {
      out.innerHTML = '<strong>Clean, lichen-covered bark:</strong> the pale <em>typica</em> morph blends in (≈80% survival), while the dark <em>carbonaria</em> morph is easily seen by birds (≈20% survival). Natural selection favours pale moths.';
    } else {
      out.innerHTML = '<strong>Soot-darkened industrial bark:</strong> the dark <em>carbonaria</em> morph is camouflaged (≈80% survival) and the pale morph is conspicuous (≈20% survival). Industrial melanism increases dark-moth frequency.';
    }
  }

  function handleAction(action, value) {
    if (action === 'cell-filter') { cellFilter = value; UI.render(); return true; }
    else if (action === 'moth-env') { updateMoth(value); return true; }
    else if (action === 'quiz-topic') { startQuiz(value); return true; }
    else if (action === 'quiz-answer') {
      var st = quizState, q = st.questions[st.index], idx = parseInt(value, 10);
      if (st.answered || !q) return true;
      st.answered = true; st.selected = idx;
      if (idx === q.ans) st.score++;
      UI.render(); return true;
    }
    else if (action === 'quiz-next') {
      quizState.index++; quizState.answered = false; UI.render(); return true;
    }
    else if (action === 'quiz-retry') { startQuiz(quizState.topic); return true; }
    else if (action === 'tour-prev') { tourIndex = Math.max(0, tourIndex - 1); UI.render(); return true; }
    else if (action === 'tour-next') { tourIndex = Math.min(M.tourStops.length - 1, tourIndex + 1); UI.render(); return true; }
    else if (action === 'tour-goto') { tourIndex = parseInt(value, 10); UI.render(); window.scrollTo({ top: 0, behavior: 'smooth' }); return true; }
    else if (action === 'web-chain') { webState = { chain: parseInt(value, 10), step: 0 }; UI.render(); return true; }
    else if (action === 'web-reset') { webState.step = 0; UI.render(); return true; }
    else if (action === 'web-pick') {
      var expected = M.foodChains[webState.chain].steps[webState.step];
      var fb = document.getElementById('web-feedback');
      if (value === expected) {
        webState.step++;
        UI.render();
        var fb2 = document.getElementById('web-feedback');
        if (fb2) fb2.textContent = webState.step >= M.foodChains[webState.chain].steps.length ? '✓ Correct! You completed the chain.' : '✓ Correct — now choose the next trophic level.';
      } else if (fb) {
        fb.textContent = 'Not quite — think about what eats or decomposes the previous organism.';
      }
      return true;
    }
    return false;
  }

  M.views = {
    foundations: foundations,
    'cell-biology': cellBiology,
    'evolution': evolution,
    'animal-diversity': animalDiversity,
    'comparative-anatomy': comparativeAnatomy,
    'ecology': ecology,
    'economic-zoology': economicZoology,
    quiz: quiz,
    tour: tour
  };
  M.handleInteractiveAction = handleAction;
  M.startQuiz = startQuiz;
  M.updateMoth = updateMoth;
})();
