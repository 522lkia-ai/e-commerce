/* Live checkout: the Overview canvas.

   A point-of-sale counter that rings up one bill after another, using real products from the catalog:
   1. Scan      Items wait on the counter, pass through a scan gate (laser sweep + beep) and fly onto the terminal's cart.
   2. Review    The terminal totals the bill: subtotal, optional coupon, GST 18% and the amount to charge.
   3. Pay       The payment device takes Card (tap), UPI (QR) or Cash (change due), rotating bill by bill.
   4. Approved  A "Payment successful" screen, a burst, and an "order" event on the canvas (the page bumps "Orders today").
   5. Receipt   The thermal printer prints the bill, which is then torn off while the next customer is already being scanned.
   Informative extras, fed by the real catalog and shop data: the customer (tier and reward points), stock left per line with a
   low-stock flag, a product card at the scan gate (SKU, price, stock), a live register card (sales, bills, average bill and the
   payment mix) and the latest orders with new bills sliding in.
   Wide cards show the scan gate, register card, terminal, payment device, printer and latest orders; mid cards drop the gate and the
   register card; narrow cards show the terminal only.
   Colours come from the page's CSS variables (gold in the light skin, teal in the dark skin).
   prefers-reduced-motion draws one still frame. One rAF loop, DPR capped at 2, paused off-screen and in hidden tabs.

   Usage: const scene = createPosScene(canvas);   scene.destroy();  */

export interface PosProduct { name: string; price: number; sold: number; image: string }
export interface PosCustomer { name: string; points: number; avatar: string }
export interface PosSceneOptions {
    /** Space kept free under the counter (the Overview puts its three stat cards there). */
    bottom?: number;
    /** Screen-reader summary element, updated every few seconds. */
    summaryEl?: HTMLElement | null;
    /** Current "Orders today" figure shown on the page. */
    getOrders: () => number;
    /** Called for every bill the scene pays (the page bumps "Orders today"). */
    onOrder: () => void;
    products: PosProduct[];
    customers: PosCustomer[];
}

interface Pic { img: HTMLImageElement | null; ok: boolean }
interface Prod { id: string; name: string; price: number; sold: number; sku: string; stock: number; reorder: number; img: HTMLImageElement | null; ok: boolean }
interface Cust { name: string; points: number; pic: Pic | null }
interface Line { p: Prod; qty: number; added: boolean; rowT: number; flash: number; beeped: boolean }
interface Bill {
    id: number; lines: Line[]; sub: number; coupon: number; gst: number; total: number; cust: Cust; points: number; method: string;
    phase: 'scan' | 'review' | 'pay' | 'ok'; t: number; subShown: number; couponShown: number; totalD: number; press: number; paid: boolean; rnd: () => number;
}
interface Hist { id: string; name: string; pic: Pic | null; items: number; total: number; method: string; ch: string; at: number; pos: number; fresh: number }
interface Print { b: Bill; t: number }
interface Spark { x: number; y: number; vx: number; vy: number; t: number; life: number; c: string; r: number }
interface Ring { x: number; y: number; t: number }
interface Rect { x: number; y: number; w: number; h: number }
interface Layout {
    mode: 'full' | 'mid' | 'compact'; compact: boolean; x0: number; x1: number; top: number; cY: number; slabH: number; yEnd: number; standH: number; rows: number; hasGate: boolean;
    term: Rect; scr: Rect; gate: { cx: number; w: number; h: number }; tile: number; slot: number; today: Rect; reader: Rect; printer: Rect; latest: Rect;
}
interface ListGeo { x: number; y: number; w: number; rh: number; hh: number; rpw?: number; rx?: number }
interface Palette { text: string; muted: string; line: string; surface: string; surface2: string; primary: string; primaryL: string; live: string; clay: string; dark: boolean; shadow: string; dev: string; dev2: string }


const TAU = Math.PI * 2;
const FONT = '"Google Sans Flex", system-ui, sans-serif';
const METHODS = ['Card', 'UPI', 'Cash'];
const PAYGW: Record<string, string> = { Card: 'Razorpay Cards', UPI: 'Razorpay UPI', Cash: 'POS counter' };
const MIX = [['UPI', '#4f86b5'], ['Card', '#c98a1b'], ['Cash', '#4f9a6a'], ['Other', '#8a5fb0']];
const SCAN_T = 1.15;          // seconds per item with the scan gate
const SCAN_T_SHORT = 0.8;     // without the gate
const REVIEW_T = 0.8, PAY_T = 2.3, OK_T = 1.25;
const GST = 0.18;
const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const ease = (t: number) => 1 - Math.pow(1 - clamp(t, 0, 1), 3);
const fmt = (n: number) => Math.round(n).toLocaleString('en-IN');
const inr = (n: number) => '₹' + fmt(n);
function rgb(c: string): number[] {
    c = (c || '').trim();
    let m = /^#([0-9a-f]{3})$/i.exec(c);
    if (m) return m[1].split('').map(x => parseInt(x + x, 16));
    m = /^#([0-9a-f]{6})/i.exec(c);
    if (m) { const hex = m[1]; return [0, 2, 4].map(i => parseInt(hex.slice(i, i + 2), 16)); }
    m = /rgba?\(\s*(\d+)[\s,]+(\d+)[\s,]+(\d+)/i.exec(c);
    return m ? [+m[1], +m[2], +m[3]] : [43, 34, 23];
}
const rgba = (c: string, a: number) => { const v = rgb(c); return 'rgba(' + v[0] + ',' + v[1] + ',' + v[2] + ',' + a + ')'; };
const mix = (a: string, b: string, t: number) => { const x = rgb(a), y = rgb(b); return 'rgb(' + x.map((v: number, i: number) => Math.round(lerp(v, y[i], t))).join(',') + ')'; };
function mulberry(a: number): () => number { return function () { a |= 0; a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

/* opts.bottom: space to keep free under the counter (the Overview puts its three stat cards there; a bare card passes a small value) */
export function createPosScene(canvas: HTMLCanvasElement, opts: PosSceneOptions): { destroy: () => void } {
    const bottomPad = typeof opts.bottom === 'number' ? opts.bottom : null;
    const ctx = canvas.getContext('2d') as CanvasRenderingContext2D;
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const sr = opts.summaryEl || null;
    const hasLS = 'letterSpacing' in ctx;

    let w = 0, h = 0, dpr = 1, raf = 0, last = 0, running = false, inView = true, queued = false, ready = false;
    let time = 0, srIn = 0, billNo = 0;
    let pool: Prod[] = [], bill: Bill = null as unknown as Bill, prints: Print[] = [], pal = {} as Palette;
    let custs: Cust[] = [], history: Hist[] = [], payMix: Record<string, number> = { UPI: 0, Card: 0, Cash: 0, Other: 0 };
    const shown = { bills: 0 };
    const sparks: Spark[] = [], rings: Ring[] = [];
    let L = {} as Layout;

    /* ================= helpers ================= */
    function setFont(size: number, weight: number, spacing?: number) {
        ctx.font = weight + ' ' + size + 'px ' + FONT;
        if (hasLS) ctx.letterSpacing = (spacing || 0) + 'px';
    }
    function txt(s: string, x: number, y: number, size: number, weight: number, color: string, align?: CanvasTextAlign, alpha?: number | null, spacing?: number) {
        setFont(size, weight, spacing);
        ctx.textAlign = align || 'left';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = color;
        ctx.globalAlpha = alpha == null ? 1 : alpha;
        ctx.fillText(s, x, y);
        ctx.globalAlpha = 1;
    }
    function measure(s: string, size: number, weight: number, spacing?: number) { setFont(size, weight, spacing); return ctx.measureText(s).width; }
    function fit(s: string, maxW: number, size: number, weight: number) {
        if (measure(s, size, weight, 0) <= maxW) return s;
        while (s.length > 1 && measure(s + '…', size, weight, 0) > maxW) s = s.slice(0, -1);
        return s.trim() + '…';
    }
    function rr(x: number, y: number, wd: number, ht: number, r: number) {
        r = Math.min(r, wd / 2, ht / 2);
        ctx.beginPath();
        ctx.moveTo(x + r, y);
        ctx.arcTo(x + wd, y, x + wd, y + ht, r);
        ctx.arcTo(x + wd, y + ht, x, y + ht, r);
        ctx.arcTo(x, y + ht, x, y, r);
        ctx.arcTo(x, y, x + wd, y, r);
        ctx.closePath();
    }
    function readPalette() {
        const cs = getComputedStyle(canvas);
        const v = (n: string, f: string) => cs.getPropertyValue(n).trim() || f;
        const dark = document.documentElement.dataset.theme === 'dark';
        pal = {
            shadow: dark ? 'rgba(0,0,0,0.55)' : 'rgba(70,45,10,0.22)', dev: dark ? '#1a2440' : '#2c2a29', dev2: dark ? '#2b3860' : '#46423f',
            text: v('--text', '#2b2217'), muted: v('--muted', '#7a6a55'), line: v('--line', '#ebe2cf'), surface: v('--surface', '#fffdf8'),
            surface2: v('--surface-2', '#faf5eb'), primary: v('--color-primary', '#c98a1b'), primaryL: v('--color-primary-light', '#e0a93e'),
            live: dark ? '#5cc28a' : '#3f9a68', clay: dark ? '#f08a66' : '#c0532f', dark: dark,
        };
    }
    /* "Orders today": read from the page (the live counter), so scene and overlay agree */
    const paidNow = (): number => {
        const n = opts.getOrders();
        return n > 0 ? n : 1268;
    };

    const ago = (ms: number) => { const s = Math.max(0, (Date.now() - ms) / 1000); return s < 60 ? 'just now' : s < 3600 ? Math.round(s / 60) + 'm ago' : s < 86400 ? Math.round(s / 3600) + 'h ago' : Math.round(s / 86400) + 'd ago'; };
    const tier = (pts: number) => (pts >= 1500 ? 'GOLD' : pts >= 600 ? 'SILVER' : 'MEMBER');
    function pic(url: string): Pic {
        const o: Pic = { img: null, ok: false };
        if (url) { const im = new Image(); im.decoding = 'async'; im.onload = function () { o.ok = true; if (!running && w) draw(); }; im.src = url; o.img = im; }
        return o;
    }
    function avatar(pc: Pic | null, name: string, x: number, y: number, r: number) {
        ctx.save();
        ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.clip();
        if (pc && pc.ok && pc.img) drawCover(pc.img, x - r, y - r, r * 2, r * 2);
        else { ctx.fillStyle = rgba(pal.primaryL, 0.35); ctx.fillRect(x - r, y - r, r * 2, r * 2); txt((name || '?').charAt(0), x, y + 0.5, r * 1.1, 800, pal.text, 'center'); }
        ctx.restore();
        ctx.lineWidth = 1.2; ctx.strokeStyle = pal.surface; ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.stroke();
    }
    function card(x: number, y: number, wd: number, ht: number) {
        ctx.save();
        ctx.shadowColor = pal.shadow; ctx.shadowBlur = 20; ctx.shadowOffsetY = 8;
        rr(x, y, wd, ht, 16); ctx.fillStyle = rgba(pal.surface, pal.dark ? 0.82 : 0.88); ctx.fill();
        ctx.restore();
        ctx.lineWidth = 1; ctx.strokeStyle = pal.line; rr(x, y, wd, ht, 16); ctx.stroke();
    }

    /* ================= catalog + shop data ================= */
    function adopt(p: PosProduct): Prod {
        const live: Prod = { id: p.name, name: p.name, price: p.price, sold: p.sold, sku: '', stock: 60, reorder: 10, img: null, ok: false };
        if (p.image) {
            const im = new Image();
            im.decoding = 'async';
            im.onload = function () { live.ok = true; if (!running && w) draw(); };
            im.src = p.image;
            live.img = im;
        }
        return live;
    }
    function loadCatalog(): void {
        // The template reads the catalog and shop stores; here a small local fixture (see data.ts) stands in for them.
        pool = opts.products.map(adopt);
        custs = opts.customers.map((c) => ({ name: c.name, points: c.points, pic: pic(c.avatar) }));
        const n = paidNow();
        history = [['Priya Nair', 'UPI', 2150, 2, 'Website'], ['Arjun Mehta', 'Card', 5999, 1, 'POS counter'], ['Sneha Rao', 'Cash', 1299, 3, 'Mobile app']].map((r, i) => ({ id: '#' + (n - i), name: r[0] as string, pic: custs.find((c) => c.name === r[0])?.pic ?? pic(''), items: r[3] as number, total: r[2] as number, method: r[1] as string, ch: r[4] as string, at: Date.now() - (i + 1) * 9 * 60000, pos: i, fresh: 0 }));
        payMix = { UPI: 41, Card: 33, Cash: 18, Other: 8 };
        shown.bills = paidNow();
        newBill();
        if (motion.matches) stillFrame();
        else if (w && !running) draw();
    }
    function drawCover(im: HTMLImageElement, x: number, y: number, wd: number, ht: number) {
        const s = Math.max(wd / im.naturalWidth, ht / im.naturalHeight), iw = wd / s, ih = ht / s;
        ctx.drawImage(im, (im.naturalWidth - iw) / 2, (im.naturalHeight - ih) / 2, iw, ih, x, y, wd, ht);
    }
    function thumb(p: { img: HTMLImageElement | null; ok: boolean; name: string }, x: number, y: number, size: number, r: number) {
        ctx.save();
        rr(x, y, size, size, r); ctx.clip();
        if (p.ok && p.img) drawCover(p.img, x, y, size, size);
        else { ctx.fillStyle = pal.surface2; ctx.fillRect(x, y, size, size); txt(p.name.charAt(0), x + size / 2, y + size / 2, size * 0.45, 800, rgba(pal.primary, 0.6), 'center'); }
        ctx.restore();
    }

    /* ================= layout ================= */
    function layout() {
        const mode = w >= 1000 ? 'full' : w >= 760 ? 'mid' : 'compact';
        const compact = mode === 'compact';
        const top = 54, bottom = bottomPad != null ? bottomPad : w < 640 ? 104 : 132;
        const x0 = 28, x1 = w - 28, Wd = x1 - x0, gap = 22;
        let yEnd = h - bottom - 2;
        const slabH = compact ? 30 : 42, standH = compact ? 18 : 28;
        const devH = clamp(compact ? 214 : 264, 180, yEnd - slabH - standH - (top + 6));
        // a phone-sized card is taller than the compact terminal needs: centre it instead of leaving a gap above
        if (compact) yEnd -= Math.max(0, Math.floor((yEnd - top - (devH + standH + slabH)) / 2) - 4);
        const cY = yEnd - slabH, termBottom = cY - standH;
        L = { mode: mode, compact: compact, x0: x0, x1: x1, top: top, cY: cY, slabH: slabH, yEnd: yEnd, standH: standH, rows: compact ? 3 : 4, hasGate: mode === 'full' } as Layout;
        let aw = 0, tw, cw = 0;
        if (mode === 'full') { aw = clamp(Wd * 0.22, 170, 270); tw = clamp(Wd * 0.38, 410, 470); cw = Wd - aw - tw - gap * 2; if (cw < 260) { tw -= 260 - cw; cw = 260; } }
        else if (mode === 'mid') { tw = clamp(Wd * 0.58, 380, 470); cw = Wd - tw - gap; }
        else tw = Math.min(w - 40, 420);
        const tx = mode === 'compact' ? (w - tw) / 2 : x0 + aw + (aw ? gap : 0);
        L.term = { x: tx, y: termBottom - devH, w: tw, h: devH };
        L.scr = { x: tx + 9, y: termBottom - devH + 9, w: tw - 18, h: devH - 18 };
        if (aw) {
            L.gate = { cx: x0 + aw - 70, w: 132, h: 122 };
            L.tile = 70;
            L.slot = 98;
            L.today = { x: x0, y: top + 4, w: aw, h: 108 };
        }
        if (cw) {
            const cx0 = tx + tw + gap, rdw = mode === 'full' ? 112 : 96, pw = mode === 'full' ? 132 : 112, between = 20;
            const used = rdw + between + pw, sx = cx0 + (cw - used) / 2;
            L.reader = { x: sx, y: cY - (mode === 'full' ? 176 : 160), w: rdw, h: mode === 'full' ? 170 : 154 };
            L.printer = { x: sx + rdw + between, y: cY - 54, w: pw, h: 54 };
            L.latest = { x: cx0, y: top + 4, w: Math.min(cw, 440), h: 88 };
        }
        readPalette();
    }

    /* ================= bill simulation ================= */
    function newBill() {
        if (!pool.length) return;
        const rnd = mulberry(Date.now() & 0xffff);
        const n = 2 + Math.floor(Math.random() * (L.rows - 1));
        const chosen = [];
        let guard = 0;
        while (chosen.length < n && guard++ < 40) {
            let tot = 0; pool.forEach(p => { tot += p.sold; });
            let r = Math.random() * tot, i = 0;
            while (i < pool.length - 1 && r > pool[i].sold) { r -= pool[i].sold; i++; }
            if (chosen.indexOf(pool[i]) < 0) chosen.push(pool[i]);
        }
        const lines = chosen.map(p => ({ p: p, qty: p.price < 3000 && Math.random() < 0.28 ? 2 : 1, added: false, rowT: 0, flash: 0, beeped: false }));
        const sub = lines.reduce((s, l) => s + l.p.price * l.qty, 0);
        const coupon = billNo % 3 === 1 ? Math.round(sub * 0.1 / 10) * 10 : 0;
        const gst = Math.round((sub - coupon) * GST);
        bill = {
            id: paidNow() + 1, lines: lines, sub: sub, coupon: coupon, gst: gst, total: sub - coupon + gst,
            cust: custs[Math.floor(Math.random() * custs.length)], points: 0,
            method: METHODS[billNo % METHODS.length], phase: 'scan', t: 0, subShown: 0, couponShown: 0, totalD: 0, press: 0, paid: false, rnd: rnd,
        };
        billNo++;
    }
    const scanT = () => (L.hasGate ? SCAN_T : SCAN_T_SHORT);
    function lineLive() {
        let s = 0;
        bill.lines.forEach(l => { if (l.added) s += l.p.price * l.qty; });
        return s;
    }
    function totalLive() {
        const sub = lineLive(), c = bill.phase === 'scan' ? 0 : bill.coupon;
        return sub - c + Math.round((sub - c) * GST);
    }
    function pay() {
        bill.paid = true;
        burst(L.reader ? L.reader.x + L.reader.w / 2 : L.scr.x + L.scr.w / 2, L.reader ? L.reader.y + 60 : L.scr.y + L.scr.h / 2, 18, [pal.live, pal.primaryL, '#fff']);
        opts.onOrder();
        bill.id = paidNow();
        bill.points = Math.round(bill.total / 100) * (bill.cust.points >= 1500 ? 2 : 1);
        payMix[bill.method]++;
        history.forEach(r => { r.fresh = 0; });
        history.unshift({ id: '#' + bill.id, name: bill.cust.name, pic: bill.cust.pic, items: bill.lines.reduce((s, l) => s + l.qty, 0), total: bill.total, method: bill.method, ch: 'POS counter', at: Date.now(), pos: -1, fresh: 1 });
        history = history.slice(0, 4);
        bill.lines.forEach(l => { l.p.stock = Math.max(0, l.p.stock - l.qty); });
        if (L.printer) prints.push({ b: bill, t: 0 });
    }
    function burst(x: number, y: number, n: number, colors: string[]) {
        for (let k = 0; k < n; k++) {
            const a = Math.random() * TAU, s = 70 + Math.random() * 170;
            sparks.push({ x: x, y: y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 90, t: 0, life: 0.7 + Math.random() * 0.5, c: colors[k % colors.length], r: 1.7 + Math.random() * 2 });
        }
    }
    function gatePoint() { return [L.gate.cx, L.cY - L.tile / 2 - 9]; }
    function rowCentre(k: number) {
        const g = listGeo();
        return [g.x + 22, g.y + k * g.rh + g.rh / 2];
    }
    function update(dt: number) {
        time += dt;
        if (!bill) return;
        bill.t += dt;
        const st = scanT();
        if (bill.phase === 'scan') {
            bill.lines.forEach(function (l, k) {
                const lt = bill.t - k * st;
                if (lt >= st * (L.hasGate ? 0.62 : 0.55) && !l.beeped) {
                    l.beeped = true;
                    const p = L.hasGate ? gatePoint() : rowCentre(k);
                    rings.push({ x: p[0], y: p[1], t: 0 });
                }
                if (lt >= st && !l.added) { l.added = true; l.flash = 1; }
            });
            if (bill.t >= bill.lines.length * st) { bill.phase = 'review'; bill.t = 0; }
        } else if (bill.phase === 'review') {
            if (bill.t >= REVIEW_T) { bill.phase = 'pay'; bill.t = 0; }
        } else if (bill.phase === 'pay') {
            bill.press = bill.t > 0.35 ? Math.min(1, (bill.t - 0.35) / 0.2) : 0;
            if (bill.t >= PAY_T) { bill.phase = 'ok'; bill.t = 0; pay(); }
        } else if (bill.phase === 'ok') {
            if (bill.t >= OK_T) newBill();
        }
        if (bill) {
            bill.lines.forEach(l => { if (l.added) l.rowT = Math.min(1, l.rowT + dt / 0.35); l.flash = Math.max(0, l.flash - dt * 1.6); });
            bill.totalD += (totalLive() - bill.totalD) * Math.min(1, dt * 8);
        }
        shown.bills += (paidNow() - shown.bills) * Math.min(1, dt * 5);
        history.forEach((r, i) => { r.pos += (i - r.pos) * Math.min(1, dt * 8); r.fresh = Math.max(0, r.fresh - dt * 0.35); });
        for (let i = prints.length - 1; i >= 0; i--) { prints[i].t += dt; if (prints[i].t > 5.2) prints.splice(i, 1); }
        for (let i = sparks.length - 1; i >= 0; i--) {
            const s = sparks[i];
            s.t += dt; s.vy += 420 * dt; s.x += s.vx * dt; s.y += s.vy * dt;
            if (s.t >= s.life) sparks.splice(i, 1);
        }
        for (let i = rings.length - 1; i >= 0; i--) { rings[i].t += dt / 0.7; if (rings[i].t >= 1) rings.splice(i, 1); }
    }

    /* ================= drawing: counter, stand, devices ================= */
    function drawCounter() {
        const y = L.cY, hgt = L.slabH, x = L.x0 - 8, wd = L.x1 - L.x0 + 16;
        ctx.save();
        ctx.shadowColor = pal.shadow; ctx.shadowBlur = 20; ctx.shadowOffsetY = 8;
        rr(x, y, wd, hgt, 14);
        const g = ctx.createLinearGradient(0, y, 0, y + hgt);
        g.addColorStop(0, mix(pal.surface, pal.primaryL, pal.dark ? 0.32 : 0.45)); g.addColorStop(1, mix(pal.surface, pal.primary, pal.dark ? 0.42 : 0.5));
        ctx.fillStyle = g; ctx.fill();
        ctx.restore();
        ctx.fillStyle = 'rgba(255,255,255,0.4)'; ctx.fillRect(x + 12, y + 1.5, wd - 24, 1.6);
        if (!L.compact) {
            const ty = y + hgt / 2 + 3, c = pal.dark ? 'rgba(255,255,255,0.8)' : 'rgba(60,35,5,0.72)';
            txt('REGISTER 01  ·  MAIN STORE  ·  CASHIER ADMIN', L.x0 + 10, ty, 10, 700, c, 'left', 1, 1.3);
            txt('Bills today ' + fmt(paidNow()) + '   ·   Avg. bill ₹2,060', L.x1 - 10, ty, 10.5, 700, c, 'right', 1, 0.4);
        }
    }
    function drawStand() {
        const t = L.term, cx = t.x + t.w / 2, y = t.y + t.h;
        const g = ctx.createLinearGradient(cx - 20, 0, cx + 20, 0);
        g.addColorStop(0, pal.dev); g.addColorStop(0.5, pal.dev2); g.addColorStop(1, pal.dev);
        ctx.fillStyle = g; rr(cx - 20, y - 4, 40, L.cY - y + 2, 6); ctx.fill();
        rr(cx - 62, L.cY - 11, 124, 11, 6); ctx.fillStyle = pal.dev; ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,0.14)'; ctx.fillRect(cx - 54, L.cY - 10, 108, 1.4);
    }
    function drawTerminalShell() {
        const t = L.term;
        ctx.save();
        ctx.shadowColor = pal.shadow; ctx.shadowBlur = 28; ctx.shadowOffsetY = 12;
        rr(t.x, t.y, t.w, t.h, 24);
        const g = ctx.createLinearGradient(0, t.y, 0, t.y + t.h);
        g.addColorStop(0, pal.dev2); g.addColorStop(1, pal.dev);
        ctx.fillStyle = g; ctx.fill();
        ctx.restore();
        ctx.lineWidth = 1; ctx.strokeStyle = 'rgba(255,255,255,0.12)'; rr(t.x + 0.5, t.y + 0.5, t.w - 1, t.h - 1, 24); ctx.stroke();
        // camera dot
        ctx.fillStyle = 'rgba(255,255,255,0.25)'; ctx.beginPath(); ctx.arc(t.x + t.w / 2, t.y + 4.5, 1.6, 0, TAU); ctx.fill();
    }

    /* ================= drawing: terminal screen ================= */
    function listGeo(): ListGeo {
        const S = L.scr, c = L.compact, hh = c ? 26 : 30;
        if (c) return { x: S.x + 12, y: S.y + hh + 8, w: S.w - 24, rh: 32, hh: hh };
        const rpw = 178;
        return { x: S.x + 12, y: S.y + hh + 30, w: S.w - 24 - rpw - 12, rh: 44, hh: hh, rpw: rpw, rx: S.x + S.w - 12 - rpw };
    }
    function chip(x: number, y: number, wd: number, ht: number, label: string, on: boolean) {
        rr(x, y, wd, ht, ht / 2);
        if (on) { const g = ctx.createLinearGradient(x, 0, x + wd, 0); g.addColorStop(0, pal.primary); g.addColorStop(1, pal.primaryL); ctx.fillStyle = g; ctx.fill(); }
        else { ctx.fillStyle = pal.surface2; ctx.fill(); ctx.lineWidth = 1; ctx.strokeStyle = pal.line; ctx.stroke(); }
        txt(label, x + wd / 2, y + ht / 2 + 0.5, 11, 700, on ? '#fff' : pal.muted, 'center');
    }
    function drawRow(l: Line, k: number, g: ListGeo) {
        const e = ease(l.rowT), y = g.y + k * g.rh, x = g.x - (1 - e) * 24;
        ctx.globalAlpha = e;
        if (l.flash > 0.02) { rr(g.x - 4, y + 2, g.w + 8, g.rh - 4, 10); ctx.fillStyle = rgba(pal.primaryL, 0.2 * l.flash); ctx.fill(); }
        thumb(l.p, x, y + (g.rh - 30) / 2, 30, 8);
        const rw = g.w - 40 - 64;
        txt(fit(l.p.name, rw, 11.5, 700), x + 40, y + g.rh / 2 - 7, 11.5, 700, pal.text);
        const pl = inr(l.p.price) + ' × ' + l.qty, low = l.p.stock <= l.p.reorder;
        txt(pl, x + 40, y + g.rh / 2 + 8, 10, 500, pal.muted);
        if (!L.compact) txt('·  ' + (low ? 'Only ' + fmt(l.p.stock) + ' left' : fmt(l.p.stock) + ' in stock'), x + 40 + measure(pl + ' ', 10, 500, 0), y + g.rh / 2 + 8, 10, low ? 800 : 500, low ? pal.clay : pal.muted);
        txt(inr(l.p.price * l.qty), g.x + g.w, y + g.rh / 2, 12, 800, pal.text, 'right');
        ctx.globalAlpha = 1;
        if (k > 0) { ctx.fillStyle = pal.line; ctx.globalAlpha = 0.7 * e; ctx.fillRect(g.x, y, g.w, 1); ctx.globalAlpha = 1; }
    }
    function drawScreen() {
        const S = L.scr, c = L.compact, g = listGeo(), hh = g.hh;
        ctx.save();
        rr(S.x, S.y, S.w, S.h, 15); ctx.clip();
        ctx.fillStyle = pal.surface; ctx.fillRect(S.x, S.y, S.w, S.h);
        // header
        ctx.fillStyle = pal.surface2; ctx.fillRect(S.x, S.y, S.w, hh);
        ctx.fillStyle = pal.line; ctx.fillRect(S.x, S.y + hh, S.w, 1);
        const lg = ctx.createLinearGradient(S.x + 12, 0, S.x + 28, 0); lg.addColorStop(0, pal.primary); lg.addColorStop(1, pal.primaryL);
        rr(S.x + 12, S.y + hh / 2 - 8, 16, 16, 5); ctx.fillStyle = lg; ctx.fill();
        txt('D', S.x + 20, S.y + hh / 2 + 0.5, 10, 800, '#fff', 'center');
        txt('Dreams POS', S.x + 36, S.y + hh / 2 + 0.5, 11.5, 800, pal.text);
        if (!c) txt('Main store · Register 01', S.x + 36 + measure('Dreams POS', 11.5, 800, 0) + 10, S.y + hh / 2 + 0.5, 10.5, 500, pal.muted);
        const idl = 'Bill #' + (bill ? bill.id : paidNow() + 1);
        txt(idl, S.x + S.w - 12, S.y + hh / 2 + 0.5, 11, 800, pal.text, 'right');
        const iw = measure(idl, 11, 800, 0);
        ctx.fillStyle = pal.live; ctx.globalAlpha = 0.6 + 0.4 * (running ? Math.sin(time * 4) : 1);
        ctx.beginPath(); ctx.arc(S.x + S.w - 12 - iw - 10, S.y + hh / 2, 3, 0, TAU); ctx.fill(); ctx.globalAlpha = 1;

        if (bill) {
            const shown = bill.lines.filter(l => l.added);
            if (!c) {
                const cu = bill.cust, cyy = S.y + hh + 16;
                avatar(cu.pic, cu.name, g.x + 9, cyy, 9);
                const nm = fit(cu.name, 96, 10.5, 800);
                txt(nm, g.x + 24, cyy + 0.5, 10.5, 800, pal.text);
                const tl = tier(cu.points) + ' · ' + fmt(cu.points) + ' pts', tw = measure(tl, 8.5, 800, 0.4) + 12, tx0 = g.x + 24 + measure(nm, 10.5, 800, 0) + 7;
                rr(tx0, cyy - 7.5, tw, 15, 7.5); ctx.fillStyle = rgba(pal.primaryL, 0.22); ctx.fill();
                txt(tl, tx0 + tw / 2, cyy + 0.5, 8.5, 800, pal.primary, 'center', 1, 0.4);
            }
            if (!shown.length) txt(L.hasGate ? 'Scan an item to start' : 'Scanning…', g.x + g.w / 2, g.y + g.rh * 1.2, 11.5, 600, pal.muted, 'center', 0.8);
            bill.lines.forEach(function (l, k) { if (l.added) drawRow(l, k, g); });
            // scan laser across the row that is being scanned (no gate)
            if (!L.hasGate && bill.phase === 'scan') {
                bill.lines.forEach(function (l, k) {
                    const lt = bill.t - k * scanT();
                    if (lt > 0 && lt < scanT() * 0.6 && !l.added) {
                        const y = g.y + k * g.rh, p = lt / (scanT() * 0.6);
                        rr(g.x, y + 2, g.w, g.rh - 4, 10); ctx.fillStyle = rgba(pal.primaryL, 0.1); ctx.fill();
                        const lx = g.x + p * g.w, lg2 = ctx.createLinearGradient(lx - 30, 0, lx, 0);
                        lg2.addColorStop(0, 'rgba(220,60,40,0)'); lg2.addColorStop(1, 'rgba(220,60,40,0.55)');
                        ctx.fillStyle = lg2; ctx.fillRect(lx - 30, y + 4, 30, g.rh - 8);
                    }
                });
            }
            drawSummary(g);
            if (bill.phase === 'ok') drawApproved();
        }
        // glass reflection
        const gl = ctx.createLinearGradient(S.x, S.y, S.x + S.w * 0.7, S.y + S.h);
        gl.addColorStop(0, 'rgba(255,255,255,0.14)'); gl.addColorStop(0.35, 'rgba(255,255,255,0)');
        ctx.fillStyle = gl; ctx.fillRect(S.x, S.y, S.w, S.h);
        ctx.restore();
    }
    function drawSummary(g: ListGeo) {
        const S = L.scr, c = L.compact, b = bill, sub = lineLive(), cp = b.phase === 'scan' ? 0 : b.coupon;
        const gstNow = Math.round((sub - cp) * GST);
        const payOn = b.phase === 'pay' || b.phase === 'ok';
        let bx: number, bw: number, y: number;
        if (!c) {
            bx = g.rx as number; bw = g.rpw as number; y = S.y + g.hh + 14;
            ctx.fillStyle = pal.line; ctx.fillRect(bx - 7, S.y + g.hh + 12, 1, S.h - g.hh - 24);
            const nItems = b.lines.filter(l => l.added).reduce((s, l) => s + l.qty, 0);
            const rows = [['Subtotal · ' + nItems + (nItems === 1 ? ' item' : ' items'), inr(sub), pal.text], ['GST 18%', inr(gstNow), pal.text], ['Coupon WELCOME10', cp ? '−' + inr(cp) : '—', cp ? pal.live : pal.muted]];
            rows.forEach(function (r, i) {
                txt(r[0], bx, y + 8 + i * 18, 10.5, 500, pal.muted);
                txt(r[1], bx + bw, y + 8 + i * 18, 11, 700, r[2], 'right');
            });
            ctx.fillStyle = pal.line; ctx.fillRect(bx, y + 62, bw, 1);
            txt('TOTAL', bx, y + 78, 9.5, 700, pal.muted, 'left', 1, 1.2);
            txt(inr(b.totalD), bx + bw, y + 100, 27, 800, pal.text, 'right');
            const cy = y + 118, cw3 = (bw - 12) / 3;
            METHODS.forEach(function (m, i) { chip(bx + i * (cw3 + 6), cy, cw3, 24, m, payOn && b.method === m); });
            buttonAt(bx, cy + 32, bw, 36);
        } else {
            const yy = g.y + L.rows * g.rh + 6;
            ctx.fillStyle = pal.line; ctx.fillRect(S.x + 12, yy, S.w - 24, 1);
            txt('TOTAL', S.x + 12, yy + 17, 9.5, 700, pal.muted, 'left', 1, 1.2);
            txt(inr(b.totalD), S.x + S.w - 12, yy + 19, 21, 800, pal.text, 'right');
            const cy = yy + 34, cw3 = 50;
            METHODS.forEach(function (m, i) { chip(S.x + 12 + i * (cw3 + 5), cy, cw3, 26, m, payOn && b.method === m); });
            const bx2 = S.x + 12 + 3 * (cw3 + 5) + 4;
            buttonAt(bx2, cy - 1, S.x + S.w - 12 - bx2, 28);
        }
    }
    function buttonAt(x: number, y: number, wd: number, ht: number) {
        const b = bill, press = b.phase === 'pay' ? Math.sin(clamp(b.press, 0, 1) * Math.PI) : 0, sc = 1 - 0.04 * press;
        ctx.save();
        ctx.translate(x + wd / 2, y + ht / 2); ctx.scale(sc, sc); ctx.translate(-wd / 2, -ht / 2);
        const ok = b.phase === 'ok', glow = b.phase === 'review' ? 0.5 + 0.5 * Math.sin(time * 6) : 0;
        if (glow) { ctx.shadowColor = rgba(pal.primary, 0.55 * glow); ctx.shadowBlur = 16; }
        rr(0, 0, wd, ht, ht / 2);
        const g = ctx.createLinearGradient(0, 0, wd, 0);
        if (ok) { g.addColorStop(0, pal.live); g.addColorStop(1, pal.live); } else { g.addColorStop(0, pal.primary); g.addColorStop(1, pal.primaryL); }
        ctx.fillStyle = g; ctx.fill();
        ctx.shadowBlur = 0; ctx.shadowColor = 'transparent';
        let label;
        if (ok) label = '✓ Paid';
        else if (b.phase === 'pay') label = 'Waiting for ' + b.method.toLowerCase() + '…';
        else label = 'Charge ' + inr(totalLive());
        txt(fit(label, wd - 10, L.compact ? 11.5 : 12.5, 800), wd / 2, ht / 2 + 0.5, L.compact ? 11.5 : 12.5, 800, '#fff', 'center');
        ctx.restore();
    }
    function drawApproved() {
        const S = L.scr, k = ease(bill.t / 0.3);
        ctx.globalAlpha = k;
        ctx.fillStyle = rgba(pal.surface, 0.96); ctx.fillRect(S.x, S.y + 30, S.w, S.h - 30);
        const cx = S.x + S.w / 2, cy = S.y + S.h / 2 - 8, r = L.compact ? 24 : 30;
        ctx.fillStyle = rgba(pal.live, 0.16); ctx.beginPath(); ctx.arc(cx, cy, r * (1.5 + 0.1 * Math.sin(time * 5)), 0, TAU); ctx.fill();
        ctx.fillStyle = pal.live; ctx.beginPath(); ctx.arc(cx, cy, r, 0, TAU); ctx.fill();
        // animated tick
        const p = ease((bill.t - 0.1) / 0.35);
        ctx.strokeStyle = '#fff'; ctx.lineWidth = 4.5; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
        ctx.beginPath();
        const a = [cx - r * 0.38, cy + r * 0.02], m = [cx - r * 0.1, cy + r * 0.32], z = [cx + r * 0.42, cy - r * 0.28];
        ctx.moveTo(a[0], a[1]);
        if (p < 0.4) { const q = p / 0.4; ctx.lineTo(lerp(a[0], m[0], q), lerp(a[1], m[1], q)); }
        else { const q = (p - 0.4) / 0.6; ctx.lineTo(m[0], m[1]); ctx.lineTo(lerp(m[0], z[0], q), lerp(m[1], z[1], q)); }
        ctx.stroke();
        txt('Payment successful', cx, cy + r + 20, L.compact ? 14 : 16, 800, pal.text, 'center');
        txt(inr(bill.total) + '  ·  ' + bill.method, cx, cy + r + 40, 12, 600, pal.muted, 'center');
        txt('+' + fmt(bill.points) + ' reward points · ' + bill.cust.name.split(' ')[0], cx, cy + r + 58, 10.5, 700, pal.primary, 'center');
        if (L.printer) txt('Printing receipt…', cx, cy + r + 74, 10, 600, pal.muted, 'center', 0.8);
        ctx.globalAlpha = 1;
    }

    /* ================= drawing: scan gate ================= */
    function drawGate() {
        if (!L.gate || !bill) return;
        const G = L.gate, y0 = L.cY - G.h, st = scanT();
        drawBelt(G);
        // queue + the item in the gate + the one flying to the cart
        const n = bill.lines.length, cur = Math.min(Math.floor(bill.t / st), n - 1), cl = bill.t - cur * st;
        const slide = 1 - ease(cl / 0.3), appear = ease(bill.t / 0.4), s = L.tile;
        bill.lines.forEach(function (l, k) {
            if (l.added || bill.phase !== 'scan' || k < cur) return;
            const rel = k - cur, slot = rel + slide, vis = clamp(1 - (slot - 1.4) * 1.3, 0, 1);
            let px = G.cx - L.slot * slot - s / 2, py = L.cY - s - 9, sc = 1, a = vis * appear;
            if (rel === 0 && cl > st * 0.7) {
                // lift off toward its row in the cart
                const q = ease((cl - st * 0.7) / (st * 0.3)), tgt = rowCentre(k);
                const sx = G.cx, sy = L.cY - s / 2 - 9, mx = (sx + tgt[0]) / 2, my = Math.min(sy, tgt[1]) - 90;
                sc = 1 - q * 0.55; a = 1;
                px = (1 - q) * (1 - q) * sx + 2 * (1 - q) * q * mx + q * q * tgt[0] - (s * sc) / 2;
                py = (1 - q) * (1 - q) * sy + 2 * (1 - q) * q * my + q * q * tgt[1] - (s * sc) / 2;
            }
            if (a < 0.02) return;
            ctx.save();
            ctx.globalAlpha = a;
            ctx.translate(px, py); ctx.scale(sc, sc);
            ctx.shadowColor = pal.shadow; ctx.shadowBlur = 12; ctx.shadowOffsetY = 5;
            rr(0, 0, s, s, 14); ctx.fillStyle = pal.surface; ctx.fill();
            ctx.shadowBlur = 0; ctx.shadowColor = 'transparent';
            thumb(l.p, 5, 5, s - 10, 10);
            // barcode sticker
            rr(s - 28, s - 17, 24, 14, 3); ctx.fillStyle = '#fff'; ctx.fill();
            ctx.fillStyle = '#222';
            for (let i = 0; i < 9; i++) ctx.fillRect(s - 25 + i * 2.3, s - 15, i % 3 === 0 ? 1.6 : 0.9, 10);
            ctx.restore();
            // laser sweeping the item while it sits in the gate
            if (rel === 0 && cl > st * 0.28 && cl < st * 0.7) {
                const p = (cl - st * 0.28) / (st * 0.42), ly = py + 4 + (0.5 - 0.5 * Math.cos(p * Math.PI * 2)) * (s - 8);
                ctx.save();
                ctx.shadowColor = 'rgba(255,60,40,0.9)'; ctx.shadowBlur = 12;
                ctx.fillStyle = 'rgba(255,70,50,0.95)'; ctx.fillRect(px - 6, ly, s + 12, 2);
                ctx.restore();
            }
        });
        // gate frame (drawn over the item so it passes through)
        const scanning = bill.phase === 'scan' && bill.lines.some(function (_l, k) { const lt = bill.t - k * st; return lt > st * 0.2 && lt < st * 0.75; });
        const px0 = G.cx - G.w / 2;
        const cg = ctx.createLinearGradient(0, y0, 0, L.cY);
        cg.addColorStop(0, rgba('#ff4a3a', scanning ? 0.2 : 0.07)); cg.addColorStop(1, rgba('#ff4a3a', 0));
        ctx.fillStyle = cg; ctx.fillRect(px0 + 8, y0 + 12, G.w - 16, G.h - 12);
        const post = ctx.createLinearGradient(0, y0, 0, L.cY);
        post.addColorStop(0, pal.dev2); post.addColorStop(1, pal.dev);
        ctx.fillStyle = post;
        rr(px0, y0 + 6, 10, G.h - 6, 5); ctx.fill();
        rr(px0 + G.w - 10, y0 + 6, 10, G.h - 6, 5); ctx.fill();
        rr(px0 - 4, y0, G.w + 8, 14, 7); ctx.fill();
        ctx.fillStyle = scanning ? '#ff5544' : rgba(pal.live, 0.9);
        ctx.beginPath(); ctx.arc(G.cx, y0 + 7, 2.6, 0, TAU); ctx.fill();
        txt('SCAN', G.cx, y0 - 10, 9.5, 700, pal.muted, 'center', 1, 1.4);
        // basket label for the queue
        const nq = bill.lines.filter((l, k) => !l.added && k > Math.floor(bill.t / st)).length;
        if (nq > 0 && bill.phase === 'scan') txt(nq + ' more in queue', G.cx - L.slot * 1.55, L.cY - L.tile - 16, 10, 600, pal.muted, 'center', 0.9);
    }

    /* ================= drawing: payment device + printer ================= */
    function qr(x: number, y: number, size: number, seed: number) {
        const n = 21, m = size / n, r = mulberry(seed);
        const finder = (fx: number, fy: number) => { ctx.fillStyle = '#111'; ctx.fillRect(x + fx * m, y + fy * m, 7 * m, 7 * m); ctx.fillStyle = '#fff'; ctx.fillRect(x + (fx + 1) * m, y + (fy + 1) * m, 5 * m, 5 * m); ctx.fillStyle = '#111'; ctx.fillRect(x + (fx + 2) * m, y + (fy + 2) * m, 3 * m, 3 * m); };
        ctx.fillStyle = '#fff'; ctx.fillRect(x - 3, y - 3, size + 6, size + 6);
        ctx.fillStyle = '#111';
        for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
            if ((i < 8 && j < 8) || (i > 12 && j < 8) || (i < 8 && j > 12)) continue;
            if (r() > 0.52) ctx.fillRect(x + i * m, y + j * m, m + 0.4, m + 0.4);
        }
        finder(0, 0); finder(14, 0); finder(0, 14);
    }
    function drawReader() {
        if (!L.reader) return;
        const R = L.reader, b = bill;
        ctx.save();
        ctx.shadowColor = pal.shadow; ctx.shadowBlur = 22; ctx.shadowOffsetY = 10;
        rr(R.x, R.y, R.w, R.h, 20);
        const g = ctx.createLinearGradient(0, R.y, 0, R.y + R.h); g.addColorStop(0, pal.dev2); g.addColorStop(1, pal.dev);
        ctx.fillStyle = g; ctx.fill();
        ctx.restore();
        ctx.lineWidth = 1; ctx.strokeStyle = 'rgba(255,255,255,0.12)'; rr(R.x + 0.5, R.y + 0.5, R.w - 1, R.h - 1, 20); ctx.stroke();
        // screen
        const sx = R.x + 8, sy = R.y + 8, sw = R.w - 16, sh = Math.round(R.h * 0.62);
        ctx.save(); rr(sx, sy, sw, sh, 13); ctx.clip();
        const phase = b ? b.phase : 'scan', ok = phase === 'ok';
        ctx.fillStyle = ok ? pal.live : pal.surface; ctx.fillRect(sx, sy, sw, sh);
        const cx = sx + sw / 2;
        if (ok) {
            txt('Approved', cx, sy + sh / 2 + 22, 12, 800, '#fff', 'center');
            txt(b.method.toUpperCase(), cx, sy + sh / 2 + 38, 9.5, 700, 'rgba(255,255,255,0.85)', 'center', 1, 1.2);
            const p = ease((b.t - 0.05) / 0.35), r = 17;
            ctx.strokeStyle = '#fff'; ctx.lineWidth = 4; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
            ctx.beginPath(); const a0 = [cx - 9, sy + sh / 2 - 6], m0 = [cx - 2, sy + sh / 2 + 1], z0 = [cx + 10, sy + sh / 2 - 13];
            ctx.moveTo(a0[0], a0[1]);
            if (p < 0.4) { const q = p / 0.4; ctx.lineTo(lerp(a0[0], m0[0], q), lerp(a0[1], m0[1], q)); } else { const q = (p - 0.4) / 0.6; ctx.lineTo(m0[0], m0[1]); ctx.lineTo(lerp(m0[0], z0[0], q), lerp(m0[1], z0[1], q)); }
            ctx.stroke();
            ctx.beginPath(); ctx.arc(cx, sy + sh / 2 - 4, r, 0, TAU); ctx.lineWidth = 2; ctx.strokeStyle = 'rgba(255,255,255,0.5)'; ctx.stroke();
        } else if (phase === 'pay' && b.method === 'UPI') {
            txt('SCAN TO PAY', cx, sy + 14, 8.5, 700, pal.muted, 'center', 1, 1.2);
            qr(cx - 30, sy + 25, 60, 31 + (b.id % 7));
            txt(inr(b.total), cx, sy + sh - 13, 14, 800, pal.text, 'center');
        } else if (phase === 'pay' && b.method === 'Card') {
            txt('TAP CARD', cx, sy + 14, 8.5, 700, pal.muted, 'center', 1, 1.2);
            for (let i = 0; i < 3; i++) {
                const ph = ((time * 1.1 + i / 3) % 1), rad = 8 + ph * 26;
                ctx.strokeStyle = rgba(pal.primary, 0.7 * (1 - ph)); ctx.lineWidth = 2.2;
                ctx.beginPath(); ctx.arc(cx - 4, sy + sh * 0.48, rad, -0.9, 0.9); ctx.stroke();
            }
            ctx.fillStyle = pal.primary; ctx.beginPath(); ctx.arc(cx - 4, sy + sh * 0.48, 3.2, 0, TAU); ctx.fill();
            txt(inr(b.total), cx, sy + sh - 13, 14, 800, pal.text, 'center');
        } else if (phase === 'pay') {
            const tender = Math.ceil(b.total / 500) * 500;
            txt('CASH', cx, sy + 14, 8.5, 700, pal.muted, 'center', 1, 1.2);
            txt('Received', sx + 10, sy + 36, 9.5, 500, pal.muted); txt(inr(tender), sx + sw - 10, sy + 36, 11, 800, pal.text, 'right');
            txt('Total', sx + 10, sy + 54, 9.5, 500, pal.muted); txt(inr(b.total), sx + sw - 10, sy + 54, 11, 800, pal.text, 'right');
            ctx.fillStyle = pal.line; ctx.fillRect(sx + 10, sy + 64, sw - 20, 1);
            txt('Change', sx + 10, sy + 80, 9.5, 700, pal.live); txt(inr(tender - b.total), sx + sw - 10, sy + 80, 12, 800, pal.live, 'right');
        } else {
            txt('READY', cx, sy + sh / 2 - 6, 11, 800, pal.muted, 'center', 0.9, 1.6);
            ctx.strokeStyle = rgba(pal.muted, 0.4); ctx.lineWidth = 2;
            for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.arc(cx - 4, sy + sh / 2 + 16, 5 + i * 5, -0.9, 0.9); ctx.stroke(); }
        }
        ctx.restore();
        // keypad
        const ky = sy + sh + 14;
        for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) {
            rr(R.x + 14 + j * ((R.w - 28) / 3), ky + i * 11, (R.w - 28) / 3 - 4, 7, 3);
            ctx.fillStyle = 'rgba(255,255,255,0.16)'; ctx.fill();
        }
        // the card that taps
        if (b && b.phase === 'pay' && b.method === 'Card') {
            const q = ease(b.t / 0.8), cxp = lerp(R.x + R.w + 90, R.x + R.w * 0.5 + 8, q), cyp = lerp(R.y + 20, R.y + R.h * 0.36, q);
            ctx.save();
            ctx.translate(cxp, cyp); ctx.rotate(lerp(0.5, -0.12, q));
            ctx.shadowColor = 'rgba(0,0,0,0.35)'; ctx.shadowBlur = 14; ctx.shadowOffsetY = 6;
            rr(-40, -25, 80, 50, 8);
            const cg = ctx.createLinearGradient(-40, -25, 40, 25); cg.addColorStop(0, '#2c3e66'); cg.addColorStop(1, '#6b7fb8');
            ctx.fillStyle = cg; ctx.fill();
            ctx.shadowBlur = 0; ctx.shadowColor = 'transparent';
            rr(-30, -10, 16, 12, 3); ctx.fillStyle = '#e6c46a'; ctx.fill();
            ctx.fillStyle = 'rgba(255,255,255,0.7)'; ctx.fillRect(-30, 10, 34, 3); ctx.fillRect(-30, 16, 20, 2.4);
            ctx.restore();
        }
        txt(b && (b.phase === 'pay' || b.phase === 'ok') ? PAYGW[b.method].toUpperCase() : 'PAYMENT', R.x + R.w / 2, R.y - 12, 9, 700, pal.muted, 'center', 1, 1.1);
    }
    function drawPrinter() {
        if (!L.printer) return;
        const P = L.printer;
        // paper jobs sit behind the printer body
        prints.forEach(function (j) {
            const b = j.b, pwid = P.w - 26, ph = receiptHeight(b), slotY = P.y + 2;
            const printT = 1.9, tearAt = 3.7;
            const grow = ease(j.t / printT), vis = ph * grow;
            let off = 0, a = 1, rot = 0;
            if (j.t > tearAt) { const q = ease((j.t - tearAt) / 1.2); off = -q * 46; a = 1 - q; rot = q * 0.1; }
            if (a < 0.02) return;
            ctx.save();
            ctx.globalAlpha = a;
            ctx.beginPath(); ctx.rect(P.x - 20, 0, P.w + 40, slotY); ctx.clip();
            ctx.translate(P.x + P.w / 2, slotY + off); ctx.rotate(rot);
            ctx.translate(-pwid / 2, -vis);
            ctx.shadowColor = pal.shadow; ctx.shadowBlur = 14; ctx.shadowOffsetY = 4;
            ctx.fillStyle = '#fffdf8'; ctx.fillRect(0, 0, pwid, ph);
            ctx.shadowBlur = 0; ctx.shadowColor = 'transparent';
            paintReceipt(b, pwid, ph);
            ctx.restore();
        });
        ctx.globalAlpha = 1;
        // printer body
        ctx.save();
        ctx.shadowColor = pal.shadow; ctx.shadowBlur = 18; ctx.shadowOffsetY = 8;
        rr(P.x, P.y, P.w, P.h, 14);
        const g = ctx.createLinearGradient(0, P.y, 0, P.y + P.h); g.addColorStop(0, pal.dev2); g.addColorStop(1, pal.dev);
        ctx.fillStyle = g; ctx.fill();
        ctx.restore();
        ctx.fillStyle = 'rgba(0,0,0,0.65)'; rr(P.x + 10, P.y + 4, P.w - 20, 5, 2.5); ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,0.14)'; ctx.fillRect(P.x + 12, P.y + 12, P.w - 24, 1.3);
        const printing = prints.some(j => j.t < 1.9);
        ctx.fillStyle = printing ? pal.primaryL : pal.live; ctx.globalAlpha = printing ? 0.5 + 0.5 * Math.sin(time * 14) : 0.9;
        ctx.beginPath(); ctx.arc(P.x + 16, P.y + P.h - 14, 3, 0, TAU); ctx.fill(); ctx.globalAlpha = 1;
        txt('RECEIPT', P.x + P.w - 12, P.y + P.h - 14, 9, 700, 'rgba(255,255,255,0.55)', 'right', 1, 1.3);
    }
    function receiptHeight(b: Bill) { return 94 + b.lines.length * 13 + (b.coupon ? 11 : 0); }
    function paintReceipt(b: Bill, wd: number, ht: number) {
        const c = '#2b2217', m = '#7a6a55', px = 9;
        const dash = (yy: number) => { ctx.strokeStyle = m; ctx.setLineDash([2, 2]); ctx.lineWidth = 0.8; ctx.beginPath(); ctx.moveTo(px, yy); ctx.lineTo(wd - px, yy); ctx.stroke(); ctx.setLineDash([]); };
        txt('DREAMS POS', wd / 2, 12, 10, 800, c, 'center', 1, 1.2);
        txt('Main store · Bill #' + b.id, wd / 2, 23, 7.5, 600, m, 'center');
        dash(30);
        let y = 40;
        b.lines.forEach(function (l) {
            txt(fit(l.qty + '× ' + l.p.name, wd - px * 2 - 38, 8, 600), px, y, 8, 600, c);
            txt(fmt(l.p.price * l.qty), wd - px, y, 8, 700, c, 'right'); y += 13;
        });
        if (b.coupon) { txt('Coupon', px, y, 8, 500, m); txt('−' + fmt(b.coupon), wd - px, y, 8, 700, c, 'right'); y += 11; }
        dash(y - 6);
        txt('GST 18%', px, y + 3, 8, 500, m); txt(fmt(b.gst), wd - px, y + 3, 8, 700, c, 'right');
        txt('TOTAL', px, y + 17, 10, 800, c); txt(inr(b.total), wd - px, y + 17, 11, 800, c, 'right');
        txt(b.method + ' · Paid', wd / 2, y + 30, 8, 600, m, 'center');
        const r = mulberry(b.id);
        ctx.fillStyle = c;
        for (let x = px + 6; x < wd - px - 6; x += 2.4) ctx.fillRect(x, y + 38, r() > 0.5 ? 1.4 : 0.8, 10);
        // zig-zag tear edge
        ctx.fillStyle = '#fffdf8';
        ctx.beginPath(); ctx.moveTo(0, ht); for (let x = 0; x <= wd; x += 6) { ctx.lineTo(x + 3, ht - 5); ctx.lineTo(x + 6, ht); } ctx.closePath(); ctx.fill();
    }
    /* ================= drawing: information cards ================= */
    function drawBelt(G: NonNullable<Layout['gate']>) {
        const x = L.x0 - 4, wd = G.cx + G.w / 2 + 34 - x, y = L.cY - 9;
        rr(x, y, wd, 9, 4.5); ctx.fillStyle = pal.dev; ctx.fill();
        ctx.save(); rr(x, y, wd, 9, 4.5); ctx.clip();
        ctx.strokeStyle = 'rgba(255,255,255,0.22)'; ctx.lineWidth = 1.2;
        const off = running ? (time * 38) % 14 : 0;
        for (let k = x - 14 + off; k < x + wd; k += 14) { ctx.beginPath(); ctx.moveTo(k, y + 1); ctx.lineTo(k + 4, y + 4.5); ctx.lineTo(k, y + 8); ctx.stroke(); }
        ctx.restore();
    }
    function drawToday() {
        const T = L.today;
        if (!T) return;
        card(T.x, T.y, T.w, T.h);
        const px = T.x + 14, inner = T.w - 28, sales = shown.bills * 2060;
        ctx.fillStyle = pal.live; ctx.globalAlpha = 0.5 + 0.5 * (running ? Math.sin(time * 4) : 1); ctx.beginPath(); ctx.arc(px + 3, T.y + 17, 3, 0, TAU); ctx.fill(); ctx.globalAlpha = 1;
        txt('REGISTER 01 · LIVE', px + 12, T.y + 17, 9, 700, pal.muted, 'left', 1, 1.1);
        txt('Cashier · Admin', T.x + T.w - 14, T.y + 17, 9.5, 600, pal.muted, 'right');
        const colW = inner / 3;
        [['SALES TODAY', sales >= 1e5 ? '₹' + (sales / 1e5).toFixed(1) + 'L' : inr(sales)], ['BILLS', fmt(shown.bills)], ['AVG BILL', inr(2060)]].forEach(function (s, i) {
            txt(s[0], px + i * colW, T.y + 37, 8.5, 700, pal.muted, 'left', 1, 0.9);
            txt(s[1], px + i * colW, T.y + 55, 17, 800, pal.text);
        });
        // payment mix
        const total = Math.max(1, MIX.reduce((s, m) => s + payMix[m[0]], 0));
        let x = px;
        MIX.forEach(function (m) {
            const wd = Math.max(4, (inner - 6) * payMix[m[0]] / total);
            rr(x, T.y + 70, wd, 8, 4); ctx.fillStyle = m[1]; ctx.fill();
            x += wd + 2;
        });
        let lx = px;
        MIX.forEach(function (m) {
            const lab = m[0] + ' ' + Math.round(payMix[m[0]] / total * 100) + '%', wd = measure(lab, 9, 600, 0);
            if (lx + wd + 12 > T.x + T.w - 10) return;
            ctx.beginPath(); ctx.arc(lx + 3, T.y + 94, 3, 0, TAU); ctx.fillStyle = m[1]; ctx.fill();
            txt(lab, lx + 9, T.y + 94.5, 9, 600, pal.muted);
            lx += wd + 17;
        });
    }
    function drawLatest() {
        const Lt = L.latest;
        if (!Lt) return;
        card(Lt.x, Lt.y, Lt.w, Lt.h);
        txt('LATEST ORDERS', Lt.x + 14, Lt.y + 15, 9, 700, pal.muted, 'left', 1, 1.1);
        txt('All channels', Lt.x + Lt.w - 14, Lt.y + 15, 9.5, 600, pal.muted, 'right');
        ctx.save();
        rr(Lt.x, Lt.y + 24, Lt.w, Lt.h - 24, 14); ctx.clip();
        const wide = Lt.w >= 400, rh = 20, SHORT: Record<string, string> = { 'POS counter': 'POS', 'Website': 'Web', 'Mobile app': 'App' };
        history.slice(0, 4).forEach(function (r) {
            const y = Lt.y + 33 + r.pos * rh;
            if (y > Lt.y + Lt.h + 4 || y < Lt.y + 20) return;
            const a = clamp(1 - Math.max(0, r.pos - 2) * 1.5, 0, 1) * clamp(r.pos + 1.4, 0, 1);
            ctx.globalAlpha = a;
            if (r.fresh > 0.02) { rr(Lt.x + 8, y - 9, Lt.w - 16, 18, 9); ctx.fillStyle = rgba(pal.live, 0.14 * r.fresh); ctx.fill(); }
            avatar(r.pic, r.name, Lt.x + 21, y, 7);
            txt(fit(r.name, wide ? 102 : 92, 10.5, 700), Lt.x + 34, y + 0.5, 10.5, 700, pal.text);
            let cx = Lt.x + 34 + (wide ? 108 : 98);
            if (wide) { txt(r.id + ' · ' + (SHORT[r.ch] || r.ch), cx, y + 0.5, 9.5, 500, pal.muted); cx += 92; }
            const col = (MIX.find(m => m[0] === r.method) || MIX[3])[1], lab = r.method, tw = measure(lab, 8.5, 800, 0.3) + 10;
            rr(cx, y - 7, tw, 14, 7); ctx.fillStyle = rgba(col, 0.18); ctx.fill();
            txt(lab, cx + tw / 2, y + 0.5, 8.5, 800, col, 'center', 1, 0.3);
            txt(inr(r.total), Lt.x + Lt.w - 64, y + 0.5, 11, 800, pal.text, 'right');
            txt(ago(r.at), Lt.x + Lt.w - 14, y + 0.5, 9.5, 500, r.fresh > 0.3 ? pal.live : pal.muted, 'right');
            ctx.globalAlpha = 1;
        });
        ctx.restore();
    }
    function drawGateInfo() {
        if (!L.gate || !bill || bill.phase !== 'scan') return;
        const G = L.gate, st = scanT(), n = bill.lines.length, cur = Math.min(Math.floor(bill.t / st), n - 1), cl = bill.t - cur * st, l = bill.lines[cur];
        if (!l || l.added) return;
        const a = ease((cl - 0.18) / 0.2) * (1 - ease((cl - st * 0.86) / (st * 0.14)));
        if (a < 0.02) return;
        const p = l.p, low = p.stock <= p.reorder, W = 196, H = 46, x = clamp(G.cx - W / 2 - 14, L.x0, L.x1 - W), y = L.cY - G.h - 66 + (1 - a) * 6;
        ctx.globalAlpha = a;
        card(x, y, W, H);
        thumb(p, x + 8, y + 8, 30, 8);
        txt(fit(p.name, W - 38 - 62, 11, 800), x + 46, y + 15, 11, 800, pal.text);
        txt(inr(p.price), x + W - 10, y + 15, 12, 800, pal.primary, 'right');
        txt(fit((p.sku ? p.sku + ' · ' : '') + fmt(p.stock) + ' in stock', W - 46 - 10 - (low ? 36 : 0), 9.5, low ? 700 : 500), x + 46, y + 32, 9.5, low ? 700 : 500, low ? pal.clay : pal.muted);
        if (low) { const tw = measure('LOW', 8, 800, 0.6) + 10; rr(x + W - 10 - tw, y + 25, tw, 14, 7); ctx.fillStyle = pal.clay; ctx.fill(); txt('LOW', x + W - 10 - tw / 2, y + 32.5, 8, 800, '#fff', 'center', 1, 0.6); }
        // pointer toward the gate
        ctx.fillStyle = rgba(pal.surface, 0.95); ctx.beginPath(); ctx.moveTo(G.cx - 6, y + H - 0.5); ctx.lineTo(G.cx + 6, y + H - 0.5); ctx.lineTo(G.cx, y + H + 6); ctx.closePath(); ctx.fill();
        ctx.globalAlpha = 1;
    }
    function drawFx() {
        rings.forEach(function (r) {
            const e = ease(r.t);
            ctx.strokeStyle = pal.primaryL; ctx.lineWidth = 2; ctx.globalAlpha = 0.7 * (1 - r.t);
            ctx.beginPath(); ctx.arc(r.x, r.y, 8 + 30 * e, 0, TAU); ctx.stroke();
            ctx.globalAlpha = 1;
            if (r.t < 0.7) {
                const lab = '✓ BEEP', tw = measure(lab, 9, 800, 0.8) + 14;
                ctx.globalAlpha = 1 - r.t / 0.7;
                rr(r.x - tw / 2, r.y - 44 - 12 * e, tw, 17, 8.5); ctx.fillStyle = pal.live; ctx.fill();
                txt(lab, r.x, r.y - 35.5 - 12 * e, 9, 800, '#fff', 'center', 1, 0.8);
                ctx.globalAlpha = 1;
            }
        });
        sparks.forEach(function (s) {
            ctx.globalAlpha = 1 - s.t / s.life; ctx.fillStyle = s.c;
            ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, TAU); ctx.fill();
        });
        ctx.globalAlpha = 1;
    }
    function draw() {
        ctx.clearRect(0, 0, w, h);
        drawCounter();
        if (bill) { drawToday(); drawLatest(); }
        drawStand();
        drawPrinter();
        drawReader();
        drawTerminalShell();
        drawScreen();
        if (!bill) txt('Opening the register…', L.scr.x + L.scr.w / 2, L.scr.y + L.scr.h / 2 + 12, 12, 600, pal.muted, 'center');
        drawGate();
        drawGateInfo();
        drawFx();
    }
    function summary() {
        if (!sr || !bill) return;
        sr.textContent = 'Point of sale, register 01. Bill ' + bill.id + ' with ' + bill.lines.length + ' items, total ' + inr(bill.total) + ', ' + (bill.paid ? 'paid by ' + bill.method : 'being scanned') + '.';
    }
    function stillFrame() {
        if (!bill) return;
        bill.lines.forEach(l => { l.added = true; l.rowT = 1; l.beeped = true; });
        bill.phase = 'pay'; bill.t = 1.2; bill.press = 1; bill.totalD = totalLive();
        if (L.printer) { bill.paid = true; prints = [{ b: bill, t: 3.2 }]; }
        summary(); draw();
    }

    /* ================= loop ================= */
    function frame(now: number) {
        raf = 0;
        if (!running) return;
        const dt = Math.min(0.05, (now - last) / 1000);
        last = now;
        update(dt);
        srIn -= dt;
        if (srIn <= 0) { srIn = 5; summary(); }
        draw();
        raf = requestAnimationFrame(frame);
    }
    function start() {
        if (running || motion.matches || !inView || document.hidden || !w) return;
        running = true;
        last = performance.now();
        raf = requestAnimationFrame(frame);
    }
    function stop() {
        running = false;
        if (raf) cancelAnimationFrame(raf);
        raf = 0;
    }

    /* ================= sizing ================= */
    function resize() {
        const rect = canvas.getBoundingClientRect();
        if (!rect.width || !rect.height) return;
        dpr = Math.min(window.devicePixelRatio || 1, 2);
        w = rect.width; h = rect.height;
        canvas.width = Math.round(w * dpr);
        canvas.height = Math.round(h * dpr);
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        const before = L.mode;
        layout();
        if (!ready) { ready = true; loadCatalog(); }
        else if (before !== L.mode) { newBill(); }
        if (!running) { if (motion.matches) stillFrame(); else draw(); }
        start();
    }

    /* ================= observers ================= */
    const ro = new ResizeObserver(function () {
        if (queued) return;
        queued = true;
        requestAnimationFrame(function () { queued = false; resize(); });
    });
    ro.observe(canvas);
    const io = new IntersectionObserver(function (entries) {
        inView = entries[0].isIntersecting;
        if (inView) start(); else stop();
    });
    io.observe(canvas);
    const mo = new MutationObserver(function () { if (w) { readPalette(); if (!running) draw(); } });
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
    function onVisibility() { if (document.hidden) stop(); else start(); }
    function onMotion() { stop(); if (motion.matches) stillFrame(); else start(); }
    document.addEventListener('visibilitychange', onVisibility);
    motion.addEventListener('change', onMotion);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { if (w && !running) draw(); });

    return {
        destroy: function () {
            stop();
            ro.disconnect(); io.disconnect(); mo.disconnect();
            document.removeEventListener('visibilitychange', onVisibility);
            motion.removeEventListener('change', onMotion);
        },
    };
}

