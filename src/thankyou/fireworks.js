// ============================================================================
// SECTION: KONSTANTA FISIKA, BATAS PERFORMA, & PALET WARNA EDITORIAL
// ============================================================================
const MAX_PARTICLES = 360;
const MAX_ROCKETS = 5;
const MAX_FLASHES = 8;
const MAX_DT = 0.05;
const MAX_DPR = 1.5;
const REF_W = 1520;
const REF_H = 731;
const TWO_PI = Math.PI * 2;
const SPRITE_SIZE = 32;
const BURST_NOW_COOLDOWN_MS = 420;
const ROCKET_STREAK_COLOR = '#ffd27d';
const ROCKET_TIP_COLOR = '#fff9e8';
const CORE_GLOW_RGB = [255, 250, 242];
// Lima palet hangat editorial dengan luminositas warna tinggi tanpa washout putih
const PALETTES = [
    {
        name: 'champagneGold',
        weight: 0.28,
        willowEligible: true,
        core: '#fff9e8',
        body: '#ffd27d',
        ember: '#df9744',
        glowRgb: [255, 206, 118]
    },
    {
        name: 'coralAmber',
        weight: 0.24,
        willowEligible: true,
        core: '#fff2e6',
        body: '#ff8a5c',
        ember: '#d45c38',
        glowRgb: [255, 134, 82]
    },
    {
        name: 'rosePeach',
        weight: 0.18,
        willowEligible: false,
        core: '#fff0f2',
        body: '#fc929e',
        ember: '#cc6273',
        glowRgb: [252, 146, 158]
    },
    {
        name: 'mintSage',
        weight: 0.16,
        willowEligible: false,
        core: '#f2fff6',
        body: '#78e8a0',
        ember: '#4ab575',
        glowRgb: [116, 232, 158]
    },
    {
        name: 'warmSilver',
        weight: 0.14,
        willowEligible: true,
        core: '#fffdf8',
        body: '#ede2cc',
        ember: '#bfb39e',
        glowRgb: [236, 224, 202]
    }
];
const CHAMPAGNE_IDX = 0;
const WARM_SILVER_IDX = 4;
const ARCHETYPE_WEIGHTS = [
    { type: 'chrysanthemum', weight: 0.44 },
    { type: 'willow', weight: 0.30 },
    { type: 'doublePeony', weight: 0.26 }
];
// ============================================================================
// SECTION: UTILITAS MATEMATIKA & PRE-BAKE SPRITE GLOW OFFSCREEN
// ============================================================================
// Membatasi angka ke rentang [min, max]
function clamp(value, min, max) {
    return value < min ? min : value > max ? max : value;
}
// Interpolasi kurva halus Hermite antara tepi edge0 dan edge1
function smoothstep(edge0, edge1, x) {
    if (edge1 <= edge0)
        return x >= edge1 ? 1 : 0;
    const t = clamp((x - edge0) / (edge1 - edge0), 0, 1);
    return t * t * (3 - 2 * t);
}
// Bilangan acak kontinu dalam rentang [min, max)
function rand(min, max) {
    return min + Math.random() * (max - min);
}
// Bilangan bulat acak inklusif dalam rentang [min, max]
function randInt(min, max) {
    return Math.floor(min + Math.random() * (max - min + 1));
}
// Menormalkan selisih sudut ke rentang [-PI, PI]
function wrapAngle(angle) {
    let a = angle % TWO_PI;
    if (a > Math.PI)
        a -= TWO_PI;
    else if (a < -Math.PI)
        a += TWO_PI;
    return a;
}
// Membuat sprite cahaya radial 32x32 di offscreen canvas agar tanpa shadowBlur
function bakeGlowSprite(rgb) {
    const offscreen = document.createElement('canvas');
    offscreen.width = SPRITE_SIZE;
    offscreen.height = SPRITE_SIZE;
    const g = offscreen.getContext('2d');
    if (!g)
        return offscreen;
    const half = SPRITE_SIZE * 0.5;
    const [r, gr, b] = rgb;
    const grad = g.createRadialGradient(half, half, 0, half, half, half);
    grad.addColorStop(0.0, `rgba(${r},${gr},${b},1)`);
    grad.addColorStop(0.26, `rgba(${r},${gr},${b},0.52)`);
    grad.addColorStop(0.58, `rgba(${r},${gr},${b},0.14)`);
    grad.addColorStop(1.0, `rgba(${r},${gr},${b},0)`);
    g.fillStyle = grad;
    g.fillRect(0, 0, SPRITE_SIZE, SPRITE_SIZE);
    return offscreen;
}
// ============================================================================
// SECTION: FACTORY CONTROLLER KEMBANG API CANVAS 2D (#thankyou)
// ============================================================================
export function createThankYouFireworks(canvas, options) {
    const ctx = canvas.getContext('2d', { alpha: true });
    const respectReducedMotion = options?.respectReducedMotion ?? true;
    // Fallback skala viewport sesuai kontrak desain 1520x731 apabila opsi tidak diisi
    const resolveViewportWidth = () => {
        if (options?.getViewportWidth)
            return Math.max(1, options.getViewportWidth());
        return Math.max(1, document.documentElement.clientWidth || window.innerWidth || REF_W);
    };
    const resolveViewportHeight = () => {
        return Math.max(1, window.innerHeight || REF_H);
    };
    const resolveUiScale = () => {
        if (options?.getUiScale)
            return Math.max(0.35, options.getUiScale());
        return Math.max(0.35, Math.min(resolveViewportWidth() / REF_W, resolveViewportHeight() / REF_H));
    };
    // Skala fisika terpadu berbasis luas layar agar kehadiran visual konsisten di 16:9 & 2.08:1
    const resolvePhysicsScale = () => {
        const u = resolveUiScale();
        const areaScale = Math.sqrt((cssW * cssH) / (REF_W * REF_H)) * 0.94;
        return Math.max(u, areaScale);
    };
    const reducedMotionQuery = typeof window !== 'undefined' && typeof window.matchMedia === 'function'
        ? window.matchMedia('(prefers-reduced-motion: reduce)')
        : null;
    const isReducedMotion = () => respectReducedMotion && Boolean(reducedMotionQuery?.matches);
    // State siklus hidup, dimensi kanvas, & metrik QA
    const defaultAlpha = clamp(options?.initialAlpha ?? 1, 0, 1);
    let active = false;
    let spawning = false;
    let destroyed = false;
    let masterAlpha = defaultAlpha;
    let rafId = null;
    let lastTs = 0;
    let lastBurstNowTs = -BURST_NOW_COOLDOWN_MS;
    let cssW = resolveViewportWidth();
    let cssH = resolveViewportHeight();
    let currentDpr = 1;
    let pendingWidth;
    let pendingHeight;
    let pendingDpr;
    let needsResize = true;
    let safeRect = null;
    // State koreografi bergantian kiri -> kanan -> tengah
    let cycleIndex = 0;
    let cycleStep = 0;
    let nextSpawnTimer = 0.25;
    let lastArchetype = null;
    const recentPalettes = [];
    const recentBursts = [];
    const lastZoneCoord = {
        left: null,
        right: null,
        center: null
    };
    // Penghitung telemetri debug (read-only melalui getDebugState)
    let burstCount = 0;
    let lastZone = null;
    const zonesFired = {
        left: 0,
        right: 0,
        center: 0
    };
    // Pool entitas aktif (tanpa alokasi array riwayat per frame)
    const particles = [];
    const rockets = [];
    const flashes = [];
    // Cache offscreen sprite cahaya (dibuat malas saat start pertama)
    let paletteSprites = null;
    let coreSprite = null;
    // Awal idle: biarkan backing store minimal 1x1 dan tersembunyi
    canvas.width = 1;
    canvas.height = 1;
    canvas.style.opacity = '0';
    canvas.style.visibility = 'hidden';
    // --------------------------------------------------------------------------
    // Sub-bagian: Inisialisasi Sprite, Sinkronisasi Opasitas, & Backing Store
    // --------------------------------------------------------------------------
    const ensureSprites = () => {
        if (paletteSprites && coreSprite)
            return;
        paletteSprites = PALETTES.map((pal) => bakeGlowSprite(pal.glowRgb));
        coreSprite = bakeGlowSprite(CORE_GLOW_RGB);
    };
    // Mengatur opasitas terkomposisi GPU agar masterAlpha tidak terkuadratkan
    const syncCanvasOpacity = () => {
        if (!active || destroyed || masterAlpha <= 0.001) {
            canvas.style.opacity = '0';
            return;
        }
        canvas.style.opacity = masterAlpha >= 0.999 ? '1' : masterAlpha.toFixed(4);
    };
    // Menyesuaikan backing store kanvas dengan DPR maksimum 1.5
    const applyResize = (w, h, dpr) => {
        const nextW = Math.max(1, Math.round(w ?? resolveViewportWidth()));
        const nextH = Math.max(1, Math.round(h ?? resolveViewportHeight()));
        const rawDpr = dpr ?? (typeof window !== 'undefined' ? window.devicePixelRatio || 1 : 1);
        const nextDpr = clamp(rawDpr, 1, MAX_DPR);
        const backingW = Math.max(1, Math.round(nextW * nextDpr));
        const backingH = Math.max(1, Math.round(nextH * nextDpr));
        cssW = nextW;
        cssH = nextH;
        currentDpr = nextDpr;
        needsResize = false;
        if (canvas.width !== backingW || canvas.height !== backingH) {
            canvas.width = backingW;
            canvas.height = backingH;
        }
        if (ctx) {
            ctx.setTransform(currentDpr, 0, 0, currentDpr, 0, 0);
        }
    };
    // --------------------------------------------------------------------------
    // Sub-bagian: Koreografi Zona, Anti-Klaster, & Redaman Spasial (Feathering)
    // --------------------------------------------------------------------------
    // Menentukan zona aktif untuk langkah siklus saat ini (tiap siklus ke-3 balik kiri/kanan)
    const getZoneForStep = (cycle, step) => {
        if (step === 2)
            return 'center';
        const flipFlanks = cycle % 3 === 2;
        if (step === 0)
            return flipFlanks ? 'right' : 'left';
        return flipFlanks ? 'left' : 'right';
    };
    // Memilih tipe kembang api berbobot tanpa mengulang tipe yang sama berurutan
    const pickArchetype = () => {
        let totalWeight = 0;
        for (let i = 0; i < ARCHETYPE_WEIGHTS.length; i++) {
            const entry = ARCHETYPE_WEIGHTS[i];
            if (entry.type !== lastArchetype)
                totalWeight += entry.weight;
        }
        let roll = Math.random() * totalWeight;
        for (let i = 0; i < ARCHETYPE_WEIGHTS.length; i++) {
            const entry = ARCHETYPE_WEIGHTS[i];
            if (entry.type === lastArchetype)
                continue;
            roll -= entry.weight;
            if (roll <= 0) {
                lastArchetype = entry.type;
                return entry.type;
            }
        }
        const fallback = lastArchetype === 'chrysanthemum' ? 'willow' : 'chrysanthemum';
        lastArchetype = fallback;
        return fallback;
    };
    // Memilih 1 palet warna dominan tanpa mengulang 2 indeks palet terakhir
    const pickPalette = (willowOnly) => {
        let totalWeight = 0;
        const candidates = [];
        for (let i = 0; i < PALETTES.length; i++) {
            const pal = PALETTES[i];
            if (willowOnly && !pal.willowEligible)
                continue;
            if (recentPalettes.includes(i))
                continue;
            candidates.push(i);
            totalWeight += pal.weight;
        }
        // Fallback aman apabila seluruh kandidat willow sedang berada di riwayat 2 terakhir
        if (candidates.length === 0) {
            const lastIdx = recentPalettes.length > 0 ? recentPalettes[recentPalettes.length - 1] : -1;
            for (let i = 0; i < PALETTES.length; i++) {
                const pal = PALETTES[i];
                if (willowOnly && !pal.willowEligible)
                    continue;
                if (i === lastIdx)
                    continue;
                candidates.push(i);
                totalWeight += pal.weight;
            }
        }
        let picked = candidates[0] ?? CHAMPAGNE_IDX;
        let roll = Math.random() * totalWeight;
        for (let i = 0; i < candidates.length; i++) {
            const idx = candidates[i];
            roll -= PALETTES[idx].weight;
            if (roll <= 0) {
                picked = idx;
                break;
            }
        }
        recentPalettes.push(picked);
        if (recentPalettes.length > 2)
            recentPalettes.shift();
        return picked;
    };
    // Mengecek apakah koordinat terlalu dekat dengan kotak judul THANK YOU.
    const isInsideInflatedSafeRect = (x, y, s) => {
        if (!safeRect || safeRect.width <= 0 || safeRect.height <= 0)
            return false;
        if (safeRect.top + safeRect.height <= 0 || safeRect.top >= cssH)
            return false;
        const padX = 115 * s;
        const padY = 95 * s;
        return (x >= safeRect.left - padX &&
            x <= safeRect.left + safeRect.width + padX &&
            y >= safeRect.top - padY &&
            y <= safeRect.top + safeRect.height + padY);
    };
    // Memilih titik ledak anti-klaster pada zona target dengan jarak aman dari navbar & THANK YOU.
    const pickBurstPosition = (zone, u, s) => {
        const minTopY = Math.max(0.19 * cssH, 128 * u);
        const minTopNorm = clamp(minTopY / Math.max(1, cssH), 0.20, 0.34);
        let xMin = 0.08;
        let xMax = 0.27;
        let yMin = minTopNorm;
        let yMax = 0.62;
        if (zone === 'right') {
            xMin = 0.73;
            xMax = 0.92;
        }
        else if (zone === 'center') {
            xMin = 0.34;
            xMax = 0.66;
            yMax = Math.max(yMin + 0.04, 0.39);
        }
        const prevAny = recentBursts.length > 0 ? recentBursts[recentBursts.length - 1] : null;
        const prevSame = lastZoneCoord[zone];
        let bestXNorm = (xMin + xMax) * 0.5;
        let bestYNorm = (yMin + yMax) * 0.5;
        let bestScore = -Infinity;
        for (let attempt = 0; attempt < 16; attempt++) {
            const xNorm = rand(xMin, xMax);
            const yNorm = rand(yMin, yMax);
            const px = xNorm * cssW;
            const py = yNorm * cssH;
            const tooHigh = py < minTopY;
            const inSafe = isInsideInflatedSafeRect(px, py, s);
            const distPrev = prevAny ? Math.hypot(xNorm - prevAny.xNorm, yNorm - prevAny.yNorm) : 1;
            const distSame = prevSame ? Math.hypot(xNorm - prevSame.xNorm, yNorm - prevSame.yNorm) : 1;
            if (!tooHigh && !inSafe && distPrev >= 0.24 && distSame >= 0.16) {
                return { x: px, y: py, xNorm, yNorm };
            }
            // Hitung skor fallback terbaik jika 16 percobaan belum memenuhi seluruh syarat
            let minRecentDist = distPrev;
            for (let j = 0; j < recentBursts.length; j++) {
                const rec = recentBursts[j];
                const d = Math.hypot(xNorm - rec.xNorm, yNorm - rec.yNorm);
                if (d < minRecentDist)
                    minRecentDist = d;
            }
            const score = (tooHigh ? -3.0 : 0) +
                (inSafe ? -2.5 : 0) +
                Math.min(distPrev, 0.36) +
                Math.min(distSame, 0.26) +
                minRecentDist * 0.4;
            if (score > bestScore) {
                bestScore = score;
                bestXNorm = xNorm;
                bestYNorm = yNorm;
            }
        }
        return {
            x: bestXNorm * cssW,
            y: Math.max(minTopY, bestYNorm * cssH),
            xNorm: bestXNorm,
            yNorm: Math.max(minTopNorm, bestYNorm)
        };
    };
    // Mencatat koordinat ledak terakhir (maks 4 catatan) untuk guard anti-klaster
    const recordBurstCoord = (xNorm, yNorm, zone) => {
        const rec = { xNorm, yNorm, zone };
        recentBursts.push(rec);
        if (recentBursts.length > 4)
            recentBursts.shift();
        lastZoneCoord[zone] = rec;
    };
    // Menghitung redaman tepi layar & zona aman elips di belakang THANK YOU.
    const computeSpatialAlpha = (x, y, s) => {
        const topFade = smoothstep(0.015 * cssH, 0.10 * cssH, y);
        const bottomFade = 1 - smoothstep(0.86 * cssH, 0.97 * cssH, y);
        const leftFade = smoothstep(0.015 * cssW, 0.06 * cssW, x);
        const rightFade = 1 - smoothstep(0.94 * cssW, 0.985 * cssW, x);
        let safeFade = 1;
        if (safeRect &&
            safeRect.width > 0 &&
            safeRect.height > 0 &&
            safeRect.top + safeRect.height > 0 &&
            safeRect.top < cssH) {
            const cx = safeRect.left + safeRect.width * 0.5;
            const cy = safeRect.top + safeRect.height * 0.5;
            const rx = safeRect.width * 0.56 + 44 * s;
            const ry = safeRect.height * 0.60 + 36 * s;
            const d = Math.hypot((x - cx) / rx, (y - cy) / ry);
            safeFade = 0.26 + 0.74 * smoothstep(0.65, 1.35, d);
        }
        return topFade * bottomFade * leftFade * rightFade * safeFade;
    };
    // Membentuk sebaran percikan organik berisi kedalaman radial, gap sudut, 2-3 lobus, & rotasi elips
    const spawnOrganicRing = (cx, cy, s, windX, spec) => {
        const room = MAX_PARTICLES - particles.length;
        if (room <= 0)
            return;
        const count = Math.min(spec.count, room);
        const gapAngle = rand(0, TWO_PI);
        const gapHalfWidth = rand(0.24, 0.38);
        const lobes = Math.random() < 0.52 ? 2 : 3;
        const amp1 = rand(0.16, 0.28);
        const amp2 = rand(0.08, 0.14);
        const phi0 = rand(0, TWO_PI);
        const phi1 = rand(0, TWO_PI);
        const tilt = rand(-0.45, 0.45);
        const cosTilt = Math.cos(tilt);
        const sinTilt = Math.sin(tilt);
        const stepAngle = TWO_PI / count;
        // Pilih ~28% percikan menyebar sebagai pengisi radial dalam agar tidak tampak seperti cincin O kosong
        const interiorSet = new Set();
        if (spec.interiorRatio > 0 && count > 4) {
            const targetInterior = Math.max(1, Math.round(count * spec.interiorRatio));
            const step = count / targetInterior;
            const offset = rand(0, step);
            for (let k = 0; k < targetInterior; k++) {
                interiorSet.add(Math.floor(offset + k * step) % count);
            }
        }
        // Pilih indeks menyebar di lapisan luar untuk streamer & crackle agar tidak menumpuk di satu sisi
        const streamerSet = new Set();
        if (spec.streamerCount > 0 && count > 0) {
            const targetStreamers = Math.min(spec.streamerCount, count);
            const stride = Math.max(1, Math.floor(count / targetStreamers));
            const offset = randInt(0, count - 1);
            for (let st = 0; st < targetStreamers; st++) {
                let idx = (offset + st * stride + randInt(0, Math.max(0, stride - 1))) % count;
                if (interiorSet.has(idx))
                    idx = (idx + 1) % count;
                if (!interiorSet.has(idx))
                    streamerSet.add(idx);
            }
        }
        const crackleSet = new Set();
        if (spec.crackleCount > 0 && count > 0) {
            const targetCrackles = Math.min(spec.crackleCount, count);
            const stride = Math.max(1, Math.floor(count / targetCrackles));
            const offset = randInt(0, count - 1);
            for (let c = 0; c < targetCrackles; c++) {
                crackleSet.add((offset + c * stride) % count);
            }
        }
        for (let i = 0; i < count; i++) {
            let theta = i * stepAngle + rand(-0.42, 0.42) * stepAngle;
            const isInterior = interiorSet.has(i);
            // Dorong ~45% percikan luar yang jatuh di celah sudut ke lobus terdekat agar tidak simetris
            if (!isInterior) {
                const deltaGap = wrapAngle(theta - gapAngle);
                if (Math.abs(deltaGap) < gapHalfWidth && Math.random() < 0.45) {
                    const pushDir = deltaGap >= 0 ? 1 : -1;
                    theta = gapAngle + pushDir * (gapHalfWidth + rand(0.06, 0.24));
                }
            }
            const lobeGain = 1 + amp1 * Math.cos(lobes * theta + phi0) + amp2 * Math.sin((lobes + 1) * theta + phi1);
            let speedMult;
            if (isInterior) {
                speedMult = rand(0.22, 0.56);
            }
            else {
                speedMult = clamp(lobeGain * rand(spec.randSpeedMin, spec.randSpeedMax), spec.speedMin, spec.speedMax);
            }
            const isStreamer = !isInterior && streamerSet.has(i);
            if (isStreamer) {
                speedMult *= rand(1.12, 1.26);
            }
            const speed = spec.baseSpeed * speedMult;
            const lx = Math.cos(theta) * speed * spec.aspectX;
            const ly = Math.sin(theta) * speed * spec.aspectY;
            const vx = lx * cosTilt - ly * sinTilt;
            const vy = lx * sinTilt + ly * cosTilt;
            const startJitter = rand(1.0, 4.2) * s;
            const invLen = speed > 0.001 ? 1 / Math.hypot(vx, vy) : 0;
            const sx = cx + vx * invLen * startJitter;
            const sy = cy + vy * invLen * startJitter;
            const lifeMult = isStreamer ? 1.07 : isInterior ? rand(0.80, 0.94) : 1;
            particles.push({
                x: sx,
                y: sy,
                midX: sx,
                midY: sy,
                tailX: sx,
                tailY: sy,
                vx,
                vy,
                drag: rand(spec.dragMin, spec.dragMax),
                gravity: rand(spec.gravityMin, spec.gravityMax) * s,
                windX,
                age: 0,
                life: rand(spec.lifeMin, spec.lifeMax) * lifeMult,
                size: rand(spec.sizeMin, spec.sizeMax) * s * (isInterior ? 0.90 : 1),
                paletteIdx: spec.paletteIdx,
                trailMidRate: rand(spec.trailMidMin, spec.trailMidMax),
                trailTailRate: rand(spec.trailTailMin, spec.trailTailMax),
                flickerFreq: spec.shimmerTail ? rand(16, 26) : 0,
                flickerPhase: rand(0, TWO_PI),
                shimmerTail: spec.shimmerTail,
                canCrackle: crackleSet.has(i),
                crackled: false,
                isTwinkle: false,
                renderAlpha: 0,
                renderT: 0
            });
        }
    };
    // Memunculkan kilat ledakan lokal berwarna memakai sprite 32x32 (tanpa fill layar penuh)
    const spawnFlash = (x, y, paletteIdx, s) => {
        const flash = {
            x,
            y,
            age: 0,
            duration: rand(0.18, 0.24),
            startRadius: 24 * s,
            endRadius: 135 * s,
            peakAlpha: rand(0.22, 0.28),
            paletteIdx
        };
        if (flashes.length < MAX_FLASHES) {
            flashes.push(flash);
        }
        else {
            flashes[0] = flash;
        }
    };
    // Meledakkan shell kembang api sesuai arketipe (chrysanthemum / willow / doublePeony)
    const detonateShell = (x, y, zone, archetype, paletteIdx) => {
        const s = resolvePhysicsScale();
        const windX = rand(-11, 11) * s;
        spawnFlash(x, y, paletteIdx, s);
        if (archetype === 'chrysanthemum') {
            spawnOrganicRing(x, y, s, windX, {
                count: randInt(44, 56),
                paletteIdx,
                aspectX: rand(0.94, 1.14),
                aspectY: rand(0.84, 1.04),
                baseSpeed: rand(355, 455) * s,
                speedMin: 0.50,
                speedMax: 1.24,
                randSpeedMin: 0.56,
                randSpeedMax: 1.14,
                interiorRatio: 0.28,
                streamerCount: randInt(5, 7),
                dragMin: 1.72,
                dragMax: 2.20,
                gravityMin: 110,
                gravityMax: 145,
                lifeMin: 1.38,
                lifeMax: 1.95,
                trailMidMin: 13,
                trailMidMax: 17,
                trailTailMin: 4.8,
                trailTailMax: 7.0,
                sizeMin: 2.3,
                sizeMax: 3.3,
                shimmerTail: false,
                crackleCount: 0
            });
        }
        else if (archetype === 'willow') {
            spawnOrganicRing(x, y, s, windX, {
                count: randInt(36, 46),
                paletteIdx,
                aspectX: rand(1.06, 1.18),
                aspectY: rand(0.78, 0.94),
                baseSpeed: rand(295, 385) * s,
                speedMin: 0.50,
                speedMax: 1.24,
                randSpeedMin: 0.56,
                randSpeedMax: 1.14,
                interiorRatio: 0.28,
                streamerCount: randInt(5, 7),
                dragMin: 1.85,
                dragMax: 2.35,
                gravityMin: 175,
                gravityMax: 230,
                lifeMin: 1.85,
                lifeMax: 2.55,
                trailMidMin: 8.5,
                trailMidMax: 11.5,
                trailTailMin: 3.0,
                trailTailMax: 4.6,
                sizeMin: 2.1,
                sizeMax: 3.0,
                shimmerTail: true,
                crackleCount: 0
            });
        }
        else {
            // Double Peony: inti dalam hangat (champagneGold / warmSilver) + kelopak luar berwarna
            const innerPaletteIdx = paletteIdx === CHAMPAGNE_IDX
                ? WARM_SILVER_IDX
                : paletteIdx === WARM_SILVER_IDX
                    ? CHAMPAGNE_IDX
                    : Math.random() < 0.65
                        ? CHAMPAGNE_IDX
                        : WARM_SILVER_IDX;
            let outerCount = randInt(28, 36);
            let innerCount = randInt(16, 20);
            const availRoom = Math.max(0, MAX_PARTICLES - particles.length);
            if (outerCount + innerCount > availRoom) {
                outerCount = Math.floor(availRoom * 0.64);
                innerCount = Math.max(0, availRoom - outerCount);
            }
            spawnOrganicRing(x, y, s, windX, {
                count: outerCount,
                paletteIdx,
                aspectX: rand(0.96, 1.14),
                aspectY: rand(0.84, 1.02),
                baseSpeed: rand(365, 465) * s,
                speedMin: 0.64,
                speedMax: 1.22,
                randSpeedMin: 0.66,
                randSpeedMax: 1.12,
                interiorRatio: 0,
                streamerCount: randInt(5, 7),
                dragMin: 1.75,
                dragMax: 2.22,
                gravityMin: 110,
                gravityMax: 145,
                lifeMin: 1.35,
                lifeMax: 1.85,
                trailMidMin: 13,
                trailMidMax: 17,
                trailTailMin: 4.8,
                trailTailMax: 7.0,
                sizeMin: 2.4,
                sizeMax: 3.4,
                shimmerTail: false,
                crackleCount: randInt(7, 10)
            });
            spawnOrganicRing(x, y, s, windX, {
                count: innerCount,
                paletteIdx: innerPaletteIdx,
                aspectX: rand(0.92, 1.08),
                aspectY: rand(0.88, 1.04),
                baseSpeed: rand(195, 260) * s,
                speedMin: 0.42,
                speedMax: 0.78,
                randSpeedMin: 0.46,
                randSpeedMax: 0.74,
                interiorRatio: 0,
                streamerCount: 0,
                dragMin: 1.90,
                dragMax: 2.35,
                gravityMin: 100,
                gravityMax: 132,
                lifeMin: 0.95,
                lifeMax: 1.35,
                trailMidMin: 13,
                trailMidMax: 17,
                trailTailMin: 4.8,
                trailTailMax: 7.0,
                sizeMin: 2.2,
                sizeMax: 3.0,
                shimmerTail: false,
                crackleCount: 0
            });
        }
        burstCount += 1;
        lastZone = zone;
        zonesFired[zone] += 1;
        recordBurstCoord(x / Math.max(1, cssW), y / Math.max(1, cssH), zone);
    };
    // Meluncurkan roket pendek halus ke titik target sebelum meledak
    const launchMiniRocket = (targetX, targetY, zone, archetype, paletteIdx, s) => {
        if (rockets.length >= MAX_ROCKETS) {
            detonateShell(targetX, targetY, zone, archetype, paletteIdx);
            return;
        }
        const startX = clamp(targetX + rand(-28, 28) * s, 16 * s, Math.max(16 * s, cssW - 16 * s));
        const startY = Math.min(cssH - 10 * s, targetY + rand(105, 155) * s);
        recordBurstCoord(targetX / Math.max(1, cssW), targetY / Math.max(1, cssH), zone);
        rockets.push({
            startX,
            startY,
            targetX,
            targetY,
            bendX: rand(-16, 16) * s,
            age: 0,
            duration: rand(0.22, 0.32),
            x: startX,
            y: startY,
            midX: startX,
            midY: startY,
            tailX: startX,
            tailY: startY,
            zone,
            archetype,
            paletteIdx
        });
    };
    // Memunculkan 2 kilau twinkle kecil di ujung hidup percikan doublePeony
    const spawnCrackleTwinkles = (parent, s) => {
        if (particles.length + 2 > MAX_PARTICLES)
            return;
        const baseAngle = rand(0, TWO_PI);
        for (let k = 0; k < 2; k++) {
            const angle = k === 0 ? baseAngle : baseAngle + Math.PI + rand(-0.75, 0.75);
            const speed = rand(40, 74) * s;
            const twinklePalette = k === 0 ? CHAMPAGNE_IDX : parent.paletteIdx;
            particles.push({
                x: parent.x,
                y: parent.y,
                midX: parent.x,
                midY: parent.y,
                tailX: parent.x,
                tailY: parent.y,
                vx: Math.cos(angle) * speed,
                vy: Math.sin(angle) * speed,
                drag: 3.1,
                gravity: 82 * s,
                windX: parent.windX * 0.5,
                age: 0,
                life: rand(0.22, 0.34),
                size: 1.45 * s,
                paletteIdx: twinklePalette,
                trailMidRate: 22,
                trailTailRate: 11,
                flickerFreq: rand(26, 38),
                flickerPhase: rand(0, TWO_PI),
                shimmerTail: true,
                canCrackle: false,
                crackled: true,
                isTwinkle: true,
                renderAlpha: 0,
                renderT: 0
            });
        }
    };
    // Memicu satu siklus koreografi berikutnya agar 2-3 kembang api mekar serempak seimbang
    const spawnNextChoreographedBurst = () => {
        const zone = getZoneForStep(cycleIndex, cycleStep);
        triggerBurstInternal(zone, false);
        if (cycleStep === 0) {
            cycleStep = 1;
            nextSpawnTimer = rand(0.28, 0.42);
        }
        else if (cycleStep === 1) {
            cycleStep = 2;
            nextSpawnTimer = rand(0.32, 0.48);
        }
        else {
            cycleStep = 0;
            cycleIndex += 1;
            nextSpawnTimer = rand(0.44, 0.64);
        }
    };
    const triggerBurstInternal = (zone, immediate = false) => {
        if (destroyed || isReducedMotion())
            return;
        ensureSprites();
        if (active && (needsResize || canvas.width <= 1 || canvas.height <= 1)) {
            applyResize(pendingWidth, pendingHeight, pendingDpr);
        }
        else if (!active && needsResize) {
            cssW = Math.max(1, Math.round(pendingWidth ?? resolveViewportWidth()));
            cssH = Math.max(1, Math.round(pendingHeight ?? resolveViewportHeight()));
        }
        const u = resolveUiScale();
        const s = resolvePhysicsScale();
        const targetZone = zone ?? getZoneForStep(cycleIndex, cycleStep);
        const archetype = pickArchetype();
        const paletteIdx = pickPalette(archetype === 'willow');
        const pos = pickBurstPosition(targetZone, u, s);
        if (immediate) {
            detonateShell(pos.x, pos.y, targetZone, archetype, paletteIdx);
        }
        else {
            launchMiniRocket(pos.x, pos.y, targetZone, archetype, paletteIdx, s);
        }
    };
    // --------------------------------------------------------------------------
    // Sub-bagian: Simulasi Fisika Framerate-Independent & Pipeline Render 2-Pass
    // --------------------------------------------------------------------------
    const stepSimulation = (dt) => {
        const s = resolvePhysicsScale();
        if (spawning) {
            nextSpawnTimer -= dt;
            if (nextSpawnTimer <= 0) {
                spawnNextChoreographedBurst();
            }
        }
        // Perbarui roket peluncur (loop mundur + swap-remove tanpa alokasi baru)
        const rocketMidFactor = 1 - Math.exp(-26 * dt);
        const rocketTailFactor = 1 - Math.exp(-12 * dt);
        for (let i = rockets.length - 1; i >= 0; i--) {
            const r = rockets[i];
            r.age += dt;
            const progress = clamp(r.age / r.duration, 0, 1);
            const ease = 1 - (1 - progress) * (1 - progress);
            r.x = r.startX + (r.targetX - r.startX) * ease + 4 * ease * (1 - ease) * r.bendX;
            r.y = r.startY + (r.targetY - r.startY) * ease;
            r.midX += (r.x - r.midX) * rocketMidFactor;
            r.midY += (r.y - r.midY) * rocketMidFactor;
            r.tailX += (r.midX - r.tailX) * rocketTailFactor;
            r.tailY += (r.midY - r.tailY) * rocketTailFactor;
            if (r.age >= r.duration) {
                const lastIdx = rockets.length - 1;
                rockets[i] = rockets[lastIdx];
                rockets.pop();
                detonateShell(r.targetX, r.targetY, r.zone, r.archetype, r.paletteIdx);
            }
        }
        // Perbarui kilat ledakan lokal
        for (let i = flashes.length - 1; i >= 0; i--) {
            const f = flashes[i];
            f.age += dt;
            if (f.age >= f.duration) {
                const lastIdx = flashes.length - 1;
                flashes[i] = flashes[lastIdx];
                flashes.pop();
            }
        }
        // Perbarui partikel percikan dan ekor 3-knot eksponensial
        for (let i = particles.length - 1; i >= 0; i--) {
            const p = particles[i];
            p.age += dt;
            if (p.age >= p.life) {
                const lastIdx = particles.length - 1;
                particles[i] = particles[lastIdx];
                particles.pop();
                continue;
            }
            const dragFactor = Math.exp(-p.drag * dt);
            p.vx = p.vx * dragFactor + p.windX * dt;
            p.vy = p.vy * dragFactor + p.gravity * dt;
            p.x += p.vx * dt;
            p.y += p.vy * dt;
            const f1 = 1 - Math.exp(-p.trailMidRate * dt);
            const f2 = 1 - Math.exp(-p.trailTailRate * dt);
            p.midX += (p.x - p.midX) * f1;
            p.midY += (p.y - p.midY) * f1;
            p.tailX += (p.midX - p.tailX) * f2;
            p.tailY += (p.midY - p.tailY) * f2;
            const t = p.age / p.life;
            if (p.canCrackle && !p.crackled && t >= 0.78) {
                p.crackled = true;
                spawnCrackleTwinkles(p, s);
            }
        }
    };
    // Merender seluruh entitas pada latar transparan (source-over -> lighter berwarna kaya)
    const renderFrame = () => {
        if (!ctx)
            return;
        ctx.globalCompositeOperation = 'source-over';
        ctx.globalAlpha = 1;
        ctx.clearRect(0, 0, cssW, cssH);
        if (masterAlpha <= 0.004)
            return;
        if (rockets.length === 0 && particles.length === 0 && flashes.length === 0)
            return;
        const s = resolvePhysicsScale();
        ctx.lineCap = 'round';
        // PASS 1 (source-over): Roket mini, ekor komet lengkung panjang, & kepala percikan cerah
        for (let i = 0; i < rockets.length; i++) {
            const r = rockets[i];
            const progress = clamp(r.age / r.duration, 0, 1);
            const fadeIn = smoothstep(0, 0.20, progress);
            const fadeOut = 1 - smoothstep(0.84, 1.0, progress);
            const spatial = computeSpatialAlpha(r.x, r.y, s);
            const alpha = 0.44 * fadeIn * fadeOut * spatial;
            if (alpha <= 0.008)
                continue;
            ctx.strokeStyle = ROCKET_STREAK_COLOR;
            ctx.lineWidth = Math.max(1.0, 1.55 * s);
            ctx.globalAlpha = alpha;
            ctx.beginPath();
            ctx.moveTo(r.x, r.y);
            ctx.quadraticCurveTo(r.midX, r.midY, r.tailX, r.tailY);
            ctx.stroke();
            ctx.fillStyle = ROCKET_TIP_COLOR;
            ctx.globalAlpha = alpha * 0.90;
            ctx.beginPath();
            ctx.arc(r.x, r.y, Math.max(0.9, 1.25 * s), 0, TWO_PI);
            ctx.fill();
        }
        for (let i = 0; i < particles.length; i++) {
            const p = particles[i];
            const t = p.age / p.life;
            // Kurva luminositas plateau: tahan kecerahan warna penuh selama fase mekar
            const lifeFade = t < 0.06
                ? t / 0.06
                : t < 0.42
                    ? 1.0 - 0.10 * ((t - 0.06) / 0.36)
                    : 0.90 * Math.pow(1 - (t - 0.42) / 0.58, p.isTwinkle ? 1.5 : 1.32);
            let shimmer = 1;
            if (p.shimmerTail && (p.isTwinkle || t >= 0.62)) {
                const depth = p.isTwinkle ? 0.52 : smoothstep(0.62, 0.84, t) * 0.46;
                const wave = 0.5 + 0.5 * Math.sin(p.age * p.flickerFreq + p.flickerPhase);
                shimmer = 1 - depth + depth * wave;
            }
            const spatial = computeSpatialAlpha(p.x, p.y, s);
            const alpha = lifeFade * shimmer * spatial;
            p.renderAlpha = alpha;
            p.renderT = t;
            if (alpha <= 0.008)
                continue;
            const pal = PALETTES[p.paletteIdx];
            const vividColor = t < 0.10 ? pal.core : t <= 0.74 ? pal.body : pal.ember;
            // Ekor komet lengkung penuh dari kepala ke ujung ekor tanpa patah sudut
            ctx.strokeStyle = t > 0.74 ? pal.ember : pal.body;
            ctx.lineWidth = Math.max(0.85, p.size * (0.76 - 0.28 * t));
            ctx.globalAlpha = alpha * (p.isTwinkle ? 0.50 : 0.58);
            ctx.beginPath();
            ctx.moveTo(p.x, p.y);
            ctx.quadraticCurveTo(p.midX, p.midY, p.tailX, p.tailY);
            ctx.stroke();
            // Busur paruh depan presisi (subdivisi De Casteljau) agar kilau depan menyatu mulus
            if (!p.isTwinkle) {
                const q1x = (p.x + p.midX) * 0.5;
                const q1y = (p.y + p.midY) * 0.5;
                const q2x = (p.x + 2 * p.midX + p.tailX) * 0.25;
                const q2y = (p.y + 2 * p.midY + p.tailY) * 0.25;
                ctx.strokeStyle = vividColor;
                ctx.lineWidth = Math.max(1.0, p.size * (1.08 - 0.34 * t));
                ctx.globalAlpha = alpha * 0.95;
                ctx.beginPath();
                ctx.moveTo(p.x, p.y);
                ctx.quadraticCurveTo(q1x, q1y, q2x, q2y);
                ctx.stroke();
            }
            // Titik kepala percikan tajam berwarna jenuh
            const headRadius = Math.max(0.8, p.size * (0.56 - 0.18 * t));
            ctx.fillStyle = vividColor;
            ctx.globalAlpha = alpha * 0.96;
            ctx.beginPath();
            ctx.arc(p.x, p.y, headRadius, 0, TWO_PI);
            ctx.fill();
        }
        // PASS 2 (lighter): Kilat ledakan berwarna, halo warna kaya, & pijar inti putih terkendali
        if (paletteSprites && coreSprite) {
            ctx.globalCompositeOperation = 'lighter';
            for (let i = 0; i < flashes.length; i++) {
                const f = flashes[i];
                const t = clamp(f.age / f.duration, 0, 1);
                const env = t < 0.18 ? t / 0.18 : Math.pow(1 - (t - 0.18) / 0.82, 1.5);
                const spatial = computeSpatialAlpha(f.x, f.y, s);
                const alpha = f.peakAlpha * env * spatial;
                if (alpha <= 0.005)
                    continue;
                const ease = 1 - (1 - t) * (1 - t);
                const radius = f.startRadius + (f.endRadius - f.startRadius) * ease;
                ctx.globalAlpha = alpha;
                ctx.drawImage(paletteSprites[f.paletteIdx], f.x - radius, f.y - radius, radius * 2, radius * 2);
            }
            for (let i = 0; i < particles.length; i++) {
                const p = particles[i];
                const alpha = p.renderAlpha;
                if (alpha <= 0.015)
                    continue;
                const t = p.renderT;
                const earlyBloom = t < 0.34;
                const haloGain = p.isTwinkle ? 0.38 : earlyBloom ? 0.62 : 0.46;
                const haloAlpha = alpha * haloGain;
                if (haloAlpha > 0.01) {
                    const haloMult = p.isTwinkle ? 3.8 : earlyBloom ? 6.0 : 4.8;
                    const haloRadius = p.size * haloMult;
                    ctx.globalAlpha = haloAlpha;
                    ctx.drawImage(paletteSprites[p.paletteIdx], p.x - haloRadius, p.y - haloRadius, haloRadius * 2, haloRadius * 2);
                }
                // Inti putih sangat singkat & rendah agar warna kembang api tidak memutih pucat
                if (t < 0.24) {
                    const coreAlpha = alpha * (1 - t / 0.24) * 0.22;
                    if (coreAlpha > 0.01) {
                        const coreRadius = p.size * 1.7;
                        ctx.globalAlpha = coreAlpha;
                        ctx.drawImage(coreSprite, p.x - coreRadius, p.y - coreRadius, coreRadius * 2, coreRadius * 2);
                    }
                }
            }
        }
        ctx.globalCompositeOperation = 'source-over';
        ctx.globalAlpha = 1;
    };
    // Loop animasi utama rAF (terhenti total saat idle atau tab tersembunyi)
    const tick = (ts) => {
        rafId = null;
        if (!active || destroyed || document.hidden || isReducedMotion())
            return;
        const dt = lastTs === 0 ? 1 / 60 : Math.min(MAX_DT, Math.max(0, (ts - lastTs) / 1000));
        lastTs = ts;
        stepSimulation(dt);
        renderFrame();
        if (active && !destroyed && !document.hidden) {
            rafId = window.requestAnimationFrame(tick);
        }
    };
    // --------------------------------------------------------------------------
    // Sub-bagian: Listener Visibilitas Tab & Preferensi Reduced Motion
    // --------------------------------------------------------------------------
    const handleVisibilityChange = () => {
        if (destroyed)
            return;
        if (document.hidden) {
            if (rafId !== null) {
                window.cancelAnimationFrame(rafId);
                rafId = null;
            }
            return;
        }
        if (active && !isReducedMotion() && rafId === null) {
            lastTs = 0;
            rafId = window.requestAnimationFrame(tick);
        }
    };
    const handleReducedMotionChange = () => {
        if (destroyed)
            return;
        if (isReducedMotion()) {
            controller.stop();
        }
    };
    if (typeof document !== 'undefined') {
        document.addEventListener('visibilitychange', handleVisibilityChange);
    }
    if (reducedMotionQuery) {
        reducedMotionQuery.addEventListener('change', handleReducedMotionChange);
    }
    // --------------------------------------------------------------------------
    // Sub-bagian: Implementasi API Publik Controller
    // --------------------------------------------------------------------------
    const controller = {
        start(opts) {
            if (destroyed || isReducedMotion())
                return;
            ensureSprites();
            const wasInactive = !active;
            active = true;
            spawning = true;
            if (wasInactive && masterAlpha === 0 && defaultAlpha > 0) {
                masterAlpha = defaultAlpha;
            }
            if (needsResize || canvas.width <= 1 || canvas.height <= 1) {
                applyResize(pendingWidth, pendingHeight, pendingDpr);
            }
            canvas.style.visibility = 'visible';
            syncCanvasOpacity();
            lastTs = 0;
            if (wasInactive && opts?.burstNow) {
                const now = typeof performance !== 'undefined' ? performance.now() : Date.now();
                if (now - lastBurstNowTs >= BURST_NOW_COOLDOWN_MS) {
                    lastBurstNowTs = now;
                    triggerBurstInternal('left', true);
                    cycleIndex = 0;
                    cycleStep = 1;
                    nextSpawnTimer = 0.16;
                }
                else {
                    nextSpawnTimer = Math.min(nextSpawnTimer, rand(0.18, 0.28));
                }
            }
            else if (wasInactive) {
                nextSpawnTimer = rand(0.14, 0.24);
            }
            if (!document.hidden && rafId === null) {
                rafId = window.requestAnimationFrame(tick);
            }
        },
        stop() {
            active = false;
            spawning = false;
            masterAlpha = 0;
            if (rafId !== null) {
                window.cancelAnimationFrame(rafId);
                rafId = null;
            }
            particles.length = 0;
            rockets.length = 0;
            flashes.length = 0;
            lastTs = 0;
            if (ctx && canvas.width > 0 && canvas.height > 0) {
                ctx.save();
                ctx.setTransform(1, 0, 0, 1, 0, 0);
                ctx.clearRect(0, 0, canvas.width, canvas.height);
                ctx.restore();
            }
            canvas.style.opacity = '0';
            canvas.style.visibility = 'hidden';
        },
        setSpawning(enabled) {
            const wasDisabled = !spawning;
            spawning = enabled;
            if (enabled && wasDisabled && active && particles.length === 0 && rockets.length === 0) {
                nextSpawnTimer = Math.min(nextSpawnTimer, 0.14);
            }
        },
        setMasterAlpha(alpha) {
            masterAlpha = clamp(Number.isFinite(alpha) ? alpha : 0, 0, 1);
            if (active && !destroyed) {
                syncCanvasOpacity();
            }
        },
        resize(cssWidth, cssHeight, dpr) {
            if (destroyed)
                return;
            pendingWidth = cssWidth;
            pendingHeight = cssHeight;
            pendingDpr = dpr;
            if (!active) {
                needsResize = true;
                return;
            }
            applyResize(cssWidth, cssHeight, dpr);
        },
        setSafeRect(rect) {
            if (rect &&
                Number.isFinite(rect.left) &&
                Number.isFinite(rect.top) &&
                Number.isFinite(rect.width) &&
                Number.isFinite(rect.height) &&
                rect.width > 0 &&
                rect.height > 0) {
                if (safeRect) {
                    safeRect.left = rect.left;
                    safeRect.top = rect.top;
                    safeRect.width = rect.width;
                    safeRect.height = rect.height;
                }
                else {
                    safeRect = {
                        left: rect.left,
                        top: rect.top,
                        width: rect.width,
                        height: rect.height
                    };
                }
            }
            else {
                safeRect = null;
            }
        },
        triggerBurst(zone, immediate = false) {
            triggerBurstInternal(zone, immediate);
        },
        isRunning() {
            return active && rafId !== null;
        },
        getDebugState() {
            return {
                active,
                running: active && rafId !== null,
                spawning,
                masterAlpha,
                particles: particles.length,
                rockets: rockets.length,
                flashes: flashes.length,
                burstCount,
                lastZone,
                zonesFired: {
                    left: zonesFired.left,
                    right: zonesFired.right,
                    center: zonesFired.center
                },
                canvasWidth: canvas.width,
                canvasHeight: canvas.height
            };
        },
        destroy() {
            if (destroyed)
                return;
            controller.stop();
            destroyed = true;
            if (typeof document !== 'undefined') {
                document.removeEventListener('visibilitychange', handleVisibilityChange);
            }
            if (reducedMotionQuery) {
                reducedMotionQuery.removeEventListener('change', handleReducedMotionChange);
            }
            canvas.width = 0;
            canvas.height = 0;
            paletteSprites = null;
            coreSprite = null;
        }
    };
    return controller;
}
