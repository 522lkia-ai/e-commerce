/* Catalog data store, shared by every catalog page.
   Seeds a realistic demo catalog on first visit and keeps it in localStorage, so the flows connect across pages:
   a category added on Categories shows up in the Add Product form, stock adjusted on Inventory shows on Products, and so on.
   Replace load()/save() with API calls to wire this template to a real backend. */
import { image_path } from "@/environment";

export type Tone = "gold" | "sage" | "sky" | "clay" | "plum";
export type OutletId = "main" | "mall" | "airport" | "online";
export type StockLevels = Record<string, number>;
export type StockState = "out" | "low" | "ok";
export type ProductStatus = "active" | "draft" | "archived" | string;
export type MovementType = "sale" | "receive" | "transfer" | "damage" | "return" | "adjust" | string;

export interface Outlet {
  id: OutletId;
  name: string;
  place: string;
  icon: string;
}
export interface Category {
  id: string;
  name: string;
  slug: string;
  icon: string;
  tone: string;
  desc: string;
  status: string;
  featured: boolean;
  menu: boolean;
  order: number;
  seoTitle: string;
  seoDesc: string;
  createdAt: string;
}
export interface SubCategory {
  id: string;
  catId: string;
  name: string;
  slug: string;
  icon: string;
  status: string;
  desc: string;
  createdAt: string;
}
export interface Brand {
  id: string;
  name: string;
  slug: string;
  country: string;
  website: string;
  founded: number;
  from: string;
  to: string;
  featured: boolean;
  status: string;
  desc: string;
  logo: string;
  createdAt: string;
}
export interface AttributeValue {
  id: string;
  label: string;
  hex?: string;
}
export interface Attribute {
  id: string;
  name: string;
  type: string;
  icon: string;
  variants: boolean;
  filterable: boolean;
  visible: boolean;
  required: boolean;
  values: AttributeValue[];
}
export interface AttributeSet {
  id: string;
  name: string;
  attrs: string[];
}
export interface Product {
  id: string;
  sku: string;
  name: string;
  slug: string;
  catId: string;
  subId: string;
  brandId: string;
  price: number;
  compare: number | null;
  cost: number;
  status: ProductStatus;
  rating: number;
  reviews: number;
  sold: number;
  image: string;
  images: string[];
  icon: string;
  tone: string;
  tags: string[];
  desc: string;
  barcode: string;
  reorder: number;
  taxClass: string;
  weight: number;
  dims: number[];
  shipClass: string;
  seo: { title: string; desc: string };
  channels: { pos: boolean; online: boolean; market: boolean };
  createdAt: string;
  updatedAt: string;
  outlets?: StockLevels;
}
export interface EnrichedProduct extends Product {
  total: number;
  state: StockState;
  revenue: number;
  variantCount: number;
  stockValue: number;
}
export interface Variant {
  id: string;
  productId: string;
  options: Record<string, string>;
  sku: string;
  price: number;
  barcode: string;
  status: string;
  outlets: StockLevels;
  reorder?: number;
}
export interface ReviewReply {
  text: string;
  at: string;
}
export interface Review {
  id: string;
  productId: string;
  name: string;
  city: string;
  avatar: string;
  rating: number;
  title: string;
  body: string;
  date: string;
  status: string;
  verified: boolean;
  helpful: number;
  photos: number;
  reply: ReviewReply | null;
  flagReason: string;
}
export interface Movement {
  id: string;
  t: string;
  type: MovementType;
  sku: string;
  name: string;
  qty: number;
  outlet: string;
  to: string;
  ref: string;
  note: string;
  by: string;
}
export interface PurchaseOrderItem {
  sku: string;
  name: string;
  qty: number;
  cost: number;
}
export interface PurchaseOrder {
  id: string;
  supplier: string;
  status: string;
  createdAt: string;
  items: PurchaseOrderItem[];
}
export type SeqKind = "product" | "move" | "po" | "review" | "variant";
export interface CatalogDb {
  v: number;
  imgv: number;
  fillv?: number;
  seq: Record<SeqKind, number>;
  categories: Category[];
  subs: SubCategory[];
  brands: Brand[];
  attributes: Attribute[];
  sets: AttributeSet[];
  products: Product[];
  variants: Variant[];
  reviews: Review[];
  movements: Movement[];
  pos: PurchaseOrder[];
}
export interface SkuItem {
  key: string;
  product: Product;
  variant: Variant | null;
  sku: string;
  name: string;
  label: string;
  outlets: StockLevels;
  reorder: number;
  cost: number;
  price: number;
  sold: number;
}

type CatRow = [string, string, string, string, string, boolean, string];
type SubRow = [string, string, string, string, string?];
type BrandRow = [string, string, string, string, number, [string, string], boolean, string, string];
type AttrRow = [string, string, string, string, (string | [string, string])[], { filterable?: boolean; variants?: boolean }];
type ProductOpt = { v?: [string, string[]][]; tags?: string[] };
type ProductRow = [string, string, string, string, number, number | null, number, string, number, number, number, string, number[], number, ProductOpt];

const KEY = 'dreams-pos:catalog:v1';
const HOUR = 36e5;
const DAY = 24 * HOUR;

export const OUTLETS: Outlet[] = [
    { id: 'main', name: 'Main Store', place: 'Downtown', icon: 'ti-building-store' },
    { id: 'mall', name: 'Mall Outlet', place: 'Phoenix Mall', icon: 'ti-building-skyscraper' },
    { id: 'airport', name: 'Airport Kiosk', place: 'Terminal 2', icon: 'ti-plane' },
    { id: 'online', name: 'Online Store', place: 'Warehouse', icon: 'ti-world' },
];

/* Bundled photos, served from /public. Records store only the file name, so saved data keeps working after a rebuild.
   Uploaded images are stored as data: URLs and pass straight through. */
const PRODUCT_FILES = ['wireless-earbuds', 'smart-watch', 'rattan-bag', 'pour-over-coffee', 'backlit-keyboard', 'usb-c-cable', 'wireless-mouse', 'headphones', 'bluetooth-speaker', 'fitness-band', 'watch-strap', 'laptop-backpack', 'laptop-bag', 'ceramic-mug', 'saucepan', 'food-processor', 'desk-lamp', 'cushion', 'woven-basket', 'yoga-mat', 'weight-plate', 'foam-roller', 'serum-bottle', 'amber-dropper', 'green-tea', 'granola-bar', 'action-camera', 'tripod', 'milk-glasses', 'wired-earphones'];
const AVATAR_FILES = ['avatar-01', 'avatar-02', 'avatar-03', 'avatar-04', 'avatar-05', 'avatar-06'];
const IMAGES: Record<string, string> = {};
PRODUCT_FILES.forEach(n => { IMAGES[n + '.jpg'] = `${image_path}/products/${n}.jpg`; });
AVATAR_FILES.forEach(n => { IMAGES[n + '.jpg'] = `${image_path}/avatar/${n}.jpg`; });

/* The six portrait photos (assets/img/avatar). avatarFor() hands any name one of them, women's names a woman's photo. */
const FEMALE_PORTRAITS: string[] = ['avatar-03.jpg', 'avatar-04.jpg', 'avatar-05.jpg'], MALE_PORTRAITS: string[] = ['avatar-02.jpg', 'avatar-06.jpg', 'avatar-01.jpg'];
const MALE_NAMES_IN_A_I = new Set(['ravi', 'hari', 'krishna', 'surya', 'aditya', 'rishi', 'vishal', 'sai', 'raja', 'rama', 'shiva', 'indra', 'chandra']);

/** A portrait file name for any person's name: the same name always gets the same picture. */
export function avatarFor(name: string | null | undefined): string {
    const full = String(name || '').trim(), first = full.split(/\s+/)[0].toLowerCase();
    let h = 0; for (const ch of full) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
    const pool = /(a|i|ee)$/.test(first) && !MALE_NAMES_IN_A_I.has(first) ? FEMALE_PORTRAITS : MALE_PORTRAITS;
    return pool[h % pool.length];
}
export function img(v: string | null | undefined): string {
    if (!v) return '';
    return /^(data:|https?:|blob:)/.test(v) ? v : (IMAGES[v] || '');
}
export const SAMPLE_IMAGES: string[] = ['wireless-earbuds.jpg', 'smart-watch.jpg', 'rattan-bag.jpg', 'pour-over-coffee.jpg', 'backlit-keyboard.jpg'];
export const TONES: string[] = ['gold', 'sage', 'sky', 'clay', 'plum'];
export const TONE_HEX: Record<string, string> = { gold: '#c98a1b', sage: '#4f9a6a', sky: '#4f86b5', clay: '#d0643f', plum: '#8a5fb0' };
export const CATEGORY_ICONS: string[] = ['ti-headphones', 'ti-device-watch', 'ti-shopping-bag', 'ti-chef-hat', 'ti-keyboard', 'ti-armchair', 'ti-barbell', 'ti-droplet', 'ti-basket', 'ti-camera', 'ti-shirt', 'ti-diamond', 'ti-device-mobile', 'ti-device-laptop', 'ti-gift', 'ti-book', 'ti-trophy', 'ti-paw', 'ti-plant', 'ti-bike', 'ti-car', 'ti-tool', 'ti-music', 'ti-glass-full'];
export const COUNTRIES: string[] = ['India', 'Japan', 'Italy', 'Indonesia', 'Germany', 'Taiwan', 'Sweden', 'Australia', 'South Korea', 'United States', 'United Kingdom', 'France', 'China', 'Vietnam', 'United Arab Emirates'];

/* ---------------- seeded random, so the demo data is the same on every machine ---------------- */
function rngFrom(seed: number): () => number {
    let a = seed;
    return function () {
        a |= 0; a = (a + 0x6D2B79F5) | 0;
        let t = Math.imul(a ^ (a >>> 15), 1 | a);
        t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
}
const pick = <T,>(rng: () => number, arr: T[]): T => arr[Math.floor(rng() * arr.length)];

function splitInt(total: number, n: number, rng: () => number): number[] {
    const w = Array.from({ length: n }, () => 0.4 + rng());
    const sum = w.reduce((a, b) => a + b, 0);
    const raw = w.map(x => total * x / sum);
    const out = raw.map(Math.floor);
    let rest = total - out.reduce((a, b) => a + b, 0);
    const order = raw.map((x, i): [number, number] => [x - Math.floor(x), i]).sort((a, b) => b[0] - a[0]);
    for (let i = 0; rest > 0; i++, rest--) out[order[i % n][1]]++;
    return out;
}

/* ---------------- seed ---------------- */
const CATS: CatRow[] = [
    ['audio', 'Audio', 'ti-headphones', 'sky', 'Earbuds, headphones and speakers for every listener.', true, 'Crisp, balanced sound with low-latency pairing and all-day battery.'],
    ['wear', 'Wearables', 'ti-device-watch', 'plum', 'Smart watches, fitness bands and straps.', true, 'Track your day with accurate sensors and a comfortable all-day fit.'],
    ['bags', 'Bags', 'ti-shopping-bag', 'clay', 'Crossbody bags, backpacks and laptop sleeves.', true, 'Carefully stitched, lightweight and built to carry the things you love.'],
    ['kitchen', 'Kitchen', 'ti-chef-hat', 'gold', 'Coffee gear, cookware and countertop appliances.', false, 'Thoughtfully designed for everyday cooking, brewing and serving.'],
    ['acc', 'Accessories', 'ti-keyboard', 'sage', 'Keyboards, mice, cables and desk essentials.', true, 'Reliable desk and travel essentials with a solid, premium feel.'],
    ['home', 'Home & Living', 'ti-armchair', 'plum', 'Lighting, decor and smart storage.', false, 'Warm, modern pieces that make any room feel considered.'],
    ['fit', 'Fitness', 'ti-barbell', 'sage', 'Yoga, strength and recovery equipment.', true, 'Durable training gear designed for grip, comfort and consistency.'],
    ['beauty', 'Beauty & Care', 'ti-droplet', 'clay', 'Skincare and haircare essentials.', false, 'Gentle, dermatologically tested formulas for a daily routine.'],
    ['grocery', 'Grocery', 'ti-basket', 'gold', 'Beverages, snacks and pantry staples.', false, 'Fresh, responsibly sourced and packed to stay that way.'],
    ['cam', 'Cameras', 'ti-camera', 'sky', 'Action cameras, tripods and shooting gear.', false, 'Capture sharp, stable footage wherever the day takes you.'],
];
const CAT_CODE: Record<string, string> = { audio: 'AUD', wear: 'WRB', bags: 'BAG', kitchen: 'KIT', acc: 'ACC', home: 'HOM', fit: 'FIT', beauty: 'BTY', grocery: 'GRO', cam: 'CAM' };

// [id, category, name, icon, status]
const SUBS: SubRow[] = [
    ['earbuds', 'audio', 'Earbuds', 'ti-headphones'], ['headphones', 'audio', 'Headphones', 'ti-headphones'], ['speakers', 'audio', 'Speakers', 'ti-device-speaker'],
    ['watches', 'wear', 'Smart Watches', 'ti-device-watch'], ['bands', 'wear', 'Fitness Bands', 'ti-heart-rate-monitor'], ['straps', 'wear', 'Straps', 'ti-link'],
    ['crossbody', 'bags', 'Crossbody', 'ti-shopping-bag'], ['backpacks', 'bags', 'Backpacks', 'ti-backpack'], ['sleeves', 'bags', 'Laptop Sleeves', 'ti-device-laptop'],
    ['coffee', 'kitchen', 'Coffee & Tea', 'ti-coffee'], ['cookware', 'kitchen', 'Cookware', 'ti-tools-kitchen-2'], ['appliances', 'kitchen', 'Appliances', 'ti-flame'],
    ['keyboards', 'acc', 'Keyboards', 'ti-keyboard'], ['mice', 'acc', 'Mice', 'ti-mouse'], ['cables', 'acc', 'Cables & Chargers', 'ti-plug'], ['stands', 'acc', 'Stands & Docks', 'ti-device-desktop'], ['gaming', 'acc', 'Gaming Gear', 'ti-device-gamepad-2', 'inactive'],
    ['lighting', 'home', 'Lighting', 'ti-bulb'], ['decor', 'home', 'Decor', 'ti-flower'], ['storage', 'home', 'Storage', 'ti-basket'], ['smarthome', 'home', 'Smart Home', 'ti-home-2', 'inactive'],
    ['yoga', 'fit', 'Yoga', 'ti-yoga'], ['strength', 'fit', 'Strength', 'ti-barbell'], ['recovery', 'fit', 'Recovery', 'ti-heartbeat'],
    ['skincare', 'beauty', 'Skincare', 'ti-droplet'], ['haircare', 'beauty', 'Haircare', 'ti-wind'],
    ['beverages', 'grocery', 'Beverages', 'ti-cup'], ['snacks', 'grocery', 'Snacks', 'ti-cookie'],
    ['action', 'cam', 'Action Cameras', 'ti-camera'], ['tripods', 'cam', 'Tripods', 'ti-viewfinder'],
];

// [id, name, country, website, founded, [from, to], featured, status, description]
const BRANDS: BrandRow[] = [
    ['auralis', 'Auralis', 'India', 'auralis.in', 2016, ['#0E8A9C', '#22B8CF'], true, 'active', 'Premium personal audio engineered in Bengaluru.'],
    ['chronos', 'Chronos', 'Japan', 'chronos.jp', 2012, ['#6d4aa8', '#a78bfa'], true, 'active', 'Smart wearables with precision Japanese sensors.'],
    ['terrae', 'Terrae', 'Italy', 'terrae.it', 2009, ['#b45a32', '#f0a27f'], false, 'active', 'Handcrafted bags and carry goods from Florence.'],
    ['kopi', 'Kopi & Co', 'Indonesia', 'kopi.co', 2014, ['#7a4b06', '#e8a93a'], true, 'active', 'Coffee gear and cookware for the home barista.'],
    ['keyforge', 'Keyforge', 'Germany', 'keyforge.de', 2011, ['#1f2937', '#4b5563'], false, 'active', 'Mechanical keyboards built to be typed on for a decade.'],
    ['nimbus', 'Nimbus', 'Taiwan', 'nimbus.tw', 2015, ['#2f6694', '#4f86b5'], false, 'active', 'Cables, chargers and desk accessories that just work.'],
    ['lumen', 'Lumen Home', 'Sweden', 'lumenhome.se', 2010, ['#c98a1b', '#f0c46a'], false, 'active', 'Scandinavian lighting with a warm, modern glow.'],
    ['vitalis', 'Vitalis', 'Australia', 'vitalis.com.au', 2013, ['#a8342a', '#e0583a'], true, 'active', 'Training equipment trusted by studios and athletes.'],
    ['dewdrop', 'Dewdrop', 'South Korea', 'dewdrop.kr', 2017, ['#c0577f', '#f472b6'], false, 'active', 'Skin-first beauty with clean, effective formulas.'],
    ['harvest', 'Harvest Lane', 'India', 'harvestlane.in', 2008, ['#4f7a2d', '#9bc65b'], false, 'active', 'Farm-fresh pantry staples, packed with care.'],
    ['aperture', 'Aperture', 'United States', 'aperture.co', 2012, ['#0b1424', '#1e3a5f'], false, 'active', 'Action cameras and rigs for adventure creators.'],
    ['soundnest', 'Soundnest', 'China', 'soundnest.cn', 2010, ['#475569', '#94a3b8'], false, 'inactive', 'Value audio range, being phased out of the catalogue.'],
];

const COLORS: [string, string][] = [
    ['Black', '#1f2937'], ['White', '#f8fafc'], ['Silver', '#cbd5e1'], ['Midnight Blue', '#1e3a8a'],
    ['Forest Green', '#166534'], ['Rose Gold', '#e8b4a0'], ['Sand', '#d6c3a1'], ['Crimson', '#b91c1c'],
];
const ATTRS: AttrRow[] = [
    ['size', 'Size', 'button', 'ti-ruler-2', ['XS', 'S', 'M', 'L', 'XL', 'XXL'], { filterable: true }],
    ['color', 'Color', 'swatch', 'ti-palette', COLORS, { filterable: true }],
    ['material', 'Material', 'dropdown', 'ti-layers-intersect', ['Cotton', 'Leather', 'Rattan', 'Stainless Steel', 'Silicone', 'Bamboo', 'Ceramic', 'Linen'], { variants: false }],
    ['storage', 'Storage', 'button', 'ti-database', ['64GB', '128GB', '256GB', '512GB'], {}],
    ['connect', 'Connectivity', 'dropdown', 'ti-bluetooth', ['Bluetooth 5.3', 'Wi-Fi 6', 'USB-C', 'Wired 3.5mm'], { variants: false }],
    ['capacity', 'Capacity', 'button', 'ti-bottle', ['250ml', '500ml', '1L', '2L'], {}],
    ['switch', 'Switch Type', 'dropdown', 'ti-keyboard', ['Red', 'Brown', 'Blue'], {}],
    ['flavor', 'Flavor', 'dropdown', 'ti-cookie', ['Choco Brownie', 'Peanut Butter', 'Berry Crunch', 'Salted Caramel'], {}],
    ['pack', 'Pack Size', 'button', 'ti-packages', ['Single', 'Pack of 2', 'Pack of 4'], { filterable: false }],
];

// name, cat, sub, brand, price, compare, cost, status, rating, reviews, sold/month, image, stock [main, mall, airport, online], reorder, options
const PRODUCTS: ProductRow[] = [
    ['Wireless Earbuds Pro', 'audio', 'earbuds', 'auralis', 3499, 4299, 1650, 'active', 4.7, 2140, 214, 'wireless-earbuds.jpg', [86, 34, 12, 120], 40, { v: [['color', ['Black', 'White', 'Midnight Blue']]], tags: ['bestseller', 'wireless', 'anc'] }],
    ['Smart Watch Series 5', 'wear', 'watches', 'chronos', 12999, 14999, 7200, 'active', 4.6, 1380, 168, 'smart-watch.jpg', [22, 9, 6, 48], 20, { v: [['color', ['Black', 'Silver', 'Rose Gold']], ['size', ['M', 'L']]], tags: ['bestseller', 'smartwatch', 'amoled'] }],
    ['Rattan Crossbody Bag', 'bags', 'crossbody', 'terrae', 2450, 2950, 1100, 'active', 4.5, 860, 131, 'rattan-bag.jpg', [31, 14, 0, 26], 20, { v: [['color', ['Sand', 'Black', 'Crimson']]], tags: ['handmade', 'summer'] }],
    ['Pour-over Coffee Set', 'kitchen', 'coffee', 'kopi', 3150, null, 1380, 'active', 4.9, 420, 58, 'pour-over-coffee.jpg', [18, 6, 0, 22], 15, { v: [['capacity', ['500ml', '1L']]], tags: ['coffee', 'gift'] }],
    ['Mechanical Keyboard TKL', 'acc', 'keyboards', 'keyforge', 5600, 6400, 2900, 'active', 4.8, 590, 52, 'backlit-keyboard.jpg', [14, 0, 3, 9], 12, { v: [['switch', ['Red', 'Brown', 'Blue']], ['color', ['Black', 'White']]], tags: ['rgb', 'hot-swap'] }],
    ['USB-C Fast Charging Cable', 'acc', 'cables', 'nimbus', 449, 599, 140, 'active', 4.4, 3120, 342, 'usb-c-cable.jpg', [220, 90, 60, 310], 150, { tags: ['usb-c', '1m'] }],
    ['Wireless Mouse', 'acc', 'mice', 'nimbus', 1299, 1599, 520, 'active', 4.3, 740, 96, 'wireless-mouse.jpg', [2, 1, 0, 0], 25, { tags: ['wireless', 'ergonomic'] }],
    ['Noise-Cancelling Headphones', 'audio', 'headphones', 'auralis', 8999, 10999, 4300, 'active', 4.6, 980, 74, 'headphones.jpg', [27, 11, 5, 34], 18, { v: [['color', ['Black', 'Silver']]], tags: ['anc', 'over-ear'] }],
    ['Portable Bluetooth Speaker', 'audio', 'speakers', 'auralis', 2799, 3499, 1250, 'active', 4.5, 1240, 112, 'bluetooth-speaker.jpg', [40, 18, 9, 52], 25, { tags: ['waterproof', 'bass'] }],
    ['Fitness Band Lite', 'wear', 'bands', 'chronos', 1999, 2499, 880, 'active', 4.2, 2210, 188, 'fitness-band.jpg', [64, 20, 15, 80], 40, { v: [['color', ['Black', 'Midnight Blue', 'Crimson']]], tags: ['fitness', 'heart-rate'] }],
    ['Silicone Watch Strap', 'wear', 'straps', 'chronos', 599, 799, 150, 'active', 4.3, 1650, 236, 'watch-strap.jpg', [120, 40, 30, 160], 90, { v: [['color', ['Black', 'Forest Green', 'Crimson', 'Sand']], ['size', ['S', 'M', 'L']]], tags: ['strap', 'sport'] }],
    ['Canvas Laptop Backpack', 'bags', 'backpacks', 'terrae', 2999, 3799, 1300, 'active', 4.5, 610, 64, 'laptop-backpack.jpg', [19, 8, 6, 25], 20, { v: [['color', ['Black', 'Midnight Blue', 'Forest Green']]], tags: ['travel', 'laptop'] }],
    ['Padded Laptop Sleeve 14"', 'bags', 'sleeves', 'terrae', 1199, 1499, 420, 'active', 4.4, 380, 48, 'laptop-bag.jpg', [45, 12, 8, 38], 25, { tags: ['laptop', 'protective'] }],
    ['Ceramic Dripper Mug', 'kitchen', 'coffee', 'kopi', 799, null, 260, 'active', 4.7, 290, 41, 'ceramic-mug.jpg', [66, 20, 0, 44], 30, { tags: ['ceramic', 'gift'] }],
    ['Stainless Steel Cookware Set', 'kitchen', 'cookware', 'kopi', 6499, 7999, 3300, 'draft', 0, 0, 0, 'saucepan.jpg', [12, 0, 0, 9], 8, { tags: ['induction', '5-piece'] }],
    ['Smart Food Processor', 'kitchen', 'appliances', 'kopi', 5499, 6999, 3100, 'active', 4.4, 510, 36, 'food-processor.jpg', [9, 4, 0, 17], 10, { tags: ['food-processor', 'smart'] }],
    ['LED Desk Lamp', 'home', 'lighting', 'lumen', 1899, 2399, 720, 'active', 4.6, 330, 44, 'desk-lamp.jpg', [23, 10, 0, 19], 20, { tags: ['led', 'dimmable'] }],
    ['Linen Cushion Cover Set', 'home', 'decor', 'lumen', 899, 1199, 310, 'active', 4.3, 270, 52, 'cushion.jpg', [74, 28, 0, 60], 40, { v: [['color', ['Sand', 'Forest Green', 'Midnight Blue']]], tags: ['linen', 'set-of-2'] }],
    ['Bamboo Storage Basket', 'home', 'storage', 'lumen', 1299, null, 480, 'active', 4.5, 140, 0, 'woven-basket.jpg', [0, 0, 0, 0], 12, { tags: ['bamboo', 'eco'] }],
    ['Yoga Mat Pro 6mm', 'fit', 'yoga', 'vitalis', 1799, 2299, 700, 'active', 4.7, 720, 88, 'yoga-mat.jpg', [58, 22, 0, 64], 30, { v: [['color', ['Forest Green', 'Midnight Blue', 'Crimson']]], tags: ['non-slip', 'eco'] }],
    ['Adjustable Dumbbell Pair', 'fit', 'strength', 'vitalis', 6999, 8499, 3900, 'active', 4.6, 260, 18, 'weight-plate.jpg', [3, 0, 0, 3], 10, { tags: ['strength', 'home-gym'] }],
    ['Foam Roller', 'fit', 'recovery', 'vitalis', 999, 1299, 360, 'active', 4.4, 310, 33, 'foam-roller.jpg', [34, 12, 0, 28], 20, { tags: ['recovery'] }],
    ['Vitamin C Serum 30ml', 'beauty', 'skincare', 'dewdrop', 1299, 1599, 410, 'active', 4.8, 1420, 126, 'serum-bottle.jpg', [42, 16, 0, 70], 40, { tags: ['serum', 'glow'] }],
    ['Argan Hair Oil 100ml', 'beauty', 'haircare', 'dewdrop', 699, 899, 210, 'active', 4.5, 860, 94, 'amber-dropper.jpg', [58, 20, 10, 66], 40, { tags: ['hair', 'argan'] }],
    ['Organic Green Tea (50 bags)', 'grocery', 'beverages', 'harvest', 449, null, 170, 'active', 4.6, 1180, 162, 'green-tea.jpg', [140, 48, 36, 150], 100, { tags: ['organic', 'tea'] }],
    ['Protein Bar Pack (12)', 'grocery', 'snacks', 'harvest', 1199, 1399, 640, 'active', 4.4, 980, 142, 'granola-bar.jpg', [90, 30, 45, 100], 70, { v: [['flavor', ['Choco Brownie', 'Peanut Butter', 'Berry Crunch']]], tags: ['protein', 'snack'] }],
    ['4K Action Camera', 'cam', 'action', 'aperture', 18500, 21999, 11200, 'active', 4.5, 230, 22, 'action-camera.jpg', [8, 3, 0, 12], 6, { tags: ['4k', 'waterproof'] }],
    ['Carbon Fibre Tripod', 'cam', 'tripods', 'aperture', 3299, null, 1500, 'draft', 0, 0, 0, 'tripod.jpg', [0, 0, 0, 0], 8, { tags: ['tripod', 'carbon'] }],
    ['Almond Milk 1L', 'grocery', 'beverages', 'harvest', 189, null, 96, 'active', 4.2, 410, 205, 'milk-glasses.jpg', [200, 60, 40, 0], 120, { tags: ['plant-based', 'vegan'] }],
    ['Wired Earphones Classic', 'audio', 'earbuds', 'soundnest', 499, 699, 180, 'archived', 3.9, 1960, 0, 'wired-earphones.jpg', [0, 0, 0, 0], 0, { tags: ['wired'] }],
];

const REVIEWERS: [string, string, string | null][] = [
    ['Vikram Singh', 'Mumbai', 'avatar-05.jpg'], ['Meera Iyer', 'Chennai', 'avatar-02.jpg'], ['Ananya Rao', 'Bengaluru', 'avatar-04.jpg'],
    ['Rohan Mehta', 'Pune', 'avatar-03.jpg'], ['Kavya Nair', 'Kochi', 'avatar-06.jpg'], ['Arjun Kapoor', 'Delhi', null],
    ['Sneha Patel', 'Ahmedabad', null], ['Imran Sheikh', 'Hyderabad', null], ['Divya Menon', 'Thiruvananthapuram', null],
    ['Karthik Raj', 'Coimbatore', null], ['Pooja Verma', 'Jaipur', null], ['Aditya Joshi', 'Nagpur', null], ['Neha Gupta', 'Lucknow', null], ['Sandeep Rao', 'Mysuru', null],
];
const REVIEW_TEXT: Record<string, string[]> = {
    audio: ['Crisp, punchy sound and the battery easily lasts the week.', 'Sound is good but the case feels a little plasticky for the price.', 'The left side keeps disconnecting after a couple of weeks.'],
    wear: ['Accurate tracking and a gorgeous display. I wear it every single day.', 'Nice looks, though I wish the battery lasted a bit longer.', 'The strap came loose within a month. Disappointed.'],
    bags: ['Beautifully made and holds everything I need. Already got compliments!', 'Lovely design, but the zip is a little stiff at first.', 'Stitching started fraying after two weeks of daily use.'],
    kitchen: ['Makes a café-quality cup at home. Worth every rupee.', 'Works well, just a bit fiddly to clean.', 'Arrived with a chip and the replacement took ages.'],
    acc: ['Solid build and super responsive. Setup took under a minute.', 'Does the job, although it is louder than I expected.', 'Stopped working after three weeks of regular use.'],
    home: ['Looks even better in person and was easy to set up.', 'Good quality, but the colour is slightly off from the photos.', 'Smaller than I expected for the price.'],
    fit: ['Great grip and cushioning, perfect for my daily routine.', 'Good product, but it had a strong smell at first.', 'Started peeling after a few weeks of use.'],
    beauty: ['Visible glow in two weeks and it absorbs really quickly.', 'Nice texture, though the fragrance is a bit strong for me.', 'Caused mild irritation on my skin, sadly.'],
    grocery: ['Fresh, tasty and the packaging is great. Reordering already!', 'Tastes good but a little pricey for the quantity.', 'The package was damaged when it arrived.'],
    cam: ['Stunning footage and the stabilisation is superb.', 'Great image quality, but the battery drains fast in 4K.', 'The mount broke on the very first trip.'],
};
const REVIEW_TITLE: Record<'pos' | 'mid' | 'neg', string[]> = {
    pos: ['Absolutely love it', 'Worth every rupee', 'Exceeded my expectations', 'Great quality', 'Highly recommended'],
    mid: ['Good, but not perfect', 'Decent for the price', 'Does the job'],
    neg: ['Not as described', 'Disappointed', 'Would not buy again'],
};
const REPLIES: string[] = [
    'Thank you for the kind words! We are delighted you love it.',
    'We are sorry about this. Please write to support and we will make it right.',
    'Thanks for the detailed feedback. We have shared it with our product team.',
];

const SUB_ICON_MAP: Record<string, string> = Object.fromEntries(SUBS.map(s => [s[0], s[3]]));
export const SUB_ICON: Record<string, string> = SUB_ICON_MAP;

export function slug(s: string): string { return String(s).toLowerCase().replace(/&/g, ' and ').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, ''); }

function variantCode(options: Record<string, string>): string {
    return Object.values(options).map(v => String(v).replace(/[^A-Za-z0-9]/g, '').slice(0, 3).toUpperCase()).join('-');
}
export function combos(spec: [string, string[]][]): Record<string, string>[] {
    return spec.reduce<Record<string, string>[]>((acc, [a, vals]) => acc.flatMap(c => vals.map(v => ({ ...c, [a]: v }))), [{}]);
}

function buildSeed(): CatalogDb {
    const now = Date.now();
    const rng = rngFrom(20260611);
    const seq: Record<SeqKind, number> = { product: 1031, move: 2061, po: 3407, review: 5001, variant: 9001 };

    const categories: Category[] = CATS.map((c, i) => ({ id: 'cat-' + c[0], name: c[1], slug: slug(c[1]), icon: c[2], tone: c[3], desc: c[4], status: 'active', featured: c[5], menu: true, order: i, seoTitle: '', seoDesc: '', createdAt: new Date(now - (200 - i * 9) * DAY).toISOString() }));
    const subs: SubCategory[] = SUBS.map((s, i) => ({ id: 'sub-' + s[0], catId: 'cat-' + s[1], name: s[2], slug: slug(s[2]), icon: s[3], status: s[4] === 'inactive' ? 'inactive' : 'active', desc: '', createdAt: new Date(now - (150 - i * 4) * DAY).toISOString() }));
    const brands: Brand[] = BRANDS.map((b, i) => ({ id: 'br-' + b[0], name: b[1], slug: slug(b[1]), country: b[2], website: b[3], founded: b[4], from: b[5][0], to: b[5][1], featured: b[6], status: b[7], desc: b[8], logo: '', createdAt: new Date(now - (300 - i * 12) * DAY).toISOString() }));
    const attributes: Attribute[] = ATTRS.map(a => ({
        id: 'attr-' + a[0], name: a[1], type: a[2], icon: a[3], variants: a[5].variants !== false, filterable: a[5].filterable !== false, visible: true, required: false,
        values: a[4].map((v, j): AttributeValue => Array.isArray(v) ? { id: `${a[0]}-${j}`, label: v[0], hex: v[1] } : { id: `${a[0]}-${j}`, label: v }),
    }));
    const sets: AttributeSet[] = [
        { id: 'set-wear', name: 'Wearables & Straps', attrs: ['attr-color', 'attr-size', 'attr-material'] },
        { id: 'set-elec', name: 'Electronics', attrs: ['attr-color', 'attr-storage', 'attr-connect'] },
        { id: 'set-kitchen', name: 'Kitchen & Dining', attrs: ['attr-capacity', 'attr-material', 'attr-color'] },
        { id: 'set-food', name: 'Food & Grocery', attrs: ['attr-flavor', 'attr-pack'] },
    ];

    const products: Product[] = [];
    const variants: Variant[] = [];
    PRODUCTS.forEach((r, i) => {
        const [name, cat, sub, brand, price, compare, cost, status, rating, reviews, sold, image, stock, reorder, opt] = r;
        const catRow = CATS.find(c => c[0] === cat) as CatRow;
        const id = 'P-' + (1001 + i);
        const sku = `${CAT_CODE[cat]}-${sub.slice(0, 2).toUpperCase()}-${204 + i * 7}`;
        const p: Product = {
            id, sku, name, slug: slug(name), catId: 'cat-' + cat, subId: 'sub-' + sub, brandId: 'br-' + brand,
            price, compare, cost, status, rating, reviews, sold,
            image: image || '', images: [],
            icon: SUB_ICON_MAP[sub] || catRow[2], tone: catRow[3], tags: opt.tags || [],
            desc: `<p>${name}. ${catRow[6]}</p><ul><li>Quality checked before dispatch</li><li>Easy 7-day returns</li><li>Backed by a 1-year brand warranty</li></ul>`,
            barcode: '890' + String(Math.floor(rng() * 1e10)).padStart(10, '0'),
            reorder, taxClass: 'gst-18', weight: Math.round((0.1 + rng() * 2.4) * 100) / 100, dims: [Math.round(8 + rng() * 25), Math.round(6 + rng() * 20), Math.round(3 + rng() * 14)], shipClass: 'standard',
            seo: { title: '', desc: '' }, channels: { pos: true, online: status === 'active', market: false },
            createdAt: new Date(now - (180 - i * 5) * DAY).toISOString(), updatedAt: new Date(now - Math.floor(rng() * 20) * DAY - Math.floor(rng() * 20) * HOUR).toISOString(),
        };
        if (opt.v) {
            const list = combos(opt.v);
            const cols = [0, 1, 2, 3].map(k => splitInt(stock[k], list.length, rng));
            list.forEach((options, k) => {
                variants.push({
                    id: 'V-' + (seq.variant++), productId: id, options, sku: `${sku}-${variantCode(options)}`,
                    price: price + (k % 3 === 2 ? Math.round(price * 0.04 / 10) * 10 : 0), barcode: '890' + String(Math.floor(rng() * 1e10)).padStart(10, '0'), status: 'active',
                    outlets: { main: cols[0][k], mall: cols[1][k], airport: cols[2][k], online: cols[3][k] }, reorder: Math.max(2, Math.round(reorder / list.length)),
                });
            });
        } else {
            p.outlets = { main: stock[0], mall: stock[1], airport: stock[2], online: stock[3] };
        }
        products.push(p);
    });
    // a handful of recent additions, so "new this month" has something to show
    [23, 25, 26, 28].forEach((i, k) => { products[i].createdAt = new Date(now - (3 + k * 6) * DAY).toISOString(); });

    const live = products.filter(p => p.status === 'active');
    const reviews: Review[] = [];
    const statuses = ['approved', 'approved', 'approved', 'approved', 'approved', 'approved', 'pending', 'pending', 'flagged', 'rejected'];
    for (let i = 0; i < 46; i++) {
        const p = i < 12 ? live[i % live.length] : pick(rng, live);
        const roll = rng();
        const rating = roll < 0.5 ? 5 : roll < 0.76 ? 4 : roll < 0.88 ? 3 : roll < 0.94 ? 2 : 1;
        const band = rating >= 4 ? 0 : rating === 3 ? 1 : 2;
        const who = REVIEWERS[i % REVIEWERS.length];
        const status = i < 6 ? 'pending' : pick(rng, statuses);
        const replied = status === 'approved' && rng() < 0.3;
        reviews.push({
            id: 'R-' + (5001 + i), productId: p.id, name: who[0], city: who[1], avatar: who[2] || '',
            rating, title: pick(rng, REVIEW_TITLE[(['pos', 'mid', 'neg'] as const)[band]]), body: REVIEW_TEXT[p.catId.slice(4)][band],
            date: new Date(now - (i < 6 ? i * 5 * HOUR + HOUR : (i - 4) * 14 * HOUR + Math.floor(rng() * 10) * HOUR)).toISOString(),
            status, verified: rng() < 0.82, helpful: Math.floor(rng() * 48), photos: rng() < 0.2 ? 1 + Math.floor(rng() * 3) : 0,
            reply: replied ? { text: REPLIES[band], at: new Date(now - (i - 2) * 12 * HOUR).toISOString() } : null,
            flagReason: status === 'flagged' ? pick(rng, ['Contains contact details', 'Possible spam', 'Offensive language']) : '',
        });
    }
    reviews.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

    // stock movements, newest first
    const skuOf = (name: string, k = 0): { sku: string; name: string } => {
        const p = products.find(x => x.name === name) as Product;
        const vs = variants.filter(v => v.productId === p.id);
        return { sku: vs.length ? vs[k % vs.length].sku : p.sku, name: p.name };
    };
    const M: [number, string, string, number, number, string, string, string, string][] = [
        [0.6, 'sale', 'Wireless Earbuds Pro', 0, -2, 'online', '', 'ORD-1048', 'Online orders'],
        [1.4, 'sale', 'Smart Watch Series 5', 1, -1, 'main', '', 'ORD-1047', 'Front counter'],
        [2.2, 'receive', 'USB-C Fast Charging Cable', 0, 120, 'main', '', 'PO-3391', 'Supplier delivery'],
        [3.5, 'sale', 'Mechanical Keyboard TKL', 2, -1, 'mall', '', 'ORD-1045', 'Mall counter'],
        [5, 'transfer', 'Yoga Mat Pro 6mm', 0, 30, 'main', 'mall', 'TR-118', 'Weekend demand at the mall'],
        [7, 'damage', 'LED Desk Lamp', 0, -3, 'main', '', 'ADJ-045', 'Damaged in handling'],
        [9, 'sale', 'Vitamin C Serum 30ml', 0, -4, 'online', '', 'ORD-1041', 'Online orders'],
        [12, 'receive', 'Silicone Watch Strap', 0, 60, 'main', '', 'PO-3394', 'Supplier delivery'],
        [15, 'return', 'Noise-Cancelling Headphones', 0, 1, 'online', '', 'RET-212', 'Customer return, resellable'],
        [20, 'adjust', 'Foam Roller', 0, 2, 'main', '', 'ADJ-044', 'Cycle count correction'],
        [26, 'sale', 'Protein Bar Pack (12)', 1, -12, 'online', '', 'ORD-1032', 'Bulk order'],
        [30, 'transfer', 'Organic Green Tea (50 bags)', 0, 40, 'main', 'airport', 'TR-117', 'Restock airport kiosk'],
        [38, 'sale', 'Canvas Laptop Backpack', 1, -2, 'main', '', 'ORD-1028', 'Front counter'],
        [44, 'damage', 'Almond Milk 1L', 0, -6, 'main', '', 'ADJ-043', 'Packaging leak'],
        [52, 'receive', 'Wireless Mouse', 0, 40, 'main', '', 'PO-3388', 'Supplier delivery'],
        [60, 'sale', 'Wireless Mouse', 0, -38, 'online', '', 'ORD-1019', 'Flash sale'],
        [74, 'adjust', 'Argan Hair Oil 100ml', 0, -2, 'mall', '', 'ADJ-042', 'Shelf recount'],
        [90, 'return', 'Rattan Crossbody Bag', 1, 1, 'main', '', 'RET-209', 'Exchange'],
        [110, 'receive', 'Adjustable Dumbbell Pair', 0, 12, 'main', '', 'PO-3382', 'Supplier delivery'],
        [140, 'sale', 'Adjustable Dumbbell Pair', 0, -9, 'online', '', 'ORD-0998', 'Online orders'],
    ];
    const movements: Movement[] = M.map((m, i) => {
        const s = skuOf(m[2], m[3]);
        return { id: 'MV-' + (2060 - i), t: new Date(now - m[0] * HOUR).toISOString(), type: m[1], sku: s.sku, name: s.name, qty: m[4], outlet: m[5], to: m[6], ref: m[7], note: m[8], by: m[1] === 'sale' ? 'POS' : 'Admin' };
    });

    const po = (id: string, supplier: string, status: string, daysAgo: number, items: [string, number, number][]): PurchaseOrder => ({ id, supplier, status, createdAt: new Date(now - daysAgo * DAY).toISOString(), items: items.map(([n, k, qty]) => { const s = skuOf(n, k); const p = products.find(x => x.name === n) as Product; return { sku: s.sku, name: n, qty, cost: p.cost }; }) });
    const pos: PurchaseOrder[] = [
        po('PO-3406', 'Nimbus Distribution', 'ordered', 1, [['Wireless Mouse', 0, 100]]),
        po('PO-3405', 'Vitalis Fitness Pvt Ltd', 'ordered', 3, [['Adjustable Dumbbell Pair', 0, 20], ['Yoga Mat Pro 6mm', 1, 40]]),
        po('PO-3394', 'Chronos Japan KK', 'received', 9, [['Silicone Watch Strap', 0, 60]]),
        po('PO-3391', 'Nimbus Distribution', 'received', 11, [['USB-C Fast Charging Cable', 0, 120]]),
    ];
    return { v: 1, imgv: 1, seq, categories, subs, brands, attributes, sets, products, variants, reviews, movements, pos };
}

/* ---------------- persistence ---------------- */
/* Catalogs saved before the bundled photos shipped have empty images on the seeded products. Fill those once,
   matched by seeded id, then flag the record so a photo the user later removes stays removed. */
function backfillImages(d: CatalogDb): CatalogDb {
    if (d.imgv >= 1) return d;
    PRODUCTS.forEach((r, i) => {
        const p = r[11] ? (d.products || []).find(x => x.id === 'P-' + (1001 + i)) : undefined;
        if (p && !p.image) p.image = r[11];
        if (p && p.name === 'Smart Air Fryer 4L') { p.name = r[0]; p.slug = slug(r[0]); p.tags = (p.tags || []).map(t => t === 'air-fryer' ? 'food-processor' : t); }
    });
    d.imgv = 1;
    try { localStorage.setItem(KEY, JSON.stringify(d)); } catch { /* the backfill still applies for this page view */ }
    return d;
}
/** The Zenara brand was retired: take it out of data saved by earlier versions and hand its products to Lumen Home. */
function dropRetiredBrands(d: CatalogDb): CatalogDb {
    if (!d.brands.some(b => b.id === 'br-zenara')) return d;
    d.products.forEach(p => { if (p.brandId === 'br-zenara') p.brandId = 'br-lumen'; });
    d.brands = d.brands.filter(b => b.id !== 'br-zenara');
    try { localStorage.setItem(KEY, JSON.stringify(d)); } catch { /* storage unavailable */ }
    return d;
}
/* Enough history for every product's details page, so none of its cards is empty: at least 3 approved reviews (except drafts,
   which are not on sale yet) and 3 stock movements per product. Runs on the seed and once on saved catalogs (flag fillv);
   it only adds records, never edits the user's. */
const PRAISE: string[] = [
    'Delivered a day early and packed really well. Very happy with it.', 'Exactly as shown in the photos, and the quality feels premium.',
    'Bought it as a gift and they loved it. Will order again.', 'Third purchase from this store and never had a problem.',
    'Great value for money compared with other shops.', 'Using it every day for a month now and it still feels brand new.',
];
function fillHistory(d: CatalogDb): CatalogDb {
    if ((d.fillv ?? 0) >= 1) return d;
    const rng = rngFrom(4242), now = Date.now();
    let rid = Math.max(6001, ...d.reviews.map(r => parseInt(String(r.id).replace(/\D/g, ''), 10) + 1 || 0));
    d.seq.move = Math.max(d.seq.move || 0, ...d.movements.map(m => parseInt(String(m.id).replace(/\D/g, ''), 10) + 1 || 0));
    d.products.forEach((p, pi) => {
        const texts = REVIEW_TEXT[String(p.catId).slice(4)] || REVIEW_TEXT.acc;
        if (p.status !== 'draft') {
            const mine = d.reviews.filter(r => r.productId === p.id && r.status === 'approved');
            for (let n = mine.length; n < 3; n++) {
                const rating = n === 0 ? 5 : n === 1 ? (p.rating >= 4.4 ? 5 : 4) : (p.rating >= 4 ? 4 : 3);
                const who = REVIEWERS[(pi * 3 + n + 5) % REVIEWERS.length], at = now - (5 + ((pi * 7 + n * 13) % 52)) * DAY - Math.floor(rng() * 20) * HOUR;
                const body = n === 0 && !mine.some(r => r.body === texts[0]) ? texts[0] : rating === 3 ? texts[1] : PRAISE[(pi + n) % PRAISE.length];
                d.reviews.push({
                    id: 'R-' + rid++, productId: p.id, name: who[0], city: who[1], avatar: who[2] || '', rating,
                    title: pick(rng, REVIEW_TITLE[rating >= 4 ? 'pos' : 'mid']), body, date: new Date(at).toISOString(), status: 'approved',
                    verified: rng() < 0.85, helpful: Math.floor(rng() * 30), photos: rng() < 0.15 ? 1 : 0,
                    reply: n === 0 && rng() < 0.45 ? { text: REPLIES[rating >= 4 ? 0 : 2], at: new Date(at + 6 * HOUR).toISOString() } : null, flagReason: '',
                });
            }
        }
        // stock history: a supplier delivery, a transfer to another outlet, a sale and a stock count
        const vs = d.variants.filter(v => v.productId === p.id), skus = vs.length ? vs.map(v => v.sku) : [p.sku];
        const plan: [string, number, number, string, string, string, string, string][] = [
            ['receive', 26, Math.max(6, p.reorder * 2), 'main', '', 'PO-' + (3300 + pi), 'Supplier delivery', 'Admin'],
            ['transfer', 17, Math.max(2, Math.round(p.reorder / 2)), 'main', pi % 2 ? 'online' : 'mall', 'TR-' + (60 + pi), 'Rebalanced for weekend demand', 'Admin'],
            ['sale', 4, -(1 + (pi % 2)), pi % 3 ? 'online' : 'mall', '', 'POS-' + (7100 + pi), '', 'POS'],
            ['adjust', 9, -1, 'airport', '', 'ADJ-' + (200 + pi), 'Stock count: one unit damaged', 'Admin'],
        ];
        const have = d.movements.filter(m => skus.includes(m.sku)).length;
        plan.slice(0, Math.max(0, 3 - have)).forEach(([type, days, qty, outlet, to, ref, note, by], n) => {
            const sku = skus[n % skus.length], v = vs[n % (vs.length || 1)];
            d.movements.push({ id: 'MV-' + d.seq.move++, t: new Date(now - days * DAY - ((pi * 5) % 11) * HOUR).toISOString(), type, sku, name: p.name + (v ? ' · ' + Object.values(v.options).join(' / ') : ''), qty, outlet, to, ref, note, by });
        });
    });
    d.reviews.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
    d.movements.sort((a, b) => new Date(b.t).getTime() - new Date(a.t).getTime());
    d.seq.review = Math.max(d.seq.review || 0, rid);
    d.fillv = 1;
    try { localStorage.setItem(KEY, JSON.stringify(d)); } catch { /* the fill still applies for this page view */ }
    return d;
}
function load(): CatalogDb {
    try {
        const raw = localStorage.getItem(KEY);
        if (raw) { const d = JSON.parse(raw) as CatalogDb | null; if (d && d.v === 1) return fillHistory(dropRetiredBrands(backfillImages(d))); }
    } catch { /* private mode or corrupt: fall back to the seed */ }
    return fillHistory(buildSeed());
}
export const db: CatalogDb = load();
/** Returns false when the browser refuses the write (quota exceeded, private mode); the change then lives for this page view only. */
export function save(): boolean { try { localStorage.setItem(KEY, JSON.stringify(db)); return true; } catch { return false; } }
/** Clears the catalog and the shop modules (orders, customers, payments, shipping, marketing) back to the seeded demo. */
export function resetDemo(): void { try { localStorage.removeItem(KEY); localStorage.removeItem('dreams-pos:shop:v1'); Object.keys(localStorage).filter(k => k.startsWith('dreams-pos:mod:')).forEach(k => localStorage.removeItem(k)); } catch { /* ignore */ } location.reload(); }
try { if (!localStorage.getItem(KEY)) save(); } catch { /* storage unavailable */ }

export function nextId(kind: SeqKind): string {
    const n = db.seq[kind]++;
    return { product: 'P-' + n, move: 'MV-' + n, po: 'PO-' + n, review: 'R-' + n, variant: 'V-' + n }[kind];
}
export function uid(prefix: string): string { return prefix + '-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5); }

/* ---------------- lookups ---------------- */
export const cat = (id: string): Category | undefined => db.categories.find(c => c.id === id);
export const sub = (id: string): SubCategory | undefined => db.subs.find(s => s.id === id);
export const brand = (id: string): Brand | undefined => db.brands.find(b => b.id === id);
export const product = (id: string): Product | undefined => db.products.find(p => p.id === id);
export const attr = (id: string): Attribute | undefined => db.attributes.find(a => a.id === id);
export const variantsOf = (pid: string): Variant[] => db.variants.filter(v => v.productId === pid);
export const subsOf = (cid: string): SubCategory[] => db.subs.filter(s => s.catId === cid);
export const outletName = (id: string): string => OUTLETS.find(o => o.id === id)?.name ?? id;

/* ---------------- stock maths ---------------- */
export const outletsTotal = (o?: StockLevels | null): number => OUTLETS.reduce((s, x) => s + ((o && o[x.id]) || 0), 0);
export function stockState(total: number, reorder: number): StockState { return total <= 0 ? 'out' : total <= reorder ? 'low' : 'ok'; }
export function productTotal(p: Product): number {
    const vs = variantsOf(p.id);
    return vs.length ? vs.reduce((s, v) => s + outletsTotal(v.outlets), 0) : outletsTotal(p.outlets);
}
export function enrich(p: Product): EnrichedProduct {
    const total = productTotal(p);
    const vs = variantsOf(p.id);
    return { ...p, total, state: stockState(total, p.reorder), revenue: p.sold * p.price, variantCount: vs.length, stockValue: total * p.cost };
}
export const allProducts = (): EnrichedProduct[] => db.products.map(enrich);
export const variantLabel = (v: Variant): string => Object.values(v.options).join(' / ');
/** Variant options are keyed by the attribute id without its "attr-" prefix, e.g. { color: 'Black', size: 'M' }. */
export const optKey = (attrId: string): string => String(attrId).replace(/^attr-/, '');
export const attrByKey = (key: string): Attribute | undefined => db.attributes.find(a => optKey(a.id) === key);
/** Order-independent identity of an option combination. */
export const comboKey = (options: Record<string, string>): string => Object.entries(options).sort(([a], [b]) => a.localeCompare(b)).map(([k, v]) => k + '=' + v).join('|');

/** One row per sellable SKU: every variant, or the product itself when it has none. */
export function skuItems(): SkuItem[] {
    const out: SkuItem[] = [];
    for (const p of db.products) {
        const vs = variantsOf(p.id);
        if (vs.length) {
            vs.forEach(v => out.push({ key: v.id, product: p, variant: v, sku: v.sku, name: p.name, label: variantLabel(v), outlets: v.outlets, reorder: v.reorder ?? Math.max(2, Math.round(p.reorder / vs.length)), cost: p.cost, price: v.price, sold: p.sold / vs.length }));
        } else {
            out.push({ key: p.id, product: p, variant: null, sku: p.sku, name: p.name, label: '', outlets: p.outlets || (p.outlets = { main: 0, mall: 0, airport: 0, online: 0 }), reorder: p.reorder, cost: p.cost, price: p.price, sold: p.sold });
        }
    }
    return out;
}
export function findItem(sku: string): SkuItem | undefined { return skuItems().find(i => i.sku === sku); }

/** Set a SKU's total by adding the difference to Main Store, or taking it from the busiest outlets first. */
export function setItemTotal(outlets: StockLevels, newTotal: number): void {
    let diff = newTotal - outletsTotal(outlets);
    if (diff >= 0) { outlets.main = (outlets.main || 0) + diff; return; }
    for (const id of ['main', 'online', 'mall', 'airport']) {
        const take = Math.min(outlets[id] || 0, -diff);
        outlets[id] = (outlets[id] || 0) - take; diff += take;
        if (!diff) break;
    }
}

export function logMove(m: Partial<Movement> & Pick<Movement, 'type' | 'sku' | 'name' | 'qty' | 'outlet'>): Movement {
    const rec: Movement = { id: nextId('move'), t: new Date().toISOString(), to: '', ref: '', note: '', by: 'Admin', ...m };
    db.movements.unshift(rec);
    if (db.movements.length > 300) db.movements.length = 300;
    return rec;
}

export function touch(p: Product): void { p.updatedAt = new Date().toISOString(); }

/** Remove a product and everything hanging off it. */
export function deleteProduct(id: string): void {
    db.products = db.products.filter(p => p.id !== id);
    db.variants = db.variants.filter(v => v.productId !== id);
    db.reviews = db.reviews.filter(r => r.productId !== id);
}
