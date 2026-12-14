import { NavItem, Product, Service } from './types';

export const COMPANY_NAME = "Redbird International";
export const TAGLINE = "Global Garments Export & Manufacturer";
export const BRAND_SLOGAN = "Crafted for Global Business. Built on Trust.";
export const LOGO_URL = "/assets/redbird-logo-dark.png";
export const LOGO_DARK_URL = "/assets/redbird-logo-dark.png";
export const LOGO_LIGHT_URL = "/assets/redbird-logo-transparent.png";
export const LOGO_ORIGINAL_URL = "/assets/aistudio/redbird-international-logo_1__bde238ff.png";

export const COMPANY_ADDRESS = "House #12, Road #04, Sector #01, Uttara, Dhaka-1230, Bangladesh";
export const FACTORY_ADDRESS = "EPZ Industrial Belt, Savar & Gazipur Production Complexes, Bangladesh";
export const PORT_GATEWAY = "Chittagong Sea Port (BD CGP) & Hazrat Shahjalal International Airport (DAC)";
export const COMPANY_EMAIL = "export@redbird-international.com";
export const OPERATIONS_EMAIL = "ops@redbird-international.com";
export const SOURCING_EMAIL = "sourcing@redbird-international.com";
export const COMPANY_PHONE = "+880 1711 982341";
export const COMPANY_PHONE_ALT = "+880 2 8954120";

export const BRAND_COLORS = {
  midnightNavy: "#071426",
  deepNavy: "#102647",
  corporateNavy: "#142A50",
  softCrimson: "#D98282",
  mutedRed: "#C86D78",
  lightRose: "#E4A0A5",
  cyan: "#12A9C9",
  amber: "#E99A26",
};

export const NAV_ITEMS: NavItem[] = [
  { label: "Overview", href: "#about" },
  { label: "Capabilities", href: "#capabilities" },
  { label: "Manufacturing", href: "#manufacturing" },
  { label: "Stock Catalog", href: "#products" },
  { label: "Global Export", href: "#export" },
  { label: "Buyer Inquiry", href: "#inquiry" },
];

export const SERVICES: Service[] = [
  {
    title: "Export Surplus & Cancel-Order Lots",
    description: "Direct factory liquidation stocklots, de-tagged export overruns, and private-label ready garment consignments.",
    icon: "📦"
  },
  {
    title: "Vertical OEM/ODM Manufacturing",
    description: "High-capacity custom apparel production across knitting, weaving, computerized pattern grading, and eco-dyeing.",
    icon: "🏭"
  },
  {
    title: "Quality Assurance & AQL 1.5",
    description: "Rigorous statistical inspection, ISO colorfastness testing, and metal detection before customs sealing.",
    icon: "🔍"
  },
  {
    title: "Global Ocean & Air Logistics",
    description: "Direct bonded warehousing and container freight forwarding via Chittagong Seaport and Dhaka Air Gateway.",
    icon: "🌐"
  }
];

export const EXPORT_CATEGORIES = [
  { name: "PIQUE KNITWEAR", category: "Polo & Collar Knits", origin: "220 GSM Combed" },
  { name: "SELVEDGE DENIM", category: "Stretch & Rigid Jeans", origin: "12.5 oz Ring-Spun" },
  { name: "ORGANIC JERSEY", category: "Crewneck & Heavy Tees", origin: "BCI Certified Cotton" },
  { name: "TECHNICAL FLEECE", category: "Hoodies & Pullovers", origin: "320 GSM French Terry" },
  { name: "WEATHER OUTERWEAR", category: "Windbreakers & Shells", origin: "DWR Recycled Nylon" },
  { name: "MERCERIZED CHINOS", category: "Woven Casual Trousers", origin: "240 GSM Stretch Twill" },
  { name: "OEM PRIVATE LABEL", category: "Custom Tech-Pack Runs", origin: "Full Custom Trim" },
  { name: "EXPORT STOCKLOTS", category: "De-Tagged Surplus Lots", origin: "Immediate Dispatch" },
];

export const CORE_PILLARS = [
  {
    number: "01",
    title: "Compliant Export Surplus Stocklots",
    subtitle: "De-tagged factory overruns, cancelled export contracts, and clean surplus lots sourced directly from audited Tier-1 Dhaka manufacturing units.",
    highlights: ["Clean Neutral or Private-Label Ready", "Complete Carton Breakdown & Packing Lists", "Immediate Dispatch Readiness"]
  },
  {
    number: "02",
    title: "Vertical Garment Manufacturing",
    subtitle: "High-capacity OEM & ODM production units equipped with automated circular knitting, computerized fabric cutting, and precision stitch lines.",
    highlights: ["500,000+ Pieces Monthly Capacity", "Custom Tech-Pack & Woven Trim Development", "OEKO-TEX Certified Eco-Dyeing"]
  },
  {
    number: "03",
    title: "Rigorous Quality Assurance",
    subtitle: "Independent inline and pre-shipment inspection teams enforcing strict AQL 1.5/2.5 statistical standards before customs sealing.",
    highlights: ["4-Point Fabric Inspection System", "Calibrated 9-Point Metal & Needle Scans", "Full Digital Lab Testing & Shade Matching"]
  },
  {
    number: "04",
    title: "End-to-End Export Logistics",
    subtitle: "Bonded warehouse staging in Dhaka with direct intermodal transit to Chittagong Seaport and international air freight corridors.",
    highlights: ["FOB, CIF, CFR & DDP Execution", "Customs Export Documentation & B/L Filing", "Multi-Destination Container Consolidation"]
  }
];

export const MANUFACTURING_STAGES = [
  { step: "01", name: "Yarn & Fabric Sourcing", desc: "Combed ring-spun cotton, BCI sustainable yarn, organic cotton, and poly-blend textiles sourced from certified spinning mills." },
  { step: "02", name: "Dyeing & Finishing", desc: "OEKO-TEX Standard 100 compliant eco-dyeing, soft-wash finishing, anti-pilling enzymes, and high color-fastness treatments." },
  { step: "03", name: "CAD Pattern & Cutting", desc: "Automated GERBER & Lectra spreading and cutting tables ensuring 99.8% measurement accuracy and minimized fabric waste." },
  { step: "04", name: "Assembly & Stitching", desc: "Juki high-speed sewing cells with specialized flat-lock, overlock, and chain-stitch machinery operated by master tailors." },
  { step: "05", name: "Industrial Finishing", desc: "Steam vacuum presses, automatic buttoning, custom care label attachment, barcode tagging, and polybag packaging." },
  { step: "06", name: "Metal Detection & Pack", desc: "Double-pass conveyor metal detection (1.0mm ferrous sensitivity) followed by 5-ply export master carton palletization." }
];

export const QUALITY_STANDARDS = [
  { metric: "AQL 1.5 / 2.5", label: "Acceptable Quality Level", desc: "Rigorous statistical sampling audits before any carton leaves staging." },
  { metric: "4.5+ Grade", label: "Color Fastness to Wash", desc: "ISO 105-C06 standard testing to prevent fading across all dye lots." },
  { metric: "100%", label: "Metal Detection Audit", desc: "Zero tolerance for broken needle shards via calibrated conveyor tunnels." },
  { metric: "< 3%", label: "Dimensional Stability", desc: "Pre-shrunk fabric protocols guaranteeing shape retention after repeated laundry." }
];

export const PRODUCTS: Product[] = [
  {
    id: 1,
    name: "Classic Pique Knit Polo T-Shirts",
    brand: "Knitwear Division",
    category: "Menswear",
    garmentType: "Polo Shirts",
    colors: ["Midnight Navy", "Burgundy Crimson", "Pure White", "Heather Grey"],
    images: [
      "/assets/images/export_garment_collection_1796840055935.jpg",
      "/assets/images/quality_inspection_laboratory_1796836117537.jpg"
    ],
    price: 8.85,
    availableQty: 18400,
    moq: 500,
    fabricComposition: "100% Combed Compact Cotton Pique (220 GSM)",
    gsm: 220,
    packaging: "1 pc/polybag, 48 pcs/export carton (Assorted S-XXL)",
    provenance: "Export Surplus Mill Lot — Neutral Trim / Custom Private-Label Ready",
    pricingRules: {
      bulkDiscounts: [
        { minQty: 1000, discountPercentage: 6 },
        { minQty: 3000, discountPercentage: 12 },
        { minQty: 10000, discountPercentage: 18 }
      ],
      variantAdjustments: {
        "Midnight Navy": 0.25,
        "Burgundy Crimson": 0.35
      }
    },
    reviews: [
      {
        id: "rev-1",
        productId: 1,
        userName: "Marcus Vance",
        rating: 5,
        comment: "Flawless lot. Fabric weight is strictly 220 GSM as certified, flat-knit collar ribs hold crisp shape after wash, and clean neutral care labels made relabeling effortless.",
        date: "2026-03-12"
      },
      {
        id: "rev-2",
        productId: 1,
        userName: "Elena Rostova",
        rating: 5,
        comment: "Shipped 4,000 units to Rotterdam port CIF. Customs clearance was seamless with Redbird's commercial invoice and packing list.",
        date: "2026-03-28"
      }
    ]
  },
  {
    id: 2,
    name: "Stretch Selvedge Denim Jeans (Slim-Straight)",
    brand: "Denim Millworks",
    category: "Denim & Pants",
    garmentType: "Denim Jeans",
    colors: ["Deep Indigo", "Washed Charcoal", "Vintage Blue"],
    images: [
      "/assets/images/export_garment_collection_1796840055935.jpg",
      "/assets/images/manufacturing_production_floor_1796836116561.jpg"
    ],
    price: 14.50,
    availableQty: 12600,
    moq: 300,
    fabricComposition: "98% Ring-Spun Cotton, 2% Spandex (12.5 oz Denim)",
    gsm: 420,
    packaging: "1 pc/polybag with hang-loop, 24 pcs/master export carton",
    provenance: "Cancel-Order Production Lot — De-Tagged & Grade-A Audited",
    pricingRules: {
      bulkDiscounts: [
        { minQty: 500, discountPercentage: 5 },
        { minQty: 2000, discountPercentage: 10 },
        { minQty: 5000, discountPercentage: 15 }
      ],
      variantAdjustments: {
        "Deep Indigo": 0.50
      }
    },
    reviews: [
      {
        id: "rev-3",
        productId: 2,
        userName: "Tariq Al-Mansoor",
        rating: 5,
        comment: "Heavyweight selvedge stitching, premium antique brass rivets and YKK zippers. Reordered across all our regional retail outlets.",
        date: "2026-02-19"
      }
    ]
  },
  {
    id: 3,
    name: "Premium Crewneck Soft-Wash T-Shirts",
    brand: "Organic Jersey Line",
    category: "Menswear",
    garmentType: "T-shirts",
    colors: ["Navy Blue", "Crimson Rose", "Olive Green", "Black"],
    images: [
      "/assets/images/export_garment_collection_1796840055935.jpg",
      "/assets/images/quality_inspection_laboratory_1796836117537.jpg"
    ],
    price: 6.95,
    availableQty: 24000,
    moq: 1000,
    fabricComposition: "100% Organic BCI Cotton Single Jersey (180 GSM)",
    gsm: 180,
    packaging: "Individual bio-polybag, 72 pcs/solid carton",
    provenance: "Direct Export Excess Run — Unlabeled Blank / OEM Customizable",
    pricingRules: {
      bulkDiscounts: [
        { minQty: 2000, discountPercentage: 7 },
        { minQty: 5000, discountPercentage: 14 },
        { minQty: 10000, discountPercentage: 20 }
      ]
    },
    reviews: [
      {
        id: "rev-4",
        productId: 3,
        userName: "David Schneider",
        rating: 5,
        comment: "Softest enzyme-washed handfeel. Shrinkage verified under 2.5%. Redbird provided prompt lab report and pre-shipment certificate.",
        date: "2026-03-04"
      }
    ]
  },
  {
    id: 4,
    name: "Performance Dry-Fit Athletic Hoodies",
    brand: "Athletic Fleece Unit",
    category: "Activewear",
    garmentType: "Hoodies & Fleeces",
    colors: ["Obsidian Navy", "Stealth Grey", "Team Crimson"],
    images: [
      "/assets/images/manufacturing_production_floor_1796836116561.jpg",
      "/assets/images/export_garment_collection_1796840055935.jpg"
    ],
    price: 16.20,
    availableQty: 8500,
    moq: 250,
    fabricComposition: "80% Cotton, 20% Technical Polyester French Terry (320 GSM)",
    gsm: 320,
    packaging: "1 pc/vacuum bag, 20 pcs/heavy-duty export carton",
    provenance: "Cancelled Buyer Contract — Factory Audited & De-Labeled",
    pricingRules: {
      bulkDiscounts: [
        { minQty: 500, discountPercentage: 6 },
        { minQty: 1500, discountPercentage: 12 },
        { minQty: 4000, discountPercentage: 18 }
      ]
    },
    reviews: [
      {
        id: "rev-5",
        productId: 4,
        userName: "Sophie Leclerc",
        rating: 5,
        comment: "Heavyweight French terry with crisp flatlock seams and metal eyelets. Strong sell-through for our private-label winter line.",
        date: "2026-03-22"
      }
    ]
  },
  {
    id: 5,
    name: "Water-Resistant Transit Windbreaker Jacket",
    brand: "Outerwear Technicals",
    category: "Outerwear",
    garmentType: "Jackets",
    colors: ["Deep Navy", "Crimson Red", "Forest Green"],
    images: [
      "/assets/images/tailored_outerwear_collection_1796840086520.jpg",
      "/assets/images/bonded_warehouse_logistics_1796836117730.jpg"
    ],
    price: 21.50,
    availableQty: 5200,
    moq: 200,
    fabricComposition: "100% Recycled Nylon Taslan with DWR Coating & Mesh Lining",
    gsm: 160,
    packaging: "Individual zip-lock bag, 20 pcs/carton with silica packs",
    provenance: "Overproduction Export Lot — Neutral Care Label & Size Spec",
    pricingRules: {
      bulkDiscounts: [
        { minQty: 400, discountPercentage: 8 },
        { minQty: 1000, discountPercentage: 15 },
        { minQty: 2500, discountPercentage: 22 }
      ]
    },
    reviews: [
      {
        id: "rev-6",
        productId: 5,
        userName: "Kenji Sato",
        rating: 5,
        comment: "Impeccable waterproof seam taping and zipper quality. Fast vessel delivery through Chittagong port to Yokohama.",
        date: "2026-03-15"
      }
    ]
  },
  {
    id: 6,
    name: "Casual Twill Chino Trousers",
    brand: "Woven Tailoring",
    category: "Denim & Pants",
    garmentType: "Chinos",
    colors: ["Khaki Tan", "Navy", "Washed Olive"],
    images: [
      "/assets/images/tailored_outerwear_collection_1796840086520.jpg",
      "/assets/images/export_garment_collection_1796840055935.jpg"
    ],
    price: 11.80,
    availableQty: 9400,
    moq: 400,
    fabricComposition: "98% Mercerized Cotton Twill, 2% Elastane (240 GSM)",
    gsm: 240,
    packaging: "1 pc/polybag, 30 pcs/carton (Sizes 30-38)",
    provenance: "Factory Stocklot — Neutral-Label Export Surplus Standard",
    pricingRules: {
      bulkDiscounts: [
        { minQty: 800, discountPercentage: 6 },
        { minQty: 2000, discountPercentage: 12 },
        { minQty: 5000, discountPercentage: 18 }
      ]
    },
    reviews: []
  }
];

export const BUYER_SERVICES = [
  {
    title: "Pre-Production Samples",
    description: "Courier sample dispatch worldwide via DHL/FedEx within 48 hours for immediate buyer physical inspection.",
    icon: "✈️"
  },
  {
    title: "Third-Party Inspection Support",
    description: "Full coordination with SGS, Bureau Veritas, Intertek, and buyer-appointed inspection agents at our warehouses.",
    icon: "📋"
  },
  {
    title: "Private Label & Custom OEM",
    description: "Custom woven main labels, care tags, UPC barcodes, and customized retail packaging for your own buyer label.",
    icon: "🏷️"
  },
  {
    title: "Flexible Payment Terms",
    description: "Support for Irrevocable Letter of Credit (L/C at sight), T/T advance deposits, and escrow arrangements for established buyers.",
    icon: "🏦"
  }
];
