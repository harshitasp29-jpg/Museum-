/* Core helpers and gallery definitions for the Museum of Zoological Sciences */
window.Museum = window.Museum || {};
window.Museum.specimens = [];
window.Museum.galleries = {};

window.Museum.slugify = function (text) {
  return String(text).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
};

window.Museum.registerSpecimens = function (items, defaults) {
  defaults = defaults || {};
  items.forEach(function (item) {
    var record = Object.assign({
      gallery: defaults.gallery || 'invertebrates',
      section: defaults.section || '',
      status: 'Not Evaluated',
      display: 'Museum display',
      characteristics: '',
      habitat: '',
      importance: '',
      education: ''
    }, item);
    record.id = record.id || window.Museum.slugify(record.scientific);
    record.image = record.image || ('assets/images/' + record.id + '.jpg');
    window.Museum.specimens.push(record);
  });
};

/* Gallery metadata follows the colour coding and spatial plan in Zoology_Museum_Design.md */
window.Museum.galleryList = [
  { id: 'protozoa', label: 'Protozoa', parent: 'invertebrates', colour: '#1f8a8c', accent: 'teal',
    subtitle: 'The Invisible Majority — Life in a Single Cell',
    gateway: 'Unicellular eukaryotic organisms; no tissues or organs. Locomotion by pseudopodia, cilia or flagella.',
    bodyPlan: 'Single cell', symmetry: 'Asymmetrical to bilateral', coelom: 'Absent', germLayers: 'Not applicable' },
  { id: 'porifera', label: 'Porifera', parent: 'invertebrates', colour: '#c07c35', accent: 'amber',
    subtitle: 'Sponges — Pores, Canals and Spicules',
    gateway: 'Cellular grade of organisation; asymmetrical or radial; scattered flagellated choanocytes and a skeleton of spongin or spicules.',
    bodyPlan: 'Cellular', symmetry: 'Asymmetrical / radial', coelom: 'Absent', germLayers: 'No true germ layers' },
  { id: 'cnidaria', label: 'Cnidaria', parent: 'invertebrates', colour: '#c4644a', accent: 'coral',
    subtitle: 'Coelenterates — Stinging Cells and Two Body Forms',
    gateway: 'Diploblastic, radially symmetrical animals with cnidocytes (nematocysts), a gastrovascular cavity and polyp/medusa stages.',
    bodyPlan: 'Tissue', symmetry: 'Radial', coelom: 'Absent (gastrovascular cavity)', germLayers: 'Diploblastic' },
  { id: 'ctenophora', label: 'Ctenophora', parent: 'invertebrates', colour: '#4a9fb5', accent: 'aqua',
    subtitle: 'Comb Jellies — Ciliary Combs and Biradial Symmetry',
    gateway: 'Diploblastic marine animals with eight rows of fused cilia (comb rows / ctenes), adhesive colloblast cells and biradial symmetry.',
    bodyPlan: 'Tissue', symmetry: 'Biradial', coelom: 'Absent', germLayers: 'Diploblastic' },
  { id: 'platyhelminthes', label: 'Platyhelminthes', parent: 'invertebrates', colour: '#b8763a', accent: 'amber',
    subtitle: 'Flatworms — Flattened, Triploblastic, Acoelomate',
    gateway: 'Dorso-ventrally flattened, triploblastic acoelomates with a gastrovascular cavity; many are parasitic flukes and tapeworms.',
    bodyPlan: 'Organ', symmetry: 'Bilateral', coelom: 'Acoelomate', germLayers: 'Triploblastic' },
  { id: 'nematoda', label: 'Nematoda', parent: 'invertebrates', colour: '#b28b47', accent: 'amber',
    subtitle: 'Aschelminthes — Roundworms and Pseudocoelom',
    gateway: 'Cylindrical, unsegmented, triploblastic pseudocoelomates with a complete alimentary canal and separate sexes.',
    bodyPlan: 'Organ-system', symmetry: 'Bilateral', coelom: 'Pseudocoelomate', germLayers: 'Triploblastic' },
  { id: 'annelida', label: 'Annelida', parent: 'invertebrates', colour: '#a96b3b', accent: 'amber',
    subtitle: 'Segmented Worms — Metamerism and Chaetae',
    gateway: 'Triploblastic, coelomate, bilaterally symmetrical worms with metameric segmentation, setae/chaetae and a closed circulatory system.',
    bodyPlan: 'Organ-system', symmetry: 'Bilateral', coelom: 'True coelom', germLayers: 'Triploblastic' },
  { id: 'arthropoda', label: 'Arthropoda', parent: 'invertebrates', colour: '#c48a2e', accent: 'amber',
    subtitle: 'Jointed-Legged Animals — The Largest Phylum',
    gateway: 'Chitinous exoskeleton, jointed appendages, segmented body (head/thorax/abdomen), open circulation and moulting (ecdysis).',
    bodyPlan: 'Organ-system', symmetry: 'Bilateral', coelom: 'Reduced (haemocoel)', germLayers: 'Triploblastic' },
  { id: 'mollusca', label: 'Mollusca', parent: 'invertebrates', colour: '#b97b57', accent: 'amber',
    subtitle: 'Soft-Bodied Animals with a Mantle and Radula',
    gateway: 'Unsegmented, bilaterally symmetrical coelomates with a head-foot, visceral mass, mantle, radula and often a calcareous shell.',
    bodyPlan: 'Organ-system', symmetry: 'Bilateral', coelom: 'True coelom (reduced)', germLayers: 'Triploblastic' },
  { id: 'echinodermata', label: 'Echinodermata', parent: 'invertebrates', colour: '#b4663c', accent: 'amber',
    subtitle: 'Spiny-Skinned Marine Animals and the Water Vascular System',
    gateway: 'Marine, pentaradial adults derived from bilateral larvae; calcareous ossicles, tube feet and a unique water vascular system.',
    bodyPlan: 'Organ-system', symmetry: 'Pentaradial (adult)', coelom: 'True coelom', germLayers: 'Triploblastic' },
  { id: 'hemichordata', label: 'Hemichordata', parent: 'invertebrates', colour: '#a8784a', accent: 'amber',
    subtitle: 'Acorn Worms — The Chordate Link',
    gateway: 'Triploblastic deuterostomes with proboscis–collar–trunk, pharyngeal gill slits and a stomochord; studied beside protochordates.',
    bodyPlan: 'Organ-system', symmetry: 'Bilateral', coelom: 'True coelom', germLayers: 'Triploblastic' },

  { id: 'protochordata', label: 'Protochordates', parent: 'vertebrates', colour: '#2c648b', accent: 'blue',
    subtitle: 'Invertebrate Chordates — Notochord Without a Skull',
    gateway: 'Urochordata and Cephalochordata display the three diagnostic chordate characters: notochord, dorsal hollow nerve cord and pharyngeal gill slits.',
    bodyPlan: 'Organ-system', symmetry: 'Bilateral', coelom: 'True coelom', germLayers: 'Triploblastic' },
  { id: 'pisces', label: 'Pisces', parent: 'vertebrates', colour: '#1f5c8a', accent: 'blue',
    subtitle: 'Fishes — Gills, Fins and Aquatic Adaptations',
    gateway: 'Aquatic craniate vertebrates with gills throughout life, paired fins, scales and a lateral line system; cartilaginous or bony skeleton.',
    bodyPlan: 'Organ-system', symmetry: 'Bilateral', coelom: 'True coelom', germLayers: 'Triploblastic' },
  { id: 'amphibia', label: 'Amphibia', parent: 'vertebrates', colour: '#2d7a73', accent: 'blue',
    subtitle: 'Amphibians — Dual Life and Metamorphosis',
    gateway: 'Moist glandular skin, ectothermic, typically an aquatic larval stage transforming into a terrestrial adult; three-chambered heart.',
    bodyPlan: 'Organ-system', symmetry: 'Bilateral', coelom: 'True coelom', germLayers: 'Triploblastic' },
  { id: 'reptilia', label: 'Reptilia', parent: 'vertebrates', colour: '#3c7351', accent: 'blue',
    subtitle: 'Reptiles — Dry Scales and the Amniotic Egg',
    gateway: 'Keratinscaled, ectothermic amniotes with internal fertilisation, lung respiration and typically a four-chambered heart (except crocodiles fully four).',
    bodyPlan: 'Organ-system', symmetry: 'Bilateral', coelom: 'True coelom', germLayers: 'Triploblastic' },
  { id: 'aves', label: 'Aves', parent: 'vertebrates', colour: '#356e8e', accent: 'blue',
    subtitle: 'Birds — Feathers, Flight and Pneumatic Bones',
    gateway: 'Endothermic amniotes with feathers, beaks, pneumatic bones, a keeled sternum, air sacs and a four-chambered heart.',
    bodyPlan: 'Organ-system', symmetry: 'Bilateral', coelom: 'True coelom', germLayers: 'Triploblastic' },
  { id: 'mammalia', label: 'Mammalia', parent: 'vertebrates', colour: '#284b70', accent: 'blue',
    subtitle: 'Mammals — Hair, Milk and Heterodont Teeth',
    gateway: 'Endothermic vertebrates with hair/fur, mammary glands, diaphragm, heterodont dentition, three middle-ear ossicles and a four-chambered heart.',
    bodyPlan: 'Organ-system', symmetry: 'Bilateral', coelom: 'True coelom', germLayers: 'Triploblastic' }
];

window.Museum.specialGalleries = [
  { id: 'cell-biology', label: 'Cell Biology', colour: '#6b4d96', icon: '◉', subtitle: 'The Building Blocks of Life',
    description: 'Giant 3D animal and plant cell cutaways, labelled organelle stations, digital microscopes and mitosis panels.' },
  { id: 'evolution', label: 'Evolution & Origin of Life', colour: '#a85a3c', icon: '◷', subtitle: 'Life Through Deep Time',
    description: 'A 12-metre evolutionary timeline wall, fossils, transitional forms, dinosaur models and comparative anatomy.' },
  { id: 'animal-diversity', label: 'Animal Diversity', colour: '#2e5a45', icon: '❖', subtitle: 'The Living Collection',
    description: 'Taxidermy dioramas, wet-preserved specimens, shells, and sealed insect and butterfly shadow boxes.' },
  { id: 'comparative-anatomy', label: 'Comparative Anatomy', colour: '#8c7a5b', icon: '⚚', subtitle: 'The Framework of Life — Osteology',
    description: 'Articulated human, fish, frog, bird and mammalian skeletons, skull collections and the "From Fin to Hand" homologous limb series.' },
  { id: 'ecology', label: 'Ecology & Biodiversity', colour: '#287a68', icon: '☘', subtitle: 'Web of Life — Conservation',
    description: 'Ecosystem dioramas, interactive food webs, energy pyramids, endangered species and biodiversity hotspots.' },
  { id: 'economic-zoology', label: 'Economic Zoology', colour: '#8a6d2f', icon: '✦', subtitle: 'Zoology in Human Welfare',
    description: 'Sericulture, apiculture, aquaculture, pearl culture, biomedical models, biological control and ethical sourcing.' }
];

window.Museum.getSection = function (id) {
  return window.Museum.galleryList.find(function (g) { return g.id === id; }) || null;
};
