// Fills the site with sample content (photos from public/demo) so it never looks empty.
// Usage:  npm run seed                (only if the site has no content yet)
//         node scripts/seed.js --force   (replace everything with the sample content)
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");

const DATA_DIR = path.join(process.cwd(), "data");
const DB_FILE = path.join(DATA_DIR, "db.json");
const force = process.argv.includes("--force");

const img = (n) => `/demo/${n}.jpg`;
const id = () => crypto.randomUUID();
const daysAgo = (d) => new Date(Date.now() - d * 86400000).toISOString();

const categories = [
  { slug: "rings", name: "Rings", description: "Solitaires, halos and bands, designed around your story and crafted in gold or platinum.", image: img("ring-marble") },
  { slug: "earrings", name: "Earrings", description: "From everyday studs to statement drops, set with hand-selected diamonds.", image: img("earrings-gold-drop") },
  { slug: "chains", name: "Chains", description: "Delicate chains and pendants made to be worn daily and treasured for years.", image: img("chain-diamond-trio") },
  { slug: "bracelets", name: "Bracelets", description: "Cuffs, bangles and bracelets with a sculpted, comfortable fit.", image: img("bracelet-gold") },
];

// [title, category, photos, description, isNew, festive, ageInDays]
const rows = [
  ["Aurelia Halo Ring", "rings", ["ring-marble"], "A round diamond in a delicate halo, set in rose gold.", 1, 0, 1],
  ["Noir Solitaire", "rings", ["hero-ring"], "A claw-set solitaire with pavé shoulders, photographed against dark silk.", 0, 0, 12],
  ["Heirloom Band", "rings", ["ring-vintage"], "A slim vintage-style band inspired by family heirlooms.", 0, 0, 20],
  ["Pair of Gold Bands", "rings", ["rings-gold-bands"], "Matching gold bands with a satin finish and a diamond accent, made for weddings.", 0, 1, 9],
  ["Leaf Drop Earrings", "earrings", ["earrings-gold-drop"], "Gold leaf drops finished with a cascade of small diamonds.", 1, 0, 2],
  ["Stellar Studs", "earrings", ["earrings-studs"], "Brilliant halo studs for every day and every occasion.", 0, 0, 15],
  ["Rosé Halo Studs", "earrings", ["earrings-rose", "earrings-bokeh"], "Soft rose gold with a sparkling pavé halo. Tap the photo to see both views.", 1, 0, 3],
  ["Antique Jhumka", "earrings", ["jhumka"], "Traditional jhumka with intricate gold beadwork, made for festive occasions.", 0, 1, 8],
  ["Radiant Pendant Set", "chains", ["pendant-set", "necklace-dark"], "A sunburst-halo pendant with matching studs, shown with a second pendant style.", 1, 0, 4],
  ["Trio of Diamond Pendants", "chains", ["chain-diamond-trio"], "Three solitaire pendants on fine chains, in three sizes.", 0, 0, 18],
  ["Diamond Collar Necklace", "chains", ["necklace-worn"], "A diamond-set collar that sits just below the collarbone, made for celebrations.", 0, 1, 7],
  ["Pearl & Chain Layers", "chains", ["necklace-pearl"], "A layered chain with a pearl drop, light enough for every day.", 0, 0, 25],
  ["Gold Charm Pendant", "chains", ["pendant-gold"], "A fine gold chain with a small, delicate charm.", 1, 0, 5],
  ["Serpent Cuff Bracelet", "bracelets", ["bracelet-gold"], "A slim open cuff with a sculpted, diamond-set finish.", 1, 0, 6],
  ["Antique Gold Bangles", "bracelets", ["bangles-gold"], "A stack of engraved gold bangles, a classic for weddings and festivals.", 0, 1, 10],
  ["Ruby Filigree Bangle", "bracelets", ["bangle-ruby"], "A hand-carved gold bangle with ruby accents, made for festive wear.", 0, 1, 11],
  ["Turquoise Diamond Cuff", "bracelets", ["bracelet-turquoise"], "A rose-gold diamond cuff with a turquoise accent.", 1, 0, 2],
];

const items = rows.map(([title, category, photos, description, isNew, festive, age]) => ({
  id: id(),
  createdAt: daysAgo(age),
  title,
  category,
  description,
  images: photos.map(img),
  isNew: !!isNew,
  festive: !!festive,
  spin: false,
}));

const db = {
  requests: [],
  promo: {
    enabled: true,
    eyebrow: "Festive season",
    headline: "Book a free design consultation",
    text: "Share your idea with Vinay and receive customised design options for your ring, earrings, chain or bracelet.",
    ctaLabel: "Request a design",
    ctaLink: "/request",
    image: img("earrings-bokeh"),
  },
  categories,
  items,
  site: {
    home: {
      eyebrow: "Custom Diamond Jewellery",
      headline: "Your imagination, set in diamonds.",
      text: "Tell us what you dream of. We design it, refine it with you, and craft it by hand.",
      updates: [
        "The festive collection is now in store. See it under New & Festive.",
        "Book a free design consultation and receive customised options for your piece.",
        "Every custom piece is designed by Vinay and shared with you for approval before it is made.",
        "Visit the shop for a live viewing of any design you see on this site.",
      ],
      ctaLabel: "Request your piece",
      ctaLink: "/request",
    },
    about: {
      title: "Designed by Vinay, made for you",
      text: "Uriel Diamonds is the custom jewellery studio of Vinay Jewellers. Every ring, pair of earrings, chain and bracelet starts with your idea and is shaped through Vinay's own designs, so the finished piece is truly yours.\n\nShare a picture or a few words, and Vinay will customise it, show you the options, and craft the final design by hand.",
      image: img("necklace-dark"),
    },
    shop: {
      name: "Uriel Diamonds by Vinay Jewellers",
      address: "Goregaon (W), Mumbai",
      phone: "+91 80975 92913",
      whatsapp: "+910000000000",
      email: "hello@example.com",
      instagram: "urieldiamonds",
      hours: "Monday to Saturday: 10:30 AM to 8:00 PM\nSunday: by appointment",
      mapUrl: "",
    },
  },
  journeys: [
    {
      title: "The Heirloom Halo Ring",
      category: "Ring",
      requestText: "I would love a ring inspired by my grandmother's vintage band, but with a modern diamond halo.",
      requestImages: [img("ring-vintage")],
      customNote: "Vinay kept the slim vintage band and raised a halo setting so the centre diamond catches more light.",
      customImages: [img("hero-ring")],
      finalNote: "An 18k rose gold halo ring with a brilliant round diamond. Old charm, new sparkle.",
      finalImages: [img("ring-marble"), img("ring-hand")],
      age: 3,
    },
    {
      title: "Leaf Drop Earrings",
      category: "Earrings",
      requestText: "Something delicate with a leaf shape and diamonds, like these halo studs but more dramatic.",
      requestImages: [img("earrings-rose")],
      customNote: "The halo was stretched into an elongated leaf, with a lighter studs-only option as an alternative.",
      customImages: [img("earrings-studs")],
      finalNote: "Gold leaf drop earrings, pavé-set with small diamonds, made for a wedding day.",
      finalImages: [img("earrings-gold-drop")],
      age: 8,
    },
    {
      title: "Anniversary Pendant Set",
      category: "Chain",
      requestText: "A simple solitaire pendant like this one, with matching earrings for our anniversary.",
      requestImages: [img("necklace-dark")],
      customNote: "Vinay designed a halo pendant and tested matching studs in the same setting.",
      customImages: [img("earrings-bokeh")],
      finalNote: "A halo pendant with matching studs, finished as a perfect anniversary set.",
      finalImages: [img("pendant-set")],
      age: 14,
    },
  ].map(({ age, ...j }) => ({ id: id(), createdAt: daysAgo(age), requestId: "", published: true, ...j })),
};

fs.mkdirSync(path.join(DATA_DIR, "uploads"), { recursive: true });

if (fs.existsSync(DB_FILE) && !force) {
  const cur = JSON.parse(fs.readFileSync(DB_FILE, "utf8"));
  const hasContent = cur.requests?.length || cur.journeys?.length || cur.items?.length || cur.designs?.length || cur.promo;
  if (hasContent) {
    console.log("Site already has content, nothing changed. Use `node scripts/seed.js --force` to replace it.");
    process.exit(0);
  }
}

fs.writeFileSync(DB_FILE, JSON.stringify(db, null, 2));
console.log(`Seeded: ${categories.length} categories, ${items.length} pieces, ${db.journeys.length} journeys, 1 promotion.`);
