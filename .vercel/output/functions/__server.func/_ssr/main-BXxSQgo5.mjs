import { $ as MeshBasicMaterial, A as DataTexture, B as IcosahedronGeometry, C as CircleGeometry, Ct as SpriteMaterial, D as ConeGeometry, Dt as Vector2, E as Color, Et as UnsignedByteType, F as ExtrudeGeometry, G as LineSegments, H as InstancedMesh, I as Float32BufferAttribute, J as LoopOnce, K as LinearFilter, L as FogExp2, M as DodecahedronGeometry, N as EdgesGeometry, O as CylinderGeometry, Ot as Vector3, P as Euler, Q as Mesh, R as Group, S as CapsuleGeometry, St as Sprite, T as Clock, Tt as TorusGeometry, U as LineBasicMaterial, V as InstancedBufferAttribute, W as LineLoop, X as MathUtils, Y as LoopRepeat, Z as Matrix4, _ as Box3, _t as ShaderMaterial, a as RenderPass, at as Plane, b as BufferGeometry, bt as SphereGeometry, c as GLTFLoader, ct as Points, d as mergeVertices, dt as RGBAFormat, et as MeshDepthMaterial, f as PMREMGenerator, ft as Raycaster, g as AnimationMixer, gt as Scene, h as AnimationClip, ht as SRGBColorSpace, i as UnrealBloomPass, it as PerspectiveCamera, j as DirectionalLight, k as DataArrayTexture, l as clone, lt as Quaternion, m as WebGLRenderer, mt as RepeatWrapping, n as DRACOLoader, nt as MeshStandardMaterial, o as EffectComposer, ot as PlaneGeometry, p as ShaderChunk, pt as RedFormat, q as LinearMipmapLinearFilter, r as OutputPass, rt as Object3D, s as ShaderPass, st as PointLight, t as TransformControls, tt as MeshPhysicalMaterial, u as mergeGeometries, ut as RGBADepthPacking, v as BoxGeometry, vt as Shape, w as ClampToEdgeWrapping, wt as TextureLoader, x as CanvasTexture, xt as SpotLight, y as BufferAttribute, yt as ShapeGeometry, z as HemisphereLight } from "../_libs/three.mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/main-BXxSQgo5.js
var ITEMS = {
	axe: {
		id: "axe",
		name: "Ascia da escursionista",
		w: 1,
		h: 3,
		stack: 1,
		color: "#7a5a3a",
		icon: "🪓",
		desc: "Taglia alberi e si difende. Si consuma: affilala e riparala."
	},
	stick: {
		id: "stick",
		name: "Rametti secchi",
		w: 1,
		h: 2,
		stack: 8,
		color: "#6b4f33",
		icon: "🥢",
		desc: "Legna secca per accendere fuochi, torce e attrezzi."
	},
	bowl: {
		id: "bowl",
		name: "Ciotola di legno",
		w: 1,
		h: 1,
		stack: 1,
		color: "#8a6238",
		icon: "🥣",
		desc: "Serve a sciogliere la neve al falò."
	},
	snow: {
		id: "snow",
		name: "Neve raccolta",
		w: 1,
		h: 1,
		stack: 4,
		color: "#c8d8e8",
		icon: "❄️",
		desc: "Da sciogliere al falò in una ciotola di legno."
	},
	stone: {
		id: "stone",
		name: "Pietra",
		w: 1,
		h: 1,
		stack: 6,
		color: "#777",
		icon: "🪨",
		desc: "Per falò e per affilare l'ascia."
	},
	herb: {
		id: "herb",
		name: "Erbe selvatiche",
		w: 1,
		h: 1,
		stack: 6,
		color: "#5a7040",
		icon: "🌿",
		desc: "Medicinali: bende alle erbe e tisane."
	},
	raw: {
		id: "raw",
		name: "Carne cruda",
		w: 2,
		h: 1,
		stack: 3,
		color: "#a33",
		icon: "🥩",
		desc: "Va cotta al fuoco. Il suo odore attira i lupi!"
	},
	cooked: {
		id: "cooked",
		name: "Carne cotta",
		w: 2,
		h: 1,
		stack: 3,
		color: "#8a4a22",
		icon: "🍖",
		desc: "Sazia molto.",
		use: "eat"
	},
	can: {
		id: "can",
		name: "Scatoletta",
		w: 1,
		h: 1,
		stack: 4,
		color: "#889",
		icon: "🥫",
		desc: "Cibo conservato.",
		use: "eat"
	},
	water: {
		id: "water",
		name: "Acqua",
		w: 1,
		h: 1,
		stack: 3,
		color: "#6ab",
		icon: "💧",
		desc: "Neve sciolta al fuoco.",
		use: "drink"
	},
	tea: {
		id: "tea",
		name: "Tisana calda",
		w: 1,
		h: 1,
		stack: 3,
		color: "#a85",
		icon: "🍵",
		desc: "Scalda il corpo e cura un po'.",
		use: "drink"
	},
	hide: {
		id: "hide",
		name: "Pelle",
		w: 2,
		h: 2,
		stack: 2,
		color: "#8a6a4a",
		icon: "🟫",
		desc: "Per vestiti pesanti."
	},
	cloth: {
		id: "cloth",
		name: "Stoffa",
		w: 1,
		h: 1,
		stack: 6,
		color: "#998877",
		icon: "🧶",
		desc: "Per bende e torce."
	},
	bandage: {
		id: "bandage",
		name: "Bende",
		w: 1,
		h: 1,
		stack: 4,
		color: "#ddd",
		icon: "🩹",
		desc: "Curano le ferite.",
		use: "heal"
	},
	torch: {
		id: "torch",
		name: "Torcia",
		w: 1,
		h: 2,
		stack: 1,
		color: "#c84",
		icon: "🔥",
		desc: "Luce e un po' di calore. Tiene lontani i lupi. [T]"
	},
	rifle: {
		id: "rifle",
		name: "Fucile da caccia",
		w: 1,
		h: 4,
		stack: 1,
		color: "#4a3a2a",
		icon: "🔫",
		desc: "Potente ma rumoroso. Munizioni rarissime. [2]"
	},
	ammo: {
		id: "ammo",
		name: "Munizioni",
		w: 1,
		h: 1,
		stack: 10,
		color: "#b93",
		icon: "•",
		desc: "Cartucce per il fucile."
	},
	powder: {
		id: "powder",
		name: "Polvere da sparo",
		w: 1,
		h: 1,
		stack: 5,
		color: "#333",
		icon: "⚫",
		desc: "Serve per costruire munizioni."
	},
	scrap: {
		id: "scrap",
		name: "Rottami",
		w: 1,
		h: 1,
		stack: 6,
		color: "#776",
		icon: "⚙️",
		desc: "Metallo per riparazioni e munizioni."
	},
	wire: {
		id: "wire",
		name: "Cavi",
		w: 1,
		h: 1,
		stack: 6,
		color: "#a63",
		icon: "〰️",
		desc: "Per trappole e batterie."
	},
	battery: {
		id: "battery",
		name: "Batteria",
		w: 2,
		h: 2,
		stack: 1,
		color: "#333",
		icon: "🔋",
		desc: "Serve al fuoristrada."
	},
	parts: {
		id: "parts",
		name: "Pezzi di ricambio",
		w: 2,
		h: 1,
		stack: 2,
		color: "#556",
		icon: "🔧",
		desc: "Il fuoristrada ne richiede 2."
	},
	fuel: {
		id: "fuel",
		name: "Tanica di benzina",
		w: 2,
		h: 2,
		stack: 1,
		color: "#a22",
		icon: "⛽",
		desc: "Carburante per il fuoristrada."
	},
	jacket: {
		id: "jacket",
		name: "Giaccone imbottito",
		w: 2,
		h: 2,
		stack: 1,
		color: "#46505a",
		icon: "🧥",
		desc: "Indossalo: resistenza al freddo +30%.",
		wear: "jacket",
		insul: .3
	},
	fur: {
		id: "fur",
		name: "Pelliccia",
		w: 2,
		h: 3,
		stack: 1,
		color: "#7a5a3a",
		icon: "🦺",
		desc: "Indossala: resistenza al freddo +40%.",
		wear: "jacket",
		insul: .4
	},
	suit: {
		id: "suit",
		name: "Tuta termica",
		w: 2,
		h: 3,
		stack: 1,
		color: "#2a3a4a",
		icon: "🥼",
		desc: "Strato termico: resistenza al freddo +35%.",
		wear: "suit",
		insul: .35
	},
	snare: {
		id: "snare",
		name: "Trappola",
		w: 2,
		h: 2,
		stack: 1,
		color: "#664",
		icon: "🪤",
		desc: "Piazzala per catturare conigli.",
		use: "place"
	},
	kit: {
		id: "kit",
		name: "Kit riparazione",
		w: 2,
		h: 1,
		stack: 2,
		color: "#669",
		icon: "🧰",
		desc: "Ripara il fuoristrada."
	},
	rope: {
		id: "rope",
		name: "Pezzo di corda",
		w: 1,
		h: 1,
		stack: 4,
		color: "#a8885a",
		icon: "🪢",
		desc: "Corda robusta: serve per legare il martello."
	},
	hammer: {
		id: "hammer",
		name: "Martello di pietra",
		w: 1,
		h: 2,
		stack: 1,
		color: "#6a6a66",
		icon: "🔨",
		desc: "Pietra legata a un manico: serve per costruire e smontare baracche."
	},
	backpack: {
		id: "backpack",
		name: "Zaino grande",
		w: 2,
		h: 2,
		stack: 1,
		color: "#554",
		icon: "🎒",
		desc: "Espande lo spazio."
	}
};
var UID = 1;
/** a fresh id for a stack loaded from a save */
function newUid() {
	return UID++;
}
var Grid = class {
	w;
	h;
	name;
	items = [];
	constructor(w, h, name = "Zaino") {
		this.w = w;
		this.h = h;
		this.name = name;
	}
	size(s) {
		const d = ITEMS[s.id];
		return s.rot ? {
			w: d.h,
			h: d.w
		} : {
			w: d.w,
			h: d.h
		};
	}
	fits(x, y, w, h, ignore) {
		if (x < 0 || y < 0 || x + w > this.w || y + h > this.h) return false;
		for (const it of this.items) {
			if (it === ignore) continue;
			const s = this.size(it);
			if (x < it.x + s.w && x + w > it.x && y < it.y + s.h && y + h > it.y) return false;
		}
		return true;
	}
	at(x, y) {
		return this.items.find((it) => {
			const s = this.size(it);
			return x >= it.x && x < it.x + s.w && y >= it.y && y < it.y + s.h;
		});
	}
	count(id) {
		return this.items.filter((i) => i.id === id).reduce((a, b) => a + b.n, 0);
	}
	find(id) {
		return this.items.find((i) => i.id === id);
	}
	/** add n items; returns how many could not fit */
	add(id, n = 1, dur) {
		const d = ITEMS[id];
		for (const it of this.items) {
			if (n <= 0) break;
			if (it.id === id && it.n < d.stack) {
				const k = Math.min(n, d.stack - it.n);
				it.n += k;
				n -= k;
			}
		}
		while (n > 0) {
			const spot = this.freeSpot(id);
			if (!spot) break;
			const k = Math.min(n, d.stack);
			this.items.push({
				id,
				n: k,
				x: spot.x,
				y: spot.y,
				rot: spot.rot,
				dur,
				uid: UID++
			});
			n -= k;
		}
		return n;
	}
	freeSpot(id) {
		const d = ITEMS[id];
		for (const rot of [false, true]) {
			const w = rot ? d.h : d.w, h = rot ? d.w : d.h;
			for (let y = 0; y < this.h; y++) for (let x = 0; x < this.w; x++) if (this.fits(x, y, w, h)) return {
				x,
				y,
				rot
			};
		}
		return null;
	}
	remove(id, n = 1) {
		for (let i = this.items.length - 1; i >= 0 && n > 0; i--) {
			const it = this.items[i];
			if (it.id !== id) continue;
			const k = Math.min(n, it.n);
			it.n -= k;
			n -= k;
			if (it.n <= 0) this.items.splice(i, 1);
		}
		return n === 0;
	}
	/** grow grid, keeping items */
	resize(w, h) {
		this.w = w;
		this.h = h;
	}
};
var RECIPES = [
	{
		id: "torch",
		name: "Torcia",
		needs: {
			stick: 1,
			cloth: 1
		},
		out: ["torch", 1],
		desc: "Luce, poco calore, spaventa i lupi."
	},
	{
		id: "campfire",
		name: "Accendi un falò",
		needs: {
			stick: 4,
			stone: 1
		},
		place: "campfire",
		special: "firegame",
		outdoor: true,
		desc: "Sfrega pietra e rametti secchi finché la scintilla prende. Calore forte entro pochi metri."
	},
	{
		id: "bowl",
		name: "Ciotola di legno",
		needs: { stick: 3 },
		tools: ["axe"],
		out: ["bowl", 1],
		desc: "Intagliata con l'ascia. Serve per sciogliere la neve."
	},
	{
		id: "snow",
		name: "Raccogli neve",
		needs: {},
		outdoor: true,
		out: ["snow", 1],
		desc: "Una manciata di neve pulita da sciogliere."
	},
	{
		id: "hammer",
		name: "Martello di pietra",
		needs: {
			stone: 1,
			stick: 2,
			rope: 1
		},
		out: ["hammer", 1],
		desc: "Una pietra legata a un manico con la corda. Serve per costruire."
	},
	{
		id: "hut",
		name: "Baracca di tronchi",
		needs: {},
		logs: 5,
		tools: ["hammer"],
		place: "hut",
		special: "hut",
		outdoor: true,
		icon: "🛖",
		desc: "Raggruppa 5 tronchi vicini, scegli dove sorgerà e martellala. Ripara un po' dal freddo, di più con un fuoco vicino."
	},
	{
		id: "shelter",
		name: "Riparo di tronchi",
		needs: { stick: 6 },
		logs: 3,
		place: "shelter",
		desc: "Servono 3 tronchi a terra qui vicino. Ferma il vento."
	},
	{
		id: "bandage",
		name: "Bende",
		needs: { cloth: 2 },
		out: ["bandage", 1],
		desc: "Curano 30 di salute."
	},
	{
		id: "hbandage",
		name: "Bende alle erbe",
		needs: {
			cloth: 1,
			herb: 1
		},
		out: ["bandage", 1],
		desc: "Bende con erbe medicinali."
	},
	{
		id: "sharpen",
		name: "Affila l'ascia",
		needs: { stone: 1 },
		special: "sharpen",
		desc: "+35 filo all'ascia."
	},
	{
		id: "repairaxe",
		name: "Ripara l'ascia",
		needs: {
			stick: 2,
			cloth: 1,
			scrap: 1
		},
		special: "repairaxe",
		desc: "Manico e lama come nuovi."
	},
	{
		id: "snare",
		name: "Trappola",
		needs: {
			stick: 3,
			wire: 1
		},
		out: ["snare", 1],
		desc: "Cattura conigli col tempo."
	},
	{
		id: "fur",
		name: "Pelliccia",
		needs: {
			hide: 3,
			cloth: 2
		},
		out: ["fur", 1],
		desc: "Vestito pesante: +40% resistenza al gelo."
	},
	{
		id: "ammo",
		name: "Munizioni",
		needs: {
			powder: 1,
			scrap: 1
		},
		out: ["ammo", 1],
		desc: "Una cartuccia fatta a mano."
	},
	{
		id: "battery",
		name: "Batteria di fortuna",
		needs: {
			scrap: 4,
			wire: 3
		},
		out: ["battery", 1],
		desc: "Alternativa alla batteria della miniera."
	},
	{
		id: "kit",
		name: "Kit riparazione",
		needs: {
			scrap: 2,
			wire: 1
		},
		out: ["kit", 1],
		desc: "Ripara il fuoristrada di 40."
	},
	{
		id: "cook",
		name: "Cuoci la carne",
		needs: { raw: 1 },
		out: ["cooked", 1],
		fire: true,
		desc: "Al falò. Il profumo attira i lupi."
	},
	{
		id: "melt",
		name: "Sciogli la neve",
		needs: { snow: 1 },
		tools: ["bowl"],
		out: ["water", 1],
		fire: true,
		desc: "Al falò, nella ciotola: acqua da bere."
	},
	{
		id: "tea",
		name: "Tisana calda",
		needs: {
			herb: 1,
			water: 1
		},
		tools: ["bowl"],
		out: ["tea", 1],
		fire: true,
		desc: "Al falò, nella ciotola: scalda e cura."
	}
];
var G = {
	scene: null,
	camera: null,
	renderer: null,
	add: null,
	smoke: null,
	tracks: null,
	lights: null,
	t: 0,
	hour: 7.6,
	day: 1,
	weather: {
		kind: "Sereno",
		icon: "☀️",
		wind: .2,
		snow: .12,
		fog: .35,
		tempOff: 0,
		target: {
			wind: .2,
			snow: .12,
			fog: .35,
			tempOff: 0
		},
		next: 240
	},
	windDir: new Vector3(1, 0, .4).normalize(),
	windVec: new Vector3(),
	outsideT: -8,
	stats: {
		hp: 72,
		warmth: 55,
		stamina: 100,
		food: 70,
		water: 65
	},
	inv: new Grid(6, 4),
	worn: {
		jacket: null,
		suit: null
	},
	axeDur: 70,
	torchFuel: 0,
	torchLit: false,
	held: "axe",
	mode: "title",
	uiOpen: "",
	insideB: null,
	nearFire: 0,
	nearShelter: false,
	flags: {
		fire: false,
		shelter: false,
		foundCar: false,
		cabin: false,
		repaired: false,
		drove: false
	},
	car: {
		battery: false,
		parts: 0,
		fuelIn: false
	},
	deathCause: "",
	isTouch: false,
	shake: 0,
	flash: 0,
	quality: 2,
	killed: 0,
	snowEff: 0
};
function notify(msg, kind = "info") {
	window.dispatchEvent(new CustomEvent("notify", { detail: {
		msg,
		kind
	} }));
}
function mulberry32(seed) {
	let a = seed >>> 0;
	return () => {
		a = a + 1831565813 >>> 0;
		let t = a;
		t = Math.imul(t ^ t >>> 15, t | 1);
		t ^= t + Math.imul(t ^ t >>> 7, t | 61);
		return ((t ^ t >>> 14) >>> 0) / 4294967296;
	};
}
mulberry32(1337);
var clamp = (v, a, b) => v < a ? a : v > b ? b : v;
var lerp = (a, b, t) => a + (b - a) * t;
var smooth = (a, b, v) => {
	const t = clamp((v - a) / (b - a), 0, 1);
	return t * t * (3 - 2 * t);
};
function angleDiff(a, b) {
	let d = b - a;
	while (d > Math.PI) d -= Math.PI * 2;
	while (d < -Math.PI) d += Math.PI * 2;
	return d;
}
var perm = /* @__PURE__ */ new Uint8Array(512);
{
	const r = mulberry32(42);
	const p = Array.from({ length: 256 }, (_, i) => i);
	for (let i = 255; i > 0; i--) {
		const j = Math.floor(r() * (i + 1));
		[p[i], p[j]] = [p[j], p[i]];
	}
	for (let i = 0; i < 512; i++) perm[i] = p[i & 255];
}
var grad = (h, x, y) => {
	const g = h & 7;
	const u = g < 4 ? x : y, v = g < 4 ? y : x;
	return (g & 1 ? -u : u) + (g & 2 ? -2 * v : 2 * v);
};
function noise2(x, y) {
	const X = Math.floor(x) & 255, Y = Math.floor(y) & 255;
	const xf = x - Math.floor(x), yf = y - Math.floor(y);
	const u = xf * xf * xf * (xf * (xf * 6 - 15) + 10), v = yf * yf * yf * (yf * (yf * 6 - 15) + 10);
	const aa = perm[perm[X] + Y], ab = perm[perm[X] + Y + 1], ba = perm[perm[X + 1] + Y], bb = perm[perm[X + 1] + Y + 1];
	return lerp(lerp(grad(aa, xf, yf), grad(ba, xf - 1, yf), u), lerp(grad(ab, xf, yf - 1), grad(bb, xf - 1, yf - 1), u), v) * .25;
}
function fbm(x, y, oct = 4) {
	let s = 0, a = .5, f = 1;
	for (let i = 0; i < oct; i++) {
		s += a * noise2(x * f, y * f);
		f *= 2.03;
		a *= .5;
	}
	return s;
}
var MAPK = 1;
var WORLD = 400;
var PLAY = 250;
var POI = {
	start: {
		x: 6,
		z: 178
	},
	cabin: {
		x: -52,
		z: 74
	},
	vehicle: {
		x: 40,
		z: 38
	},
	shack: {
		x: 138,
		z: -22
	},
	camp: {
		x: -126,
		z: -58
	},
	mine: {
		x: -108,
		z: -172
	},
	cave: {
		x: -204,
		z: 14
	}
};
/** small abandoned huts spread across the valley (one crate each) */
var HUTS = [
	{
		x: -158,
		z: 132,
		w: 4.6,
		d: 4
	},
	{
		x: 154,
		z: 118,
		w: 5,
		d: 4.2
	},
	{
		x: 8,
		z: -66,
		w: 4.4,
		d: 3.8
	},
	{
		x: 176,
		z: -112,
		w: 4.8,
		d: 4
	},
	{
		x: -46,
		z: -116,
		w: 4.2,
		d: 3.6
	},
	{
		x: -96,
		z: 18,
		w: 4.4,
		d: 3.8
	},
	{
		x: 84,
		z: 182,
		w: 4.6,
		d: 4
	}
];
var LAKES = [{
	x: 58,
	z: -138,
	r: 42
}, {
	x: -104,
	z: 128,
	r: 17
}];
var RIVER_Z0 = -102;
function riverX(z) {
	const b = z / MAPK;
	return MAPK * (70 + 25 * Math.sin(b * .016 + .6) + 8 * Math.sin(b * .045));
}
var FLAT = [
	{
		...POI.cabin,
		r: 18
	},
	{
		...POI.vehicle,
		r: 9
	},
	{
		...POI.shack,
		r: 13
	},
	{
		...POI.camp,
		r: 16
	},
	{
		...POI.mine,
		r: 20
	},
	{
		...POI.cave,
		r: 15
	},
	{
		...POI.start,
		r: 10
	},
	...HUTS.map((h) => ({
		x: h.x,
		z: h.z,
		r: 9
	}))
];
function lakeDist(x, z) {
	let m = 1e9;
	for (const l of LAKES) {
		const a = Math.atan2(z - l.z, x - l.x);
		const rr = l.r * (1 + .14 * Math.sin(a * 3 + l.x) + .08 * Math.sin(a * 5 + l.z));
		m = Math.min(m, Math.hypot(x - l.x, z - l.z) - rr);
	}
	return m;
}
function hill(x, z, cx, cz, r, h) {
	const t = smooth(r, 0, Math.hypot(x - cx, z - cz) * (1 + fbm(x * .05 + cx, z * .05 + cz, 2) * .9));
	return t * t * h * (.85 + fbm(x * .06 - cz, z * .06 + cx, 3) * .9);
}
function rawHeight(wx, wz) {
	const x = wx / MAPK, z = wz / MAPK;
	const r = Math.hypot(x * .95, z);
	let h = fbm(x * .009, z * .009, 4) * 10 + fbm(x * .04, z * .04, 2) * 1.4;
	h += z * .025;
	const m = smooth(205, 320, r);
	const ridge = 1 - Math.abs(noise2(x * .016, z * .016) * 2);
	h += m * (60 + ridge * 48 + fbm(x * .025, z * .025, 3) * 30);
	h += hill(x, z, -62, -78, 40, 24) + hill(x, z, 132, 54, 34, 18) + hill(x, z, -168, -96, 46, 30) + hill(x, z, 186, -40, 44, 26) + hill(x, z, -20, -196, 50, 34) + hill(x, z, -190, 84, 38, 22);
	h += smooth(195, 260, z) * smooth(95, 0, Math.abs(x - 6)) * 34;
	const dm = Math.hypot(x - POI.mine.x / MAPK, (z - POI.mine.z / MAPK + 22) * .8);
	h += smooth(44, 8, dm) * 20;
	const ld = lakeDist(wx, wz);
	h -= smooth(14, -4, ld) * 2.4;
	const dx = wx - riverX(wz);
	h -= 2.6 * Math.exp(-(dx * dx) / 60.5) * smooth(RIVER_Z0 - 6, RIVER_Z0 + 8, wz);
	return h;
}
var N$1 = 801;
var CELL$1 = WORLD * 2 / (N$1 - 1);
var H$1 = new Float32Array(N$1 * N$1);
var flatTargets = FLAT.map((f) => ({
	...f,
	h: 0
}));
/** stretch the valley by k (1 = as designed). Call before buildHeights. */
function setMapScale(k) {
	k = clamp(k || 1, 1, 4);
	if (k === MAPK) return;
	const f = k / MAPK;
	MAPK = k;
	WORLD = 400 * k;
	PLAY = 250 * k;
	RIVER_Z0 = -102 * k;
	for (const p of Object.values(POI)) {
		p.x *= f;
		p.z *= f;
	}
	for (const h of HUTS) {
		h.x *= f;
		h.z *= f;
	}
	for (const l of LAKES) {
		l.x *= f;
		l.z *= f;
		l.r *= f;
	}
	FLAT = FLAT.map((t) => ({
		...t,
		x: t.x * f,
		z: t.z * f
	}));
	flatTargets.length = 0;
	for (const t of FLAT) flatTargets.push({
		...t,
		h: 0
	});
	N$1 = Math.round(800 * Math.sqrt(k)) + 1;
	CELL$1 = WORLD * 2 / (N$1 - 1);
	H$1 = new Float32Array(N$1 * N$1);
}
function buildHeights() {
	for (const f of flatTargets) f.h = rawHeight(f.x, f.z);
	for (let j = 0; j < N$1; j++) for (let i = 0; i < N$1; i++) {
		const x = -WORLD + i * CELL$1, z = -WORLD + j * CELL$1;
		let h = rawHeight(x, z);
		for (const f of flatTargets) {
			const d = Math.hypot(x - f.x, z - f.z);
			if (d < f.r * 1.8) h = lerp(f.h, h, smooth(f.r * .7, f.r * 1.8, d));
		}
		H$1[j * N$1 + i] = h;
	}
	lakeLv.length = 0;
	for (const l of LAKES) {
		let sum = 0, n = 0;
		for (let a = 0; a < 24; a++) for (const f of [
			0,
			.4,
			.75
		]) {
			const x = l.x + Math.cos(a) * l.r * f, z = l.z + Math.sin(a) * l.r * f;
			sum += heightAt(x, z);
			n++;
		}
		const lv = sum / n + .15;
		lakeLv.push(lv);
		const R = l.r * 1.4;
		for (let j = Math.floor((l.z - R + WORLD) / CELL$1); j <= Math.ceil((l.z + R + WORLD) / CELL$1); j++) for (let i = Math.floor((l.x - R + WORLD) / CELL$1); i <= Math.ceil((l.x + R + WORLD) / CELL$1); i++) {
			if (i < 0 || j < 0 || i >= N$1 || j >= N$1) continue;
			const ld = lakeDist(-WORLD + i * CELL$1, -WORLD + j * CELL$1);
			if (ld < 1.5) H$1[j * N$1 + i] = Math.min(H$1[j * N$1 + i], lv - .3 * smooth(1.5, -1, ld));
		}
	}
}
var lakeLv = [];
var H0 = /* @__PURE__ */ new Float32Array(1);
var DL$1 = /* @__PURE__ */ new Float32Array(1);
var WL = /* @__PURE__ */ new Float32Array(1);
function grid$1() {
	return {
		N: N$1,
		CELL: CELL$1,
		WORLD,
		H: H$1,
		H0
	};
}
function initSculpt() {
	H0 = H$1.slice();
	DL$1 = new Float32Array(N$1 * N$1);
	WL = new Float32Array(N$1 * N$1).fill(-1e9);
}
/** metres the brush lifted (or sank, negative) the ground here */
function liftAt(x, z) {
	const fx = clamp((x + WORLD) / CELL$1, 0, N$1 - 1.001), fz = clamp((z + WORLD) / CELL$1, 0, N$1 - 1.001);
	const i = Math.floor(fx), j = Math.floor(fz), u = fx - i, v = fz - j;
	if (DL$1.length < N$1 * N$1) return 0;
	return lerp(lerp(DL$1[j * N$1 + i], DL$1[j * N$1 + i + 1], u), lerp(DL$1[(j + 1) * N$1 + i], DL$1[(j + 1) * N$1 + i + 1], u), v);
}
/** depth of a dug pond's water here (0 on dry ground) */
function waterDepth(x, z) {
	if (WL.length < N$1 * N$1) return 0;
	const i = clamp(Math.round((x + WORLD) / CELL$1), 0, N$1 - 1), j = clamp(Math.round((z + WORLD) / CELL$1), 0, N$1 - 1);
	const w = WL[j * N$1 + i];
	return w < -1e8 ? 0 : Math.max(0, w - heightAt(x, z));
}
var RS = 2;
var roadData = new Uint8Array(RS * RS * 4);
var roadTex = new DataTexture(roadData, RS, RS, RGBAFormat, UnsignedByteType);
var roadU = {
	uRoad: { value: roadTex },
	uRoadXf: { value: new Vector2(400, 1 / 800) },
	uRoadOn: { value: 0 }
};
function allocRoads() {
	RS = Math.min(2048, Math.round(WORLD * 2 / .5));
	roadData = new Uint8Array(RS * RS * 4);
	roadTex.image = {
		data: roadData,
		width: RS,
		height: RS
	};
	roadTex.magFilter = LinearFilter;
	roadTex.minFilter = LinearFilter;
	roadTex.generateMipmaps = false;
	roadTex.wrapS = roadTex.wrapT = ClampToEdgeWrapping;
	roadTex.needsUpdate = true;
	roadU.uRoadXf.value.set(WORLD, 1 / (WORLD * 2));
}
var _rd = [0, 0];
/** [road 0..1, verge 0..1] at a point, bilinear */
function roadAt(x, z, out = _rd) {
	if (!roadU.uRoadOn.value) {
		out[0] = 0;
		out[1] = 0;
		return out;
	}
	const fx = clamp((x + WORLD) / (WORLD * 2) * RS - .5, 0, RS - 1.001), fz = clamp((z + WORLD) / (WORLD * 2) * RS - .5, 0, RS - 1.001);
	const i = Math.floor(fx), j = Math.floor(fz), u = fx - i, v = fz - j;
	const k0 = (j * RS + i) * 4, k1 = k0 + 4, k2 = k0 + RS * 4, k3 = k2 + 4;
	const D = roadData;
	const rd = (k) => Math.max(D[k], D[k + 1], D[k + 2]);
	out[0] = lerp(lerp(rd(k0), rd(k1), u), lerp(rd(k2), rd(k3), u), v) / 255;
	out[1] = lerp(lerp(D[k0 + 3], D[k1 + 3], u), lerp(D[k2 + 3], D[k3 + 3], u), v) / 255;
	return out;
}
function heightAt(x, z) {
	const fx = clamp((x + WORLD) / CELL$1, 0, N$1 - 1.001), fz = clamp((z + WORLD) / CELL$1, 0, N$1 - 1.001);
	const i = Math.floor(fx), j = Math.floor(fz), u = fx - i, v = fz - j;
	const a = H$1[j * N$1 + i], b = H$1[j * N$1 + i + 1], c = H$1[(j + 1) * N$1 + i], d = H$1[(j + 1) * N$1 + i + 1];
	return lerp(lerp(a, b, u), lerp(c, d, u), v);
}
var _n = new Vector3();
function normalAt(x, z, out = _n) {
	const e = .8;
	const hx = heightAt(x + e, z) - heightAt(x - e, z), hz = heightAt(x, z + e) - heightAt(x, z - e);
	return out.set(-hx, 2 * e, -hz).normalize();
}
/** on the ice of the river or a lake (slippery, no snow) */
function onRiver(x, z) {
	return z > RIVER_Z0 && Math.abs(x - riverX(z)) < 5.2 || lakeDist(x, z) < -1;
}
function nearWater(x, z, pad) {
	return z > RIVER_Z0 - pad && Math.abs(x - riverX(z)) < 5.2 + pad || lakeDist(x, z) < pad;
}
function lakeLevel(i) {
	return lakeLv[i] ?? 0;
}
function clearing(x, z) {
	let k = 1;
	for (const f of flatTargets) {
		const d = Math.hypot(x - f.x, z - f.z);
		k = Math.min(k, smooth(f.r * .55, f.r * 1.05, d));
	}
	return k;
}
/** wooden floors of the houses placed in the editor: the snow stops at their walls and you walk on the boards */
var floors = [];
function floorAt(x, z) {
	let y = -1e9;
	for (const f of floors) if (x > f.minX && x < f.maxX && z > f.minZ && z < f.maxZ && f.y > y) y = f.y;
	return y;
}
var inFloor = (x, z) => {
	for (const f of floors) if (x > f.minX - .4 && x < f.maxX + .4 && z > f.minZ - .4 && z < f.maxZ + .4) return true;
	return false;
};
/** continuous snow thickness in metres (0.05 light .. 0.38 deep, up to ~0.95 in wind drifts) */
function snowThick(x, z) {
	const n = fbm(x * .03 + 50, z * .03 - 20, 3) + (heightAt(x, z) > 8 ? .12 : 0) + fbm(x * .15, z * .15, 2) * .05;
	const dn = fbm(x * .02 - 31.7, z * .02 + 77.3, 3) + fbm(x * .09 + 5, z * .09 - 9, 2) * .06;
	let t = .05 + smooth(-.15, .2, n) * .33 + smooth(.075, .15, dn) * .6;
	if (DL$1.length > 1) {
		const lf = liftAt(x, z);
		if (lf > .2) t *= 1 - smooth(.3, 2.4, lf) * .85;
		if (lf < -.2 && waterDepth(x, z) > .02) return 0;
	}
	if (roadU.uRoadOn.value) {
		const r = roadAt(x, z);
		const road = smooth(.25, .7, r[0]), verge = r[1] * (1 - road);
		const film = .012 + Math.max(0, fbm(x * .21 + 3.1, z * .21 - 7.7, 2)) * .03;
		t = t * (1 - road) + film * road;
		t = t * (1 - verge * .75) + verge * .75 * Math.min(t, .05 + film);
	}
	if (floors.length && inFloor(x, z)) return 0;
	return onRiver(x, z) ? 0 : t * clearing(x, z);
}
/** 0 light, 1 packed, 2 deep */
function snowDepth(x, z) {
	const t = snowThick(x, z);
	return t > .26 ? 2 : t > .13 ? 1 : 0;
}
var texLoader = new TextureLoader();
function tex$1(url, srgb = false, rep = true) {
	const t = texLoader.load(url);
	if (rep) t.wrapS = t.wrapT = RepeatWrapping;
	t.anisotropy = 8;
	if (srgb) t.colorSpace = SRGBColorSpace;
	return t;
}
var blankArr = () => {
	const t = new DataArrayTexture((/* @__PURE__ */ new Uint8Array(16)).fill(128), 1, 1, 4);
	t.needsUpdate = true;
	return t;
};
var blankNoise = new DataTexture(new Uint8Array([
	128,
	128,
	128,
	128
]), 1, 1);
blankNoise.needsUpdate = true;
var roadArrU = {
	uGArr: { value: blankArr() },
	uNArr: { value: blankArr() },
	uNoise: { value: blankNoise }
};
function loadArr(url, srgb, key) {
	const img = new Image();
	img.onload = () => {
		const W = img.width, L = 4, Hh = img.height / L;
		const c = document.createElement("canvas");
		c.width = W;
		c.height = img.height;
		const g = c.getContext("2d", { willReadFrequently: true });
		g.drawImage(img, 0, 0);
		const d = new Uint8Array(g.getImageData(0, 0, W, img.height).data.buffer);
		const t = new DataArrayTexture(d, W, Hh, L);
		t.format = RGBAFormat;
		t.type = UnsignedByteType;
		t.wrapS = t.wrapT = RepeatWrapping;
		t.minFilter = LinearMipmapLinearFilter;
		t.magFilter = LinearFilter;
		t.generateMipmaps = true;
		t.anisotropy = 8;
		if (srgb) t.colorSpace = SRGBColorSpace;
		t.needsUpdate = true;
		roadArrU[key].value = t;
	};
	img.src = url;
}
function loadRoadTextures() {
	loadArr("assets/materials/roadpack/color.jpg", true, "uGArr");
	loadArr("assets/materials/roadpack/normal_rough.jpg", false, "uNArr");
	roadArrU.uNoise.value = tex$1("assets/materials/roadpack/noise.png");
}
var sharedUniforms = {
	uTime: { value: 0 },
	uSunDir: { value: new Vector3(.5, .7, .3) },
	uSunCol: { value: new Color(1, 1, 1) },
	uPlayerP: { value: new Vector3() },
	uWindV: { value: new Vector3() }
};
var terrainGeo = null;
var terrainSegs = 0;
/** the ground under (x0..x1, z0..z1) was sculpted: move the terrain mesh there */
function refreshTerrainArea(x0, z0, x1, z1) {
	const g = terrainGeo;
	if (!g) return;
	const S = terrainSegs, step = WORLD * 2 / S;
	const p = g.attributes.position, nm = g.attributes.normal, lf = g.attributes.aLift;
	const i0 = Math.max(0, Math.floor((x0 + WORLD) / step) - 1), i1 = Math.min(S, Math.ceil((x1 + WORLD) / step) + 1);
	const j0 = Math.max(0, Math.floor((z0 + WORLD) / step) - 1), j1 = Math.min(S, Math.ceil((z1 + WORLD) / step) + 1);
	for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
		const k = j * (S + 1) + i, x = p.getX(k), z = p.getZ(k);
		p.setY(k, heightAt(x, z));
		lf.setX(k, liftAt(x, z));
		g.attributes.aThick.setX(k, snowThick(x, z));
		const hx = heightAt(x + step, z) - heightAt(x - step, z), hz = heightAt(x, z + step) - heightAt(x, z - step);
		_n.set(-hx, 2 * step, -hz).normalize();
		nm.setXYZ(k, _n.x, _n.y, _n.z);
	}
	p.needsUpdate = true;
	nm.needsUpdate = true;
	lf.needsUpdate = true;
	g.attributes.aThick.needsUpdate = true;
	g.computeBoundingSphere();
}
/** the snow cover changed (roads, houses, sculpting): update how thin it is, which decides where the grass shows */
function refreshTerrainThick(x0 = -1e9, z0 = -1e9, x1 = 1e9, z1 = 1e9) {
	const g = terrainGeo;
	if (!g) return;
	const S = terrainSegs, step = WORLD * 2 / S;
	const a = g.attributes.aThick, p = g.attributes.position;
	const i0 = Math.max(0, Math.floor((x0 + WORLD) / step) - 1), i1 = Math.min(S, Math.ceil((x1 + WORLD) / step) + 1);
	const j0 = Math.max(0, Math.floor((z0 + WORLD) / step) - 1), j1 = Math.min(S, Math.ceil((z1 + WORLD) / step) + 1);
	for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
		const k = j * (S + 1) + i;
		a.setX(k, snowThick(p.getX(k), p.getZ(k)));
	}
	a.needsUpdate = true;
}
function makeTerrain() {
	const segs = Math.min(720, Math.round(400 * Math.sqrt(MAPK)));
	const geo = new PlaneGeometry(WORLD * 2, WORLD * 2, segs, segs);
	geo.rotateX(-Math.PI / 2);
	const p = geo.attributes.position;
	const lift = new Float32Array(p.count);
	for (let i = 0; i < p.count; i++) {
		p.setY(i, heightAt(p.getX(i), p.getZ(i)));
		lift[i] = liftAt(p.getX(i), p.getZ(i));
	}
	geo.setAttribute("aLift", new BufferAttribute(lift, 1));
	geo.setAttribute("aThick", new BufferAttribute(new Float32Array(p.count).fill(.3), 1));
	geo.computeVertexNormals();
	terrainGeo = geo;
	terrainSegs = segs;
	const tm = terrainMaterial("");
	tm.polygonOffset = true;
	tm.polygonOffsetFactor = 2;
	tm.polygonOffsetUnits = 2;
	const mesh = new Mesh(geo, tm);
	mesh.receiveShadow = true;
	mesh.name = "terrain";
	return mesh;
}
/** snow/rock terrain material; vtx = extra vertex code injected after begin_vertex (deformable snow layer) */
function terrainMaterial(vtx, vtxPars = "", extraU = {}, fragPars = "", fragNormal = "", fragColor = "") {
	const mat = new MeshStandardMaterial({
		color: 16777215,
		roughness: .8,
		metalness: 0
	});
	const U = {
		sColor: { value: tex$1("assets/materials/snowfull/color.jpg", true) },
		sNormal: { value: tex$1("assets/materials/snowfull/normal_rough.jpg") },
		tColor: { value: tex$1("assets/materials/snowthin/color.jpg", true) },
		tNormal: { value: tex$1("assets/materials/snowthin/normal_rough.jpg") },
		sAO: { value: tex$1("assets/materials/snow008a/ao.jpg") },
		rColor: { value: tex$1("assets/materials/userrock/color.jpg", true) },
		rNormal: { value: tex$1("assets/materials/userrock/normal_height.png") },
		...sharedUniforms,
		...roadU,
		...roadArrU
	};
	mat.onBeforeCompile = (sh) => {
		Object.assign(sh.uniforms, U, extraU);
		sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vWPos; varying vec3 vWN; varying float vBaseNY; varying float vDig; attribute float aLift; varying float vLift; varying float vThick;\n" + (vtx ? "" : "attribute float aThick;\n") + vtxPars).replace("#include <beginnormal_vertex>", "#include <beginnormal_vertex>\nfloat baseNY = normalize(mat3(modelMatrix) * objectNormal).y; float digAmt = 0.0;\n" + vtx).replace("#include <begin_vertex>", vtx ? "#include <begin_vertex>\ntransformed.y += snowDispY;" : "#include <begin_vertex>").replace("#include <worldpos_vertex>", "#include <worldpos_vertex>\nvWPos = (modelMatrix * vec4(transformed,1.0)).xyz; vWN = normalize(mat3(modelMatrix) * objectNormal); vBaseNY = baseNY; vDig = digAmt; vLift = aLift; vThick = " + (vtx ? "aSnow.x" : "aThick") + ";");
		sh.fragmentShader = sh.fragmentShader.replace("#include <common>", `#include <common>
varying vec3 vWPos; varying vec3 vWN; varying float vBaseNY; varying float vDig; varying float vLift; varying float vThick;
uniform sampler2D sColor, sNormal, tColor, tNormal, sAO, rColor, rNormal;
uniform sampler2D uRoad; uniform vec2 uRoadXf; uniform float uRoadOn;
uniform mediump sampler2DArray uGArr, uNArr; uniform sampler2D uNoise;
uniform float uTime; uniform vec3 uSunDir; uniform vec3 uSunCol;
${fragPars}
float h21(vec2 p){ p = fract(p*vec2(123.34, 456.21)); p += dot(p, p+45.32); return fract(p.x*p.y); }
float vnz(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.0-2.0*f); return mix(mix(h21(i),h21(i+vec2(1,0)),f.x), mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x), f.y); }
// painted ground: weights of mud, gravel, asphalt, dry-grass verge; ragged natural edges
vec4 roadW; float roadK, vergeK, snowFilm;
void roadSample(){
  roadW = vec4(0.0); roadK = 0.0; vergeK = 0.0; snowFilm = 0.0;
  if (uRoadOn < 0.5) return;
  vec4 nz = texture2D(uNoise, vWPos.xz / 23.0);
  vec4 nz2 = texture2D(uNoise, vWPos.xz / 6.7 + 0.37);
  // the mask is coarse (half-metre texels): four taps and a gentle warp give soft, irregular edges with no blocks
  vec2 c = (vWPos.xz + (nz2.rg - 0.5) * 1.1 + uRoadXf.x) * uRoadXf.y;
  float o = 0.33 * uRoadXf.y;
  vec4 m = (texture2D(uRoad, c + vec2(o, o)) + texture2D(uRoad, c + vec2(-o, o)) + texture2D(uRoad, c + vec2(o, -o)) + texture2D(uRoad, c + vec2(-o, -o))) * 0.25;
  float rr = max(m.r, max(m.g, m.b));
  if (rr + m.a < 0.004) return;
  roadK = smoothstep(0.28, 0.68, rr + (nz2.b - 0.5) * 0.3);
  roadW.rgb = m.rgb / max(rr, 0.001);
  vergeK = smoothstep(0.06, 0.5, m.a + (nz2.a - 0.5) * 0.36) * (1.0 - roadK);
  // a thin, broken film of old snow on the road, thicker toward the shoulders
  float patchy = smoothstep(0.62, 0.84, nz.r * 0.55 + nz2.b * 0.3 + nz.a * 0.15);
  snowFilm = clamp(patchy * 0.8 + smoothstep(0.9, 0.35, roadK) * 0.85, 0.0, 1.0);
}
// rock: triplanar (top + two sides), each projection with a few steps of parallax so the stone has real depth
const float RS_ = 4.0; // metres per tile
vec2 rPom(vec2 uv, vec2 vt, float vn){
  vec2 dir = vt / max(vn, 0.35) * (0.07 / RS_);
  float dl = 1.0 / 6.0; vec2 duv = dir * dl; float cur = 0.0;
  float h = 1.0 - texture2D(rNormal, uv).a;
  for (int i = 0; i < 6; i++) { if (cur >= h) break; uv -= duv; h = 1.0 - texture2D(rNormal, uv).a; cur += dl; }
  return uv;
}
vec3 rockWN; float rockAO;
vec3 rockTri(vec3 n){
  vec3 w = pow(abs(n), vec3(4.0)); w /= (w.x + w.y + w.z);
  vec3 V = normalize(cameraPosition - vWPos);
  vec3 col = vec3(0.0); vec3 wn = vec3(0.0); rockAO = 0.0;
  if (w.x > 0.02) { vec2 uv = rPom(vWPos.zy / RS_, V.zy, abs(V.x)); vec4 t = texture2D(rNormal, uv); vec2 d = (t.xy * 2.0 - 1.0) * 1.5;
    col += texture2D(rColor, uv).rgb * w.x; wn += normalize(vec3(n.x, n.y + d.y, n.z + d.x)) * w.x; rockAO += t.a * w.x; }
  if (w.y > 0.02) { vec2 uv = rPom(vWPos.xz / RS_ + 0.31, V.xz, abs(V.y)); vec4 t = texture2D(rNormal, uv); vec2 d = (t.xy * 2.0 - 1.0) * 1.5;
    col += texture2D(rColor, uv).rgb * w.y; wn += normalize(vec3(n.x + d.x, n.y, n.z + d.y)) * w.y; rockAO += t.a * w.y; }
  if (w.z > 0.02) { vec2 uv = rPom(vWPos.xy / RS_ + 0.67, V.xy, abs(V.z)); vec4 t = texture2D(rNormal, uv); vec2 d = (t.xy * 2.0 - 1.0) * 1.5;
    col += texture2D(rColor, uv).rgb * w.z; wn += normalize(vec3(n.x + d.x, n.y + d.y, n.z)) * w.z; rockAO += t.a * w.z; }
  rockWN = normalize(wn);
  return col;
}
float rockMix(){ float n = h21(floor(vWPos.xz*0.5))*0.0; return smoothstep(0.80, 0.60, vBaseNY + n); } // rock only on steep ground, never on walls dug in the snow
`).replace("#include <map_fragment>", `
vec2 uvS = vWPos.xz / 2.6;
vec2 uvT = vWPos.xz / 2.2 + 0.19;
vec3 fullC = texture2D(sColor, uvS).rgb * 0.62 + texture2D(sColor, vWPos.xz / 11.3 + 0.37).rgb * 0.30;
vec3 thinC = texture2D(tColor, uvT).rgb * 0.68 + texture2D(tColor, vWPos.xz / 9.1 + 0.53).rgb * 0.24;
// where the snow is thin the grass shows through (the pale tufts of snow hold on longest); deep snow is the full, smooth texture
float snowK = smoothstep(0.08, 0.2, vThick + (dot(thinC, vec3(0.33)) - 0.55) * 0.12);
vec3 snowC = mix(thinC, fullC, snowK);
snowC *= vec3(0.96, 0.99, 1.06);
vec3 ax = abs(vWN);
float rk = rockMix();
// raised ground comes out of the snow: the higher it goes, the more bare rock; flat ledges keep some snow
{
  float lr = smoothstep(0.25, 2.2, vLift);
  float capN = texture2D(uNoise, vWPos.xz / 9.0).g * 0.6 + texture2D(uNoise, vWPos.xz / 2.3).b * 0.4;
  float cap = smoothstep(0.8, 0.95, normalize(vWN).y) * smoothstep(0.45, 0.7, capN) * (1.0 - smoothstep(2.0, 12.0, vLift) * 0.75);
  rk = max(rk, lr * (1.0 - cap));
}
vec3 rockC = vec3(0.5); rockWN = normalize(vWN); rockAO = 0.5;
if (rk > 0.004) rockC = rockTri(normalize(vWN)) * (0.72 + rockAO * 0.45);
// old snow / dirty patches on the valley floor
float patchN = texture2D(sAO, vWPos.xz / 41.0).r;
snowC *= mix(0.86, 1.04, patchN);
roadSample();
vec3 baseC = mix(snowC, rockC * 0.9, rk);
float gRough = 0.0;
if (roadK + vergeK > 0.001) {
  vec2 guv = vWPos.xz;
  vec3 cM = texture(uGArr, vec3(guv / 2.0, 0.0)).rgb, cG = texture(uGArr, vec3(guv / 6.0, 1.0)).rgb, cA = texture(uGArr, vec3(guv / 3.0, 2.0)).rgb;
  vec3 cV = texture(uGArr, vec3(guv / 3.0, 3.0)).rgb;
  // break up the tiling with a second, larger sample
  cM *= 0.85 + 0.3 * texture(uGArr, vec3(guv / 11.0 + 0.3, 0.0)).g;
  cA *= 0.9 + 0.2 * texture(uGArr, vec3(guv / 17.0 + 0.6, 2.0)).g;
  vec3 rc = (cM * roadW.r * vec3(0.78, 0.74, 0.7) + cG * roadW.g + cA * roadW.b * 0.82) / max(roadW.r + roadW.g + roadW.b, 0.001);
  // cold, damp ground: a touch darker and bluer than in the sun of summer
  rc *= vec3(0.86, 0.88, 0.94);
  vec4 nzv = texture2D(uNoise, vWPos.xz / 5.1 + 0.71);
  vec3 vc = mix(cV * vec3(0.95, 0.9, 0.8), snowC, smoothstep(0.5, 0.78, nzv.g * 0.7 + nzv.b * 0.3) * 0.8 + 0.08);
  vec3 ground = mix(vc, rc, roadK);
  // wet slush where the road meets the snow
  float slush = smoothstep(0.0, 0.5, roadK) * smoothstep(1.0, 0.6, roadK);
  ground = mix(ground, ground * 0.7 + vec3(0.05, 0.06, 0.08), slush * 0.6);
  float film = snowFilm * roadK;
  ground = mix(ground, snowC * 0.92, film * 0.85);
  baseC = mix(baseC, ground, clamp(roadK + vergeK, 0.0, 1.0) * (1.0 - rk * 0.8));
  gRough = clamp(roadK + vergeK, 0.0, 1.0) * (1.0 - rk * 0.8);
}
diffuseColor.rgb *= baseC;
// dug trenches: shaded, slightly blue compacted snow
diffuseColor.rgb *= mix(vec3(1.0), vec3(0.62, 0.68, 0.8), smoothstep(0.03, 0.55, vDig));
${fragColor}
`).replace("#include <roughnessmap_fragment>", `float roughnessFactor = mix(mix(texture2D(tNormal, uvT).b, texture2D(sNormal, uvS).b, snowK) * 0.5 + 0.42, 0.9, rk);
if (gRough > 0.0) {
  vec2 guv = vWPos.xz;
  float rM = texture(uNArr, vec3(guv / 2.0, 0.0)).b, rG = texture(uNArr, vec3(guv / 6.0, 1.0)).b, rA = texture(uNArr, vec3(guv / 3.0, 2.0)).b, rV = texture(uNArr, vec3(guv / 3.0, 3.0)).b;
  float rr2 = (rM * 0.75 * roadW.r + rG * roadW.g + rA * 0.85 * roadW.b) / max(roadW.r + roadW.g + roadW.b, 0.001);
  float rg = mix(rV, rr2, roadK);
  rg = mix(rg, 0.75, snowFilm * roadK * 0.8);
  roughnessFactor = mix(roughnessFactor, rg, gRough);
}`).replace("#include <normal_fragment_maps>", `
{
  vec3 nws = normalize(vWN);
  ${fragNormal}
  vec2 nxy = mix(texture2D(tNormal, uvT).rg, texture2D(sNormal, uvS).rg, snowK) * 2.0 - 1.0;
  vec3 tn = vec3(nxy, sqrt(max(0.05, 1.0 - dot(nxy, nxy))));
  tn = normalize(tn * vec3(1.3, 1.3, 1.0));
  if (gRough > 0.0) {
    vec2 guv = vWPos.xz;
    vec2 nM = texture(uNArr, vec3(guv / 2.0, 0.0)).rg, nG = texture(uNArr, vec3(guv / 6.0, 1.0)).rg, nA = texture(uNArr, vec3(guv / 3.0, 2.0)).rg, nV = texture(uNArr, vec3(guv / 3.0, 3.0)).rg;
    vec2 nr = (nM * roadW.r + nG * roadW.g + nA * roadW.b) / max(roadW.r + roadW.g + roadW.b, 0.001);
    vec2 n2 = mix(nV, nr, roadK) * 2.0 - 1.0;
    n2 *= mix(1.6, 0.6, snowFilm * roadK);
    vec3 gn = normalize(vec3(n2, sqrt(max(0.05, 1.0 - dot(n2, n2)))));
    tn = normalize(mix(tn, gn, gRough));
  }
  vec3 T = normalize(vec3(1.0, 0.0, 0.0) - nws * nws.x);
  vec3 B = normalize(cross(T, nws)) * -1.0;
  vec3 pn = normalize(T * tn.x + B * tn.y + nws * tn.z);
  pn = normalize(mix(pn, rockWN, rk));
  normal = normalize((viewMatrix * vec4(pn, 0.0)).xyz);
}
`).replace("#include <emissivemap_fragment>", `#include <emissivemap_fragment>
{
  vec3 V = normalize(cameraPosition - vWPos);
  vec3 Hh = normalize(V + normalize(uSunDir));
  vec2 cell = floor(vWPos.xz * 22.0);
  float g = h21(cell);
  float tw = 0.5 + 0.5 * sin(uTime * 3.0 + g * 60.0 + dot(V.xz, vec2(9.0)));
  float glint = step(0.985, g) * tw * (1.0 - rk) * (1.0 - gRough * (1.0 - snowFilm * 0.6));
  vec2 f = fract(vWPos.xz * 22.0) - 0.5; glint *= smoothstep(0.25, 0.0, length(f));
  float sp = pow(max(dot(normalize(vWN), Hh), 0.0), 6.0);
  totalEmissiveRadiance += uSunCol * glint * (0.4 + sp * 3.0);
}
`);
	};
	mat.customProgramCacheKey = () => "terrain4_" + vtx.length + "_" + fragNormal.length;
	return mat;
}
/** Frozen river: a translucent ice ribbon following the river bed. */
function makeRiver() {
	const pts = [], uvs = [], idx = [];
	const zs = Math.round(260 * MAPK), w = 5.6;
	let k = 0;
	for (let i = 0; i <= zs; i++) {
		const z = RIVER_Z0 - 4 + i / zs * (WORLD * .8 - RIVER_Z0);
		const x = riverX(z);
		const iceY = heightAt(x, z) + .95;
		for (let s = -1; s <= 1; s += 2) {
			pts.push(x + s * w, iceY, z);
			uvs.push((s + 1) * .5, z / 10);
		}
		if (i > 0) idx.push(k - 2, k, k - 1, k - 1, k, k + 1);
		k += 2;
	}
	const geo = new BufferGeometry();
	geo.setAttribute("position", new Float32BufferAttribute(pts, 3));
	geo.setAttribute("uv", new Float32BufferAttribute(uvs, 2));
	geo.setIndex(idx);
	geo.computeVertexNormals();
	const mat = new MeshPhysicalMaterial({
		color: 10470616,
		roughness: .12,
		metalness: 0,
		transmission: 0,
		transparent: false,
		opacity: 1,
		clearcoat: 1,
		clearcoatRoughness: .05
	});
	const U = { ...sharedUniforms };
	mat.onBeforeCompile = (sh) => {
		Object.assign(sh.uniforms, U);
		sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vWPos2; varying vec2 vUv2;").replace("#include <worldpos_vertex>", "#include <worldpos_vertex>\nvWPos2 = (modelMatrix * vec4(transformed,1.0)).xyz; vUv2 = uv;");
		sh.fragmentShader = sh.fragmentShader.replace("#include <common>", `#include <common>
varying vec3 vWPos2; varying vec2 vUv2; uniform float uTime;
float hh(vec2 p){ vec3 p3 = fract(vec3(p.xyx) * 0.1031); p3 += dot(p3, p3.yzx + 33.33); return fract((p3.x + p3.y) * p3.z); }
float vn(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.0-2.0*f); return mix(mix(hh(i),hh(i+vec2(1,0)),f.x), mix(hh(i+vec2(0,1)),hh(i+vec2(1,1)),f.x), f.y); }
`).replace("#include <map_fragment>", `
float edge = smoothstep(0.0, 0.22, vUv2.x) * smoothstep(1.0, 0.78, vUv2.x);
float cr = abs(vn(vWPos2.xz * 0.9) - 0.5); float crack = smoothstep(0.03, 0.0, cr) * 0.5;
float cr2 = abs(vn(vWPos2.xz * 2.7 + 11.0) - 0.5); crack += smoothstep(0.02, 0.0, cr2) * 0.3;
float deep = vn(vWPos2.xz * 0.15 + vec2(0.0, uTime*0.02));
vec3 iceC = mix(vec3(0.10, 0.22, 0.30), vec3(0.45, 0.66, 0.78), deep * 0.6 + 0.2);
iceC = mix(vec3(0.85, 0.92, 0.97), iceC, edge); // frosted snowy rim
iceC += crack * vec3(0.7, 0.85, 0.95);
float frost = vn(vWPos2.xz * 0.5) ; iceC = mix(iceC, vec3(0.86,0.92,0.96), smoothstep(0.55, 0.85, frost) * 0.7);
diffuseColor.rgb = iceC;
diffuseColor.a = mix(1.0, 0.9, edge);
`);
	};
	const m = new Mesh(geo, mat);
	m.receiveShadow = true;
	m.renderOrder = 1;
	const grp = new Group();
	grp.add(m);
	LAKES.forEach((l, li) => {
		const seg = 72, lp = [
			l.x,
			0,
			l.z
		], lu = [.5, 0], li2 = [];
		for (let a = 0; a <= seg; a++) {
			const t = a / seg * Math.PI * 2;
			const rr = l.r * (1 + .14 * Math.sin(t * 3 + l.x) + .08 * Math.sin(t * 5 + l.z)) + .8;
			for (const f of [
				.55,
				.85,
				1
			]) {
				lp.push(l.x + Math.cos(t) * rr * f, 0, l.z + Math.sin(t) * rr * f);
				lu.push(.5 - .5 * f + (f === 1 ? 0 : .02), 0);
			}
		}
		for (let a = 0; a < seg; a++) {
			const b0 = 1 + a * 3, b1 = 1 + (a + 1) * 3;
			li2.push(0, b1, b0);
			for (let r = 0; r < 2; r++) li2.push(b0 + r, b1 + r, b0 + r + 1, b0 + r + 1, b1 + r, b1 + r + 1);
		}
		const g = new BufferGeometry();
		g.setAttribute("position", new Float32BufferAttribute(lp, 3));
		g.setAttribute("uv", new Float32BufferAttribute(lu, 2));
		g.setIndex(li2);
		g.computeVertexNormals();
		if (g.attributes.normal.getY(0) < 0) {
			const ix = g.index;
			for (let i = 0; i < ix.count; i += 3) {
				const t = ix.getX(i + 1);
				ix.setX(i + 1, ix.getX(i + 2));
				ix.setX(i + 2, t);
			}
			g.computeVertexNormals();
		}
		const lm = new Mesh(g, mat);
		lm.position.y = lakeLevel(li);
		lm.receiveShadow = true;
		lm.renderOrder = 1;
		grp.add(lm);
	});
	return grp;
}
var cache = /* @__PURE__ */ new Map();
/** PBR material from assets/materials/<id>. UVs expected in metres (see boxUV). */
function pbr(id, rpm, opts = {}) {
	const key = id + JSON.stringify(opts);
	const c = cache.get(key);
	if (c) return c;
	const base = `assets/materials/${id}/`;
	const set = (t) => {
		t.repeat.set(rpm, rpm);
		return t;
	};
	const m = new MeshStandardMaterial({
		map: set(tex$1(base + "color.jpg", true)),
		normalMap: set(tex$1(base + "normal_gl.jpg")),
		roughnessMap: set(tex$1(base + "roughness.jpg")),
		roughness: opts.rough ?? 1,
		metalness: opts.metal ?? 0,
		color: opts.tint ?? 16777215
	});
	if (opts.ao !== false) m.aoMap = set(tex$1(base + "ao.jpg"));
	cache.set(key, m);
	return m;
}
/** world-metre box UVs (axis aligned geometry, position offset) */
function boxUV(geo, ox = 0, oy = 0, oz = 0) {
	const p = geo.attributes.position, n = geo.attributes.normal, uv = geo.attributes.uv;
	for (let i = 0; i < p.count; i++) {
		const x = p.getX(i) + ox, y = p.getY(i) + oy, z = p.getZ(i) + oz;
		const nx = Math.abs(n.getX(i)), ny = Math.abs(n.getY(i)), nz = Math.abs(n.getZ(i));
		if (ny >= nx && ny >= nz) uv.setXY(i, x, z);
		else if (nx >= nz) uv.setXY(i, z, y);
		else uv.setXY(i, x, y);
	}
	uv.needsUpdate = true;
	return geo;
}
/**
* Adds world-space snow on upward faces (works with instancing and skinning).
* amount: 0..1 coverage bias.
*/
function addSnowCover(src, amount = .5, extra = "") {
	const again = !!src.userData.snowed;
	const mat = again ? src.clone() : src;
	mat.userData.snowed = true;
	const U = {
		uSnowAmt: { value: amount },
		...sharedUniforms
	};
	const prev = again ? () => {} : mat.onBeforeCompile;
	mat.onBeforeCompile = (sh, r) => {
		prev.call(mat, sh, r);
		Object.assign(sh.uniforms, U);
		sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vSWPos; varying vec3 vSWN;").replace("#include <project_vertex>", `#include <project_vertex>
{
  mat4 mm = modelMatrix;
  #ifdef USE_INSTANCING
  mm = modelMatrix * instanceMatrix;
  #endif
  vSWPos = (mm * vec4(transformed, 1.0)).xyz;
  vSWN = normalize(mat3(mm) * objectNormal);
}
${extra}`);
		sh.fragmentShader = sh.fragmentShader.replace("#include <common>", `#include <common>
varying vec3 vSWPos; varying vec3 vSWN; uniform float uSnowAmt; uniform float uTime; uniform vec3 uSunCol;
float sh21(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float svn(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.0-2.0*f); return mix(mix(sh21(i),sh21(i+vec2(1,0)),f.x), mix(sh21(i+vec2(0,1)),sh21(i+vec2(1,1)),f.x), f.y); }
`).replace("#include <normal_fragment_maps>", `#include <normal_fragment_maps>
float snowN = svn(vSWPos.xz * 3.0 + vSWPos.y) * 0.5 + svn(vSWPos.xz * 11.0) * 0.25;
float snowF = smoothstep(0.75 - uSnowAmt, 0.95 - uSnowAmt * 0.9, normalize(vSWN).y + (snowN - 0.4) * 0.6);
diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.88, 0.92, 0.98) * (0.9 + snowN * 0.2), snowF);
roughnessFactor = mix(roughnessFactor, 0.55, snowF);
metalnessFactor = mix(metalnessFactor, 0.0, snowF);
normal = normalize(mix(normal, normalize((viewMatrix * vec4(normalize(vSWN), 0.0)).xyz), snowF * 0.8));
`).replace("#include <emissivemap_fragment>", `#include <emissivemap_fragment>
{ float g = sh21(floor(vSWPos.xz * 26.0 + vSWPos.y * 13.0)); float tw = 0.5 + 0.5 * sin(uTime * 3.0 + g * 50.0);
  totalEmissiveRadiance += uSunCol * step(0.988, g) * tw * snowF * 0.8; }
`);
	};
	mat.customProgramCacheKey = () => "snow" + amount + extra.length;
	return mat;
}
/** Canvas texture helper */
function canvasTex(w, h, draw, srgb = true) {
	const c = document.createElement("canvas");
	c.width = w;
	c.height = h;
	draw(c.getContext("2d"));
	const t = new CanvasTexture(c);
	if (srgb) t.colorSpace = SRGBColorSpace;
	return t;
}
var softDot = canvasTex(64, 64, (g) => {
	const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
	gr.addColorStop(0, "rgba(255,255,255,1)");
	gr.addColorStop(.4, "rgba(255,255,255,0.5)");
	gr.addColorStop(1, "rgba(255,255,255,0)");
	g.fillStyle = gr;
	g.fillRect(0, 0, 64, 64);
}, false);
var smokeTex = canvasTex(128, 128, (g) => {
	for (let i = 0; i < 26; i++) {
		const x = 64 + (Math.random() - .5) * 50, y = 64 + (Math.random() - .5) * 50, r = 16 + Math.random() * 30;
		const gr = g.createRadialGradient(x, y, 0, x, y, r);
		gr.addColorStop(0, "rgba(255,255,255,0.22)");
		gr.addColorStop(1, "rgba(255,255,255,0)");
		g.fillStyle = gr;
		g.fillRect(0, 0, 128, 128);
	}
	const gr = g.createRadialGradient(64, 64, 30, 64, 64, 64);
	gr.addColorStop(0, "rgba(0,0,0,0)");
	gr.addColorStop(1, "rgba(0,0,0,1)");
	g.globalCompositeOperation = "destination-out";
	g.fillStyle = gr;
	g.fillRect(0, 0, 128, 128);
}, false);
var loader = new GLTFLoader();
var gltfs = {};
var clips = {};
async function loadAll(onProgress) {
	const chars = [
		"hero",
		"raider",
		"wolf",
		"deer",
		"bear",
		"boar",
		"rabbit"
	];
	const jobs = [];
	let done = 0;
	const total = chars.length + 2;
	const tick = () => onProgress(++done / total);
	for (const c of chars) jobs.push(loader.loadAsync(`assets/characters/${c}/${c}.glb`).then((g) => {
		gltfs[c] = g;
	}).catch(() => {
		gltfs[c] = null;
	}).finally(tick));
	jobs.push(loader.loadAsync("assets/props/vehicles/offroad.glb").then((g) => {
		gltfs.offroad = g;
	}).catch(() => {
		gltfs.offroad = null;
	}).finally(tick));
	const heroAnims = [
		"Idle",
		"Walk",
		"Jog",
		"Sprint",
		"Carry",
		"Chop",
		"Attack",
		"Drive",
		"PickUp",
		"Death",
		"Wake",
		"Torch",
		"Hit",
		"Bandage",
		"Eat",
		"Fix",
		"Tired",
		"Aim",
		"Shoot",
		"Interact",
		"Stagger",
		"DeepWalk"
	];
	const raiderAnims = [
		"Idle",
		"Walk",
		"Jog",
		"Attack",
		"Hit",
		"Death"
	];
	const lj = async (who, names) => {
		clips[who] = {};
		await Promise.all(names.map(async (n) => {
			try {
				const j = await (await fetch(`assets/anims/${who}/${n}.json`)).json();
				const c = AnimationClip.parse(j);
				c.uuid = MathUtils.generateUUID();
				clips[who][n] = c;
			} catch {}
		}));
	};
	jobs.push(Promise.all([lj("hero", heroAnims), lj("raider", raiderAnims)]).then(() => void 0).finally(tick));
	await Promise.all(jobs);
}
function spawnChar(name) {
	const g = gltfs[name];
	if (!g) {
		const m = new Mesh(new CapsuleGeometry(.3, 1.1, 4, 8), new MeshStandardMaterial({ color: 5592405 }));
		m.position.y = .85;
		const grp = new Group();
		grp.add(m);
		return grp;
	}
	const m = clone(g.scene);
	m.traverse((o) => {
		const mesh = o;
		if (mesh.isMesh) {
			mesh.castShadow = true;
			mesh.receiveShadow = true;
			mesh.frustumCulled = false;
		}
	});
	return m;
}
/** frost the top of a character / prop (light snow dusting) */
function frost(obj, amt) {
	const done = /* @__PURE__ */ new Map();
	obj.traverse((o) => {
		const mesh = o;
		if (!mesh.isMesh) return;
		const m = mesh.material;
		if (!m.isMeshStandardMaterial) return;
		let n = done.get(m);
		if (!n) {
			n = m.clone();
			addSnowCover(n, amt);
			done.set(m, n);
		}
		mesh.material = n;
	});
}
function findBone(obj, name) {
	let b;
	obj.traverse((o) => {
		if (!b && o.name === name) b = o;
	});
	return b;
}
/**
* Animation blender with hand-managed weights. Weights always add up to exactly 1,
* so the character never leaks back to its bind (T) pose during transitions.
* - base/locomotion layer: play(name) or blend({Walk:.3, Jog:.7}) with smooth fades
* - one-shot layer: oneShot(name) fades in over the base and back out before it ends
* - sync group: looping clips that share one gait phase (walk/jog/sprint stay in step)
*/
var Anim = class {
	obj;
	mixer;
	acts = {};
	base = "";
	lw = {};
	lm = {};
	lt = {};
	fadeRate = 4;
	ones = [];
	one = null;
	sync = [];
	syncOff = {};
	syncCyc = {};
	phase = 0;
	phaseRate = 0;
	acc = 0;
	/** bones that get procedural rotations after the mixer: their clean pose is restored every frame,
	*  because the mixer skips writing a bone whose blended value did not change (the extra rotation would pile up) */
	guarded = [];
	guard(bones) {
		for (const b of bones) if (b && !this.guarded.some((g) => g.b === b)) this.guarded.push({
			b,
			q: b.quaternion.clone()
		});
	}
	constructor(obj, set) {
		this.obj = obj;
		this.mixer = new AnimationMixer(obj);
		for (const k in set) {
			const a = this.mixer.clipAction(set[k]);
			a.setLoop(LoopRepeat, Infinity);
			a.play();
			a.setEffectiveWeight(0);
			this.acts[k] = a;
		}
	}
	play(name, fade = .25, speed = 1) {
		const a = this.acts[name];
		if (!a) return;
		if (!this.sync.includes(name)) a.timeScale = speed;
		if (this.base === name && this.lt[name] === 1) return;
		this.base = name;
		this.lt = { [name]: 1 };
		this.fadeRate = 1 / Math.max(.04, fade);
	}
	/** set target weights of the base layer (they are normalised) */
	blend(t, fade = .2) {
		this.lt = t;
		this.fadeRate = 1 / Math.max(.04, fade);
		let best = "", bw = -1;
		for (const k in t) if (t[k] > bw) {
			bw = t[k];
			best = k;
		}
		this.base = best;
	}
	oneShot(name, fade = .15, speed = 1, hold = false) {
		const a = this.acts[name];
		if (!a) return 0;
		for (const o of this.ones) o.active = false;
		let o = this.ones.find((x) => x.a === a);
		const dur = a.getClip().duration / speed;
		if (!o) {
			o = {
				a,
				dur,
				speed,
				w: 0,
				fin: fade,
				fout: .22,
				hold,
				active: true
			};
			this.ones.push(o);
		}
		Object.assign(o, {
			dur,
			speed,
			fin: Math.max(.04, fade),
			fout: Math.min(.25, dur * .3),
			hold,
			active: true
		});
		a.reset();
		a.setLoop(LoopOnce, 1);
		a.clampWhenFinished = true;
		a.timeScale = speed;
		a.play();
		this.one = a;
		return dur;
	}
	busy() {
		const o = this.ones.find((x) => x.active);
		if (!o) return false;
		return o.hold || (o.a.getClip().duration - o.a.time) / o.speed > o.fout * .6;
	}
	update(dt) {
		let W1 = 0;
		for (let i = this.ones.length - 1; i >= 0; i--) {
			const o = this.ones[i];
			const left = (o.a.getClip().duration - o.a.time) / o.speed;
			if (o.active && !o.hold && left <= o.fout) o.active = false;
			const target = o.active ? 1 : 0;
			const rate = o.active ? 1 / o.fin : 1 / o.fout;
			o.w = target > o.w ? Math.min(target, o.w + dt * rate) : Math.max(target, o.w - dt * rate);
			if (!o.active && o.w <= 0) {
				o.a.setEffectiveWeight(0);
				o.a.stop();
				this.ones.splice(i, 1);
				if (this.one === o.a) this.one = null;
				continue;
			}
			W1 += o.w;
		}
		const oneScale = W1 > 1 ? 1 / W1 : 1;
		for (const o of this.ones) o.a.setEffectiveWeight(o.w * o.w * (3 - 2 * o.w) * oneScale);
		W1 = 0;
		for (const o of this.ones) W1 += o.w * o.w * (3 - 2 * o.w) * oneScale;
		W1 = Math.min(1, W1);
		const tau = .3 / this.fadeRate, k = 1 - Math.exp(-dt / Math.max(.01, tau));
		const keys = /* @__PURE__ */ new Set([
			...Object.keys(this.lw),
			...Object.keys(this.lt),
			...Object.keys(this.lm)
		]);
		let sum = 0;
		for (const kk of keys) {
			const tg = this.lt[kk] ?? 0;
			const m = (this.lm[kk] ?? 0) + (tg - (this.lm[kk] ?? 0)) * k;
			const v = (this.lw[kk] ?? 0) + (m - (this.lw[kk] ?? 0)) * k;
			if (tg === 0 && m < .002 && v < .002) {
				delete this.lw[kk];
				delete this.lm[kk];
				this.acts[kk]?.setEffectiveWeight(0);
				continue;
			}
			this.lm[kk] = m;
			this.lw[kk] = v;
			sum += v;
		}
		for (const kk in this.lw) {
			const a = this.acts[kk];
			if (!a) continue;
			if (!a.enabled || !a.isRunning()) {
				a.enabled = true;
				a.play();
			}
			a.setEffectiveWeight(sum > 0 ? this.lw[kk] / sum * (1 - W1) : 0);
		}
		if (this.sync.length) {
			this.acc = (this.acc + dt * this.phaseRate * this.mixer.timeScale) % 12;
			this.phase = this.acc % 1;
			for (const k of this.sync) {
				const a = this.acts[k];
				if (!a) continue;
				const n = this.syncCyc[k] ?? 1;
				a.timeScale = 0;
				a.time = (this.acc + (this.syncOff[k] ?? 0)) / n % 1 * a.getClip().duration;
			}
		}
		for (const g of this.guarded) g.b.quaternion.copy(g.q);
		this.mixer.update(dt);
		for (const g of this.guarded) g.q.copy(g.b.quaternion);
	}
};
var propModels = {};
/** lighter copy of a model, same size and place, for things far from the player */
var propLod = {};
/** load a model, bake its transform, and fit it: `fit` scales (sx,sy,sz are the target size on the longest axis given), the base sits on y=0 unless centered */
async function loadProp(name, file, fit, ground, loFile) {
	try {
		const g = await loader.loadAsync(file);
		let mesh = null;
		g.scene.updateMatrixWorld(true);
		g.scene.traverse((o) => {
			const m = o;
			if (!mesh && m.isMesh) mesh = m;
		});
		if (!mesh) throw new Error("no mesh");
		const m = mesh;
		const geo = m.geometry.clone();
		geo.applyMatrix4(m.matrixWorld);
		geo.computeBoundingBox();
		const bb = geo.boundingBox, size = bb.getSize(new Vector3()), c = bb.getCenter(new Vector3());
		geo.translate(-c.x, ground ? -bb.min.y : -c.y, -c.z);
		const s = fit(size);
		geo.scale(s.x, s.y, s.z);
		geo.computeBoundingBox();
		geo.computeBoundingSphere();
		propModels[name] = {
			geo,
			mat: m.material
		};
		if (loFile) try {
			const lg = await loader.loadAsync(loFile);
			let lm = null;
			lg.scene.updateMatrixWorld(true);
			lg.scene.traverse((o) => {
				const x = o;
				if (!lm && x.isMesh) lm = x;
			});
			const l2 = lm.geometry.clone();
			l2.applyMatrix4(lm.matrixWorld);
			l2.translate(-c.x, ground ? -bb.min.y : -c.y, -c.z);
			l2.scale(s.x, s.y, s.z);
			l2.computeBoundingBox();
			l2.computeBoundingSphere();
			propLod[name] = l2;
		} catch {
			propLod[name] = null;
		}
	} catch {
		propModels[name] = null;
	}
}
async function loadProps() {
	const u = (k) => new Vector3(k, k, k);
	await Promise.all([
		loadProp("pine", "assets/models/pine.glb", (s) => u(10 / s.y), true, "assets/models/pine_lo.glb"),
		loadProp("stone", "assets/models/stone.glb", (s) => u(.46 / Math.max(s.x, s.z)), true),
		loadProp("twigs", "assets/models/twigs.glb", (s) => u(1.15 / Math.max(s.x, s.z)), true),
		loadProp("log", "assets/models/log.glb", (s) => {
			const k = 2.4 / s.x;
			return new Vector3(k, k * 1.2, k * 1.2);
		}, false),
		loadProp("crate", "assets/models/crate.glb", (s) => u(.95 / s.x), true),
		loadProp("logwall", "assets/models/log_wall.glb", (s) => new Vector3(1 / s.x, 1 / s.y, 1 / s.z), false)
	]);
}
var CELL = 8;
var grid = /* @__PURE__ */ new Map();
var key = (i, j) => (i + 1e3) * 4e3 + (j + 1e3);
function cellsFor(c, cb) {
	let x0, x1, z0, z1;
	if (c.kind === "c") {
		x0 = c.x - c.r;
		x1 = c.x + c.r;
		z0 = c.z - c.r;
		z1 = c.z + c.r;
	} else {
		x0 = c.minX;
		x1 = c.maxX;
		z0 = c.minZ;
		z1 = c.maxZ;
	}
	for (let i = Math.floor(x0 / CELL); i <= Math.floor(x1 / CELL); i++) for (let j = Math.floor(z0 / CELL); j <= Math.floor(z1 / CELL); j++) cb(key(i, j));
}
function addCol(c) {
	cellsFor(c, (k) => {
		let a = grid.get(k);
		if (!a) grid.set(k, a = []);
		a.push(c);
	});
	return c;
}
function addCircle(x, z, r, tag, ref) {
	return addCol({
		kind: "c",
		x,
		z,
		r,
		tag,
		ref,
		active: true
	});
}
function addBox(cx, cz, w, d, maxY = 99, tag) {
	return addCol({
		kind: "b",
		minX: cx - w / 2,
		maxX: cx + w / 2,
		minZ: cz - d / 2,
		maxZ: cz + d / 2,
		maxY,
		tag,
		active: true
	});
}
var seen = /* @__PURE__ */ new Set();
function query(x, z, r, out = []) {
	out.length = 0;
	seen.clear();
	for (let i = Math.floor((x - r) / CELL); i <= Math.floor((x + r) / CELL); i++) for (let j = Math.floor((z - r) / CELL); j <= Math.floor((z + r) / CELL); j++) {
		const a = grid.get(key(i, j));
		if (!a) continue;
		for (const c of a) if (c.active && !seen.has(c)) {
			seen.add(c);
			out.push(c);
		}
	}
	return out;
}
var tmp = [];
/** pushes a circle (x,z,r) out of colliders; returns corrected position + whether it hit */
function resolve(p, r) {
	let hit = false;
	query(p.x, p.z, r + 1, tmp);
	for (const c of tmp) if (c.kind === "c") {
		const dx = p.x - c.x, dz = p.z - c.z, d = Math.hypot(dx, dz), m = r + c.r;
		if (d < m && d > 1e-5) {
			p.x = c.x + dx / d * m;
			p.z = c.z + dz / d * m;
			hit = true;
		}
	} else {
		const qx = Math.max(c.minX, Math.min(p.x, c.maxX)), qz = Math.max(c.minZ, Math.min(p.z, c.maxZ));
		const dx = p.x - qx, dz = p.z - qz, d = Math.hypot(dx, dz);
		if (d < r) {
			hit = true;
			if (d > 1e-5) {
				p.x = qx + dx / d * r;
				p.z = qz + dz / d * r;
			} else {
				const l = p.x - c.minX, rr = c.maxX - p.x, t = p.z - c.minZ, b = c.maxZ - p.z, m = Math.min(l, rr, t, b);
				if (m === l) p.x = c.minX - r;
				else if (m === rr) p.x = c.maxX + r;
				else if (m === t) p.z = c.minZ - r;
				else p.z = c.maxZ + r;
			}
		}
	}
	return hit;
}
/** segment blocked test (line of sight) against boxes only */
function blocked(ax, az, bx, bz) {
	const steps = Math.ceil(Math.hypot(bx - ax, bz - az) / .7);
	for (let s = 1; s < steps; s++) {
		const x = ax + (bx - ax) * s / steps, z = az + (bz - az) * s / steps;
		query(x, z, .1, tmp);
		for (const c of tmp) if (c.kind === "b" && x > c.minX && x < c.maxX && z > c.minZ && z < c.maxZ) return true;
	}
	return false;
}
var R$4 = mulberry32(777);
var CH = 60;
/** Instances bucketed into world chunks so off-screen chunks are frustum culled. */
var Chunked = class {
	geo;
	mat;
	shadow;
	ch;
	buckets = /* @__PURE__ */ new Map();
	meshes = /* @__PURE__ */ new Map();
	/** optional lighter geometry for chunks far from the player: shares the instances of the full one */
	lod = null;
	/** shadow pass material (trees: the same wind sway as the drawn tree) */
	depthMat = null;
	lodMeshes = [];
	constructor(geo, mat, shadow = true, ch = CH) {
		this.geo = geo;
		this.mat = mat;
		this.shadow = shadow;
		this.ch = ch;
	}
	add(m) {
		const p = new Vector3().setFromMatrixPosition(m);
		const k = Math.floor(p.x / this.ch) + "," + Math.floor(p.z / this.ch);
		let b = this.buckets.get(k);
		if (!b) this.buckets.set(k, b = []);
		b.push(m);
		return {
			k,
			i: b.length - 1
		};
	}
	build(parent) {
		for (const [k, list] of this.buckets) {
			const im = new InstancedMesh(this.geo, this.mat, list.length);
			list.forEach((m, i) => im.setMatrixAt(i, m));
			im.castShadow = this.shadow;
			im.receiveShadow = true;
			im.computeBoundingSphere();
			parent.add(im);
			this.meshes.set(k, im);
			if (this.depthMat) im.customDepthMaterial = this.depthMat;
			if (this.lod) {
				const lo = new InstancedMesh(this.lod, this.mat, list.length);
				lo.instanceMatrix = im.instanceMatrix;
				lo.castShadow = this.shadow;
				lo.receiveShadow = true;
				if (this.depthMat) lo.customDepthMaterial = this.depthMat;
				lo.computeBoundingSphere();
				lo.visible = false;
				parent.add(lo);
				const [ix, iz] = k.split(",").map(Number);
				this.lodMeshes.push({
					hi: im,
					lo,
					cx: (ix + .5) * this.ch,
					cz: (iz + .5) * this.ch
				});
			}
		}
	}
	/** full model within `r` metres of (x,z), the light one beyond */
	updateLod(x, z, r) {
		const half = this.ch * .5;
		for (const e of this.lodMeshes) {
			const dx = Math.max(0, Math.abs(x - e.cx) - half), dz = Math.max(0, Math.abs(z - e.cz) - half);
			const near = Math.hypot(dx, dz) < r;
			if (e.hi.visible !== near) {
				e.hi.visible = near;
				e.lo.visible = !near;
			}
		}
	}
	hide(ref) {
		const im = this.meshes.get(ref.k);
		if (!im) return;
		im.setMatrixAt(ref.i, new Matrix4().makeScale(0, 0, 0));
		im.instanceMatrix.needsUpdate = true;
	}
};
function pineFoliage(height, tiers, seed) {
	const r = mulberry32(seed);
	const pos = [], col = [], idx = [];
	const snow = [
		.82,
		.86,
		.92
	], green = [
		.04,
		.085,
		.055
	], dark = [
		.015,
		.035,
		.022
	];
	const push = (x, y, z, c) => {
		pos.push(x, y, z);
		col.push(c[0], c[1], c[2]);
		return pos.length / 3 - 1;
	};
	const mix = (a, b, t) => [
		a[0] + (b[0] - a[0]) * t,
		a[1] + (b[1] - a[1]) * t,
		a[2] + (b[2] - a[2]) * t
	];
	for (let t = 0; t < tiers; t++) {
		const f = t / tiers;
		const y0 = height * (.14 + f * .74);
		const rad = height * .2 * Math.pow(1 - f, .9) + .25;
		const th = height * .2;
		const S = 18;
		const top = push(0, y0 + th, 0, snow);
		const bot = push(0, y0 + th * .15, 0, dark);
		const mid = [], rim = [];
		const rot = r() * 6.28;
		for (let s = 0; s < S; s++) {
			const a = rot + s / S * Math.PI * 2;
			const tip = s % 2 === 0;
			const rr = rad * (tip ? 1 : .68) * (.85 + r() * .3);
			const droop = tip ? -.45 - r() * .25 : 0;
			mid.push(push(Math.cos(a) * rr * .55, y0 + th * .45 + (r() - .5) * .1, Math.sin(a) * rr * .55, r() < .4 ? mix(snow, green, r() * .3) : mix(green, snow, r() * .2)));
			rim.push(push(Math.cos(a) * rr, y0 + droop, Math.sin(a) * rr, tip ? mix(green, snow, r() * .35) : mix(green, snow, r() * .15)));
		}
		for (let s = 0; s < S; s++) {
			const n = (s + 1) % S;
			idx.push(top, mid[n], mid[s]);
			idx.push(mid[s], mid[n], rim[n], mid[s], rim[n], rim[s]);
			idx.push(bot, rim[s], rim[n]);
		}
	}
	const g = new BufferGeometry();
	g.setAttribute("position", new Float32BufferAttribute(pos, 3));
	g.setAttribute("color", new Float32BufferAttribute(col, 3));
	g.setIndex(idx);
	g.computeVertexNormals();
	return g;
}
/** how a tree leans and flutters in the wind (needs `transformed`, uTime, uWindV); the sun's shadow uses the same code so shadows move with the trees */
var WIND_VS = `#ifdef USE_INSTANCING
vec3 ip = vec3(instanceMatrix[3][0], 0.0, instanceMatrix[3][2]);
#else
vec3 ip = vec3(0.0);
#endif
// trees lean away from the wind and spring back between gusts; tips flutter
float ws = length(uWindV);
float gustW = 0.65 + 0.35 * sin(uTime * (0.8 + ws) + ip.x * 0.05 + ip.z * 0.04) + 0.15 * sin(uTime * 2.7 + ip.z * 0.3);
float sw = (sin(uTime * 0.9 + ip.x * 0.13 + ip.z * 0.07) * 0.5 + sin(uTime * 2.1 + ip.x) * 0.15) * (0.4 + ws);
#ifdef USE_INSTANCING
vec3 wl = transpose(mat3(instanceMatrix)) * uWindV / max(1e-4, dot(instanceMatrix[0].xyz, instanceMatrix[0].xyz));
#else
vec3 wl = uWindV;
#endif
float bend = transformed.y * transformed.y * 0.0016;
transformed.xz += wl.xz * bend * gustW * 1.6;
transformed.x += sw * bend * 0.6;
transformed.z += sin(uTime * 3.3 + position.y * 0.8 + ip.x) * ws * bend * 0.25;
`;
function windDepthMaterial() {
	const m = new MeshDepthMaterial({ depthPacking: RGBADepthPacking });
	m.onBeforeCompile = (sh) => {
		sh.uniforms.uTime = sharedUniforms.uTime;
		sh.uniforms.uWindV = sharedUniforms.uWindV;
		sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nuniform float uTime; uniform vec3 uWindV;").replace("#include <begin_vertex>", `#include <begin_vertex>\n${WIND_VS}`);
	};
	m.customProgramCacheKey = () => "windDepth";
	return m;
}
function foliageMaterial(base) {
	let m;
	if (base) {
		m = base.clone();
		m.metalness = 0;
		m.roughness = 1;
		m.envMapIntensity = .6;
	} else m = new MeshStandardMaterial({
		vertexColors: true,
		roughness: .85,
		metalness: 0
	});
	m.onBeforeCompile = (sh) => {
		Object.assign(sh.uniforms, sharedUniforms);
		sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nuniform float uTime; uniform vec3 uWindV; varying vec3 vFP; varying vec3 vWP;").replace("#include <begin_vertex>", `#include <begin_vertex>
${WIND_VS}
vFP = position * 3.0 + ip;
#ifdef USE_INSTANCING
vWP = (modelMatrix * instanceMatrix * vec4(transformed, 1.0)).xyz;
#else
vWP = (modelMatrix * vec4(transformed, 1.0)).xyz;
#endif`);
		sh.fragmentShader = sh.fragmentShader.replace("#include <common>", `#include <common>
varying vec3 vFP; varying vec3 vWP; uniform float uTime; uniform vec3 uSunCol; uniform vec3 uPlayerP;
float fh(vec3 p){ return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }`).replace("#include <color_fragment>", `#include <color_fragment>
float nn = fh(floor(vFP * 2.5)); float nn2 = fh(floor(vFP * 7.0));
diffuseColor.rgb *= ${base ? "0.92 + nn * 0.1" : "0.78 + nn * 0.3 + nn2 * 0.15"};`).replace("#include <emissivemap_fragment>", `#include <emissivemap_fragment>
float isSnow = smoothstep(0.55, 0.8, diffuseColor.r);
totalEmissiveRadiance += uSunCol * step(0.985, fh(floor(vFP * 9.0))) * isSnow * (0.5 + 0.5 * sin(uTime * 4.0 + nn * 40.0)) * 0.7;`);
	};
	return m;
}
var trees = [];
var treeLod = null;
/** trees near the player are the full model; far ones a lighter copy (called every frame, cheap) */
function updateTreeLod(x, z) {
	treeLod?.updateLod(x, z, 46);
}
var stumpMesh;
var stumpCount = 0;
/** whole layers the editor can clear */
var layers = {
	rocks: [],
	plants: [],
	rockCols: [],
	rockColAt: /* @__PURE__ */ new Map()
};
var vegAssets = {};
var treeAssets = {};
function clearOfPOI(x, z, pad) {
	for (const f of flatTargets) if (Math.hypot(x - f.x, z - f.z) < f.r * .62 + pad) return false;
	if (nearWater(x, z, 3)) return false;
	return true;
}
function pathDist(x, z) {
	const b = z / MAPK;
	const px = MAPK * (10 + Math.sin(b * .03) * 16 - Math.max(0, -b - 40) * .9);
	return Math.abs(x - px);
}
function rockGeo(seed) {
	const r = mulberry32(seed);
	const g0 = new IcosahedronGeometry(1, 4);
	g0.deleteAttribute("normal");
	g0.deleteAttribute("uv");
	const g = mergeVertices(g0);
	g.setAttribute("uv", new BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2));
	const p = g.attributes.position;
	const ox = r() * 10, oz = r() * 10, sy = .55 + r() * .3;
	for (let i = 0; i < p.count; i++) {
		const v = new Vector3().fromBufferAttribute(p, i);
		const n = 1 + fbm(v.x * 1.3 + ox, v.z * 1.3 + oz + v.y, 4) * .7 + (r() - .5) * .04;
		v.multiplyScalar(n);
		v.y *= sy;
		if (v.y < -.2) v.y = -.2 + (v.y + .2) * .3;
		p.setXYZ(i, v.x, v.y, v.z);
	}
	g.computeVertexNormals();
	const uv = g.attributes.uv;
	for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) * .6 + p.getZ(i) * .3, p.getY(i) * .6 + p.getZ(i) * .25);
	return g;
}
var rocksList = [];
var grassSpots = [];
function buildVegetation(scene) {
	const pm = propModels.pine;
	const fol = pm ? pm.geo : pineFoliage(10, 8, 5);
	const trunk = new CylinderGeometry(.11, .3, 9, 9, 1, true);
	trunk.translate(0, 4.5, 0);
	const tuv = trunk.attributes.uv;
	for (let i = 0; i < tuv.count; i++) tuv.setXY(i, tuv.getX(i) * 1.4, tuv.getY(i) * 7);
	const fMat = foliageMaterial(pm?.mat);
	const noTrunk = new BufferGeometry();
	noTrunk.setAttribute("position", new Float32BufferAttribute(/* @__PURE__ */ new Float32Array(9), 3));
	const bMat = addSnowCover(pbr("bark014", 1, { tint: 10128506 }), .25);
	treeAssets.foliage = fol;
	treeAssets.trunk = pm ? noTrunk : trunk;
	treeAssets.fMat = fMat;
	treeAssets.bMat = bMat;
	const cF = new Chunked(fol, fMat, true, 30), cT = new Chunked(pm ? noTrunk : trunk, bMat);
	cF.depthMat = windDepthMaterial();
	cF.lod = pm ? propLod.pine : null;
	treeLod = cF.lod ? cF : null;
	const parts = [trunk.clone()];
	for (let i = 0; i < 7; i++) {
		const b = new CylinderGeometry(.02, .06, 1.6 - i * .12, 5);
		b.translate(0, .8, 0);
		b.rotateZ(1 + R$4() * .5);
		b.rotateY(R$4() * 6.28);
		b.translate(0, 3 + i * .8, 0);
		parts.push(b);
	}
	const deadGeo = mergeGeos(parts);
	const cD = new Chunked(deadGeo, bMat);
	treeAssets.dead = deadGeo;
	const m = new Matrix4(), q = new Quaternion(), s = new Vector3(), v = new Vector3();
	const up = new Vector3(0, 1, 0);
	let tries = 0;
	const K2 = MAPK * MAPK, TREE_MAX = Math.min(4e4, Math.round(6200 * K2));
	while (trees.length < TREE_MAX && tries++ < 11e4 * K2) {
		const x = (R$4() * 2 - 1) * 330 * MAPK, z = (R$4() * 2 - 1) * 330 * MAPK;
		const r = Math.hypot(x, z);
		if (r > 335 * MAPK) continue;
		const dens = fbm(x * .012 / Math.sqrt(MAPK) + 3, z * .012 / Math.sqrt(MAPK) - 7, 3) + .15 + (r > PLAY ? .25 : 0);
		if (R$4() > smooth(-.1, .25, dens)) continue;
		if (!clearOfPOI(x, z, 3)) continue;
		if (pathDist(x, z) < 3 && r < PLAY) continue;
		const h = heightAt(x, z);
		if (h > 70) continue;
		let ok = true;
		for (let k = trees.length - 1; k >= Math.max(0, trees.length - 60); k--) {
			const t = trees[k];
			if (Math.abs(t.x - x) < 2.4 && Math.abs(t.z - z) < 2.4) {
				ok = false;
				break;
			}
		}
		if (!ok) continue;
		const hv = Math.sin(x * 12.9898 + z * 78.233) * 43758.5453, hf = hv - Math.floor(hv);
		const sc = (.45 + R$4() * .55) * (pm ? .72 + .62 * hf : 1);
		const isDead = R$4() < .06;
		q.setFromAxisAngle(up, R$4() * 6.28);
		const wk = pm ? .88 : 1;
		s.set(sc * wk * (.9 + R$4() * .2), sc, sc * wk * (.9 + R$4() * .2));
		v.set(x, h - .15, z);
		m.compose(v, q, s);
		const refs = [];
		if (isDead) refs.push({
			c: cD,
			r: cD.add(m.clone())
		});
		else {
			refs.push({
				c: cF,
				r: cF.add(m.clone())
			});
			refs.push({
				c: cT,
				r: cT.add(m.clone())
			});
		}
		const col = addCircle(x, z, .35 * sc + .1, "tree");
		const tr = {
			x,
			z,
			s: sc,
			hp: 5,
			alive: true,
			dead: isDead,
			col,
			refs,
			h
		};
		col.ref = tr;
		trees.push(tr);
	}
	cF.build(scene);
	cT.build(scene);
	cD.build(scene);
	const sg = new CylinderGeometry(.25, .32, .5, 9);
	sg.translate(0, .2, 0);
	const sMat = addSnowCover(pbr("bark014", 1, { tint: 11573888 }), .4);
	stumpMesh = new InstancedMesh(sg, sMat, 300);
	stumpMesh.count = 0;
	stumpMesh.castShadow = true;
	stumpMesh.frustumCulled = false;
	scene.add(stumpMesh);
	const rMat = addSnowCover(pbr("rock022", .8, { tint: 13158600 }), .55);
	const cR = [
		rockGeo(1),
		rockGeo(2),
		rockGeo(3)
	].map((g) => new Chunked(g, rMat));
	for (let i = 0; i < Math.min(8e3, 1300 * MAPK * MAPK); i++) {
		const x = (R$4() * 2 - 1) * 320 * MAPK, z = (R$4() * 2 - 1) * 320 * MAPK;
		if (Math.hypot(x, z) > 325 * MAPK || !clearOfPOI(x, z, 2)) continue;
		const sc = R$4() < .25 ? 1.6 + R$4() * 2.5 : .35 + R$4() * .9;
		const h = heightAt(x, z);
		q.setFromEuler(new Euler((R$4() - .5) * .3, R$4() * 6.28, (R$4() - .5) * .3));
		s.set(sc * (.8 + R$4() * .5), sc, sc * (.8 + R$4() * .5));
		v.set(x, h - sc * .15, z);
		m.compose(v, q, s);
		const rf = cR[i % 3].add(m.clone());
		if (sc > .6) {
			const rc = addCircle(x, z, sc * .85, "rock");
			layers.rockCols.push(rc);
			layers.rockColAt.set(`${i % 3}|${rf.k}|${rf.i}`, rc);
		}
		rocksList.push({
			x,
			z,
			r: sc
		});
	}
	for (let i = 0; i < 400 * MAPK; i++) {
		const a = R$4() * Math.PI * 2, rr = (212 + R$4() * 90) * MAPK;
		const x = Math.cos(a) * rr, z = Math.sin(a) * rr;
		if (!clearOfPOI(x, z, 8)) continue;
		const sc = 3 + R$4() * 6;
		q.setFromEuler(new Euler((R$4() - .5) * .6, R$4() * 6.28, (R$4() - .5) * .6));
		s.set(sc, sc * (.7 + R$4() * .6), sc);
		v.set(x, heightAt(x, z) - sc * .2, z);
		m.compose(v, q, s);
		const rf = cR[i % 3].add(m.clone());
		const rc = addCircle(x, z, sc * .8, "rock");
		layers.rockCols.push(rc);
		layers.rockColAt.set(`${i % 3}|${rf.k}|${rf.i}`, rc);
	}
	cR.forEach((c) => c.build(scene));
	layers.rocks.push(...cR);
	const bushParts = [];
	for (let i = 0; i < 6; i++) {
		const b = new IcosahedronGeometry(.35 + R$4() * .25, 1);
		const p = b.attributes.position;
		for (let k = 0; k < p.count; k++) p.setXYZ(k, p.getX(k) * (.8 + R$4() * .5), p.getY(k) * (.7 + R$4() * .5), p.getZ(k) * (.8 + R$4() * .5));
		b.translate((R$4() - .5) * .9, .25 + R$4() * .3, (R$4() - .5) * .9);
		bushParts.push(b.toNonIndexed());
	}
	const bushGeo = mergeGeos(bushParts);
	bushGeo.computeVertexNormals();
	const bCol = [];
	const bp = bushGeo.attributes.position, bn = bushGeo.attributes.normal;
	for (let k = 0; k < bp.count; k++) {
		const c = (bn.getY(k) > .25 + R$4() * .3 ? 1 : 0) ? [
			.85,
			.88,
			.93
		] : [
			.12 + R$4() * .05,
			.13,
			.08
		];
		bCol.push(c[0], c[1], c[2]);
	}
	bushGeo.setAttribute("color", new Float32BufferAttribute(bCol, 3));
	const bushMat = new MeshStandardMaterial({
		vertexColors: true,
		roughness: .9,
		flatShading: true
	});
	const cB = new Chunked(bushGeo, bushMat);
	const grassTex = canvasTex(128, 128, (g) => {
		g.clearRect(0, 0, 128, 128);
		for (let i = 0; i < 70; i++) {
			const x = 20 + Math.random() * 88, h = 50 + Math.random() * 70, lean = (Math.random() - .5) * 40;
			g.strokeStyle = `rgb(${120 + Math.random() * 60},${110 + Math.random() * 50},${70 + Math.random() * 30})`;
			g.lineWidth = 1 + Math.random() * 1.5;
			g.beginPath();
			g.moveTo(x, 128);
			g.quadraticCurveTo(x + lean * .3, 128 - h * .6, x + lean, 128 - h);
			g.stroke();
		}
	});
	const gq = new PlaneGeometry(1.2, .9);
	gq.translate(0, .42, 0);
	const grassGeo = mergeGeos([
		gq,
		gq.clone().rotateY(Math.PI / 2),
		gq.clone().rotateY(Math.PI / 4)
	]);
	const grassMat = new MeshStandardMaterial({
		map: grassTex,
		alphaTest: .4,
		side: 2,
		roughness: 1
	});
	grassMat.onBeforeCompile = (sh) => {
		sh.uniforms.uTime = sharedUniforms.uTime;
		sh.uniforms.uWindV = sharedUniforms.uWindV;
		sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nuniform float uTime; uniform vec3 uWindV;").replace("#include <project_vertex>", `vec4 mvPosition = vec4(transformed, 1.0);
#ifdef USE_INSTANCING
mvPosition = instanceMatrix * mvPosition;
#endif
{
  float hg = max(position.y, 0.0);
  float ph = uTime * 2.1 + mvPosition.x * 0.37 + mvPosition.z * 0.29;
  vec2 wv = uWindV.xz;
  vec2 sway = wv * (0.55 + 0.45 * sin(ph)) + vec2(sin(ph * 1.3), cos(ph * 1.1)) * (0.04 + length(wv) * 0.12);
  mvPosition.xz += sway * hg * hg * 0.45;
  mvPosition.y -= dot(sway, sway) * hg * hg * 0.08;
}
mvPosition = modelViewMatrix * mvPosition;
gl_Position = projectionMatrix * mvPosition;`);
	};
	grassMat.customProgramCacheKey = () => "grassWind";
	vegAssets.grassGeo = grassGeo;
	vegAssets.grassMat = grassMat;
	vegAssets.bushGeo = bushGeo;
	vegAssets.bushMat = bushMat;
	const cG = new Chunked(grassGeo, grassMat, false);
	for (let i = 0; i < Math.min(16e3, 2600 * MAPK * MAPK); i++) {
		const x = (R$4() * 2 - 1) * 200 * MAPK, z = (R$4() * 2 - 1) * 200 * MAPK;
		if (Math.hypot(x, z) > 205 * MAPK || !clearOfPOI(x, z, 1)) continue;
		const h = heightAt(x, z);
		q.setFromAxisAngle(up, R$4() * 6.28);
		const isBush = R$4() < .4;
		const sc = isBush ? .7 + R$4() * 1 : .6 + R$4() * .7;
		s.set(sc, sc * (isBush ? .8 : 1), sc);
		v.set(x, h - .05, z);
		m.compose(v, q, s);
		if (isBush) {} else {
			if (fbm(x * .05, z * .05, 2) < -.05) continue;
			cG.add(m.clone());
			grassSpots.push({
				x,
				z
			});
		}
	}
	cB.build(scene);
	cG.build(scene);
	layers.plants.push(cB, cG);
}
/** indices of the trees the player has cut down (kept in the saved game) */
var felledIdx = /* @__PURE__ */ new Set();
function felled(t) {
	{
		const i = trees.indexOf(t);
		if (i >= 0) felledIdx.add(i);
	}
	t.alive = false;
	t.col.active = false;
	for (const r of t.refs) r.c.hide(r.r);
	if (stumpCount < 300) {
		stumpMesh.setMatrixAt(stumpCount++, new Matrix4().compose(new Vector3(t.x, t.h - .1, t.z), new Quaternion(), new Vector3(t.s, t.s, t.s)));
		stumpMesh.count = stumpCount;
		stumpMesh.instanceMatrix.needsUpdate = true;
	}
}
function mergeGeos(list) {
	const geos = list.map((g) => g.index ? g.toNonIndexed() : g);
	let n = 0;
	for (const g of geos) n += g.attributes.position.count;
	const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), uv = new Float32Array(n * 2);
	let o = 0;
	for (const g of geos) {
		if (!g.attributes.normal) g.computeVertexNormals();
		const c = g.attributes.position.count;
		pos.set(g.attributes.position.array, o * 3);
		nor.set(g.attributes.normal.array, o * 3);
		if (g.attributes.uv) uv.set(g.attributes.uv.array, o * 2);
		o += c;
	}
	const out = new BufferGeometry();
	out.setAttribute("position", new BufferAttribute(pos, 3));
	out.setAttribute("normal", new BufferAttribute(nor, 3));
	out.setAttribute("uv", new BufferAttribute(uv, 2));
	return out;
}
var buildings = [];
function cloneHide(m, b) {
	const c = m.clone();
	c.onBeforeCompile = m.onBeforeCompile;
	c.customProgramCacheKey = m.customProgramCacheKey;
	b.hideMats.push(c);
	return c;
}
function setCutaway(b, on) {
	if (b.inside === on) return;
	b.inside = on;
	for (const m of b.hideMats) {
		m.colorWrite = !on;
		m.depthWrite = !on;
		m.needsUpdate = false;
	}
}
function boxMesh(w, h, d, mat, x, y, z, parent, world) {
	const g = new BoxGeometry(w, h, d);
	boxUV(g, x + world.x, y + world.y, z + world.z);
	const m = new Mesh(g, mat);
	m.position.set(x, y, z);
	m.castShadow = true;
	m.receiveShadow = true;
	parent.add(m);
	return m;
}
/** axis aligned wall from (ax,az) to (bx,bz) in building-local space */
function wall(b, ax, az, bx, bz, ops, mat, upMat, H, origin, outward) {
	const alongX = az === bz;
	const len = alongX ? Math.abs(bx - ax) : Math.abs(bz - az);
	const s0 = alongX ? Math.min(ax, bx) : Math.min(az, bz);
	const T = .24, SPLIT = 1;
	const segs = (holes) => {
		const out = [];
		let cur = 0;
		holes.sort((p, q) => p.a - q.a).forEach((h) => {
			if (h.a > cur) out.push({
				a: cur,
				b: h.a
			});
			cur = Math.max(cur, h.b);
		});
		if (cur < len) out.push({
			a: cur,
			b: len
		});
		return out;
	};
	const put = (a, bb, y0, y1, m) => {
		if (bb - a < .01 || y1 - y0 < .01) return;
		const c = s0 + (a + bb) / 2, L = bb - a + (alongX ? 0 : 0);
		if (alongX) boxMesh(L, y1 - y0, T, m, c, (y0 + y1) / 2, az, b.group, origin);
		else boxMesh(T, y1 - y0, L, m, ax, (y0 + y1) / 2, c, b.group, origin);
	};
	const doors = ops.filter((o) => o.door).map((o) => ({
		a: o.at - o.w / 2,
		b: o.at + o.w / 2
	}));
	const wins = ops.filter((o) => !o.door).map((o) => ({
		a: o.at - o.w / 2,
		b: o.at + o.w / 2
	}));
	for (const sgm of segs([...doors])) put(sgm.a, sgm.b, 0, SPLIT, mat);
	for (const sgm of segs([...doors, ...wins])) put(sgm.a, sgm.b, SPLIT, H, upMat);
	for (const d of doors) put(d.a, d.b, 2.1, H, upMat);
	for (const w of wins) {
		put(w.a, w.b, 1.85, H, upMat);
		const c = s0 + (w.a + w.b) / 2;
		const glass = new Mesh(new PlaneGeometry(w.b - w.a, .85), new MeshStandardMaterial({
			color: 4874352,
			roughness: .1,
			metalness: .4,
			transparent: true,
			opacity: .35
		}));
		glass.position.set(alongX ? c : ax, 1.42, alongX ? az : c);
		if (!alongX) glass.rotation.y = Math.PI / 2;
		b.group.add(glass);
		b.hideMats.push(glass.material);
		if (outward) {
			const p = new Vector3(alongX ? c : ax, 1.42, alongX ? az : c).add(origin);
			b.windows.push({
				p,
				n: outward.clone(),
				w: w.b - w.a,
				h: .85
			});
		}
	}
}
function gableRoof(b, w, d, H, pitch, mat, gableMat, origin) {
	const half = d / 2 + .5;
	const rise = Math.tan(pitch) * (d / 2);
	const slab = half / Math.cos(pitch);
	for (const s of [-1, 1]) {
		const g = new BoxGeometry(w + 1, .18, slab);
		const uvA = g.attributes.uv, pA = g.attributes.position;
		for (let i = 0; i < pA.count; i++) uvA.setXY(i, pA.getX(i), pA.getZ(i));
		const m = new Mesh(g, mat);
		m.position.set(0, H + rise / 2 + .05, s * slab * Math.cos(pitch) / 2);
		m.rotation.x = s * pitch;
		m.castShadow = true;
		m.receiveShadow = true;
		b.group.add(m);
	}
	const shape = new Shape();
	shape.moveTo(-d / 2, 0);
	shape.lineTo(d / 2, 0);
	shape.lineTo(0, rise);
	shape.closePath();
	const tg = new ExtrudeGeometry(shape, {
		depth: .2,
		bevelEnabled: false
	});
	const uvT = tg.attributes.uv, pT = tg.attributes.position;
	for (let i = 0; i < pT.count; i++) uvT.setXY(i, pT.getX(i) * .5, pT.getY(i) * .5);
	for (const s of [-1, 1]) {
		const m = new Mesh(tg, gableMat);
		m.rotation.y = Math.PI / 2;
		m.position.set(s * (w / 2) - .1, H, 0);
		m.castShadow = true;
		b.group.add(m);
	}
}
function newBuilding(name, cx, cz, w, d, scene, shelter = .85) {
	const g = new Group();
	const y = heightAt(cx, cz);
	g.position.set(cx, y, cz);
	scene.add(g);
	const b = {
		name,
		group: g,
		minX: cx - w / 2,
		maxX: cx + w / 2,
		minZ: cz - d / 2,
		maxZ: cz + d / 2,
		hideMats: [],
		inside: false,
		windows: [],
		shelter,
		lights: []
	};
	buildings.push(b);
	return b;
}
function wallCols(b, cx, cz, segs) {
	for (const [ax, az, bx, bz, ops] of segs) {
		const alongX = az === bz;
		const len = alongX ? Math.abs(bx - ax) : Math.abs(bz - az);
		const s0 = alongX ? Math.min(ax, bx) : Math.min(az, bz);
		let cur = 0;
		const holes = ops.filter((o) => o.door).map((o) => ({
			a: o.at - o.w / 2,
			b: o.at + o.w / 2
		})).sort((p, q) => p.a - q.a);
		const pieces = [];
		for (const h of holes) {
			if (h.a > cur) pieces.push([cur, h.a]);
			cur = h.b;
		}
		if (cur < len) pieces.push([cur, len]);
		for (const [a, bb] of pieces) {
			const c = s0 + (a + bb) / 2;
			if (alongX) addBox(cx + c, cz + az, bb - a, .3);
			else addBox(cx + ax, cz + c, .3, bb - a);
		}
	}
}
var spots = [];
function furniture(b, origin, plank, list) {
	const metal = new MeshStandardMaterial({
		color: 2762790,
		roughness: .6,
		metalness: .8
	});
	const fabric = new MeshStandardMaterial({
		color: 5982778,
		roughness: 1
	});
	for (const [kind, x, z, rot = 0] of list) {
		const g = new Group();
		g.position.set(x, 0, z);
		g.rotation.y = rot;
		b.group.add(g);
		const wp = new Vector3(x, 0, z).add(origin);
		if (kind === "table") {
			boxMesh(1.6, .08, .9, plank, 0, .78, 0, g, wp);
			for (const [lx, lz] of [
				[-.7, -.35],
				[.7, -.35],
				[-.7, .35],
				[.7, .35]
			]) boxMesh(.08, .76, .08, plank, lx, .38, lz, g, wp);
			boxMesh(.5, .06, .5, plank, 0, .45, .8, g, wp);
			boxMesh(.5, .06, .5, plank, 0, .45, -.8, g, wp);
			addBox(wp.x, wp.z, 1.4, .8);
		} else if (kind === "bed") {
			boxMesh(1, .35, 2, plank, 0, .2, 0, g, wp);
			boxMesh(.9, .15, 1.9, fabric, 0, .45, 0, g, wp);
			addBox(wp.x, wp.z, rot ? 2 : 1, rot ? 1 : 2);
		} else if (kind === "stove") {
			boxMesh(.8, .9, .7, metal, 0, .45, 0, g, wp);
			const pipe = new Mesh(new CylinderGeometry(.09, .09, 2.2, 8), metal);
			pipe.position.set(0, 2, -.15);
			g.add(pipe);
			addBox(wp.x, wp.z, .8, .7);
			spots.push({
				x: wp.x,
				z: wp.z,
				y: wp.y + 1,
				kind: "stove"
			});
		} else if (kind === "shelf") {
			for (let i = 0; i < 4; i++) boxMesh(1.4, .05, .4, plank, 0, .3 + i * .5, 0, g, wp);
			boxMesh(.05, 1.9, .4, plank, -.7, .95, 0, g, wp);
			boxMesh(.05, 1.9, .4, plank, .7, .95, 0, g, wp);
			addBox(wp.x, wp.z, rot ? .4 : 1.4, rot ? 1.4 : .4);
		} else if (kind === "crate") spots.push({
			x: wp.x,
			z: wp.z,
			y: wp.y,
			kind: "crate:" + b.name,
			rot
		});
	}
}
function buildStructures(scene) {
	const siding = pbr("woodsiding006", .5, { tint: 11575440 });
	const plank = pbr("planks025c", .5, {
		tint: 16777215,
		metal: 0
	});
	plank.emissive = new Color(1708552);
	const roofMat = addSnowCover(pbr("planks025c", .5, {
		tint: 8022616,
		metal: 0
	}), .95);
	const rockM = addSnowCover(pbr("rock022", .4, { tint: 11579568 }), .45);
	const stone = addSnowCover(pbr("rock022", 1, { tint: 10131088 }), .6);
	{
		const { x: cx, z: cz } = POI.cabin;
		const W = 9, D = 7, H = 2.7;
		const b = newBuilding("cabin", cx, cz, W, D, scene);
		const o = b.group.position;
		const up = cloneHide(siding, b);
		boxMesh(9.3, .25, 7.3, plank, 0, .05, 0, b.group, o);
		const segs = [
			[
				-9 / 2,
				D / 2,
				W / 2,
				D / 2,
				[
					{
						at: 1,
						w: 1
					},
					{
						at: 3.3,
						w: 1.1,
						door: true
					},
					{
						at: 7.4,
						w: 1
					}
				]
			],
			[
				-9 / 2,
				-7 / 2,
				W / 2,
				-7 / 2,
				[{
					at: 2.2,
					w: 1
				}, {
					at: 6.8,
					w: 1
				}]
			],
			[
				-9 / 2,
				-7 / 2,
				-9 / 2,
				D / 2,
				[{
					at: 3.5,
					w: 1
				}]
			],
			[
				W / 2,
				-7 / 2,
				W / 2,
				D / 2,
				[{
					at: 2,
					w: 1
				}]
			],
			[
				1.5,
				-7 / 2,
				1.5,
				D / 2,
				[{
					at: 4.6,
					w: 1,
					door: true
				}]
			]
		];
		const outN = [
			new Vector3(0, 0, 1),
			new Vector3(0, 0, -1),
			new Vector3(-1, 0, 0),
			new Vector3(1, 0, 0),
			void 0
		];
		segs.forEach((sg, i) => wall(b, sg[0], sg[1], sg[2], sg[3], sg[4], siding, up, H, o, outN[i]));
		wallCols(b, cx, cz, segs);
		gableRoof(b, W, D, H, .55, cloneHide(roofMat, b), up, o);
		boxMesh(.8, 2.6, .8, cloneHide(stone, b), -3.2, 3.6, -1.4, b.group, o);
		spots.push({
			x: cx - 3.2,
			z: cz - 1.4,
			y: o.y + H + 2.4,
			kind: "chimney"
		});
		furniture(b, o, plank, [
			[
				"stove",
				-3.4,
				-2.6
			],
			[
				"table",
				-1.6,
				-.4
			],
			[
				"shelf",
				-.2,
				-3.1
			],
			[
				"bed",
				3.4,
				-2
			],
			[
				"crate",
				3.6,
				2.3
			],
			[
				"crate",
				-4,
				2.5
			]
		]);
		boxMesh(W, .2, 1.8, plank, 0, .05, 4.45, b.group, o);
		const logMat = addSnowCover(pbr("bark014", 1, { tint: 10127984 }), .6);
		for (let i = 0; i < 9; i++) {
			const lg = new Mesh(new CylinderGeometry(.16, .16, 1.4, 8), logMat);
			lg.rotation.z = Math.PI / 2;
			lg.position.set(5.4, .18 + Math.floor(i / 3) * .3, -1 + i % 3 * .34 + Math.floor(i / 3) % 2 * .17);
			lg.castShadow = true;
			b.group.add(lg);
		}
		addBox(cx + W / 2 + .9, cz - .6, 1.5, 1.2);
		spots.push({
			x: cx + 1.5,
			z: cz + D / 2 + 3.5,
			y: o.y,
			kind: "campfire"
		});
	}
	{
		const { x: cx, z: cz } = POI.shack;
		const W = 5.5, D = 4.5, H = 2.5;
		const b = newBuilding("shack", cx, cz, W, D, scene);
		const o = b.group.position;
		const up = cloneHide(siding, b);
		boxMesh(5.8, .25, 4.8, plank, 0, .05, 0, b.group, o);
		const segs = [
			[
				-5.5 / 2,
				D / 2,
				W / 2,
				D / 2,
				[{
					at: 1.3,
					w: 1.1,
					door: true
				}, {
					at: 4,
					w: .9
				}]
			],
			[
				-5.5 / 2,
				-4.5 / 2,
				W / 2,
				-4.5 / 2,
				[]
			],
			[
				-5.5 / 2,
				-4.5 / 2,
				-5.5 / 2,
				D / 2,
				[{
					at: 2.2,
					w: .9
				}]
			],
			[
				W / 2,
				-4.5 / 2,
				W / 2,
				D / 2,
				[{
					at: 2.2,
					w: .9
				}]
			]
		];
		const outN = [
			new Vector3(0, 0, 1),
			new Vector3(0, 0, -1),
			new Vector3(-1, 0, 0),
			new Vector3(1, 0, 0)
		];
		segs.forEach((sg, i) => wall(b, sg[0], sg[1], sg[2], sg[3], sg[4], siding, up, H, o, outN[i]));
		wallCols(b, cx, cz, segs);
		gableRoof(b, W, D, H, .5, cloneHide(roofMat, b), up, o);
		furniture(b, o, plank, [
			[
				"bed",
				1.9,
				-1
			],
			[
				"table",
				-1.2,
				-1.4
			],
			[
				"crate",
				-2,
				1.4
			],
			[
				"crate",
				2,
				1.5
			]
		]);
		for (const dx of [-1.2, 1.2]) boxMesh(.1, 2, .1, plank, dx + 4.5, 1, 1, b.group, o);
		boxMesh(2.6, .08, .08, plank, 4.5, 1.9, 1, b.group, o);
		addBox(cx + 4.5, cz + 1, 2.6, .4);
	}
	HUTS.forEach((hu, n) => {
		const { x: cx, z: cz, w: W, d: D } = hu;
		const H = 2.3;
		const b = newBuilding("hut", cx, cz, W, D, scene, .8);
		const o = b.group.position;
		const up = cloneHide(siding, b);
		boxMesh(W + .3, .25, D + .3, plank, 0, .05, 0, b.group, o);
		const side = n % 4;
		const door = (len) => [{
			at: len * .35,
			w: 1,
			door: true
		}];
		const win = (len) => n % 2 ? [{
			at: len * .6,
			w: .8
		}] : [];
		const segs = [
			[
				-W / 2,
				D / 2,
				W / 2,
				D / 2,
				side === 0 ? door(W) : win(W)
			],
			[
				-W / 2,
				-D / 2,
				W / 2,
				-D / 2,
				side === 1 ? door(W) : []
			],
			[
				-W / 2,
				-D / 2,
				-W / 2,
				D / 2,
				side === 2 ? door(D) : win(D)
			],
			[
				W / 2,
				-D / 2,
				W / 2,
				D / 2,
				side === 3 ? door(D) : []
			]
		];
		const outN = [
			new Vector3(0, 0, 1),
			new Vector3(0, 0, -1),
			new Vector3(-1, 0, 0),
			new Vector3(1, 0, 0)
		];
		segs.forEach((sg, i) => wall(b, sg[0], sg[1], sg[2], sg[3], sg[4], siding, up, H, o, outN[i]));
		wallCols(b, cx, cz, segs);
		gableRoof(b, W, D, H, .45, cloneHide(roofMat, b), up, o);
		const cx2 = side === 3 ? -W / 2 + .8 : W / 2 - .8;
		furniture(b, o, plank, n % 3 === 0 ? [[
			"crate",
			cx2,
			-D / 2 + .7
		], [
			"table",
			0,
			.2
		]] : [[
			"crate",
			cx2,
			D / 2 - .7
		], [
			"bed",
			-W / 2 + 1.1,
			-.4
		]]);
	});
	{
		const { x: cx, z: cz } = POI.mine;
		const W = 9, D = 24, H = 3.6;
		const b = newBuilding("mine", cx, cz - 4, W, D, scene, .95);
		const o = b.group.position;
		const rockUp = cloneHide(rockM, b);
		const timber = pbr("planks025c", .5, {
			tint: 6968384,
			metal: 0
		});
		boxMesh(W, .2, D, rockM, 0, -.05, 0, b.group, o);
		const segs = [
			[
				-9 / 2,
				D / 2,
				W / 2,
				D / 2,
				[{
					at: 4.5,
					w: 3.2,
					door: true
				}]
			],
			[
				-9 / 2,
				-12,
				W / 2,
				-12,
				[]
			],
			[
				-9 / 2,
				-12,
				-9 / 2,
				D / 2,
				[]
			],
			[
				W / 2,
				-12,
				W / 2,
				D / 2,
				[]
			],
			[
				-9 / 2,
				0,
				-.5,
				0,
				[]
			],
			[
				2.2,
				0,
				W / 2,
				0,
				[]
			]
		];
		for (const [ax, az, bx, bz, ops] of segs) {
			const alongX = az === bz;
			const len = alongX ? Math.abs(bx - ax) : Math.abs(bz - az);
			const s0 = alongX ? Math.min(ax, bx) : Math.min(az, bz);
			const holes = ops.map((op) => ({
				a: op.at - op.w / 2,
				b: op.at + op.w / 2
			}));
			let cur = 0;
			const pieces = [];
			for (const h of holes) {
				pieces.push([cur, h.a]);
				cur = h.b;
			}
			pieces.push([cur, len]);
			for (const [a, bb] of pieces) {
				if (bb - a < .05) continue;
				const c = s0 + (a + bb) / 2;
				const T = 1.4;
				if (alongX) {
					boxMesh(bb - a, 1, T, rockM, c, .5, az, b.group, o);
					boxMesh(bb - a, 2.6, T, rockUp, c, 4.6 / 2, az, b.group, o);
					addBox(cx + c, o.z + az, bb - a, T);
				} else {
					boxMesh(T, 1, bb - a, rockM, ax, .5, c, b.group, o);
					boxMesh(T, 2.6, bb - a, rockUp, ax, 4.6 / 2, c, b.group, o);
					addBox(cx + ax, o.z + c, T, bb - a);
				}
			}
		}
		boxMesh(11.4, 1.2, 26.4, cloneHide(rockM, b), 0, 4.15, 0, b.group, o);
		for (let z = D / 2 - 2; z > -11; z -= 3.2) {
			boxMesh(.25, H, .25, timber, -3.65, H / 2, z, b.group, o);
			boxMesh(.25, H, .25, timber, W / 2 - .85, H / 2, z, b.group, o);
			boxMesh(7.6, .25, .3, cloneHide(timber, b), 0, 3.5, z, b.group, o);
			b.lights.push(new Vector3(cx - W / 2 + 1.1, o.y + 2, o.z + z));
		}
		const rail = new MeshStandardMaterial({
			color: 5917248,
			metalness: .9,
			roughness: .45
		});
		for (const dx of [-.5, .5]) boxMesh(.07, .07, 30, rail, dx + 1, .12, 3, b.group, o);
		const tw = new Group();
		tw.position.set(6.5, 0, 15);
		b.group.add(tw);
		const two = new Vector3().copy(o).add(tw.position);
		for (const [x, z] of [
			[-1.2, -1.2],
			[1.2, -1.2],
			[-1.2, 1.2],
			[1.2, 1.2]
		]) boxMesh(.25, 9, .25, timber, x * .7, 4.5, z * .7, tw, two);
		for (let yy = 1.5; yy < 9; yy += 2.2) {
			boxMesh(2.2, .15, .15, timber, 0, yy, -.84, tw, two);
			boxMesh(2.2, .15, .15, timber, 0, yy, .84, tw, two);
			boxMesh(.15, .15, 2.2, timber, -.84, yy, 0, tw, two);
			boxMesh(.15, .15, 2.2, timber, .84, yy, 0, tw, two);
		}
		const wheel = new Mesh(new TorusGeometry(.9, .08, 6, 20), rail);
		wheel.position.set(0, 9.2, 0);
		tw.add(wheel);
		addBox(cx + 6.5, o.z + D / 2 + 3, 2, 2);
		b.lights.push(new Vector3(cx + 2.5, o.y + 2.6, o.z + D / 2 + 1.2), new Vector3(cx - 2.5, o.y + 2.6, o.z + D / 2 + 1.2));
		furniture(b, o, timber, [
			[
				"crate",
				-3,
				-10
			],
			[
				"crate",
				3,
				-9
			],
			[
				"crate",
				-3,
				9.5
			],
			[
				"crate",
				3.2,
				3
			]
		]);
		const rg = rockGeo(9);
		for (let i = 0; i < 18; i++) {
			const a = i / 18 * Math.PI * 2;
			9 + R$4() * 4;
			const x = Math.cos(a) * (7.5 + R$4() * 2), z = Math.sin(a) * (14 + R$4() * 2);
			if (z > D / 2 - 1 && Math.abs(x) < 4) continue;
			const m = new Mesh(rg, rockM);
			const sc = 2 + R$4() * 2.5;
			m.scale.set(sc, sc * 1.3, sc);
			m.position.set(x, .5, z);
			m.rotation.y = R$4() * 6;
			m.castShadow = true;
			m.receiveShadow = true;
			b.group.add(m);
			addCircle(o.x + x, o.z + z, sc * .8);
		}
	}
	{
		const { x: cx, z: cz } = POI.cave;
		const b = newBuilding("cave", cx, cz, 11, 11, scene, .9);
		const o = b.group.position;
		const rg = rockGeo(21), rg2 = rockGeo(22);
		const rockUp = cloneHide(rockM, b);
		for (let i = 0; i < 16; i++) {
			const a = i / 16 * Math.PI * 2;
			if (Math.abs(a - 0) < .45 || Math.abs(a - Math.PI * 2) < .45) continue;
			const x = Math.cos(a) * 6.2, z = Math.sin(a) * 6.2;
			const low = new Mesh(rg, rockM);
			low.scale.set(2.4, 1.6, 2.4);
			low.position.set(x, .6, z);
			low.castShadow = true;
			low.receiveShadow = true;
			b.group.add(low);
			const hi = new Mesh(rg2, rockUp);
			hi.scale.set(2.3, 2.2, 2.3);
			hi.position.set(x * .95, 2.6, z * .95);
			hi.castShadow = true;
			b.group.add(hi);
			addCircle(o.x + x, o.z + z, 2);
		}
		const dome = new Mesh(new SphereGeometry(7.8, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2), rockUp);
		dome.scale.set(1, .55, 1);
		dome.position.y = 2.6;
		dome.castShadow = true;
		b.group.add(dome);
		boxMesh(11, .2, 11, rockM, 0, -.05, 0, b.group, o);
		spots.push({
			x: cx - 2,
			z: cz + 1,
			y: o.y,
			kind: "crate:cave"
		});
		spots.push({
			x: cx - 1,
			z: cz - 1,
			y: o.y,
			kind: "bearden"
		});
	}
	{
		const { x: cx, z: cz } = POI.camp;
		const y = heightAt(cx, cz);
		const canvas = addSnowCover(new MeshStandardMaterial({
			color: 6051142,
			roughness: 1,
			side: 2
		}), .7);
		const shape = new Shape();
		shape.moveTo(-1.6, 0);
		shape.lineTo(1.6, 0);
		shape.lineTo(0, 2);
		shape.closePath();
		const tg = new ExtrudeGeometry(shape, {
			depth: 3.2,
			bevelEnabled: false
		});
		tg.translate(0, 0, -1.6);
		for (const [tx, tz, rot] of [
			[
				-5,
				-3,
				.4
			],
			[
				4,
				-5,
				-.6
			],
			[
				-1,
				5,
				1.7
			]
		]) {
			const m = new Mesh(tg, canvas);
			m.position.set(cx + tx, y, cz + tz);
			m.rotation.y = rot;
			m.castShadow = true;
			m.receiveShadow = true;
			scene.add(m);
			addCircle(cx + tx, cz + tz, 1.7);
		}
		spots.push({
			x: cx,
			z: cz,
			y,
			kind: "campfire:raider"
		});
		spots.push({
			x: cx + 3,
			z: cz + 2.5,
			y,
			kind: "crate:camp"
		}, {
			x: cx - 3.5,
			z: cz + 1.5,
			y,
			kind: "crate:camp"
		});
		spots.push({
			x: cx - 1,
			z: cz - 6,
			y,
			kind: "crate:camp"
		});
		const logMat = addSnowCover(pbr("bark014", 1, { tint: 10127984 }), .5);
		for (const [lx, lz, r] of [
			[
				2.2,
				0,
				0
			],
			[
				-2.2,
				.3,
				.2
			],
			[
				0,
				-2.3,
				1.5
			]
		]) {
			const lg = new Mesh(new CylinderGeometry(.2, .22, 1.8, 8), logMat);
			lg.rotation.set(0, r, Math.PI / 2);
			lg.position.set(cx + lx, y + .2, cz + lz);
			lg.castShadow = true;
			scene.add(lg);
		}
		const barrel = addSnowCover(new MeshStandardMaterial({
			color: 4864556,
			metalness: .7,
			roughness: .6
		}), .7);
		for (let i = 0; i < 3; i++) {
			const m = new Mesh(new CylinderGeometry(.35, .35, .95, 12), barrel);
			m.position.set(cx + 6 + i * .75, y + .47, cz + 3);
			m.castShadow = true;
			scene.add(m);
		}
		addBox(cx + 6.75, cz + 3, 2.4, .8);
	}
}
var Particles = class {
	lit;
	mesh;
	ps = [];
	max;
	aCol;
	aDat;
	constructor(scene, max, additive, map, lit = 1) {
		this.lit = lit;
		this.max = max;
		const g = new PlaneGeometry(1, 1);
		this.aCol = new InstancedBufferAttribute(new Float32Array(max * 4), 4);
		this.aDat = new InstancedBufferAttribute(new Float32Array(max * 4), 4);
		g.setAttribute("aCol", this.aCol);
		g.setAttribute("aDat", this.aDat);
		const mat = new ShaderMaterial({
			uniforms: {
				map: { value: map },
				uLight: { value: new Color(1, 1, 1) }
			},
			vertexShader: `attribute vec4 aCol; attribute vec4 aDat; varying vec4 vC; varying vec2 vUv; uniform vec3 uLight;
      void main(){ vUv = uv; vC = vec4(aCol.rgb * mix(vec3(1.0), uLight, aDat.w), aCol.a);
        vec4 mv = viewMatrix * vec4(aDat.xyz, 1.0);
        float s = instanceMatrix[0][0]; float r = instanceMatrix[1][0];
        vec2 p = position.xy * s; p = vec2(p.x*cos(r)-p.y*sin(r), p.x*sin(r)+p.y*cos(r));
        mv.xy += p; gl_Position = projectionMatrix * mv; }`,
			fragmentShader: `uniform sampler2D map; varying vec4 vC; varying vec2 vUv;
      void main(){ vec4 t = texture2D(map, vUv); gl_FragColor = vec4(vC.rgb, vC.a * t.a * t.r); if (gl_FragColor.a < 0.003) discard; }`,
			transparent: true,
			depthWrite: false,
			blending: additive ? 2 : 1
		});
		this.mesh = new InstancedMesh(g, mat, max);
		this.mesh.frustumCulled = false;
		this.mesh.count = 0;
		this.mesh.renderOrder = additive ? 5 : 4;
		scene.add(this.mesh);
	}
	emit(o) {
		if (this.ps.length >= this.max) this.ps.shift();
		this.ps.push({
			vx: 0,
			vy: 0,
			vz: 0,
			life: 0,
			max: 1,
			s0: .3,
			s1: .6,
			a: 1,
			r: 1,
			g: 1,
			b: 1,
			drag: .5,
			grav: 0,
			rot: Math.random() * 6.28,
			...o
		});
	}
	update(dt, wind) {
		const m = this.mesh, arr = m.instanceMatrix.array;
		let n = 0;
		for (let i = this.ps.length - 1; i >= 0; i--) {
			const p = this.ps[i];
			p.life += dt;
			if (p.life >= p.max) {
				this.ps.splice(i, 1);
				continue;
			}
		}
		for (const p of this.ps) {
			const k = Math.exp(-p.drag * dt);
			p.vx = p.vx * k + wind.x * dt * .6;
			p.vz = p.vz * k + wind.z * dt * .6;
			p.vy = p.vy * k - p.grav * dt;
			p.x += p.vx * dt;
			p.y += p.vy * dt;
			p.z += p.vz * dt;
			const t = p.life / p.max;
			const s = p.s0 + (p.s1 - p.s0) * t;
			const fade = Math.min(1, t * 6) * (1 - t);
			arr[n * 16] = s;
			arr[n * 16 + 1] = p.rot + t * .8;
			this.aCol.setXYZW(n, p.r, p.g, p.b, p.a * fade);
			this.aDat.setXYZW(n, p.x, p.y, p.z, this.lit);
			n++;
		}
		for (let i = 0; i < n; i++) arr[i * 16 + 4] = arr[i * 16 + 1];
		m.count = n;
		m.instanceMatrix.needsUpdate = true;
		this.aCol.needsUpdate = true;
		this.aDat.needsUpdate = true;
	}
};
function makeSnowfall(scene) {
	const N = 14e3;
	const pos = new Float32Array(N * 3), rnd = new Float32Array(N);
	for (let i = 0; i < N; i++) {
		pos[i * 3] = Math.random() * 70;
		pos[i * 3 + 1] = Math.random() * 40;
		pos[i * 3 + 2] = Math.random() * 70;
		rnd[i] = Math.random();
	}
	const g = new BufferGeometry();
	g.setAttribute("position", new BufferAttribute(pos, 3));
	g.setAttribute("aR", new BufferAttribute(rnd, 1));
	const mat = new ShaderMaterial({
		uniforms: {
			uTime: { value: 0 },
			uCenter: { value: new Vector3() },
			uWind: { value: new Vector3(1, 0, .5) },
			uFall: { value: 1.2 },
			uScale: { value: 400 },
			uCol: { value: new Color(1, 1, 1) },
			uAlpha: { value: .8 },
			uFocus: { value: 20 }
		},
		vertexShader: `attribute float aR; uniform float uTime; uniform vec3 uCenter; uniform vec3 uWind; uniform float uFall; uniform float uScale; uniform float uFocus; varying float vA; varying float vBlur;
    void main(){ vec3 B = vec3(70.0, 40.0, 70.0);
      vec3 p = position + vec3(uWind.x, -uFall * (0.7 + aR * 0.6), uWind.z) * uTime + vec3(sin(uTime * (1.0 + aR) + aR * 30.0) * 0.4, 0.0, cos(uTime * 0.8 + aR * 20.0) * 0.4);
      p = mod(p - uCenter + B * 0.5, B) + uCenter - B * 0.5;
      vec4 mv = modelViewMatrix * vec4(p, 1.0);
      float d = -mv.z; vBlur = clamp(abs(d - uFocus) / uFocus, 0.0, 1.0);
      gl_PointSize = clamp(uScale * (0.035 + aR * 0.05) / d * (1.0 + vBlur * 2.5), 1.0, 64.0);
      vA = (1.0 - vBlur * 0.75) * smoothstep(1.0, 4.0, d);
      gl_Position = projectionMatrix * mv; }`,
		fragmentShader: `uniform vec3 uCol; uniform float uAlpha; varying float vA; varying float vBlur;
    void main(){ float r = length(gl_PointCoord - 0.5); float a = smoothstep(0.5, mix(0.15, 0.0, vBlur), r * (1.0 + vBlur * 0.0));
      a = 1.0 - a; gl_FragColor = vec4(uCol, (1.0 - smoothstep(0.1 + vBlur*0.1, 0.5, r)) * vA * uAlpha); }`,
		transparent: true,
		depthWrite: false
	});
	const pts = new Points(g, mat);
	pts.frustumCulled = false;
	pts.renderOrder = 6;
	scene.add(pts);
	return {
		pts,
		mat,
		geo: g,
		N
	};
}
var Tracks = class Tracks {
	static surface = (x, z) => heightAt(x, z) + .04;
	mesh;
	aInfo;
	i = 0;
	max = 1400;
	clock = { value: 0 };
	real = { value: 0 };
	constructor(scene) {
		const atlas = canvasTex(256, 256, (g) => {
			g.fillStyle = "#000";
			g.fillRect(0, 0, 256, 256);
			const boot = (ox, oy) => {
				for (let k = 0; k < 6; k++) {
					g.fillStyle = `rgba(255,255,255,0.2)`;
					g.beginPath();
					g.ellipse(ox + 64, oy + 44, 27 - k * 2, 36 - k * 2.5, 0, 0, Math.PI * 2);
					g.fill();
					g.beginPath();
					g.ellipse(ox + 64, oy + 98, 22 - k * 1.6, 23 - k * 2, 0, 0, Math.PI * 2);
					g.fill();
					g.fillRect(ox + 49 + k, oy + 68, 30 - k * 2, 18);
				}
				g.save();
				g.beginPath();
				g.ellipse(ox + 64, oy + 44, 22, 30, 0, 0, Math.PI * 2);
				g.ellipse(ox + 64, oy + 98, 17, 18, 0, 0, Math.PI * 2);
				g.clip();
				g.fillStyle = "rgba(0,0,0,0.45)";
				for (let y = 18; y < 116; y += 9) {
					if (y > 72 && y < 82) continue;
					g.fillRect(ox + 38, oy + y, 23, 3);
					g.fillRect(ox + 67, oy + y + 4, 23, 3);
				}
				g.restore();
			};
			boot(0, 0);
			g.fillStyle = "rgba(255,255,255,0.7)";
			g.beginPath();
			g.ellipse(192, 80, 16, 14, 0, 0, Math.PI * 2);
			g.fill();
			for (const [dx, dy] of [
				[-16, -22],
				[-6, -32],
				[6, -32],
				[16, -22]
			]) {
				g.beginPath();
				g.ellipse(192 + dx, 80 + dy, 6, 8, 0, 0, Math.PI * 2);
				g.fill();
			}
			g.fillStyle = "rgba(255,255,255,0.55)";
			g.fillRect(16, 140, 96, 112);
			g.fillStyle = "rgba(255,255,255,0.9)";
			for (let y = 140; y < 252; y += 14) {
				g.fillRect(20, y, 38, 7);
				g.fillRect(70, y + 7, 38, 7);
			}
			const gr = g.createLinearGradient(128, 0, 256, 0);
			gr.addColorStop(0, "rgba(255,255,255,0)");
			gr.addColorStop(.5, "rgba(255,255,255,0.8)");
			gr.addColorStop(1, "rgba(255,255,255,0)");
			g.fillStyle = gr;
			g.fillRect(140, 140, 104, 112);
		}, false);
		const g = new PlaneGeometry(1, 1);
		g.rotateX(-Math.PI / 2);
		this.aInfo = new InstancedBufferAttribute(new Float32Array(this.max * 4), 4);
		g.setAttribute("aInfo", this.aInfo);
		const mat = new ShaderMaterial({
			uniforms: {
				map: { value: atlas },
				uClock: this.clock,
				uReal: this.real
			},
			vertexShader: `attribute vec4 aInfo; varying vec2 vUv; varying float vF; varying float vD; uniform float uClock; uniform float uReal;
      void main(){ float k = aInfo.x; vec2 o = vec2(mod(k, 2.0), 1.0 - floor(k / 2.0)) * 0.5; vUv = o + vec2(uv.x, uv.y - 1.0) * 0.5 + vec2(0.0, 0.5);
        vF = clamp(1.0 - (uClock - aInfo.y) / 140.0, 0.0, 1.0) * smoothstep(0.0, 0.45, uReal - aInfo.w); vD = aInfo.z;
        gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.0); }`,
			fragmentShader: `uniform sampler2D map; varying vec2 vUv; varying float vF; varying float vD;
      void main(){ float m = texture2D(map, vUv).r * vF; vec3 press = mix(vec3(0.62, 0.69, 0.83), vec3(0.5, 0.58, 0.75), vD);
        gl_FragColor = vec4(mix(vec3(1.0), press, m), 1.0); }`,
			transparent: true,
			depthWrite: false,
			polygonOffset: true,
			polygonOffsetFactor: -2,
			polygonOffsetUnits: -2,
			blending: 5,
			blendSrc: 208,
			blendDst: 200,
			blendEquation: 100
		});
		this.mesh = new InstancedMesh(g, mat, this.max);
		for (let i = 0; i < this.max; i++) {
			this.mesh.setMatrixAt(i, new Matrix4().makeScale(0, 0, 0));
			this.aInfo.setXYZW(i, 0, -999, 0, -999);
		}
		this.mesh.frustumCulled = false;
		this.mesh.renderOrder = 2;
		scene.add(this.mesh);
	}
	m = new Matrix4();
	q = new Quaternion();
	q2 = new Quaternion();
	up = new Vector3(0, 1, 0);
	/** kind: 0 boot, 1 paw, 2 tyre, 3 furrow */
	add(x, z, heading, kind, w, l, depth) {
		const n = normalAt(x, z);
		this.q.setFromUnitVectors(this.up, n);
		this.q2.setFromAxisAngle(this.up, heading);
		this.q.multiply(this.q2);
		this.m.compose(new Vector3(x, Tracks.surface(x, z) + .025, z), this.q, new Vector3(w, 1, l));
		this.mesh.setMatrixAt(this.i, this.m);
		this.aInfo.setXYZW(this.i, kind, this.clock.value, depth, this.real.value);
		this.i = (this.i + 1) % this.max;
		this.mesh.instanceMatrix.needsUpdate = true;
		this.aInfo.needsUpdate = true;
	}
};
var shaftMat = () => new ShaderMaterial({
	uniforms: {
		uCol: { value: new Color(1, .9, .7) },
		uI: { value: 0 },
		uTime: { value: 0 },
		uSeed: { value: Math.random() * 10 }
	},
	vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
	fragmentShader: `uniform vec3 uCol; uniform float uI; uniform float uTime; uniform float uSeed; varying vec2 vUv;
  void main(){ float edge = smoothstep(0.0, 0.35, vUv.x) * smoothstep(1.0, 0.65, vUv.x);
    float len = smoothstep(0.0, 0.25, vUv.y) * smoothstep(1.0, 0.55, vUv.y);
    float n = 0.65 + 0.35 * sin(vUv.x * 9.0 + uSeed + uTime * 0.3) * sin(vUv.y * 4.0 - uTime * 0.2 + uSeed);
    gl_FragColor = vec4(uCol * uI * edge * len * n, 1.0); }`,
	transparent: true,
	depthWrite: false,
	blending: 2,
	side: 2
});
var Shafts = class {
	scene;
	list = [];
	constructor(scene) {
		this.scene = scene;
		for (let i = 0; i < 12; i++) this.addShaft(new Vector3(), .8 + Math.random() * 1.6, 9 + Math.random() * 6, false);
	}
	addShaft(base, w, L, fixed, normal) {
		const g = new PlaneGeometry(1, 1);
		g.translate(0, .5, 0);
		const mat = shaftMat();
		const mesh = new Mesh(g, mat);
		mesh.frustumCulled = false;
		mesh.renderOrder = 7;
		mesh.matrixAutoUpdate = false;
		this.scene.add(mesh);
		this.list.push({
			mesh,
			base: base.clone(),
			w,
			L,
			fixed,
			normal,
			mat,
			k: .5 + Math.random() * .5
		});
	}
	x = new Vector3();
	z = new Vector3();
	mm = new Matrix4();
	update(center, sunDir, sunCol, intensity, camPos, time, interior) {
		for (const s of this.list) {
			if (!s.fixed && (s.base.distanceToSquared(center) > 1156 || s.base.y === 0)) {
				const a = Math.random() * Math.PI * 2, r = 6 + Math.random() * 26;
				s.base.set(center.x + Math.cos(a) * r, 0, center.z + Math.sin(a) * r);
				s.base.y = heightAt(s.base.x, s.base.z) + .01;
			}
			let I = s.fixed ? interior : intensity;
			if (s.fixed && s.normal) I *= Math.max(0, s.normal.x * sunDir.x + s.normal.z * sunDir.z) > .15 ? 1 : 0;
			s.mat.uniforms.uI.value = I * s.k * (s.fixed ? .45 : .022);
			s.mat.uniforms.uCol.value.copy(sunCol);
			s.mat.uniforms.uTime.value = time;
			s.mesh.visible = I > .01;
			if (!s.mesh.visible) continue;
			const y = sunDir;
			this.z.subVectors(camPos, s.base).normalize();
			this.x.crossVectors(y, this.z).normalize();
			this.z.crossVectors(this.x, y).normalize();
			const L = s.fixed ? s.L : s.L;
			this.mm.makeBasis(this.x.clone().multiplyScalar(s.w), y.clone().multiplyScalar(L), this.z);
			const start = s.fixed ? s.base.clone().addScaledVector(sunDir, -L * .9) : s.base;
			this.mm.setPosition(start);
			s.mesh.matrix.copy(this.mm);
		}
	}
};
var FogBanks = class {
	mesh;
	items = [];
	aCol;
	constructor(scene) {
		const n = 46;
		const g = new PlaneGeometry(1, 1);
		this.aCol = new InstancedBufferAttribute(/* @__PURE__ */ new Float32Array(184), 4);
		g.setAttribute("aCol", this.aCol);
		const mat = new ShaderMaterial({
			uniforms: { map: { value: smokeTex } },
			vertexShader: `attribute vec4 aCol; varying vec4 vC; varying vec2 vUv; void main(){ vUv = uv; vC = aCol;
        vec4 mv = viewMatrix * vec4(instanceMatrix[3].xyz, 1.0); float s = instanceMatrix[0][0]; mv.xy += position.xy * s; gl_Position = projectionMatrix * mv; }`,
			fragmentShader: `uniform sampler2D map; varying vec4 vC; varying vec2 vUv; void main(){ float a = texture2D(map, vUv).a * vC.a; gl_FragColor = vec4(vC.rgb, a); }`,
			transparent: true,
			depthWrite: false
		});
		this.mesh = new InstancedMesh(g, mat, n);
		this.mesh.frustumCulled = false;
		this.mesh.renderOrder = 3;
		scene.add(this.mesh);
		for (let i = 0; i < n; i++) this.items.push({
			x: 0,
			z: 0,
			y: -999,
			s: 10,
			a: 0,
			r: Math.random()
		});
	}
	m = new Matrix4();
	update(dt, center, wind, col, density) {
		this.items.forEach((f, i) => {
			f.x += wind.x * dt * .5;
			f.z += wind.z * dt * .5;
			const dx = f.x - center.x, dz = f.z - center.z;
			if (f.y === -999 || dx * dx + dz * dz > 2304) {
				const a = Math.random() * Math.PI * 2, r = 10 + Math.random() * 38;
				f.x = center.x + Math.cos(a) * r;
				f.z = center.z + Math.sin(a) * r;
				f.a = 0;
				f.s = 9 + Math.random() * 14;
				f.y = 0;
			}
			const h = heightAt(f.x, f.z);
			f.y = h + 1.2 + f.r * 2;
			const low = Math.max(0, Math.min(1, (4 - h) / 10)) * .6 + .4;
			f.a = Math.min(1, f.a + dt * .3);
			this.m.makeScale(f.s, f.s, f.s);
			this.m.setPosition(f.x, f.y, f.z);
			this.mesh.setMatrixAt(i, this.m);
			this.aCol.setXYZW(i, col.r, col.g, col.b, f.a * density * low * .22);
		});
		this.mesh.instanceMatrix.needsUpdate = true;
		this.aCol.needsUpdate = true;
	}
};
var LightPool = class {
	lights = [];
	srcs = [];
	constructor(scene, n) {
		for (let i = 0; i < n; i++) {
			const l = new PointLight(16755285, 0, 10, 1.6);
			if (i === 0) {
				l.castShadow = true;
				l.shadow.mapSize.set(512, 512);
				l.shadow.bias = -.004;
				l.shadow.camera.near = .3;
				l.shadow.camera.far = 14;
			}
			scene.add(l);
			this.lights.push(l);
		}
	}
	add(pos, color, intensity, range, flicker = 1) {
		const s = {
			pos,
			color: new Color(color),
			intensity,
			range,
			flicker,
			on: true,
			seed: Math.random() * 100
		};
		this.srcs.push(s);
		return s;
	}
	remove(s) {
		const i = this.srcs.indexOf(s);
		if (i >= 0) this.srcs.splice(i, 1);
	}
	update(center, t, shadowOK) {
		const act = this.srcs.filter((s) => s.on).sort((a, b) => a.pos.distanceToSquared(center) - b.pos.distanceToSquared(center));
		this.lights.forEach((l, i) => {
			const s = act[i];
			if (!s || s.pos.distanceToSquared(center) > 2025) {
				l.intensity = 0;
				l.visible = i !== 0;
				return;
			}
			l.visible = true;
			const f = s.flicker ? 1 + (Math.sin(t * 13 + s.seed) * .08 + Math.sin(t * 27.3 + s.seed * 2) * .06 + Math.sin(t * 5.1 + s.seed) * .08) * s.flicker : 1;
			l.position.copy(s.pos);
			if (s.flicker) {
				l.position.x += Math.sin(t * 9 + s.seed) * .05 * s.flicker;
				l.position.z += Math.cos(t * 7 + s.seed) * .05 * s.flicker;
			}
			l.color.copy(s.color);
			l.intensity = s.intensity * f;
			l.distance = s.range;
			if (i === 0) l.castShadow = shadowOK;
		});
	}
};
var GradeShader = {
	uniforms: {
		tDiffuse: { value: null },
		uRes: { value: new Vector2(1, 1) },
		uTime: { value: 0 },
		uTilt: { value: 1 },
		uVig: { value: .9 },
		uCold: { value: .5 },
		uFrost: { value: 0 },
		uFlash: { value: 0 },
		uWhite: { value: 0 },
		uContrast: { value: 1.08 },
		uSat: { value: .88 }
	},
	vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
	fragmentShader: `uniform sampler2D tDiffuse; uniform vec2 uRes; uniform float uTime, uTilt, uVig, uCold, uFrost, uFlash, uWhite, uContrast, uSat; varying vec2 vUv;
  float hash(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
  void main(){
    float b = smoothstep(0.18, 0.5, abs(vUv.y - 0.52)) * uTilt;
    vec3 c = texture2D(tDiffuse, vUv).rgb;
    if (b > 0.01) {
      vec3 acc = c; float wsum = 1.0;
      for (int i = 0; i < 12; i++) { float a = float(i) * 2.39996; float r = sqrt(float(i) + 0.5) / 3.5;
        vec2 o = vec2(cos(a), sin(a)) * r * b * 7.0 / uRes; acc += texture2D(tDiffuse, vUv + o).rgb; wsum += 1.0; }
      c = acc / wsum;
    }
    // cold cinematic grade: lift shadows to blue, warm highlights untouched, contrast
    float l = dot(c, vec3(0.299, 0.587, 0.114));
    vec3 cold = c * vec3(0.92, 0.98, 1.08) + vec3(-0.005, 0.0, 0.02) * (1.0 - l);
    c = mix(c, cold, uCold);
    c = (c - 0.5) * uContrast + 0.5;
    c = mix(vec3(l), c, uSat);
    // vignette
    vec2 d = vUv - 0.5; float v = 1.0 - dot(d, d) * uVig * 1.6; c *= clamp(v, 0.0, 1.0);
    // frost on screen edges when freezing
    float fn = sin(vUv.x * 41.0 + sin(vUv.y * 29.0) * 2.0) * sin(vUv.y * 37.0 + sin(vUv.x * 23.0) * 2.0) * 0.5 + sin(vUv.x * 97.0 + vUv.y * 61.0) * 0.2;
    float fe = smoothstep(0.3, 0.8, length(d * vec2(1.0, 0.8)) + fn * 0.1);
    c = mix(c, vec3(0.82, 0.9, 1.0), fe * uFrost * 0.6);
    c += uFlash * vec3(0.6, 0.0, 0.0) * (0.5 + dot(d,d)*2.0);
    c = mix(c, vec3(1.0), uWhite);
    c += (hash(vUv * uRes + uTime) - 0.5) * 0.025;
    gl_FragColor = vec4(c, 1.0);
  }`
};
function makeComposer(renderer, scene, camera) {
	const composer = new EffectComposer(renderer);
	composer.addPass(new RenderPass(scene, camera));
	const bloom = new UnrealBloomPass(new Vector2(512, 512), .45, .55, 2.2);
	composer.addPass(bloom);
	composer.addPass(new OutputPass());
	const grade = new ShaderPass(GradeShader);
	composer.addPass(grade);
	return {
		composer,
		bloom,
		grade
	};
}
var S = 64;
var N = 512;
var SEG = 192;
var data = new Uint8Array(N * N);
var val = new Float32Array(N * N);
var tgt = new Float32Array(N * N);
var tex = new DataTexture(data, N, N, RedFormat, UnsignedByteType);
tex.magFilter = LinearFilter;
tex.minFilter = LinearFilter;
tex.needsUpdate = true;
var origin = new Vector2(1e9, 1e9);
var mesh$1;
var geo;
var dirty$1 = false;
var persistent = [];
function makeSnowLayer(scene) {
	geo = new PlaneGeometry(S, S, SEG, SEG);
	geo.rotateX(-Math.PI / 2);
	geo.setAttribute("aLift", new BufferAttribute(/* @__PURE__ */ new Float32Array(37249), 1));
	geo.setAttribute("aSnow", new BufferAttribute(/* @__PURE__ */ new Float32Array(111747), 3));
	const mat = terrainMaterial(`
    vec2 tuv = position.xz / ${S.toFixed(1)} + 0.5;
    float tr = texture2D(uTrail, tuv).r * 1.35 - 0.35;
    float th = aSnow.x * aSnow.y;
    // prints show even in ankle-deep snow: a step always sinks at least a few centimetres
    float pd = max(th, 0.065 * (1.0 - aSnow.z)) * 0.92; // on a road a step only presses the thin film
    float snowDispY = 0.03 + th - pd * tr;
    vTUV = tuv; vPD = min(pd, 0.3);
  `, "uniform sampler2D uTrail; attribute vec3 aSnow; varying vec2 vTUV; varying float vPD;", {
		uTrail: { value: tex },
		uTexel: { value: 1 / N }
	}, "uniform sampler2D uTrail; uniform float uTexel; varying vec2 vTUV; varying float vPD;", `{ // per-pixel slope of the dug snow: crisp boot prints, paw prints, ruts and berms
    float e = uTexel;
    float gx = (texture2D(uTrail, vTUV + vec2(e, 0.0)).r - texture2D(uTrail, vTUV - vec2(e, 0.0)).r) * 1.35;
    float gz = (texture2D(uTrail, vTUV + vec2(0.0, e)).r - texture2D(uTrail, vTUV - vec2(0.0, e)).r) * 1.35;
    float k = 2.4 * vPD / (2.0 * e * ${S.toFixed(1)});
    nws = normalize(nws + vec3(gx * k, 0.0, gz * k));
  }`, `{ // pressed snow is compacted and sits in its own shade (reads in sun and under the trees alike); berms catch light
    float trf = texture2D(uTrail, vTUV).r * 1.35 - 0.35;
    float dd = max(trf, 0.0) * vPD;
    vec3 shade = mix(vec3(0.84, 0.88, 0.95), vec3(0.52, 0.6, 0.76), smoothstep(0.02, 0.3, dd));
    diffuseColor.rgb *= mix(vec3(1.0), shade, smoothstep(0.03, 0.25, trf) * (1.0 - roadK * 0.85));
    diffuseColor.rgb *= 1.0 + max(-trf, 0.0) * 0.25 * (1.0 - roadK);
  }`);
	mesh$1 = new Mesh(geo, mat);
	mesh$1.receiveShadow = true;
	mesh$1.frustumCulled = false;
	scene.add(mesh$1);
	Tracks.surface = (x, z) => {
		const press = pressDepth(x, z, snowThick(x, z)) * trailAt(x, z);
		return surfaceY(x, z) + Math.min(.22, press) + .01;
	};
}
function idx(x, z) {
	const i = Math.floor(((x - origin.x) / S + .5) * N), j = Math.floor(((z - origin.y) / S + .5) * N);
	if (i < 0 || j < 0 || i >= N || j >= N) return -1;
	return j * N + i;
}
function trailAt(x, z) {
	const k = idx(x, z);
	return k < 0 ? 0 : Math.max(0, tgt[k]);
}
/** how deep a print can sink: at least a few centimetres in snow, only the thin film on a road */
function pressDepth(x, z, th) {
	return Math.max(th, .065 * (1 - roadAt(x, z)[0])) * .92;
}
function surfaceY(x, z) {
	const th = snowThick(x, z);
	return heightAt(x, z) + .03 + th - pressDepth(x, z, th) * trailAt(x, z);
}
function shift(arr, di, dj) {
	const old = arr.slice();
	arr.fill(0);
	if (Math.abs(di) < N && Math.abs(dj) < N) for (let j = 0; j < N; j++) {
		const oj = j + dj;
		if (oj < 0 || oj >= N) continue;
		for (let i = 0; i < N; i++) {
			const oi = i + di;
			if (oi < 0 || oi >= N) continue;
			arr[j * N + i] = old[oj * N + oi];
		}
	}
}
var active = [];
function recenter(cx, cz) {
	const step = S / N;
	const nx = Math.round(cx / step) * step, nz = Math.round(cz / step) * step;
	const di = Math.round((nx - origin.x) / step), dj = Math.round((nz - origin.y) / step);
	shift(val, di, dj);
	shift(tgt, di, dj);
	for (let k = 0; k < val.length; k++) data[k] = Math.max(0, Math.min(255, (val[k] + .35) / 1.35 * 255));
	for (const r of active) {
		r.i0 -= di;
		r.i1 -= di;
		r.j0 -= dj;
		r.j1 -= dj;
	}
	origin.set(nx, nz);
	mesh$1.position.set(nx, 0, nz);
	const p = geo.attributes.position, a = geo.attributes.aSnow;
	for (let i = 0; i < p.count; i++) {
		const lx = p.getX(i), lz = p.getZ(i), wx = lx + nx, wz = lz + nz;
		p.setY(i, heightAt(wx, wz));
		geo.attributes.aLift.setX(i, liftAt(wx, wz));
		a.setXYZ(i, snowThick(wx, wz), smooth(S / 2, S / 2 - 8, Math.max(Math.abs(lx), Math.abs(lz))), roadAt(wx, wz)[0]);
	}
	p.needsUpdate = true;
	a.needsUpdate = true;
	geo.attributes.aLift.needsUpdate = true;
	geo.computeVertexNormals();
	dirty$1 = true;
}
/** the ground changed under the blanket (a road was painted): rebuild its depth in that box */
function refreshSnowArea(x0, z0, x1, z1, ground = false) {
	refreshTerrainThick(x0, z0, x1, z1);
	if (!geo || x1 < origin.x - S / 2 || x0 > origin.x + S / 2 || z1 < origin.y - S / 2 || z0 > origin.y + S / 2) return;
	const a = geo.attributes.aSnow, p = geo.attributes.position, lfa = geo.attributes.aLift;
	for (let i = 0; i < p.count; i++) {
		const wx = p.getX(i) + origin.x, wz = p.getZ(i) + origin.y;
		if (wx < x0 || wx > x1 || wz < z0 || wz > z1) continue;
		a.setX(i, snowThick(wx, wz));
		a.setZ(i, roadAt(wx, wz)[0]);
		if (ground) {
			p.setY(i, heightAt(wx, wz));
			lfa.setX(i, liftAt(wx, wz));
		}
	}
	a.needsUpdate = true;
	if (ground) {
		p.needsUpdate = true;
		lfa.needsUpdate = true;
		geo.computeVertexNormals();
	}
}
function region(x, z, R) {
	return {
		i0: Math.max(0, Math.floor(((x - R - origin.x) / S + .5) * N)),
		i1: Math.min(511, Math.ceil(((x + R - origin.x) / S + .5) * N)),
		j0: Math.max(0, Math.floor(((z - R - origin.y) / S + .5) * N)),
		j1: Math.min(511, Math.ceil(((z + R - origin.y) / S + .5) * N))
	};
}
function touch(rg) {
	if (rg.i1 < rg.i0 || rg.j1 < rg.j0) return;
	for (const r of active) if (rg.i0 <= r.i1 + 2 && rg.i1 >= r.i0 - 2 && rg.j0 <= r.j1 + 2 && rg.j1 >= r.j0 - 2 && Math.max(r.i1, rg.i1) - Math.min(r.i0, rg.i0) < 48 && Math.max(r.j1, rg.j1) - Math.min(r.j0, rg.j0) < 48) {
		r.i0 = Math.min(r.i0, rg.i0);
		r.i1 = Math.max(r.i1, rg.i1);
		r.j0 = Math.min(r.j0, rg.j0);
		r.j1 = Math.max(r.j1, rg.j1);
		r.t = 0;
		return;
	}
	active.push({
		...rg,
		t: 0
	});
}
/** press the snow: r radius in metres, amount 0..1; berm adds a ridge around it.
*  The snow does not jump: it sinks toward the new shape over a short moment. */
function stamp(x, z, r, amount = 1, berm = true) {
	stampOval(x, z, 0, r, r, amount, berm);
}
/** an oval press (boot sole, body plough) rotated to heading h: hw half-width, hl half-length */
function stampOval(x, z, h, hw, hl, amount = 1, berm = true) {
	const step = S / N;
	const rg = region(x, z, Math.max(hw, hl) * (berm ? 1.9 : 1));
	const sh = Math.sin(h), ch = Math.cos(h);
	const bw = berm ? hw * .9 : 0;
	for (let j = rg.j0; j <= rg.j1; j++) for (let i = rg.i0; i <= rg.i1; i++) {
		const wx = origin.x + (i + .5 - N / 2) * step - x, wz = origin.y + (j + .5 - N / 2) * step - z;
		const lf = wx * sh + wz * ch, ls = wx * ch - wz * sh;
		const e = Math.hypot(lf / hl, ls / hw);
		const k = j * N + i;
		if (e < 1) tgt[k] = Math.max(tgt[k], amount * smooth(1, .45, e));
		else if (berm && tgt[k] < .25) {
			const d = (e - 1) * Math.min(hw, hl);
			if (d < bw) tgt[k] = Math.min(tgt[k], -.3 * Math.sin(d / bw * Math.PI) * amount);
		}
	}
	touch(rg);
}
var acc$1 = 0;
function updateSnowLayer(dt, cx, cz, refill) {
	if (Math.abs(cx - origin.x) > 10 || Math.abs(cz - origin.y) > 10) recenter(cx, cz);
	const sinkStep = dt * 3.2, rise = dt * 2.2;
	for (let n = active.length - 1; n >= 0; n--) {
		const r = active[n];
		let moving = false;
		for (let j = r.j0; j <= r.j1; j++) {
			const row = j * N;
			for (let i = r.i0; i <= r.i1; i++) {
				const k = row + i, d = tgt[k] - val[k];
				if (d === 0) continue;
				moving = true;
				const st = d > 0 ? sinkStep : rise;
				val[k] = Math.abs(d) <= st ? tgt[k] : val[k] + Math.sign(d) * st * (.35 + .65 * Math.min(1, Math.abs(d) * 2.5));
				data[k] = Math.max(0, Math.min(255, (val[k] + .35) / 1.35 * 255));
			}
		}
		r.t += dt;
		if (moving) dirty$1 = true;
		if (!moving || r.t > 3) active.splice(n, 1);
	}
	acc$1 += dt;
	if (acc$1 > .25) {
		const r = refill * acc$1;
		for (const p of persistent) stamp(p.x, p.z, p.r, 1, false);
		for (let k = 0; k < val.length; k++) {
			let v = val[k];
			if (v > 0) v = Math.max(0, v - r);
			else if (v < 0) v = Math.min(0, v + r * .6);
			val[k] = v;
			const t = tgt[k];
			tgt[k] = t > 0 ? Math.max(0, t - r) : t < 0 ? Math.min(0, t + r * .6) : 0;
			data[k] = Math.max(0, Math.min(255, (v + .35) / 1.35 * 255));
		}
		acc$1 = 0;
		dirty$1 = true;
	}
	if (dirty$1) {
		tex.needsUpdate = true;
		dirty$1 = false;
	}
}
var R$3 = mulberry32(99);
var pickups = [];
var bark;
var stoneM;
var snowMats = {};
/** the creator's model material, with the same dusting of snow as the rest of the world */
function propMat(name, amt) {
	const pm = propModels[name];
	if (!pm) return null;
	const k = name + amt;
	if (!snowMats[k]) {
		const m = pm.mat.clone();
		m.metalness = 0;
		m.roughness = 1;
		snowMats[k] = addSnowCover(m, amt);
	}
	return snowMats[k];
}
function propMesh(name, amt, sc = 1, ry = 0) {
	const pm = propModels[name], mat = propMat(name, amt);
	if (!pm || !mat) return null;
	const m = new Mesh(pm.geo, mat);
	m.scale.setScalar(sc);
	m.rotation.y = ry;
	m.castShadow = true;
	m.receiveShadow = true;
	return m;
}
var glowMat = new SpriteMaterial({
	map: softDot,
	color: 16773824,
	transparent: true,
	depthWrite: false,
	blending: 2,
	opacity: 0,
	fog: false
});
function pickupMesh(id) {
	const g = new Group();
	if (!bark) {
		bark = addSnowCover(pbr("bark014", 2, { tint: 9073752 }), .3);
		stoneM = addSnowCover(pbr("rock022", 2, { tint: 10132122 }), .4);
	}
	if (id === "stick" && propModels.twigs) {
		const t = propMesh("twigs", .3, .9 + R$3() * .35, R$3() * 6.28);
		g.add(t);
	} else if (id === "stone" && propModels.stone) {
		const k = 1 + Math.floor(R$3() * 2);
		for (let i = 0; i < k; i++) {
			const t = propMesh("stone", .4, .7 + R$3() * .5, R$3() * 6.28);
			t.position.set(i * .34 - (k - 1) * .17, 0, (R$3() - .5) * .2);
			g.add(t);
		}
	} else if (id === "stick") for (let i = 0; i < 4; i++) {
		const c = new Mesh(new CylinderGeometry(.025, .035, .9 + R$3() * .4, 5), bark);
		c.rotation.set(Math.PI / 2, 0, (R$3() - .5) * .8);
		c.position.set((R$3() - .5) * .25, .04 + i * .02, (R$3() - .5) * .2);
		c.castShadow = true;
		g.add(c);
	}
	else if (id === "stone") for (let i = 0; i < 3; i++) {
		const s = new Mesh(new DodecahedronGeometry(.1 + R$3() * .07, 0), stoneM);
		s.position.set((R$3() - .5) * .3, .06, (R$3() - .5) * .3);
		s.scale.y = .7;
		s.castShadow = true;
		g.add(s);
	}
	else if (id === "rope") {
		const m = new MeshStandardMaterial({
			color: 11044954,
			roughness: .95
		});
		for (let i = 0; i < 3; i++) {
			const t = new Mesh(new TorusGeometry(.13 - i * .012, .022, 5, 14), m);
			t.rotation.x = Math.PI / 2;
			t.position.y = .03 + i * .035;
			t.castShadow = true;
			g.add(t);
		}
		const tail = new Mesh(new CylinderGeometry(.02, .02, .35, 5), m);
		tail.rotation.set(Math.PI / 2, 0, .6);
		tail.position.set(.15, .03, .1);
		g.add(tail);
	} else if (id === "hammer") {
		const h = makeHammerMesh();
		h.rotation.set(Math.PI / 2, 0, .3);
		h.position.y = .06;
		g.add(h);
	} else if (id === "herb") {
		const m = new MeshStandardMaterial({
			color: 4876850,
			roughness: .9
		});
		for (let i = 0; i < 6; i++) {
			const c = new Mesh(new ConeGeometry(.04, .35, 4), m);
			c.position.set((R$3() - .5) * .2, .15, (R$3() - .5) * .2);
			c.rotation.set((R$3() - .5) * .6, 0, (R$3() - .5) * .6);
			g.add(c);
		}
		const b = new Mesh(new SphereGeometry(.04, 6, 4), new MeshStandardMaterial({
			color: 10496554,
			roughness: .5
		}));
		b.position.y = .3;
		g.add(b);
	} else {
		const d = ITEMS[id];
		const m = new Mesh(new BoxGeometry(.22 * d.w + .1, .16, .22 * d.h + .1), new MeshStandardMaterial({
			color: d.color,
			roughness: .8
		}));
		m.position.y = .08;
		m.castShadow = true;
		g.add(m);
	}
	return g;
}
/** the stone hammer: a handle with a stone head tied on with rope (also held in the hand) */
function makeHammerMesh() {
	const g = new Group();
	const handle = new Mesh(new CylinderGeometry(.018, .024, .46, 6), new MeshStandardMaterial({
		color: 6965802,
		roughness: .85
	}));
	handle.position.y = .1;
	g.add(handle);
	if (!stoneM) {
		bark = addSnowCover(pbr("bark014", 2, { tint: 9073752 }), .3);
		stoneM = addSnowCover(pbr("rock022", 2, { tint: 10132122 }), .4);
	}
	const head = new Mesh(new DodecahedronGeometry(.075, 0), stoneM);
	head.scale.set(1.5, .85, .9);
	head.position.set(0, .32, 0);
	g.add(head);
	const tie = new Mesh(new TorusGeometry(.035, .012, 4, 10), new MeshStandardMaterial({
		color: 11044954,
		roughness: 1
	}));
	tie.position.set(0, .32, 0);
	tie.rotation.y = Math.PI / 2;
	g.add(tie);
	g.traverse((o) => {
		o.castShadow = true;
	});
	return g;
}
function spawnPickup(id, n, x, z, dur) {
	const obj = pickupMesh(id);
	obj.position.set(x, surfaceY(x, z) - .04, z);
	obj.rotation.y = R$3() * 6.28;
	G.scene.add(obj);
	const glow = new Sprite(glowMat.clone());
	glow.scale.set(1.4, 1.4, 1);
	glow.position.set(x, obj.position.y + .3, z);
	G.scene.add(glow);
	const p = {
		id,
		n,
		obj,
		pos: obj.position,
		dur,
		glow
	};
	pickups.push(p);
	return p;
}
function removePickup(p) {
	G.scene.remove(p.obj);
	G.scene.remove(p.glow);
	pickups.splice(pickups.indexOf(p), 1);
}
var logs = [];
var logGeo$1;
var logMat;
function makeLogMesh() {
	if (!logGeo$1 && propModels.log) {
		logGeo$1 = propModels.log.geo;
		logMat = [propMat("log", .25)];
	}
	if (!logGeo$1) {
		logGeo$1 = new CylinderGeometry(.2, .23, 2.4, 10);
		logGeo$1.rotateZ(Math.PI / 2);
		const side = addSnowCover(pbr("bark014", 1.2, { tint: 10127984 }), .25);
		const ring = new MeshStandardMaterial({
			color: 13215610,
			roughness: .8
		});
		logMat = [
			side,
			ring,
			ring
		];
	}
	const m = new Mesh(logGeo$1, logMat.length === 1 ? logMat[0] : logMat);
	m.castShadow = true;
	m.receiveShadow = true;
	return m;
}
function spawnLog(x, z, rot) {
	const obj = makeLogMesh();
	obj.position.set(x, surfaceY(x, z) + .1, z);
	obj.rotation.y = rot;
	G.scene.add(obj);
	const l = {
		obj,
		pos: obj.position,
		state: "ground"
	};
	logs.push(l);
	return l;
}
var containers = [];
var LOOT = {
	cabin: [[
		["cloth", 3],
		["can", 2],
		["bandage", 1],
		["wire", 1],
		["rope", 2]
	], [
		["jacket", 1],
		["stick", 2],
		["torch", 1],
		["water", 1]
	]],
	shack: [[
		["rifle", 1],
		["ammo", 2],
		["cloth", 1]
	], [
		["backpack", 1],
		["fuel", 1],
		["can", 1]
	]],
	mine: [
		[["battery", 1], ["scrap", 1]],
		[
			["ammo", 1],
			["powder", 1],
			["scrap", 2]
		],
		[["suit", 1], ["can", 1]],
		[
			["scrap", 2],
			["wire", 2],
			["bandage", 1]
		]
	],
	camp: [
		[
			["parts", 1],
			["cloth", 2],
			["rope", 1]
		],
		[
			["powder", 1],
			["can", 1],
			["ammo", 1]
		],
		[["fuel", 1], ["wire", 1]]
	],
	cave: [[
		["parts", 1],
		["hide", 1],
		["scrap", 1]
	]],
	hut: [
		[
			["cloth", 2],
			["stick", 2],
			["rope", 1]
		],
		[["can", 1], ["bandage", 1]],
		[
			["wire", 1],
			["scrap", 1],
			["rope", 1]
		],
		[["water", 1], ["cloth", 1]],
		[["ammo", 1], ["can", 1]],
		[["bandage", 1], ["stick", 3]],
		[["scrap", 1], ["fuel", 1]]
	]
};
var LABEL = {
	cabin: "Cassa",
	shack: "Armadietto",
	mine: "Cassa da minatore",
	camp: "Bottino dei predoni",
	cave: "Resti di un escursionista",
	hut: "Cassa",
	wild: "Cassa abbandonata"
};
function spawnContainer(kind, x, z, rot = 0) {
	const indoor = kind === "cabin" || kind === "shack" || kind === "mine";
	const g = new Group();
	const cm = propMesh("crate", indoor ? 0 : .45);
	if (cm) g.add(cm);
	else {
		const crate = addSnowCover(pbr("planks025c", 1.2, {
			tint: 10123861,
			metal: 0
		}), indoor ? 0 : .6);
		const box = new Mesh(new BoxGeometry(.9, .6, .6), crate);
		box.position.y = .3;
		box.castShadow = true;
		box.receiveShadow = true;
		g.add(box);
		const band = new Mesh(new BoxGeometry(.92, .06, .62), new MeshStandardMaterial({
			color: 3814962,
			metalness: .8,
			roughness: .5
		}));
		band.position.y = .45;
		g.add(band);
	}
	g.position.set(x, heightAt(x, z) + .05, z);
	g.rotation.y = rot;
	G.scene.add(g);
	const grid = new Grid(5, 4, LABEL[kind] ?? "Cassa");
	const list = LOOT[kind];
	const idx = containers.filter((c) => c.name === kind).length;
	if (list && list[idx]) for (const [id, n] of list[idx]) grid.add(id, n, id === "torch" ? 100 : void 0);
	if (kind === "wild") {
		const tiers = [
			[
				"can",
				"cloth",
				"stick",
				"wire",
				"scrap",
				"water",
				"stone",
				"herb",
				"rope"
			],
			[
				"bandage",
				"torch",
				"fuel",
				"parts",
				"powder",
				"ammo",
				"hide",
				"tea"
			],
			[
				"jacket",
				"battery",
				"backpack",
				"kit",
				"suit",
				"snare"
			]
		];
		const k = 2 + Math.floor(Math.random() * 3);
		for (let j = 0; j < k; j++) {
			const r = Math.random(), tier = tiers[r < .68 ? 0 : r < .95 ? 1 : 2];
			const id = tier[Math.floor(Math.random() * tier.length)];
			grid.add(id, id === "can" || id === "cloth" || id === "stick" || id === "ammo" ? 1 + Math.floor(Math.random() * 2) : 1, id === "torch" ? 100 : void 0);
		}
		if (Math.random() < .02) grid.add("rifle", 1);
	}
	const c = {
		name: kind,
		grid,
		obj: g,
		pos: g.position,
		looted: false
	};
	containers.push(c);
	c.col = addCircle(x, z, .45);
	return c;
}
var fires = [];
function spawnFire(x, z, raider = false) {
	const y = heightAt(x, z);
	const g = new Group();
	g.position.set(x, y, z);
	const st = addSnowCover(pbr("rock022", 2, { tint: 9078144 }), .3);
	for (let i = 0; i < 9; i++) {
		const a = i / 9 * Math.PI * 2;
		const s = new Mesh(new DodecahedronGeometry(.16, 0), st);
		s.position.set(Math.cos(a) * .55, .08, Math.sin(a) * .55);
		s.scale.y = .7;
		s.castShadow = true;
		g.add(s);
	}
	const lg = new Group();
	const wood = new MeshStandardMaterial({
		color: 2759184,
		roughness: .9,
		emissive: 5249024,
		emissiveIntensity: .6
	});
	for (let i = 0; i < 4; i++) {
		const c = new Mesh(new CylinderGeometry(.05, .06, .8, 6), wood);
		c.rotation.set(.9, i / 4 * Math.PI * 2, 0);
		c.position.y = .2;
		lg.add(c);
	}
	g.add(lg);
	const scorch = new Mesh(new CircleGeometry(1.1, 16), new MeshBasicMaterial({
		color: 1709586,
		transparent: true,
		opacity: .55,
		depthWrite: false
	}));
	scorch.rotation.x = -Math.PI / 2;
	scorch.position.y = .03;
	g.add(scorch);
	G.scene.add(g);
	const light = G.lights.add(new Vector3(x, y + .9, z), 16747066, 9, 16, 1);
	persistent.push({
		x,
		z,
		r: 1.7
	});
	const f = {
		pos: new Vector3(x, y, z),
		fuel: 100,
		obj: g,
		light,
		raider,
		logs: lg,
		t: 0
	};
	fires.push(f);
	f.col = addCircle(x, z, .5, "fire");
	return f;
}
function updateFires(dt) {
	for (const f of fires) {
		f.t += dt;
		if (f.fuel > 0) f.fuel -= dt * (f.raider ? 0 : .28 + G.weather.snow * .12);
		const on = f.fuel > 0;
		f.light.on = on;
		const k = Math.min(1, f.fuel / 25);
		f.light.intensity = 4 + 8 * k;
		if (!on) continue;
		const p = f.pos;
		if (Math.random() < dt * 60 * (.5 + k * .6)) G.add.emit({
			x: p.x + (Math.random() - .5) * .4,
			y: p.y + .15,
			z: p.z + (Math.random() - .5) * .4,
			vy: 1.4 + Math.random() * 1.2,
			vx: (Math.random() - .5) * .3,
			vz: (Math.random() - .5) * .3,
			max: .5 + Math.random() * .4,
			s0: .45 * (.6 + k * .5),
			s1: .08,
			r: 1,
			g: .32 + Math.random() * .2,
			b: .06,
			a: .75,
			drag: 1
		});
		if (Math.random() < dt * 12) G.add.emit({
			x: p.x,
			y: p.y + .3,
			z: p.z,
			vy: 2 + Math.random() * 2,
			vx: (Math.random() - .5) * 1.2,
			vz: (Math.random() - .5) * 1.2,
			max: 1.2 + Math.random(),
			s0: .06,
			s1: .02,
			r: 1,
			g: .6,
			b: .2,
			a: 1,
			drag: .4
		});
		if (Math.random() < dt * 8) G.smoke.emit({
			x: p.x,
			y: p.y + 1,
			z: p.z,
			vy: 1.2,
			max: 4,
			s0: .6,
			s1: 3.2,
			r: .55,
			g: .55,
			b: .58,
			a: .22,
			drag: .3
		});
	}
}
var shelters = [];
function spawnShelter(x, z, rot) {
	const g = new Group();
	g.position.set(x, heightAt(x, z), z);
	g.rotation.y = rot;
	for (let i = 0; i < 7; i++) {
		const l = makeLogMesh();
		l.scale.set(1.25, 1, 1);
		l.rotation.set(.85, 0, 0);
		l.position.set(0, .95, -.4);
		l.position.x = 0;
		l.position.set(0, .9, -.5);
		l.rotation.set(0, 0, 0);
		l.position.set(0, .25 + i * .32, -.9 + i * .22);
		g.add(l);
	}
	const side = addSnowCover(new MeshStandardMaterial({
		color: 1714714,
		roughness: 1
	}), .9);
	for (const s of [-1, 1]) {
		const w = new Mesh(new ConeGeometry(1.2, 2.4, 5), side);
		w.position.set(s * 1.4, 1, -.4);
		w.scale.set(.35, 1, 1);
		g.add(w);
		w.castShadow = true;
	}
	G.scene.add(g);
	const sh = {
		pos: g.position.clone(),
		rot,
		obj: g
	};
	persistent.push({
		x,
		z,
		r: 1.9
	});
	shelters.push(sh);
	const back = new Vector3(0, 0, -.9).applyAxisAngle(new Vector3(0, 1, 0), rot);
	addCircle(x + back.x, z + back.z, .9);
	return sh;
}
var snares = [];
function spawnSnare(x, z) {
	const g = new Group();
	const w = new MeshStandardMaterial({ color: 5917232 });
	for (let i = 0; i < 3; i++) {
		const c = new Mesh(new CylinderGeometry(.02, .02, .6, 4), w);
		c.rotation.z = .4;
		c.rotation.y = i / 3 * 6.28;
		c.position.y = .25;
		g.add(c);
	}
	const loop = new Mesh(new TorusGeometry(.18, .01, 4, 12), new MeshStandardMaterial({
		color: 11176021,
		metalness: .6
	}));
	loop.rotation.x = Math.PI / 2;
	loop.position.y = .04;
	g.add(loop);
	g.position.set(x, heightAt(x, z), z);
	G.scene.add(g);
	const s = {
		pos: g.position,
		obj: g,
		timer: 90 + Math.random() * 90,
		caught: false
	};
	snares.push(s);
	return s;
}
function updateSnares(dt) {
	for (const s of snares) {
		if (s.caught) continue;
		s.timer -= dt;
		if (s.timer <= 0) {
			s.caught = true;
			const fur = new Mesh(new SphereGeometry(.15, 8, 6), new MeshStandardMaterial({
				color: 14209220,
				roughness: 1
			}));
			fur.position.y = .12;
			fur.scale.set(1.4, .8, 1);
			fur.name = "catch";
			s.obj.add(fur);
			if (s.pos.distanceTo(G.camera.position) < 60) notify("Qualcosa è finito nella trappola!", "good");
		}
	}
}
function populate() {
	const rr = mulberry32(5);
	for (const s of spots) if (s.kind.startsWith("crate:")) spawnContainer(s.kind.slice(6), s.x, s.z, s.rot ?? 0);
	else if (s.kind === "campfire:raider") spawnFire(s.x, s.z, true);
	let n = 0;
	const K = MAPK;
	for (let i = 0; i < 8e3 * K && n < Math.round(300 * Math.min(K, 2.5)); i++) {
		const t = trees[Math.floor(rr() * trees.length)];
		if (!t || Math.hypot(t.x, t.z) > 240 * K) continue;
		const a = rr() * 6.28, d = 1.4 + rr() * 2.5;
		spawnPickup("stick", 1 + Math.floor(rr() * 2), t.x + Math.cos(a) * d, t.z + Math.sin(a) * d);
		n++;
	}
	for (let i = 0; i < Math.round(180 * Math.min(K, 2.5)); i++) {
		const x = (rr() * 2 - 1) * 235 * K, z = (rr() * 2 - 1) * 235 * K;
		if (Math.hypot(x, z) > 240 * K) continue;
		if (pathDist(x, z) < 1) continue;
		spawnPickup("stone", 1 + Math.floor(rr() * 2), x, z);
	}
	for (let i = 0; i < 70 && grassSpots.length; i++) {
		const g = grassSpots[Math.floor(rr() * grassSpots.length)];
		spawnPickup("herb", 1, g.x + .6, g.z + .3);
	}
	for (let i = 0, n2 = 0; i < 3e3 && n2 < Math.round(45 * Math.min(K, 2.5)); i++) {
		const x = (rr() * 2 - 1) * 230 * K, z = (rr() * 2 - 1) * 230 * K;
		if (Math.hypot(x, z) > 235 * K || nearWater(x, z, 2)) continue;
		if (pathDist(x, z) > 25 && rr() < .6) continue;
		spawnPickup("rope", 1, x, z);
		n2++;
	}
	const s = POI.start;
	spawnPickup("stick", 2, s.x + 3, s.z - 2);
	spawnPickup("stick", 2, s.x - 3.5, s.z - 4);
	spawnPickup("stone", 2, s.x + 1.5, s.z - 5);
	spawnPickup("stone", 2, s.x - 1, s.z - 7);
	spawnPickup("cloth", 2, s.x + 4.5, s.z - 6.5);
	spawnPickup("stick", 2, s.x + .5, s.z - 9);
	spawnPickup("rope", 1, s.x - 6, s.z - 12);
	scatterCrates();
}
/** crates lying about the valley, away from houses, water, trees and steep ground */
function scatterCrates() {
	if (!propModels.crate) return;
	const rg = mulberry32(4242), want = Math.round(36 * Math.min(MAPK, 2.5));
	let n = 0;
	for (let i = 0; i < 6e3 && n < want; i++) {
		const a = rg() * 6.28, d = Math.sqrt(rg()) * 225 * MAPK, x = Math.cos(a) * d, z = Math.sin(a) * d, rot = rg() * 6.28;
		if (Math.hypot(x - POI.start.x, z - POI.start.z) < 20 || nearWater(x, z, 5) || heightAt(x, z) > 45 || normalAt(x, z).y < .93) continue;
		if (flatTargets.some((f) => Math.hypot(x - f.x, z - f.z) < f.r * .62 + 5)) continue;
		if (trees.some((t) => t.alive && Math.abs(t.x - x) < 3 && Math.abs(t.z - z) < 3)) continue;
		if (containers.some((c) => Math.hypot(c.pos.x - x, c.pos.z - z) < 25)) continue;
		const c = spawnContainer("wild", x, z, rot);
		c.obj.position.y = heightAt(x, z) + .02 + Math.min(snowThick(x, z), .2) * .5;
		n++;
	}
}
var MAX = 900;
var mesh = null;
var next = 0;
var born = new Float32Array(MAX).fill(-1e9);
var size = new Float32Array(MAX);
var pos = new Float32Array(MAX * 3);
var rot = new Float32Array(MAX);
var now = 0;
var _m$4 = new Matrix4();
var _q$4 = new Quaternion();
var _p$3 = new Vector3();
var _s$3 = new Vector3();
var up = new Vector3(0, 1, 0);
function initBlood(scene) {
	const g = new CircleGeometry(.5, 14);
	const p = g.attributes.position;
	for (let i = 1; i < p.count; i++) {
		const k = .7 + Math.random() * .45;
		p.setXY(i, p.getX(i) * k, p.getY(i) * k);
	}
	g.rotateX(-Math.PI / 2);
	const mat = new MeshStandardMaterial({
		color: 5899782,
		roughness: .35,
		metalness: 0,
		transparent: true,
		opacity: .88,
		depthWrite: false,
		polygonOffset: true,
		polygonOffsetFactor: -2
	});
	mesh = new InstancedMesh(g, mat, MAX);
	mesh.count = 0;
	mesh.frustumCulled = false;
	mesh.receiveShadow = true;
	mesh.renderOrder = 2;
	scene.add(mesh);
}
function put$1(i, s) {
	_p$3.set(pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]);
	_q$4.setFromAxisAngle(up, rot[i]);
	_s$3.set(s, 1, s * (.7 + i * 37 % 10 / 30));
	mesh.setMatrixAt(i, _m$4.compose(_p$3, _q$4, _s$3));
}
/** a splat of blood on the snow (size in metres) */
function bloodDrop(x, z, s = .12) {
	if (!mesh) return;
	const i = next;
	next = (next + 1) % MAX;
	pos[i * 3] = x;
	pos[i * 3 + 1] = surfaceY(x, z) + .015;
	pos[i * 3 + 2] = z;
	rot[i] = Math.random() * 6.28;
	size[i] = s;
	born[i] = now;
	put$1(i, s);
	mesh.count = Math.max(mesh.count, i + 1);
	mesh.instanceMatrix.needsUpdate = true;
}
/** a wide pool where a body lies, spreading for a few seconds */
var pools = [];
function bloodPool(x, z, max = .9) {
	if (!mesh) return;
	bloodDrop(x, z, .05);
	pools.push({
		x,
		z,
		t: 0,
		max,
		i: (next + MAX - 1) % MAX
	});
}
var acc = 0;
function updateBlood(dt) {
	if (!mesh) return;
	now += dt;
	for (let k = pools.length - 1; k >= 0; k--) {
		const pl = pools[k];
		pl.t += dt;
		const s = pl.max * Math.min(1, pl.t / 6);
		size[pl.i] = s;
		put$1(pl.i, s);
		mesh.instanceMatrix.needsUpdate = true;
		if (pl.t > 6) pools.splice(k, 1);
	}
	acc += dt;
	if (acc < 2) return;
	acc = 0;
	let ch = false;
	for (let i = 0; i < mesh.count; i++) {
		const age = now - born[i];
		if (age < 400 || size[i] <= 0) continue;
		const s = size[i] * Math.max(0, 1 - (age - 400) / 300);
		if (s < .01) {
			size[i] = 0;
			_m$4.makeScale(0, 0, 0);
			mesh.setMatrixAt(i, _m$4);
		} else put$1(i, s);
		ch = true;
	}
	if (ch) mesh.instanceMatrix.needsUpdate = true;
}
var Sfx = class {
	ctx = null;
	master;
	windG;
	windF;
	engG;
	engO;
	engF;
	fireG;
	rev;
	noiseBuf;
	start() {
		if (this.ctx) {
			this.ctx.resume();
			return;
		}
		const C = new AudioContext();
		this.ctx = C;
		this.master = C.createGain();
		this.master.gain.value = .8;
		this.master.connect(C.destination);
		const len = C.sampleRate * 2;
		this.noiseBuf = C.createBuffer(1, len, C.sampleRate);
		const d = this.noiseBuf.getChannelData(0);
		let last = 0;
		for (let i = 0; i < len; i++) {
			const w = Math.random() * 2 - 1;
			last = (last + .02 * w) / 1.02;
			d[i] = last * 3.5 * .5 + w * .08;
		}
		this.rev = C.createConvolver();
		const ir = C.createBuffer(2, C.sampleRate * 2.5, C.sampleRate);
		for (let ch = 0; ch < 2; ch++) {
			const x = ir.getChannelData(ch);
			for (let i = 0; i < x.length; i++) x[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / x.length, 3);
		}
		this.rev.buffer = ir;
		const rg = C.createGain();
		rg.gain.value = .35;
		this.rev.connect(rg);
		rg.connect(this.master);
		const wn = C.createBufferSource();
		wn.buffer = this.noiseBuf;
		wn.loop = true;
		this.windF = C.createBiquadFilter();
		this.windF.type = "bandpass";
		this.windF.frequency.value = 400;
		this.windF.Q.value = .6;
		this.windG = C.createGain();
		this.windG.gain.value = 0;
		wn.connect(this.windF);
		this.windF.connect(this.windG);
		this.windG.connect(this.master);
		wn.start();
		const fn = C.createBufferSource();
		fn.buffer = this.noiseBuf;
		fn.loop = true;
		fn.playbackRate.value = .6;
		const ff = C.createBiquadFilter();
		ff.type = "lowpass";
		ff.frequency.value = 700;
		this.fireG = C.createGain();
		this.fireG.gain.value = 0;
		fn.connect(ff);
		ff.connect(this.fireG);
		this.fireG.connect(this.master);
		fn.start();
		this.engO = C.createOscillator();
		this.engO.type = "sawtooth";
		this.engO.frequency.value = 40;
		this.engF = C.createBiquadFilter();
		this.engF.type = "lowpass";
		this.engF.frequency.value = 300;
		this.engG = C.createGain();
		this.engG.gain.value = 0;
		this.engO.connect(this.engF);
		this.engF.connect(this.engG);
		this.engG.connect(this.master);
		this.engO.start();
	}
	t() {
		return this.ctx ? this.ctx.currentTime : 0;
	}
	setAmb(wind, inside, fire, engine, speed) {
		if (!this.ctx) return;
		const t = this.t();
		this.windG.gain.setTargetAtTime((.04 + wind * .22) * (inside ? .35 : 1), t, .5);
		this.windF.frequency.setTargetAtTime(300 + wind * 500 + Math.sin(t * .7) * 120 * wind, t, .3);
		this.fireG.gain.setTargetAtTime(fire * .18, t, .2);
		this.engG.gain.setTargetAtTime(engine * .12, t, .1);
		this.engO.frequency.setTargetAtTime(38 + speed * 4.5, t, .1);
		this.engF.frequency.setTargetAtTime(220 + speed * 40, t, .1);
		if (fire > .05 && Math.random() < fire * .25) this.noise(.02, 2500 + Math.random() * 3e3, fire * .25, "highpass");
	}
	noise(dur, freq, vol, type = "bandpass", toRev = false, rate = 1) {
		if (!this.ctx) return;
		const C = this.ctx, t = this.t();
		const s = C.createBufferSource();
		s.buffer = this.noiseBuf;
		s.playbackRate.value = rate;
		const f = C.createBiquadFilter();
		f.type = type;
		f.frequency.value = freq;
		const g = C.createGain();
		g.gain.setValueAtTime(vol, t);
		g.gain.exponentialRampToValueAtTime(8e-4, t + dur);
		s.connect(f);
		f.connect(g);
		g.connect(this.master);
		if (toRev) g.connect(this.rev);
		s.start(t, Math.random());
		s.stop(t + dur + .05);
	}
	tone(f0, f1, dur, vol, type = "sine", toRev = false, delay = 0) {
		if (!this.ctx) return;
		const C = this.ctx, t = this.t() + delay;
		const o = C.createOscillator();
		o.type = type;
		o.frequency.setValueAtTime(f0, t);
		o.frequency.exponentialRampToValueAtTime(Math.max(1, f1), t + dur);
		const g = C.createGain();
		g.gain.setValueAtTime(1e-4, t);
		g.gain.exponentialRampToValueAtTime(vol, t + Math.min(.05, dur * .2));
		g.gain.exponentialRampToValueAtTime(1e-4, t + dur);
		o.connect(g);
		g.connect(this.master);
		if (toRev) g.connect(this.rev);
		o.start(t);
		o.stop(t + dur + .05);
	}
	step(deep) {
		this.noise(.12 + deep * .06, 900 - deep * 300, .07 + deep * .03, "lowpass", false, .7);
		this.noise(.05, 3e3, .02, "highpass");
	}
	chop() {
		this.tone(180, 60, .15, .4, "triangle");
		this.noise(.12, 1200, .3, "bandpass", true);
	}
	swing() {
		this.noise(.18, 1800, .12, "bandpass", false, 1.5);
	}
	hit() {
		this.tone(120, 50, .12, .35, "square");
		this.noise(.1, 600, .25);
	}
	hurt() {
		this.tone(260, 120, .25, .18, "sawtooth");
	}
	shot() {
		this.noise(.9, 800, 1, "lowpass", true, .8);
		this.tone(90, 30, .5, .7, "sine");
	}
	click() {
		this.tone(900, 600, .05, .08, "square");
	}
	pick() {
		this.tone(600, 900, .08, .08, "triangle");
	}
	craft() {
		this.noise(.25, 1500, .15);
		this.tone(400, 700, .15, .08, "triangle", false, .1);
	}
	ignite() {
		this.noise(.8, 500, .4, "lowpass", false, .5);
	}
	howl(dist = 1) {
		const v = .12 / dist;
		this.tone(320, 520, 1.2, v, "sine", true);
		this.tone(520, 380, 1.6, v, "sine", true, 1.1);
	}
	growl() {
		this.noise(.9, 140, .5, "lowpass", true, .4);
		this.tone(70, 50, .9, .25, "sawtooth");
	}
	snarl() {
		this.noise(.4, 400, .3, "bandpass", false, .7);
		this.tone(150, 110, .4, .12, "sawtooth");
	}
	shout() {
		this.tone(220, 160, .35, .12, "sawtooth", true);
		this.noise(.3, 900, .1);
	}
	engineStart() {
		for (let i = 0; i < 3; i++) this.tone(60, 90, .18, .2, "sawtooth", false, i * .22);
		this.tone(40, 70, .9, .25, "sawtooth", false, .7);
	}
	thump() {
		this.tone(80, 40, .2, .4, "sine");
		this.noise(.15, 300, .3, "lowpass");
	}
};
var sfx = new Sfx();
var R$2 = mulberry32(31);
var ACFG = {
	rabbit: {
		scale: 1,
		hp: 10,
		walk: .8,
		run: 7,
		base: .8,
		flee: 9,
		aggro: 0,
		dmg: 0,
		yields: [["raw", 1]],
		name: "Coniglio"
	},
	deer: {
		scale: 1.35,
		hp: 50,
		walk: 1.3,
		run: 9,
		base: 1.3,
		flee: 20,
		aggro: 0,
		dmg: 0,
		yields: [["raw", 3], ["hide", 1]],
		name: "Cervo"
	},
	boar: {
		scale: 1.7,
		hp: 80,
		walk: 1.1,
		run: 8.5,
		base: 1,
		flee: 0,
		aggro: 9,
		dmg: 16,
		yields: [["raw", 2], ["hide", 1]],
		name: "Cinghiale"
	},
	bear: {
		scale: 2.3,
		hp: 260,
		walk: 1.2,
		run: 6.4,
		base: 1.1,
		flee: 0,
		aggro: 15,
		dmg: 28,
		yields: [["raw", 3], ["hide", 2]],
		name: "Orso"
	},
	wolf: {
		scale: 1.3,
		hp: 45,
		walk: 1.4,
		run: 7.6,
		base: 1.4,
		flee: 0,
		aggro: 30,
		dmg: 9,
		yields: [["raw", 1], ["hide", 1]],
		name: "Lupo"
	}
};
var animals = [];
function spawnAnimal(type, x, z) {
	const obj = spawnChar(type);
	const c = ACFG[type];
	obj.scale.setScalar(c.scale);
	if (gltfs[type]) frost(obj, .05);
	G.scene.add(obj);
	let anim = null;
	const g = gltfs[type];
	if (g && g.animations.length) {
		const set = {};
		for (const a of g.animations) set[a.name] = a;
		anim = new Anim(obj, set);
		anim.play("Idle");
		anim.mixer.setTime(R$2() * 3);
	}
	const a = {
		type,
		obj,
		anim,
		pos: obj.position,
		heading: R$2() * 6.28,
		speed: 0,
		hp: c.hp,
		state: "idle",
		timer: R$2() * 3,
		tx: x,
		tz: z,
		dead: false,
		harvested: false,
		cool: 0,
		orbit: R$2() * 6.28,
		scared: 0,
		home: new Vector3(x, 0, z),
		hitFlash: 0,
		stepD: 0
	};
	obj.position.set(x, heightAt(x, z), z);
	animals.push(a);
	return a;
}
function removeAnimal(a) {
	G.scene.remove(a.obj);
	animals.splice(animals.indexOf(a), 1);
}
function populateAnimals() {
	const rnd = (r) => {
		for (;;) {
			const x = (R$2() * 2 - 1) * r, z = (R$2() * 2 - 1) * r;
			if (Math.hypot(x, z) < r && Math.hypot(x - POI.start.x, z - POI.start.z) > 40) return {
				x,
				z
			};
		}
	};
	for (let i = 0; i < Math.round(16 * Math.min(MAPK, 2)); i++) {
		const p = rnd(215 * MAPK);
		spawnAnimal("rabbit", p.x, p.z);
	}
	for (let i = 0; i < Math.round(11 * Math.min(MAPK, 2)); i++) {
		const p = rnd(215 * MAPK);
		spawnAnimal("deer", p.x, p.z);
	}
	for (let i = 0; i < Math.round(6 * Math.min(MAPK, 2)); i++) {
		const p = rnd(215 * MAPK);
		spawnAnimal("boar", p.x, p.z);
	}
	const den = spots.find((s) => s.kind === "bearden");
	if (den) spawnAnimal("bear", den.x, den.z).state = "den";
	spawnAnimal("bear", 150 * MAPK, -160 * MAPK);
}
function fireNear(x, z, r) {
	for (const f of fires) if (f.fuel > 0 && Math.hypot(f.pos.x - x, f.pos.z - z) < r) return true;
	return false;
}
function damageAnimal(a, dmg, from, zone) {
	if (a.dead) return;
	a.hp -= dmg;
	if (zone === "body") a.bleed = (a.bleed ?? 0) + ACFG[a.type].hp * .03;
	else if (zone === "limb") a.bleed = (a.bleed ?? 0) + ACFG[a.type].hp * .012;
	if (zone) for (let k = 0; k < 3; k++) bloodDrop(a.pos.x + (Math.random() - .5), a.pos.z + (Math.random() - .5), .06 + Math.random() * .08);
	a.hitFlash = .2;
	bloodPuff(a.pos.x, a.pos.y + .5 * ACFG[a.type].scale * .5, a.pos.z);
	if (a.hp <= 0) {
		a.dead = true;
		a.state = "dead";
		a.timer = 0;
		if (zoneOrBleed(a)) bloodPool(a.pos.x, a.pos.z, .4 + ACFG[a.type].scale * .25);
		if (a.anim) a.anim.mixer.timeScale = 0;
		G.killed++;
		notify(`${ACFG[a.type].name} abbattuto. [E] per scuoiarlo`, "good");
		return;
	}
	if (a.type === "rabbit" || a.type === "deer") {
		a.state = "flee";
		a.timer = 6;
	} else if (a.type === "wolf") {
		a.state = "flee";
		a.timer = 2.5 + R$2() * 2;
		a.scared = 3;
	} else {
		a.state = "chase";
		a.timer = 10;
	}
	if (a.type === "bear") sfx.growl();
	else if (a.type === "wolf" || a.type === "boar") sfx.snarl();
}
var zoneOrBleed = (a) => (a.bleed ?? 0) > 0 || a.type !== "rabbit";
function bloodPuff(x, y, z) {
	for (let i = 0; i < Math.round(16 * Math.min(MAPK, 2)); i++) G.smoke.emit({
		x,
		y,
		z,
		vx: (Math.random() - .5) * 3,
		vy: Math.random() * 2,
		vz: (Math.random() - .5) * 3,
		grav: 6,
		max: .6,
		s0: .12,
		s1: .05,
		r: .5,
		g: .03,
		b: .03,
		a: .9,
		drag: 1
	});
}
var packId = 1;
function spawnWolfPack(px, pz) {
	const a = R$2() * Math.PI * 2;
	const cx = px + Math.cos(a) * 42, cz = pz + Math.sin(a) * 42;
	if (Math.hypot(cx, cz) > PLAY) return;
	const id = packId++;
	for (let i = 0; i < 3; i++) {
		const w = spawnAnimal("wolf", cx + (R$2() - .5) * 6, cz + (R$2() - .5) * 6);
		w.pack = id;
		w.state = "stalk";
		w.orbit = a + Math.PI + (i - 1) * .6;
	}
	sfx.howl(1.5);
	notify("Ululati vicini... un branco di lupi ti ha fiutato.", "bad");
}
/** shared AI for animals; player is passed as target */
function updateAnimals(dt, player) {
	for (let i = animals.length - 1; i >= 0; i--) {
		const a = animals[i];
		const c = ACFG[a.type];
		const dx = player.pos.x - a.pos.x, dz = player.pos.z - a.pos.z;
		const dist = Math.hypot(dx, dz);
		if (a.anim) a.anim.update(dt * (a.dead ? 0 : 1));
		if (a.dead) {
			a.timer += dt;
			a.obj.rotation.z = Math.min(Math.PI / 2, a.timer * 4) * 1;
			a.obj.position.y = heightAt(a.pos.x, a.pos.z) + Math.min(1, a.timer * 4) * .12 * c.scale;
			if (a.harvested || a.timer > 400 && dist > 60) removeAnimal(a);
			continue;
		}
		if (dist > 140 && a.type === "wolf" && !a.tag) {
			removeAnimal(a);
			continue;
		}
		if (dist > 170) continue;
		if (a.bleed && a.bleed > 0) {
			a.hp -= a.bleed * dt;
			a.dripT = (a.dripT ?? 0) - dt;
			if (a.dripT <= 0) {
				a.dripT = .4 + Math.random() * .4;
				bloodDrop(a.pos.x, a.pos.z, .05 + Math.random() * .05);
			}
			if (a.hp <= 0) {
				damageAnimal(a, 1, a.pos);
				continue;
			}
		}
		a.cool -= dt;
		a.timer -= dt;
		a.scared -= dt;
		a.hitFlash -= dt;
		const fireRepel = player.torch || fireNear(player.pos.x, player.pos.z, 7);
		let want = 0;
		let tx = a.tx, tz = a.tz;
		const sees = dist < (player.noise > .5 ? 1.6 : 1) * (c.flee || c.aggro);
		switch (a.type) {
			case "rabbit":
			case "deer":
				if (a.state !== "flee" && sees && !player.inCar) {
					a.state = "flee";
					a.timer = 5 + R$2() * 3;
				}
				if (a.state !== "flee" && player.inCar && dist < 14) {
					a.state = "flee";
					a.timer = 4;
				}
				if (a.state === "flee") {
					tx = a.pos.x - dx * 3 + Math.sin(G.t * 3 + i) * (a.type === "rabbit" ? 6 : 1);
					tz = a.pos.z - dz * 3;
					want = c.run;
					if (a.timer <= 0) a.state = "idle";
				} else wander(a, dt);
				want = a.state === "flee" ? c.run : a.state === "walk" ? c.walk : 0;
				break;
			case "boar":
				if (a.state === "charge") {
					want = c.run;
					tx = a.tx;
					tz = a.tz;
					if (dist < 1.3 && a.cool <= 0) {
						player.hurt(c.dmg, "Incornato da un cinghiale");
						a.cool = 1.5;
						sfx.snarl();
						a.state = "retreat";
						a.timer = 2;
					}
					if (a.timer <= 0 || Math.hypot(a.tx - a.pos.x, a.tz - a.pos.z) < 1) {
						a.state = "retreat";
						a.timer = 2.5;
					}
				} else if (a.state === "retreat") {
					want = c.walk * 2;
					tx = a.pos.x - dx;
					tz = a.pos.z - dz;
					if (a.timer <= 0) a.state = dist < 9 ? "warn" : "idle";
				} else if (a.state === "warn" || a.state === "chase") {
					want = 0;
					a.heading += angleDiff(a.heading, Math.atan2(dx, dz)) * Math.min(1, dt * 4);
					if (a.state === "chase" || a.timer <= 0) {
						a.state = "charge";
						a.tx = player.pos.x + dx * .4;
						a.tz = player.pos.z + dz * .4;
						a.timer = 3;
						sfx.snarl();
					}
					if (dist > 14) a.state = "idle";
				} else {
					wander(a, dt);
					want = a.state === "walk" ? c.walk : 0;
					if (dist < c.aggro && !player.inCar) {
						a.state = "warn";
						a.timer = 1.2;
						sfx.snarl();
					}
				}
				break;
			case "bear":
				if (a.state === "den") {
					want = 0;
					if (dist < 12 && !player.inCar) {
						a.state = "chase";
						sfx.growl();
						notify("Un orso! Scappa o combatti...", "bad");
					}
					break;
				}
				if (a.state === "chase") {
					tx = player.pos.x;
					tz = player.pos.z;
					want = c.run;
					if (player.inCar) {
						want = c.walk;
						if (dist < 6) a.state = "idle";
					}
					if (fireRepel && dist < 5 && R$2() < dt) {
						a.state = "retreatB";
						a.timer = 3;
					}
					if (dist < 2) {
						want = 0;
						if (a.cool <= 0) {
							player.hurt(c.dmg, "Sbranato da un orso");
							a.cool = 1.8;
							sfx.growl();
						}
					}
					if (dist > 40) a.state = "idle";
				} else if (a.state === "retreatB") {
					tx = a.pos.x - dx;
					tz = a.pos.z - dz;
					want = c.walk * 2;
					if (a.timer <= 0) a.state = "chase";
				} else {
					wander(a, dt);
					want = a.state === "walk" ? c.walk : 0;
					if (dist < c.aggro && !player.inCar) {
						a.state = "chase";
						sfx.growl();
					}
				}
				break;
			case "wolf":
				if (a.state === "flee") {
					tx = a.pos.x - dx * 2;
					tz = a.pos.z - dz * 2;
					want = c.run;
					if (a.timer <= 0) a.state = "stalk";
				} else if (player.inCar) {
					a.state = "stalk";
					want = c.walk * 2;
					tx = a.pos.x - dx;
					tz = a.pos.z - dz;
				} else {
					const keep = fireRepel ? 10 : 7 + Math.sin(G.t * .3 + i) * 1.5;
					a.orbit += dt * .35 * (i % 2 ? 1 : -1);
					if (a.state === "lunge") {
						tx = player.pos.x;
						tz = player.pos.z;
						want = c.run * 1.15;
						if (fireRepel && dist > 3) a.state = "stalk";
						if (dist < 1.3) {
							if (a.cool <= 0) {
								player.hurt(c.dmg, "Sbranato dai lupi");
								a.cool = 1;
								sfx.snarl();
							}
							a.state = "back";
							a.timer = 1.4;
						}
						if (a.timer <= 0) a.state = "back";
					} else if (a.state === "back") {
						tx = a.pos.x - dx;
						tz = a.pos.z - dz;
						want = c.run * .8;
						if (a.timer <= 0) a.state = "stalk";
					} else {
						tx = player.pos.x + Math.cos(a.orbit) * keep;
						tz = player.pos.z + Math.sin(a.orbit) * keep;
						want = Math.hypot(tx - a.pos.x, tz - a.pos.z) > 3 ? dist > 20 ? c.run * .75 : c.walk * 2.2 : c.walk * .8;
						if (dist < 12 && a.timer <= 0 && !fireRepel && R$2() < dt * .35) {
							a.state = "lunge";
							a.timer = 2.5;
							sfx.snarl();
						}
						if (a.timer <= 0) a.timer = 1 + R$2() * 2;
					}
				}
				if (R$2() < dt * .01) sfx.howl(Math.max(1, dist / 15));
		}
		if (player.inCar && player.carSpeed > 6 && Math.hypot(player.carPos.x - a.pos.x, player.carPos.z - a.pos.z) < 2) damageAnimal(a, player.carSpeed * 8, player.carPos);
		const ddx = tx - a.pos.x, ddz = tz - a.pos.z;
		if (want > 0 && Math.hypot(ddx, ddz) > .3) a.heading += angleDiff(a.heading, Math.atan2(ddx, ddz)) * Math.min(1, dt * (a.type === "rabbit" ? 8 : 4));
		a.speed += (want - a.speed) * Math.min(1, dt * 3);
		const px = a.pos.x, pz = a.pos.z;
		a.pos.x += Math.sin(a.heading) * a.speed * dt;
		a.pos.z += Math.cos(a.heading) * a.speed * dt;
		const p = {
			x: a.pos.x,
			z: a.pos.z
		};
		if (resolve(p, .3 * c.scale)) a.heading += .6 * dt * 10 * (i % 2 ? 1 : -1);
		const rr = Math.hypot(p.x, p.z);
		if (rr > PLAY) {
			p.x *= PLAY / rr;
			p.z *= PLAY / rr;
			a.heading += Math.PI * dt;
		}
		a.pos.x = p.x;
		a.pos.z = p.z;
		const hop = a.type === "rabbit" && a.speed > .5 ? Math.abs(Math.sin(G.t * 12 + i)) * .25 : 0;
		a.pos.y = heightAt(a.pos.x, a.pos.z) + hop;
		a.obj.rotation.y = a.heading;
		const n = normalAt(a.pos.x, a.pos.z);
		a.obj.rotation.x = clamp(-(n.z * Math.cos(a.heading) + n.x * Math.sin(a.heading)) * .8, -.4, .4) * 0 + (a.type === "rabbit" && a.speed > .5 ? -Math.sin(G.t * 12 + i) * .2 : 0);
		if (a.anim) {
			if (a.speed > .15) a.anim.play("Walk", .25, Math.max(.6, a.speed / c.base));
			else a.anim.play("Idle", .3, 1);
		}
		a.stepD += Math.hypot(a.pos.x - px, a.pos.z - pz);
		if (a.stepD > .7 * c.scale && dist < 50) {
			a.stepD = 0;
			stamp(a.pos.x, a.pos.z, .12 * c.scale + .05, .85);
			if (dist < 30 && G.quality > 0) for (let i = 0; i < 2; i++) G.smoke.emit({
				x: a.pos.x,
				y: a.pos.y + .08,
				z: a.pos.z,
				vx: (Math.random() - .5) * .8,
				vy: .4 + Math.random() * .5,
				vz: (Math.random() - .5) * .8,
				grav: 3,
				max: .5,
				s0: .04,
				s1: .16 * c.scale + .08,
				r: .95,
				g: .97,
				b: 1,
				a: .35,
				drag: 1.4
			});
			G.tracks.add(a.pos.x, a.pos.z, a.heading, 1, .22 * c.scale, .22 * c.scale, .6);
		}
		if (dist < 30 && R$2() < dt * .5) breath(a.pos.x + Math.sin(a.heading) * .5 * c.scale, a.pos.y + .55 * c.scale * (a.type === "deer" ? 1.6 : 1), a.pos.z + Math.cos(a.heading) * .5 * c.scale, a.heading);
	}
}
function wander(a, dt) {
	if (a.timer <= 0) {
		if (a.state === "walk") {
			a.state = "idle";
			a.timer = 2 + R$2() * 4;
		} else {
			a.state = "walk";
			a.timer = 3 + R$2() * 5;
			const ang = R$2() * 6.28;
			a.tx = a.home.x + Math.cos(ang) * 25 * R$2();
			a.tz = a.home.z + Math.sin(ang) * 25 * R$2();
		}
	}
}
function breath(x, y, z, heading) {
	for (let k = 0; k < 3; k++) G.smoke.emit({
		x,
		y,
		z,
		vx: Math.sin(heading) * (.5 + k * .2),
		vy: .15,
		vz: Math.cos(heading) * (.5 + k * .2),
		max: 1.4,
		s0: .08,
		s1: .5,
		r: .9,
		g: .93,
		b: .97,
		a: .32,
		drag: 1.2
	});
}
var raiders = [];
var heroBits = null;
/** the rifle stance and shot, taken from the hero's moves (same skeleton), without the hips drifting */
function borrowed() {
	if (heroBits) return heroBits;
	heroBits = {};
	for (const n of ["Aim", "Shoot"]) {
		const c = clips.hero?.[n];
		if (!c) continue;
		const k = new AnimationClip("r" + n, c.duration, c.tracks.filter((t) => !t.name.endsWith(".position")));
		heroBits[n] = k;
	}
	return heroBits;
}
var wood = new MeshStandardMaterial({
	color: 4864554,
	roughness: .9
});
var steel = new MeshStandardMaterial({
	color: 5593696,
	metalness: .85,
	roughness: .38
});
function weaponMesh(w) {
	const g = new Group();
	if (w === "rifle") {
		const stock = new Mesh(new BoxGeometry(.06, .12, .55), wood);
		stock.position.set(0, -.02, -.12);
		const barrel = new Mesh(new CylinderGeometry(.018, .018, .75, 6), steel);
		barrel.rotation.x = Math.PI / 2;
		barrel.position.set(0, .03, .48);
		g.add(stock, barrel);
		g.rotation.set(0, 0, Math.PI / 2);
	} else if (w === "axe") {
		const h = new Mesh(new CylinderGeometry(.025, .03, .75, 6), wood);
		h.position.y = .3;
		const head = new Mesh(new BoxGeometry(.03, .14, .2), steel);
		head.position.set(0, .6, .08);
		g.add(h, head);
	} else if (w === "club") {
		const club = new Mesh(new CylinderGeometry(.03, .05, .8, 6), wood);
		club.position.set(0, .35, .02);
		const spike = new Mesh(new BoxGeometry(.12, .12, .12), steel);
		spike.position.y = .38;
		club.add(spike);
		g.add(club);
	}
	return g;
}
function spawnRaider(x, z, o = {}) {
	const obj = spawnChar("raider");
	G.scene.add(obj);
	const weapon = o.weapon ?? "club";
	const set = { ...clips.raider ?? {} };
	if (weapon === "rifle") Object.assign(set, borrowed());
	const anim = new Anim(obj, set);
	anim.play("Idle");
	anim.mixer.setTime(R$2() * 2);
	const hand = findBone(obj, "RightHand");
	if (hand && weapon !== "none") {
		const m = weaponMesh(weapon);
		m.scale.setScalar(1 / (hand.getWorldScale(new Vector3()).x || 1));
		hand.add(m);
	}
	obj.position.set(x, heightAt(x, z), z);
	const hp = o.hp ?? 90;
	const r = {
		obj,
		anim,
		pos: obj.position,
		heading: R$2() * 6.28,
		hp,
		maxHp: hp,
		state: "idle",
		timer: R$2() * 3,
		home: new Vector3(x, 0, z),
		cool: 0,
		dead: false,
		looted: false,
		stepD: 0,
		speed: 0,
		weapon,
		ammo: weapon === "rifle" ? Math.max(0, Math.round(o.ammo ?? 6)) : 0,
		hostile: o.hostile ?? true,
		roam: o.roam ?? 4,
		loot: o.loot ?? true,
		bleed: 0,
		dripT: 0,
		aim: 0,
		deadT: 0
	};
	raiders.push(r);
	return r;
}
function removeRaider(r) {
	r.obj.removeFromParent();
	const i = raiders.indexOf(r);
	if (i >= 0) raiders.splice(i, 1);
}
/** the game's own raiders, used when the map has none of its own yet */
function defaultRaiderSpots() {
	const c = POI.camp, m = POI.mine;
	return [
		[c.x + 2, c.z + 1.5],
		[c.x - 2, c.z - 1.5],
		[c.x + 1, c.z - 3],
		[m.x - 1, m.z - 2],
		[m.x + 2, m.z - 10],
		[m.x + 5, m.z + 12]
	];
}
function rollZone(precision) {
	const r = Math.random();
	if (r < .04 + precision * .16) return "head";
	if (r < .35 + precision * .45) return "body";
	return "limb";
}
function damageRaider(r, dmg, zone) {
	if (r.dead) return;
	r.hostile = true;
	if (zone === "head") dmg = Math.max(dmg, r.maxHp * 2);
	else if (zone === "body") {
		dmg = Math.max(dmg * .6, r.maxHp * .55);
		r.bleed += 3.5;
	} else if (zone === "limb") {
		dmg *= .25;
		r.bleed += 1.2;
	}
	r.hp -= dmg;
	bloodPuff(r.pos.x, r.pos.y + 1.2, r.pos.z);
	if (zone) for (let k = 0; k < 4; k++) bloodDrop(r.pos.x + (Math.random() - .5) * 1.2, r.pos.z + (Math.random() - .5) * 1.2, .08 + Math.random() * .1);
	if (r.hp <= 0) {
		killRaider(r);
		return;
	}
	r.anim.oneShot("Hit", .08, 1.3);
	r.state = "chase";
	r.timer = 15;
	sfx.shout();
}
function killRaider(r) {
	r.dead = true;
	r.state = "dead";
	r.deadT = 0;
	r.anim.oneShot("Death", .1, 1, true);
	G.killed++;
	bloodPool(r.pos.x, r.pos.z, .6 + Math.min(.6, r.bleed * .1));
	notify("Predone a terra. [E] per frugare", "good");
}
function alertRaiders(x, z, rad) {
	for (const rd of raiders) if (!rd.dead && Math.hypot(rd.pos.x - x, rd.pos.z - z) < rad) {
		rd.hostile = true;
		rd.state = "chase";
		rd.timer = 20;
	}
}
/** nothing solid (a wall, a tree trunk, a rock) between the two points */
var _cols$2 = [];
function lineClear(ax, az, bx, bz) {
	if (blocked(ax, az, bx, bz)) return false;
	const L = Math.hypot(bx - ax, bz - az), steps = Math.ceil(L / 1.2);
	for (let s = 1; s < steps; s++) {
		const x = ax + (bx - ax) * s / steps, z = az + (bz - az) * s / steps;
		query(x, z, .1, _cols$2);
		for (const c of _cols$2) if (c.kind === "c" && Math.hypot(x - c.x, z - c.z) < c.r * .6) return false;
	}
	return true;
}
function fireAt(r, player, dist) {
	r.ammo--;
	const fx = Math.sin(r.heading), fz = Math.cos(r.heading);
	const mx = r.pos.x + fx * .9, mz = r.pos.z + fz * .9, my = r.pos.y + 1.4;
	sfx.shot();
	if (dist < 25) G.shake = Math.max(G.shake, .25);
	r.anim.oneShot("Shoot", .05, 1.2);
	for (let i = 0; i < 8; i++) G.add.emit({
		x: mx,
		y: my,
		z: mz,
		vx: fx * 8 + (Math.random() - .5) * 2,
		vy: (Math.random() - .5) * 2,
		vz: fz * 8 + (Math.random() - .5) * 2,
		max: .12,
		s0: .5,
		s1: .1,
		r: 1,
		g: .8,
		b: .4,
		a: 1,
		drag: 4
	});
	for (let i = 0; i < 5; i++) G.smoke.emit({
		x: mx,
		y: my,
		z: mz,
		vx: fx * 2,
		vy: .4,
		vz: fz * 2,
		max: 1.5,
		s0: .2,
		s1: 1.2,
		r: .7,
		g: .7,
		b: .7,
		a: .35,
		drag: 2
	});
	const night = G.hour > 20 || G.hour < 6;
	const moving = Math.min(1, (player.speed ?? 0) / 5);
	const p = MathUtils.clamp(.92 - dist * .013 - moving * .3 - (night ? .18 : 0) - G.weather.fog * .15, .12, .92);
	alertRaiders(r.pos.x, r.pos.z, 40);
	if (player.inCar) return;
	if (Math.random() > p) {
		const a = (Math.random() - .5) * 2.5;
		const sx = player.pos.x + Math.cos(a) * 1.2, sz = player.pos.z + Math.sin(a) * 1.2;
		for (let i = 0; i < 6; i++) G.smoke.emit({
			x: sx,
			y: player.pos.y + .1,
			z: sz,
			vx: (Math.random() - .5) * 1.5,
			vy: 1 + Math.random() * 2,
			vz: (Math.random() - .5) * 1.5,
			grav: 6,
			max: .7,
			s0: .1,
			s1: .4,
			r: .95,
			g: .97,
			b: 1,
			a: .7,
			drag: 1
		});
		return;
	}
	const zone = rollZone(Math.max(0, p - .3));
	if (player.wound) player.wound(zone === "head" ? 95 : zone === "body" ? 42 : 16, zone === "head" ? 3 : zone === "body" ? 1.1 : .35, "Colpito da un fucile", zone);
	else player.hurt(zone === "head" ? 95 : 40, "Colpito da un fucile");
}
function updateRaiders(dt, player) {
	for (const r of raiders) {
		const dx = player.pos.x - r.pos.x, dz = player.pos.z - r.pos.z, dist = Math.hypot(dx, dz);
		if (dist > 150 && !r.bleed) continue;
		r.anim.update(dt);
		if (r.dead) {
			r.deadT += dt;
			continue;
		}
		r.cool -= dt;
		r.timer -= dt;
		if (r.bleed > 0) {
			r.hp -= r.bleed * dt;
			r.dripT -= dt * (.6 + r.bleed * .8);
			if (r.dripT <= 0) {
				r.dripT = .35 + Math.random() * .4;
				bloodDrop(r.pos.x + (Math.random() - .5) * .3, r.pos.z + (Math.random() - .5) * .3, .05 + Math.min(.12, r.bleed * .02));
			}
			if (r.hp <= 0) {
				killRaider(r);
				continue;
			}
		}
		const gun = r.weapon === "rifle" && r.ammo > 0;
		const sight = gun ? 38 : 15;
		const sees = r.hostile && dist < sight && (dist < 6 || lineClear(r.pos.x, r.pos.z, player.pos.x, player.pos.z));
		let want = 0, tx = r.home.x, tz = r.home.z;
		if (r.state === "idle") {
			if (sees && !(player.inCar && !gun)) {
				r.state = "chase";
				r.timer = 15;
				r.aim = -1;
				sfx.shout();
				notify(gun ? "Un predone col fucile ti ha visto!" : "Predoni! Ti hanno visto.", "bad");
			}
			if (r.timer <= 0) {
				r.state = "patrol";
				r.timer = 4 + R$2() * 4;
			}
		} else if (r.state === "patrol") {
			const a = (G.t * .15 + r.home.x) % 6.28;
			tx = r.home.x + Math.cos(a) * r.roam;
			tz = r.home.z + Math.sin(a) * r.roam;
			want = 1.3;
			if (r.timer <= 0) {
				r.state = "idle";
				r.timer = 3 + R$2() * 3;
			}
			if (sees && !(player.inCar && !gun)) {
				r.state = "chase";
				r.timer = 15;
				r.aim = -1;
				sfx.shout();
			}
		} else if (r.state === "chase") {
			tx = player.pos.x;
			tz = player.pos.z;
			if (gun) {
				const clear = dist < 6 || lineClear(r.pos.x, r.pos.z, player.pos.x, player.pos.z);
				if (dist > 30 || !clear) {
					want = 4;
					r.aim = 0;
				} else if (dist < 7) {
					want = 2.2;
					tx = r.pos.x - dx;
					tz = r.pos.z - dz;
					r.aim = Math.max(0, r.aim - dt);
				} else {
					want = 0;
					r.aim += dt;
					r.heading += angleDiff(r.heading, Math.atan2(dx, dz)) * Math.min(1, dt * 7);
					if (r.aim > 1.1 + R$2() * .8 && !r.anim.busy()) {
						fireAt(r, player, dist);
						r.aim = -1.6;
					}
				}
				if (clear) r.timer = 15;
			} else {
				want = dist > 2 ? r.weapon === "axe" ? 4.6 : 4.3 : 0;
				if (dist < 1.9 && r.cool <= 0 && !player.inCar) {
					const w = r.weapon;
					r.cool = w === "axe" ? 1.6 : w === "none" ? 1.1 : 1.5;
					r.anim.oneShot("Attack", .1, w === "none" ? 1.5 : 1.2);
					setTimeout(() => {
						if (r.dead || Math.hypot(player.pos.x - r.pos.x, player.pos.z - r.pos.z) > 2.3) return;
						if (w === "axe") {
							if (player.wound) player.wound(24, Math.random() < .6 ? .45 : 0, "Ucciso da un predone con l'ascia");
							else player.hurt(24, "Ucciso dai predoni");
						} else player.hurt(w === "none" ? 7 : 12, "Ucciso dai predoni");
					}, 420);
				}
			}
			if (dist > 45 || player.inCar && dist > 10 && !gun || r.timer <= -30) {
				r.state = "idle";
				r.aim = 0;
			}
		}
		if (r.anim.busy()) want = 0;
		const ddx = tx - r.pos.x, ddz = tz - r.pos.z;
		if (Math.hypot(ddx, ddz) > .4 && want > 0) r.heading += angleDiff(r.heading, Math.atan2(ddx, ddz)) * Math.min(1, dt * 6);
		else if (Math.hypot(ddx, ddz) <= .4) want = 0;
		if (r.state === "chase" && dist < 2.2) r.heading += angleDiff(r.heading, Math.atan2(dx, dz)) * Math.min(1, dt * 8);
		if (r.hp < r.maxHp * .35) want *= .6;
		r.speed += (want - r.speed) * Math.min(1, dt * 5);
		const px = r.pos.x, pz = r.pos.z;
		r.pos.x += Math.sin(r.heading) * r.speed * dt;
		r.pos.z += Math.cos(r.heading) * r.speed * dt;
		const p = {
			x: r.pos.x,
			z: r.pos.z
		};
		resolve(p, .35);
		r.pos.x = p.x;
		r.pos.z = p.z;
		r.pos.y = Math.max(heightAt(p.x, p.z), floorAt(p.x, p.z));
		r.obj.rotation.y = r.heading;
		const aiming = gun && r.state === "chase" && r.speed < .3 && r.aim > -1.2;
		r.anim.play(aiming && r.anim.acts.Aim ? "Aim" : r.speed > 2.5 ? "Jog" : r.speed > .3 ? "Walk" : "Idle", .2, r.speed > 2.5 ? r.speed / 3.6 : r.speed > .3 ? Math.max(.7, r.speed / 1.4) : 1);
		r.stepD += Math.hypot(r.pos.x - px, r.pos.z - pz);
		if (r.stepD > .75) {
			r.stepD = 0;
			stamp(r.pos.x, r.pos.z, .3, .9);
			G.tracks.add(r.pos.x, r.pos.z, r.heading, 0, .3, .42, .5);
		}
		if (R$2() < dt * .3) breath(r.pos.x + Math.sin(r.heading) * .25, r.pos.y + 1.65, r.pos.z + Math.cos(r.heading) * .25, r.heading);
	}
}
var car = {
	obj: new Group(),
	body: null,
	pos: new Vector3(),
	heading: -.6,
	speed: 0,
	steer: 0,
	hp: 55,
	fuel: 0,
	running: false,
	logs: [],
	trunk: new Grid(6, 4, "Bagagliaio"),
	lights: [],
	cones: [],
	tail: null,
	trackD: 0,
	pitch: 0,
	roll: 0,
	chains: false
};
var CAR_SCALE = 1.45;
function makeCar() {
	const g = car.obj;
	const x = POI.vehicle.x, z = POI.vehicle.z;
	car.pos.set(x, heightAt(x, z), z);
	G.scene.add(g);
	const src = gltfs.offroad;
	if (src) {
		const b = src.scene.clone(true);
		b.scale.setScalar(CAR_SCALE);
		b.traverse((o) => {
			const m = o;
			if (m.isMesh) {
				m.castShadow = true;
				m.receiveShadow = true;
				const mt = m.material;
				mt.metalness = Math.min(mt.metalness, .55);
				mt.roughness = Math.max(mt.roughness, .55);
			}
		});
		frost(b, .7);
		g.add(b);
		car.body = b;
	} else {
		const b = new Mesh(new BoxGeometry(2, 1.8, 4.2), new MeshStandardMaterial({ color: 3817528 }));
		b.position.y = 1.1;
		g.add(b);
		car.body = b;
	}
	const coneG = new ConeGeometry(2.6, 14, 20, 1, true);
	coneG.translate(0, -7, 0);
	coneG.rotateX(-Math.PI / 2);
	const coneM = new ShaderMaterial({
		uniforms: { uI: { value: 0 } },
		vertexShader: `varying float vZ; varying vec3 vN; varying vec3 vV; void main(){ vZ = position.z / 14.0; vec4 mv = modelViewMatrix * vec4(position,1.0); vN = normalize(normalMatrix * normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }`,
		fragmentShader: `uniform float uI; varying float vZ; varying vec3 vN; varying vec3 vV; void main(){ float e = pow(abs(dot(vN, vV)), 1.5); float a = (1.0 - vZ) * (1.0 - vZ) * e * uI; gl_FragColor = vec4(vec3(1.0, 0.95, 0.82) * a, 1.0); }`,
		transparent: true,
		depthWrite: false,
		blending: 2,
		side: 2
	});
	for (const sx of [-.62, .62]) {
		const l = new SpotLight(16773328, 0, 45, .42, .5, 1.4);
		l.position.set(sx, 1, 2.05);
		l.target.position.set(sx * 1.5, 0, 14);
		g.add(l);
		g.add(l.target);
		car.lights.push(l);
		const c = new Mesh(coneG, coneM);
		c.position.set(sx, 1, 2.1);
		c.rotation.x = .07;
		c.renderOrder = 8;
		g.add(c);
		car.cones.push(c);
		const lens = new Mesh(new CircleGeometry(.11, 12), new MeshBasicMaterial({ color: 2236962 }));
		lens.position.set(sx, 1, 2.13);
		lens.name = "lens";
		g.add(lens);
	}
	const tail = new Mesh(new BoxGeometry(1.7, .12, .05), new MeshBasicMaterial({ color: 3342336 }));
	tail.position.set(0, 1.05, -2.1);
	g.add(tail);
	car.tail = tail;
	car.trunk.add("kit", 1);
	car.trunk.add("scrap", 1);
	placeCar();
}
new Vector3();
function placeCar() {
	const h = car.heading, fx = Math.sin(h), fz = Math.cos(h), rx = Math.cos(h), rz = -Math.sin(h);
	const L = 1.5, W = .9;
	const hf = heightAt(car.pos.x + fx * L, car.pos.z + fz * L), hb = heightAt(car.pos.x - fx * L, car.pos.z - fz * L);
	const hr = heightAt(car.pos.x + rx * W, car.pos.z + rz * W), hl = heightAt(car.pos.x - rx * W, car.pos.z - rz * W);
	car.pitch += (Math.atan2(hb - hf, 2 * L) - car.pitch) * .3;
	car.roll += (Math.atan2(hr - hl, 2 * W) - car.roll) * .3;
	car.pos.y = (hf + hb + hr + hl) / 4;
	car.obj.position.copy(car.pos);
	car.obj.rotation.set(0, 0, 0);
	car.obj.rotateY(h);
	car.obj.rotateX(car.pitch);
	car.obj.rotateZ(car.roll);
}
function setLights(on, night, fog) {
	for (const l of car.lights) l.intensity = on ? 120 : 0;
	for (const c of car.cones) {
		c.material.uniforms.uI.value = on ? .05 + night * .25 + fog * .12 : 0;
		c.visible = on;
	}
	car.obj.traverse((o) => {
		if (o.name === "lens") o.material.color.set(on ? 16774877 : 2236962);
	});
	if (car.tail) car.tail.material.color.set(on ? 16719888 : 3342336);
}
function carReady() {
	return G.car.battery && G.car.parts >= 2 && G.car.fuelIn;
}
/** returns damage dealt to the car this frame */
function driveCar(dt, throttle, steerIn) {
	const deep = onRiver(car.pos.x, car.pos.z) ? 0 : 1;
	const maxV = (car.chains ? 16 : 13) * (car.fuel > 0 ? 1 : 0) * (car.hp > 0 ? 1 : 0);
	if (car.fuel <= 0 && Math.abs(throttle) > .1 && Math.random() < dt) notify("Il fuoristrada è senza benzina.", "bad");
	const acc = throttle > 0 ? 6.5 : throttle < 0 ? car.speed > .5 ? 12 : 4 : 0;
	car.speed += throttle * acc * dt;
	car.speed -= car.speed * dt * (throttle === 0 ? .9 : .15) * (.6 + deep * .4);
	car.speed = clamp(car.speed, -5, maxV);
	car.steer += (steerIn - car.steer) * Math.min(1, dt * 5);
	const slip = onRiver(car.pos.x, car.pos.z) ? .6 : 1;
	car.heading -= car.steer * clamp(car.speed / 6, -1, 1) * dt * 1.6 * slip;
	car.pos.x += Math.sin(car.heading) * car.speed * dt;
	car.pos.z += Math.cos(car.heading) * car.speed * dt;
	car.fuel = Math.max(0, car.fuel - Math.abs(throttle) * dt * .14);
	let dmg = 0;
	const fx = Math.sin(car.heading), fz = Math.cos(car.heading);
	for (const o of [1.2, -1.2]) {
		const p = {
			x: car.pos.x + fx * o,
			z: car.pos.z + fz * o
		};
		if (resolve(p, 1.05)) {
			car.pos.x = p.x - fx * o;
			car.pos.z = p.z - fz * o;
			if (Math.abs(car.speed) > 3.5) {
				dmg = (Math.abs(car.speed) - 3.5) * 3;
				sfx.thump();
				G.shake = .4;
			}
			car.speed *= -.25;
		}
	}
	const rr = Math.hypot(car.pos.x, car.pos.z);
	if (rr > PLAY) {
		car.pos.x *= PLAY / rr;
		car.pos.z *= PLAY / rr;
		car.speed *= .5;
	}
	car.hp = Math.max(0, car.hp - dmg);
	placeCar();
	car.trackD += Math.abs(car.speed) * dt;
	if (car.trackD > .55) {
		car.trackD = 0;
		for (const sx of [-.8, .8]) {
			const wx = car.pos.x + Math.cos(car.heading) * sx - fx * 1.25, wz = car.pos.z - Math.sin(car.heading) * sx - fz * 1.25;
			stamp(wx, wz, .34, 1);
			stamp(wx + fx * 2.5, wz + fz * 2.5, .34, 1);
			G.tracks.add(wx, wz, car.heading, 2, .42, .75, 1);
		}
	}
	if (Math.abs(car.speed) > 2) for (const sx of [-.8, .8]) {
		const wx = car.pos.x + Math.cos(car.heading) * sx - fx * 1.4, wz = car.pos.z - Math.sin(car.heading) * sx - fz * 1.4;
		if (Math.random() < dt * Math.abs(car.speed) * 2) G.smoke.emit({
			x: wx,
			y: car.pos.y + .2,
			z: wz,
			vx: -fx * 2 + (Math.random() - .5),
			vy: 1 + Math.random(),
			vz: -fz * 2 + (Math.random() - .5),
			max: 1.2,
			s0: .3,
			s1: 1.4,
			r: .92,
			g: .95,
			b: 1,
			a: .5,
			drag: 1.5,
			grav: 1
		});
	}
	if (car.running && Math.random() < dt * 6) G.smoke.emit({
		x: car.pos.x - fx * 2.2 + Math.cos(car.heading) * .6,
		y: car.pos.y + .4,
		z: car.pos.z - fz * 2.2 - Math.sin(car.heading) * .6,
		vx: -fx * .5,
		vy: .4,
		vz: -fz * .5,
		max: 2,
		s0: .15,
		s1: .9,
		r: .6,
		g: .6,
		b: .62,
		a: .3,
		drag: .8
	});
	layoutLogs();
	return dmg;
}
function layoutLogs() {
	car.logs.forEach((l, i) => {
		const off = new Vector3((i % 3 - 1) * .42, 2.48 + Math.floor(i / 3) * .4, -.2);
		off.applyEuler(car.obj.rotation).add(car.pos);
		l.obj.position.copy(off);
		l.obj.rotation.copy(car.obj.rotation);
		l.obj.rotateY(Math.PI / 2);
	});
}
function carIdle() {
	placeCar();
	layoutLogs();
}
var inp = {
	keys: /* @__PURE__ */ new Set(),
	joy: {
		x: 0,
		y: 0,
		active: false
	},
	mouse: {
		x: 0,
		y: 0,
		has: false
	},
	sprintToggle: false,
	edges: /* @__PURE__ */ new Set()
};
/** set by the game: true while Esc belongs to something else (the editor, the big map) */
var escOwner = { busy: () => false };
function press(a) {
	inp.edges.add(a);
}
function take(a) {
	const h = inp.edges.has(a);
	inp.edges.delete(a);
	return h;
}
var MAP = {
	KeyE: "interact",
	KeyF: "interact",
	Space: "attack",
	KeyT: "torch",
	Digit1: "axe",
	Digit2: "rifle",
	KeyI: "inv",
	Tab: "inv",
	KeyC: "craft",
	Escape: "close",
	KeyR: "rotate",
	KeyQ: "drop",
	KeyB: "build"
};
function initInput(canvas) {
	window.addEventListener("keydown", (e) => {
		if (e.repeat) {
			if (e.code !== "Space") return;
		}
		inp.keys.add(e.code);
		const a = MAP[e.code];
		if (a === "close" && escOwner.busy()) return;
		if (a && !e.repeat) {
			press(a);
			if (e.code === "Tab" || e.code === "Space") e.preventDefault();
		}
	});
	window.addEventListener("keyup", (e) => inp.keys.delete(e.code));
	window.addEventListener("blur", () => inp.keys.clear());
	canvas.addEventListener("pointermove", (e) => {
		if (e.pointerType === "mouse") {
			inp.mouse.x = e.clientX;
			inp.mouse.y = e.clientY;
			inp.mouse.has = true;
		}
	});
	canvas.addEventListener("pointerdown", (e) => {
		if (e.pointerType === "mouse" && e.button === 0) {
			inp.mouse.x = e.clientX;
			inp.mouse.y = e.clientY;
			press("attack");
		}
	});
	canvas.addEventListener("contextmenu", (e) => e.preventDefault());
}
function moveAxes() {
	let x = 0, y = 0;
	const k = inp.keys;
	if (k.has("KeyW") || k.has("ArrowUp")) y += 1;
	if (k.has("KeyS") || k.has("ArrowDown")) y -= 1;
	if (k.has("KeyA") || k.has("ArrowLeft")) x -= 1;
	if (k.has("KeyD") || k.has("ArrowRight")) x += 1;
	if (inp.joy.active) {
		x = inp.joy.x;
		y = inp.joy.y;
	}
	const l = Math.hypot(x, y);
	if (l > 1) {
		x /= l;
		y /= l;
	}
	return {
		x,
		y,
		sprint: k.has("ShiftLeft") || k.has("ShiftRight") || inp.sprintToggle
	};
}
var R$1 = .21;
var HL = 1.2;
var bodies = /* @__PURE__ */ new WeakMap();
function body(l) {
	let b = bodies.get(l);
	if (!b) {
		b = {
			vel: new Vector3(),
			yaw: l.obj.rotation.y,
			roll: l.obj.rotation.x,
			pitch: 0,
			awake: true,
			still: 0,
			lastStamp: new Vector3(1e9, 0, 0),
			restT: Math.random(),
			onLog: false
		};
		bodies.set(l, b);
	}
	return b;
}
/** set a log loose: it falls from where it is with this push */
function launchLog(l, vx = 0, vy = 0, vz = 0) {
	const b = body(l);
	b.yaw = l.obj.rotation.y;
	b.vel.set(vx, vy, vz);
	b.awake = true;
	b.still = 0;
}
function wakeLog(l) {
	const b = body(l);
	b.awake = true;
	b.still = 0;
}
var _d = new Vector3();
new Vector3();
/** height a point of a log's underside rests on: the snow there, or another log below it */
function bedAt(self, x, z, y) {
	let bed = surfaceY(x, z), onLog = false;
	for (const o of logs) {
		if (o === self || o.state !== "ground") continue;
		const p = o.obj.position;
		if (Math.abs(p.x - x) > 1.7999999999999998 || Math.abs(p.z - z) > 1.7999999999999998) continue;
		const ob = bodies.get(o);
		const yaw = ob ? ob.yaw : o.obj.rotation.y;
		const dx = Math.cos(yaw), dz = -Math.sin(yaw);
		const u = Math.max(-1.2, Math.min(HL, (x - p.x) * dx + (z - p.z) * dz));
		const ex = x - (p.x + dx * u), ez = z - (p.z + dz * u);
		const dist = Math.hypot(ex, ez);
		if (dist > R$1 * 1.9) continue;
		const top = p.y + Math.sqrt(Math.max(0, (R$1 * 2) ** 2 - dist * dist)) - R$1;
		if (top > bed && p.y < y + .05) {
			bed = top;
			onLog = true;
		}
	}
	return {
		bed,
		onLog
	};
}
function stampBed(l, b, amount) {
	const p = l.obj.position;
	const h = Math.atan2(Math.cos(b.yaw), -Math.sin(b.yaw));
	stampOval(p.x, p.z, h, .26, 1.65, amount, true);
	b.lastStamp.copy(p);
}
var restAcc = 0;
function updateLogs(dt, px, pz, pvx, pvz) {
	if (dt <= 0) return;
	dt = Math.min(dt, 1 / 30);
	restAcc += dt;
	for (const l of logs) {
		if (l.state !== "ground") continue;
		const p = l.obj.position;
		if (Math.abs(p.x - px) > 45 || Math.abs(p.z - pz) > 45) continue;
		const b = body(l);
		{
			const dx = Math.cos(b.yaw), dz = -Math.sin(b.yaw);
			const u = Math.max(-1.2, Math.min(HL, (px - p.x) * dx + (pz - p.z) * dz));
			const ex = px - (p.x + dx * u), ez = pz - (p.z + dz * u), dist = Math.hypot(ex, ez);
			if (dist < .55 && Math.hypot(pvx, pvz) > .3 && pvx * -ex + pvz * -ez > 0) {
				b.awake = true;
				b.still = 0;
				const k = Math.min(1, (.55 - dist) * 4) * dt * 7;
				b.vel.x += (pvx * .6 - ex / (dist || 1) * .6) * k;
				b.vel.z += (pvz * .6 - ez / (dist || 1) * .6) * k;
			}
		}
		if (!b.awake) {
			b.restT += dt;
			if (b.restT > 1.2) {
				b.restT = 0;
				if (!b.onLog) stampBed(l, b, .5);
			}
			continue;
		}
		const dx = Math.cos(b.yaw), dz = -Math.sin(b.yaw);
		const E = HL * .75;
		const ax = p.x - dx * E, az = p.z - dz * E, bx = p.x + dx * E, bz = p.z + dz * E;
		const A = bedAt(l, ax, az, p.y), B = bedAt(l, bx, bz, p.y), C = bedAt(l, p.x, p.z, p.y);
		const rest = Math.max((A.bed + B.bed) / 2, C.bed) + R$1;
		b.onLog = A.onLog || B.onLog || C.onLog;
		b.vel.y -= 9.8 * dt;
		p.y += b.vel.y * dt;
		let grounded = false;
		if (p.y <= rest) {
			if (b.vel.y < -2.2) {
				sfx.thump();
				const th = snowThick(p.x, p.z);
				for (let i = 0; i < 10; i++) G.smoke.emit({
					x: p.x + dx * (Math.random() - .5) * 2.4,
					y: rest - .1,
					z: p.z + dz * (Math.random() - .5) * 2.4,
					vx: (Math.random() - .5) * 2,
					vy: .6 + Math.random() * 1.4,
					vz: (Math.random() - .5) * 2,
					max: 1.2,
					s0: .25,
					s1: .9 + th,
					r: .95,
					g: .97,
					b: 1,
					a: .45,
					drag: 1.4
				});
			}
			p.y = rest;
			b.vel.y = b.vel.y < -1.5 ? -b.vel.y * .18 : 0;
			grounded = true;
		}
		if (grounded) {
			const e = .6;
			const gx = (heightAt(p.x + e, p.z) - heightAt(p.x - e, p.z)) / (2 * e), gz = (heightAt(p.x, p.z + e) - heightAt(p.x, p.z - e)) / (2 * e);
			const nx = Math.sin(b.yaw), nz = Math.cos(b.yaw);
			const gAcross = gx * nx + gz * nz, gAlong = gx * dx + gz * dz;
			const vAcross = b.vel.x * nx + b.vel.z * nz, vAlong = b.vel.x * dx + b.vel.z * dz;
			let na = vAcross, nl = vAlong;
			if (Math.abs(gAcross) > .12 || Math.abs(vAcross) > .05) na -= gAcross * 9.8 * .55 * dt;
			if (Math.abs(gAlong) > .35) nl -= gAlong * 9.8 * .12 * dt;
			const drag = .9 + (b.onLog ? .05 : snowThick(p.x, p.z)) * 9 + (waterDepth(p.x, p.z) > .1 ? 2.5 : 0);
			na *= Math.exp(-drag * dt);
			nl *= Math.exp(-(drag + 2.5) * dt);
			b.vel.x = nx * na + dx * nl;
			b.vel.z = nz * na + dz * nl;
			b.roll -= na / R$1 * dt;
		} else b.vel.multiplyScalar(Math.exp(-.2 * dt));
		const ox = p.x, oz = p.z;
		p.x += b.vel.x * dt;
		p.z += b.vel.z * dt;
		let cx = 0, cz = 0, hits = 0;
		for (const t of [
			-1.02,
			0,
			HL * .85
		]) {
			const q = {
				x: p.x + dx * t,
				z: p.z + dz * t
			};
			if (resolve(q, .25)) {
				cx += q.x - (p.x + dx * t);
				cz += q.z - (p.z + dz * t);
				hits++;
			}
		}
		if (hits) {
			p.x += cx / hits;
			p.z += cz / hits;
			const L = Math.hypot(cx, cz) || 1, vn = (b.vel.x * cx + b.vel.z * cz) / L;
			if (vn < 0) {
				b.vel.x -= cx / L * vn * 1.25;
				b.vel.z -= cz / L * vn * 1.25;
			}
			b.yaw += (b.vel.x * dz - b.vel.z * dx) * dt * .4;
		}
		for (const o of logs) {
			if (o === l || o.state !== "ground") continue;
			const q = o.obj.position;
			if (Math.abs(q.x - p.x) > 2.9 || Math.abs(q.z - p.z) > 2.9 || Math.abs(q.y - p.y) > R$1 * 1.2) continue;
			const ob = body(o);
			const odx = Math.cos(ob.yaw), odz = -Math.sin(ob.yaw);
			let best = 1e9, sx = 0, sz = 0;
			for (let s = -1; s <= 1; s += .5) {
				const xx = p.x + dx * HL * s, zz = p.z + dz * HL * s;
				const u = Math.max(-1.2, Math.min(HL, (xx - q.x) * odx + (zz - q.z) * odz));
				const ex = xx - (q.x + odx * u), ez = zz - (q.z + odz * u), dd = Math.hypot(ex, ez);
				if (dd < best) {
					best = dd;
					sx = ex;
					sz = ez;
				}
			}
			if (best < R$1 * 2) {
				const push = (R$1 * 2 - best) * .5, L = best || 1;
				p.x += sx / L * push;
				p.z += sz / L * push;
				q.x -= sx / L * push;
				q.z -= sz / L * push;
				const rel = ((b.vel.x - ob.vel.x) * sx + (b.vel.z - ob.vel.z) * sz) / L;
				if (rel < 0) {
					b.vel.x -= sx / L * rel * .6;
					b.vel.z -= sz / L * rel * .6;
					ob.vel.x += sx / L * rel * .6;
					ob.vel.z += sz / L * rel * .6;
					ob.awake = true;
					ob.still = 0;
				}
			}
		}
		_d.set(bx - ax, B.bed - A.bed, bz - az);
		const pitchT = Math.atan2(B.bed - A.bed, E * 2);
		b.pitch += (pitchT - b.pitch) * Math.min(1, dt * 10);
		l.obj.rotation.set(b.roll, b.yaw, b.pitch, "YZX");
		if (grounded && !b.onLog && p.distanceTo(b.lastStamp) > .22) stampBed(l, b, .5);
		const sp = Math.hypot(b.vel.x, b.vel.z) + Math.abs(b.vel.y) * .5 + Math.hypot(p.x - ox, p.z - oz) * 0;
		b.still = grounded && sp < .06 ? b.still + dt : 0;
		if (b.still > .5) {
			b.awake = false;
			b.vel.set(0, 0, 0);
			b.restT = 0;
		}
	}
}
var PRESET_KEYS = [
	"mattina",
	"pomeriggio",
	"sera",
	"notte"
];
var defaultOpts = () => ({
	height: 0,
	solid: true,
	pickable: false,
	container: false,
	loot: "mix",
	physics: false,
	house: false,
	cut: 2.4,
	tree: false
});
var ENT_KINDS = [
	"enemy",
	"ezone",
	"azone",
	"trigger",
	"house",
	"object"
];
var ENT_DEFAULTS = {
	enemy: {
		hostile: true,
		weapon: "rifle",
		ammo: 6,
		hp: 90,
		roam: 4,
		loot: true,
		wait: false
	},
	ezone: {
		on: true,
		count: 3,
		days: 2,
		hFrom: 0,
		hTo: 24,
		weapon: "mix",
		ammo: 5,
		hostile: true,
		respawn: 0
	},
	azone: {
		on: true,
		count: 4,
		rabbit: true,
		deer: true,
		boar: false,
		wolf: false,
		bear: false,
		hFrom: 0,
		hTo: 24,
		respawn: 6
	},
	trigger: {
		on: true,
		once: true,
		delay: 0,
		when: "sempre",
		who: "piedi",
		sound: "",
		msg: "",
		spawn: "",
		spawnN: 1,
		alert: false,
		toggle: "",
		toggleMode: "on",
		hour: -1,
		weather: ""
	},
	house: {
		kind: 1,
		seed: 1,
		crates: true,
		loot: "mix"
	},
	object: {
		item: "crate",
		n: 1,
		loot: "mix",
		wait: false
	}
};
function defaultLight() {
	return {
		mattina: {
			h: 8,
			sunAz: 73,
			sunEl: 14,
			sunI: 2.5,
			sunCol: "#f4e2cc",
			moonAz: 220,
			moonEl: 30,
			moonI: 0,
			moonCol: "#8aa6d8",
			sky: "#b4c8e4",
			ground: "#8e9aae",
			ambI: .62,
			envI: .5,
			fogCol: "#b6c3d3",
			fogDen: .0045,
			exposure: .86,
			contrast: 1.08,
			sat: .86,
			cold: .6,
			shafts: .9
		},
		pomeriggio: {
			h: 15,
			sunAz: 313,
			sunEl: 24,
			sunI: 2.8,
			sunCol: "#ffd6a0",
			moonAz: 220,
			moonEl: 30,
			moonI: 0,
			moonCol: "#8aa6d8",
			sky: "#cbcdd6",
			ground: "#a09a98",
			ambI: .6,
			envI: .5,
			fogCol: "#c9c2bc",
			fogDen: .004,
			exposure: .8,
			contrast: 1.1,
			sat: .95,
			cold: .32,
			shafts: 1.2
		},
		sera: {
			h: 18,
			sunAz: 272,
			sunEl: 3,
			sunI: 1.1,
			sunCol: "#ff9654",
			moonAz: 140,
			moonEl: 8,
			moonI: .05,
			moonCol: "#8aa6d8",
			sky: "#6c7092",
			ground: "#3a4050",
			ambI: .34,
			envI: .28,
			fogCol: "#8c8090",
			fogDen: .0065,
			exposure: 1,
			contrast: 1.08,
			sat: .9,
			cold: .45,
			shafts: 1.4
		},
		notte: {
			h: 22,
			sunAz: 270,
			sunEl: -20,
			sunI: 0,
			sunCol: "#ff9654",
			moonAz: 219,
			moonEl: 49,
			moonI: .2,
			moonCol: "#8aa6d8",
			sky: "#24365a",
			ground: "#1a2230",
			ambI: .08,
			envI: .1,
			fogCol: "#0d1626",
			fogDen: .008,
			exposure: 1.15,
			contrast: 1.08,
			sat: .84,
			cold: .6,
			shafts: 0
		}
	};
}
function emptyLevel() {
	return {
		v: 1,
		light: defaultLight(),
		trees: {
			edits: [],
			added: []
		},
		clear: {
			trees: false,
			rocks: false,
			plants: false
		},
		mapScale: 1,
		props: { edits: [] },
		models: {
			defs: [],
			placed: []
		},
		roads: [],
		sculpt: [],
		ents: [],
		entsInit: false
	};
}
/** the level in use; the editor changes it in place */
var level = emptyLevel();
var LS$1 = "valanga_editor";
function readStore() {
	try {
		const raw = localStorage.getItem(LS$1);
		if (!raw) return {
			active: null,
			versions: []
		};
		const j = JSON.parse(raw);
		return {
			active: j && typeof j.active === "object" ? j.active : null,
			versions: Array.isArray(j?.versions) ? j.versions : []
		};
	} catch {
		return {
			active: null,
			versions: []
		};
	}
}
function writeStore(s) {
	try {
		localStorage.setItem(LS$1, JSON.stringify(s));
		return true;
	} catch {
		return false;
	}
}
/** copy a loaded level into `level`, keeping defaults for anything missing or of the wrong type */
function adopt(src) {
	const d = emptyLevel();
	const j = src ?? {};
	if (j.light && typeof j.light === "object") for (const k of PRESET_KEYS) {
		const p = j.light[k];
		if (!p) continue;
		const dp = d.light[k];
		for (const f in dp) if (typeof p[f] === typeof dp[f]) dp[f] = p[f];
	}
	if (j.trees && typeof j.trees === "object") {
		if (Array.isArray(j.trees.edits)) d.trees.edits = j.trees.edits.filter((e) => e && typeof e.i === "number");
		if (Array.isArray(j.trees.added)) d.trees.added = j.trees.added.filter((a) => a && Array.isArray(a.p) && Array.isArray(a.q) && Array.isArray(a.s));
	}
	if (j.props && Array.isArray(j.props.edits)) d.props.edits = j.props.edits.filter((e) => e && typeof e.l === "number" && typeof e.i === "number" && typeof e.k === "string");
	if (j.models && typeof j.models === "object") {
		const D = defaultOpts();
		if (Array.isArray(j.models.defs)) for (const m of j.models.defs) {
			if (!m || typeof m.id !== "string" || typeof m.file !== "string") continue;
			const o = defaultOpts();
			const src = m.opts ?? {};
			for (const f in D) if (typeof src[f] === typeof D[f]) o[f] = src[f];
			d.models.defs.push({
				id: m.id,
				name: typeof m.name === "string" ? m.name : m.id,
				file: m.file,
				opts: o
			});
		}
		if (Array.isArray(j.models.placed)) d.models.placed = j.models.placed.filter((a) => a && typeof a.id === "string" && Array.isArray(a.p) && Array.isArray(a.q) && Array.isArray(a.s));
	}
	if (Array.isArray(j.roads)) d.roads = j.roads.filter((r) => r && typeof r.t === "number" && typeof r.w === "number" && Array.isArray(r.p) && r.p.length >= 2 && r.p.every((n) => typeof n === "number" && isFinite(n))).map((r) => ({
		t: Math.max(0, Math.min(2, Math.round(r.t))),
		w: Math.max(1, Math.min(30, r.w)),
		g: r.g !== false,
		p: r.p.slice(0, r.p.length & -2)
	}));
	if (Array.isArray(j.sculpt)) d.sculpt = j.sculpt.filter((r) => r && typeof r.h === "number" && typeof r.r === "number" && Array.isArray(r.p) && r.p.length >= 2 && r.p.every((n) => typeof n === "number" && isFinite(n))).map((r) => ({
		s: Math.max(0, Math.min(2, Math.round(r.s || 0))),
		r: Math.max(.5, Math.min(80, r.r)),
		h: Math.max(-30, Math.min(60, r.h)),
		a: typeof r.a === "number" ? r.a : 0,
		p: r.p.slice(0, r.p.length & -2)
	}));
	if (Array.isArray(j.ents)) for (const e of j.ents) {
		if (!e || typeof e.id !== "string" || !ENT_KINDS.includes(e.k) || !Array.isArray(e.p) || e.p.length < 3 || !e.p.every((n) => typeof n === "number" && isFinite(n))) continue;
		const D = ENT_DEFAULTS[e.k], o = { ...D };
		const src = e.o ?? {};
		for (const f in D) if (typeof src[f] === typeof D[f]) o[f] = src[f];
		const sz = Array.isArray(e.s) && e.s.length === 3 && e.s.every((n) => typeof n === "number" && isFinite(n) && n > 0) ? e.s.slice() : [
			1,
			1,
			1
		];
		d.ents.push({
			id: e.id,
			k: e.k,
			name: typeof e.name === "string" ? e.name : e.id,
			p: e.p.slice(0, 3),
			r: typeof e.r === "number" && isFinite(e.r) ? e.r : 0,
			s: sz,
			o
		});
	}
	if (typeof j.entsInit === "boolean") d.entsInit = j.entsInit;
	if (j.clear && typeof j.clear === "object") {
		for (const k of [
			"trees",
			"rocks",
			"plants"
		]) if (typeof j.clear[k] === "boolean") d.clear[k] = j.clear[k];
	}
	if (typeof j.mapScale === "number" && isFinite(j.mapScale)) d.mapScale = Math.min(4, Math.max(1, j.mapScale));
	level.v = 1;
	level.light = d.light;
	level.trees = d.trees;
	level.clear = d.clear;
	level.mapScale = d.mapScale;
	level.props = d.props;
	level.models = d.models;
	level.roads = d.roads;
	level.sculpt = d.sculpt;
	level.ents = d.ents;
	level.entsInit = d.entsInit;
}
function snapshot() {
	return JSON.parse(JSON.stringify(level));
}
/** at boot: the build's baked edits, replaced by the creator's working copy when there is one */
async function loadLevel() {
	let baked = null;
	try {
		const r = await fetch("assets/level/edits.json", { cache: "no-cache" });
		if (r.ok) baked = await r.json();
	} catch {}
	const st = readStore();
	adopt(st.active ?? baked);
	return {
		baked,
		local: !!st.active
	};
}
var bakedLevel = null;
function setBaked(b) {
	bakedLevel = b;
}
var props = [];
/** placed models the player has picked up (kept in the saved game) */
var takenPlaces = /* @__PURE__ */ new Set();
var sceneRef$1;
var gl = new GLTFLoader();
gl.setDRACOLoader(new DRACOLoader().setDecoderPath("decoders/draco/"));
var templates = /* @__PURE__ */ new Map();
var tplKey = (d) => d.id + "|" + d.opts.height;
function idb() {
	return new Promise((res, rej) => {
		const r = indexedDB.open("valanga_models", 1);
		r.onupgradeneeded = () => r.result.createObjectStore("f");
		r.onsuccess = () => res(r.result);
		r.onerror = () => rej(r.error);
	});
}
async function saveLocal(id, buf) {
	const db = await idb();
	await new Promise((res, rej) => {
		const t = db.transaction("f", "readwrite");
		t.objectStore("f").put(buf, id);
		t.oncomplete = () => res();
		t.onerror = () => rej(t.error);
	});
}
async function readLocal(id) {
	try {
		const db = await idb();
		return await new Promise((res) => {
			const q = db.transaction("f").objectStore("f").get(id);
			q.onsuccess = () => res(q.result ?? null);
			q.onerror = () => res(null);
		});
	} catch {
		return null;
	}
}
async function dropLocal(id) {
	try {
		(await idb()).transaction("f", "readwrite").objectStore("f").delete(id);
	} catch {}
}
async function loadGltf(d) {
	if (d.file.startsWith("local:")) {
		const buf = await readLocal(d.file.slice(6));
		if (!buf) return null;
		return await gl.parseAsync(buf, "");
	}
	return await gl.loadAsync(d.file);
}
function hull2(pts) {
	const P = [];
	for (let i = 0; i < pts.length; i += 2) P.push([pts[i], pts[i + 1]]);
	P.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
	const cr = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
	const lo = [], up = [];
	for (const p of P) {
		while (lo.length >= 2 && cr(lo[lo.length - 2], lo[lo.length - 1], p) <= 0) lo.pop();
		lo.push(p);
	}
	for (let i = P.length - 1; i >= 0; i--) {
		const p = P[i];
		while (up.length >= 2 && cr(up[up.length - 2], up[up.length - 1], p) <= 0) up.pop();
		up.push(p);
	}
	lo.pop();
	up.pop();
	return lo.concat(up);
}
function footShape(root) {
	root.updateMatrixWorld(true);
	const pts = [], v = new Vector3();
	root.traverse((o) => {
		const m = o;
		if (!m.isMesh || !m.geometry.attributes.position) return;
		const a = m.geometry.attributes.position, step = Math.max(1, Math.floor(a.count / 6e3));
		for (let i = 0; i < a.count; i += step) {
			v.fromBufferAttribute(a, i).applyMatrix4(m.matrixWorld);
			if (v.y > .1) pts.push(v.x, v.z);
		}
	});
	if (pts.length < 12) return null;
	const h = hull2(pts);
	if (h.length < 3) return null;
	let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9;
	for (const p of h) {
		x0 = Math.min(x0, p[0]);
		x1 = Math.max(x1, p[0]);
		z0 = Math.min(z0, p[1]);
		z1 = Math.max(z1, p[1]);
	}
	if (x1 - x0 > 9 || z1 - z0 > 9) return null;
	const dist = (x, z) => {
		let d = 1e9;
		for (let i = 0; i < h.length; i++) {
			const a = h[i], b = h[(i + 1) % h.length], ex = b[0] - a[0], ez = b[1] - a[1], L2 = ex * ex + ez * ez || 1e-9;
			const t = Math.max(0, Math.min(1, ((x - a[0]) * ex + (z - a[1]) * ez) / L2));
			const side = ex * (z - a[1]) - ez * (x - a[0]);
			const dd = Math.hypot(x - (a[0] + ex * t), z - (a[1] + ez * t));
			if (side < 0) return -dd;
			d = Math.min(d, dd);
		}
		return d;
	};
	const step = Math.max(.05, Math.min(x1 - x0, z1 - z0) / 18);
	const cand = [];
	for (let x = x0; x <= x1; x += step) for (let z = z0; z <= z1; z += step) {
		const d = dist(x, z);
		if (d > .02) cand.push({
			x,
			z,
			d
		});
	}
	const out = [];
	const minR = Math.max(.07, Math.min(x1 - x0, z1 - z0) * .035);
	for (let n = 0; n < 40; n++) {
		let best = null, bs = 0;
		for (const c of cand) {
			let free = c.d, covered = false;
			for (const o of out) if (Math.hypot(c.x - o.x, c.z - o.z) < o.r * .45) {
				covered = true;
				break;
			}
			if (covered) continue;
			if (free > bs) {
				bs = free;
				best = c;
			}
		}
		if (!best || bs < minR) break;
		out.push({
			x: best.x,
			z: best.z,
			r: bs + .04
		});
	}
	return out.length ? out : null;
}
/** the model with its base on y = 0, centred, and resized to the wanted height */
function template(d) {
	const k = tplKey(d);
	let p = templates.get(k);
	if (!p) {
		p = loadGltf(d).then((g) => {
			if (!g) return null;
			const inner = g.scene;
			let b = new Box3().setFromObject(inner);
			const sz = b.getSize(new Vector3());
			let f = 1;
			if (d.opts.height > 0 && sz.y > 1e-4) f = d.opts.height / sz.y;
			else if (sz.y > 60 || sz.y < .05) f = 1 / Math.max(1e-4, sz.y);
			inner.scale.multiplyScalar(f);
			inner.updateMatrixWorld(true);
			b = new Box3().setFromObject(inner);
			const c = b.getCenter(new Vector3());
			inner.position.set(inner.position.x - c.x, inner.position.y - b.min.y, inner.position.z - c.z);
			const root = new Group();
			root.add(inner);
			root.traverse((o) => {
				const m = o;
				if (m.isMesh) {
					m.castShadow = true;
					m.receiveShadow = true;
				}
			});
			return {
				root,
				size: b.getSize(new Vector3()),
				shape: footShape(root)
			};
		}).catch(() => null);
		templates.set(k, p);
	}
	return p;
}
var defOf = (id) => level.models.defs.find((x) => x.id === id);
function forgetTemplates(id) {
	for (const k of [...templates.keys()]) if (k.startsWith(id + "|")) templates.delete(k);
}
var LOOTS = {
	mix: [
		"can",
		"bandage",
		"cloth",
		"wire",
		"scrap",
		"stick",
		"water",
		"herb",
		"rope"
	],
	cibo: [
		"can",
		"can",
		"water",
		"tea",
		"herb"
	],
	medicine: [
		"bandage",
		"bandage",
		"herb",
		"cloth",
		"tea"
	],
	attrezzi: [
		"wire",
		"scrap",
		"parts",
		"kit",
		"ammo",
		"battery"
	],
	materiali: [
		"cloth",
		"stick",
		"scrap",
		"wire",
		"stone",
		"rope"
	]
};
var LOOT_NAMES = {
	mix: "Misto",
	cibo: "Cibo e acqua",
	medicine: "Medicine",
	attrezzi: "Attrezzi e ricambi",
	materiali: "Materiali"
};
function itemIdOf(d) {
	return "m_" + d.id;
}
function registerItem(d) {
	if (!d.opts.pickable) return;
	ITEMS[itemIdOf(d)] = {
		id: itemIdOf(d),
		name: d.name,
		w: 2,
		h: 2,
		stack: 1,
		color: "#8a7a60",
		icon: "📦",
		desc: "Un oggetto che hai trovato."
	};
}
var ROOF = /roof|tetto|soffitt|ceiling|copertura/i;
var WALL = /wall|parete|muro|muri/i;
function footprint(pr) {
	const e = new Euler().setFromQuaternion(pr.obj.quaternion, "YXZ");
	const sx = pr.size.x * pr.obj.scale.x, sz = pr.size.z * pr.obj.scale.z;
	const c = Math.abs(Math.cos(e.y)), s = Math.abs(Math.sin(e.y));
	return {
		hx: (c * sx + s * sz) / 2,
		hz: (s * sx + c * sz) / 2,
		top: pr.size.y * pr.obj.scale.y
	};
}
/** (re)make the collider of a solid model after it is placed or moved */
function refreshCol(pr) {
	dropCols(pr);
	const o = pr.def.opts;
	if (o.tree && !pr.taken && pr.obj.parent) {
		const top = pr.size.y * pr.obj.scale.y, s = Math.max(.4, Math.min(2.5, top / 9));
		const p = pr.obj.position;
		const t = pr.treeRef ?? {
			hp: Math.round(3 + s * 3),
			alive: true,
			dead: false,
			refs: [],
			prop: pr
		};
		t.x = p.x;
		t.z = p.z;
		t.h = p.y + .1;
		t.s = s;
		t.col = addCircle(p.x, p.z, .3 * s + .15, "tree", t);
		pr.treeRef = t;
		pr.col = t.col;
		return;
	}
	if (!o.solid || o.physics || o.pickable || pr.taken || !pr.obj.parent) return;
	if (pr.shape && !o.house) {
		const e = new Euler().setFromQuaternion(pr.obj.quaternion, "YXZ"), c = Math.cos(e.y), sn = Math.sin(e.y), sx = pr.obj.scale.x, sz = pr.obj.scale.z, k = Math.sqrt(sx * sz);
		pr.obj.position.y + pr.size.y * pr.obj.scale.y;
		for (const q of pr.shape) {
			const lx = q.x * sx, lz = q.z * sz;
			pr.extra.push(addCircle(pr.obj.position.x + lx * c + lz * sn, pr.obj.position.z - lx * sn + lz * c, q.r * k, "prop"));
		}
		pr.col = pr.extra[0] ?? null;
		return;
	}
	const f = footprint(pr);
	pr.col = addBox(pr.obj.position.x, pr.obj.position.z, f.hx * 2, f.hz * 2, pr.obj.position.y + f.top, "prop");
}
async function spawnProp(place) {
	const def = defOf(place.id);
	if (!def) return null;
	const t = await template(def);
	if (!t) return null;
	registerItem(def);
	const obj = clone(t.root);
	obj.position.set(place.p[0] ?? 0, place.p[1] ?? heightAt(place.p[0] ?? 0, place.p[2] ?? 0), place.p[2] ?? 0);
	obj.quaternion.fromArray(place.q);
	obj.scale.fromArray(place.s);
	const pr = {
		place,
		def,
		obj,
		size: t.size.clone(),
		col: null,
		extra: [],
		shape: t.shape,
		vel: new Vector3(),
		roofs: [],
		walls: [],
		mats: [],
		ghost: 0,
		taken: false,
		plane: new Plane(new Vector3(0, -1, 0), 0),
		vy: 0,
		awake: true,
		still: 0,
		lastStamp: new Vector3(1e9, 0, 0)
	};
	if (def.opts.house) {
		obj.traverse((o) => {
			const m = o;
			if (!m.isMesh) return;
			m.material = Array.isArray(m.material) ? m.material.map((x) => x.clone()) : m.material.clone();
			for (const x of Array.isArray(m.material) ? m.material : [m.material]) {
				pr.mats.push(x);
				x.clipShadows = true;
			}
			if (ROOF.test(o.name) || ROOF.test(o.parent?.name ?? "")) pr.roofs.push(o);
			else if (WALL.test(o.name) || WALL.test(o.parent?.name ?? "")) pr.walls.push(m);
		});
		G.renderer.localClippingEnabled = true;
	}
	sceneRef$1.add(obj);
	props.push(pr);
	if (def.opts.container) {
		const rnd = mulberry32(Math.floor(Math.abs((place.p[0] ?? 0) * 31 + (place.p[2] ?? 0) * 17)) + 7);
		const grid = new Grid(5, 4, def.name);
		const pool = LOOTS[def.opts.loot] ?? LOOTS.mix;
		const n = 2 + Math.floor(rnd() * 3);
		for (let i = 0; i < n; i++) {
			const id = pool[Math.floor(rnd() * pool.length)];
			grid.add(id, 1 + Math.floor(rnd() * 2));
		}
		pr.cont = {
			name: "model",
			grid,
			obj,
			pos: obj.position,
			looted: false
		};
		containers.push(pr.cont);
	}
	refreshCol(pr);
	return pr;
}
function dropCols(pr) {
	if (pr.col) pr.col.active = false;
	for (const c of pr.extra) c.active = false;
	pr.extra = [];
	pr.col = null;
}
function removeProp(pr) {
	pr.obj.removeFromParent();
	dropCols(pr);
	if (pr.cont) {
		const i = containers.indexOf(pr.cont);
		if (i >= 0) containers.splice(i, 1);
	}
	const i = props.indexOf(pr);
	if (i >= 0) props.splice(i, 1);
}
/** the player takes a pickable model: it leaves the map and goes into the backpack */
function takeProp(pr) {
	if (G.inv.add(itemIdOf(pr.def), 1) === 1) return 0;
	pr.taken = true;
	takenPlaces.add(pr.place.id);
	removeProp(pr);
	return 1;
}
async function initProps(scene) {
	sceneRef$1 = scene;
	for (const d of level.models.defs) registerItem(d);
	await Promise.all(level.models.placed.map((p) => spawnProp(p)));
}
/** per frame: pushable things give way, houses open their roof when the player is inside */
function updateProps(dt, px, pz, py) {
	if (dt <= 0) return;
	for (const pr of props) {
		const o = pr.def.opts;
		if (o.physics && !pr.taken && !o.tree) {
			const p = pr.obj.position;
			if (Math.abs(p.x - px) > 45 || Math.abs(p.z - pz) > 45) continue;
			const f = footprint(pr);
			const rad = Math.max(.25, Math.max(f.hx, f.hz) * .85);
			const dx = p.x - px, dz = p.z - pz, d = Math.hypot(dx, dz);
			if (d < rad + .4 && d > .001) {
				const k = (rad + .4 - d) * 7;
				pr.vel.x += dx / d * k * dt * 6;
				pr.vel.z += dz / d * k * dt * 6;
				pr.awake = true;
				pr.still = 0;
			}
			if (!pr.awake) continue;
			const th = snowThick(p.x, p.z);
			const rest = surfaceY(p.x, p.z) - Math.min(.12, th * .3);
			pr.vy -= 9.8 * dt;
			p.y += pr.vy * dt;
			let grounded = false;
			if (p.y <= rest) {
				p.y = rest;
				pr.vy = pr.vy < -2 ? -pr.vy * .15 : 0;
				grounded = true;
			}
			if (grounded) {
				const e = .6;
				const gx = (heightAt(p.x + e, p.z) - heightAt(p.x - e, p.z)) / (2 * e), gz = (heightAt(p.x, p.z + e) - heightAt(p.x, p.z - e)) / (2 * e);
				if (Math.hypot(gx, gz) > .2) {
					pr.vel.x -= gx * 9.8 * .45 * dt;
					pr.vel.z -= gz * 9.8 * .45 * dt;
				}
				const drag = 1.6 + th * 8 + (waterDepth(p.x, p.z) > .1 ? 2.5 : 0);
				pr.vel.x *= Math.exp(-drag * dt);
				pr.vel.z *= Math.exp(-drag * dt);
			}
			const sp = Math.hypot(pr.vel.x, pr.vel.z);
			if (sp > 5) {
				pr.vel.x *= 5 / sp;
				pr.vel.z *= 5 / sp;
			}
			p.x += pr.vel.x * dt;
			p.z += pr.vel.z * dt;
			const q = {
				x: p.x,
				z: p.z
			};
			if (resolve(q, rad)) {
				const cx = q.x - p.x, cz = q.z - p.z, L = Math.hypot(cx, cz) || 1, vn = (pr.vel.x * cx + pr.vel.z * cz) / L;
				if (vn < 0) {
					pr.vel.x -= cx / L * vn * 1.3;
					pr.vel.z -= cz / L * vn * 1.3;
				}
				p.x = q.x;
				p.z = q.z;
			}
			if (sp > .05) pr.obj.rotation.y += (pr.vel.x * .4 - pr.vel.z * .2) * dt * .3;
			if (grounded && Math.hypot(p.x - pr.lastStamp.x, p.z - pr.lastStamp.z) > .2) {
				stampOval(p.x, p.z, sp > .05 ? Math.atan2(pr.vel.x, pr.vel.z) : 0, Math.max(f.hx, f.hz) * .8, Math.max(f.hx, f.hz) * .9, .55);
				pr.lastStamp.copy(p);
			}
			pr.still = grounded && sp < .05 ? pr.still + dt : 0;
			if (pr.still > .6) {
				pr.awake = false;
				pr.vel.set(0, 0, 0);
			}
		}
		if (o.house) {
			const f = footprint(pr);
			const p = pr.obj.position;
			const inside = Math.abs(px - p.x) < f.hx - .25 && Math.abs(pz - p.z) < f.hz - .25 && py < p.y + f.top + .5 && py > p.y - 1;
			const was = pr.ghost;
			pr.ghost += ((inside ? 1 : 0) - pr.ghost) * Math.min(1, dt * 6);
			if (Math.abs(pr.ghost - (inside ? 1 : 0)) < .01) pr.ghost = inside ? 1 : 0;
			if (pr.ghost === was) continue;
			const named = pr.roofs.length > 0 || pr.walls.length > 0;
			for (const r of pr.roofs) r.visible = pr.ghost < .5;
			for (const w of pr.walls) for (const m of Array.isArray(w.material) ? w.material : [w.material]) {
				m.transparent = pr.ghost > 0;
				m.opacity = 1 - .85 * pr.ghost;
				m.depthWrite = pr.ghost < .5;
				m.needsUpdate = true;
			}
			if (!named) {
				pr.plane.constant = p.y + o.cut;
				const on = pr.ghost > .02;
				for (const m of pr.mats) {
					const had = !!m.clippingPlanes;
					m.clippingPlanes = on ? [pr.plane] : null;
					if (had !== on) m.needsUpdate = true;
				}
			}
		}
	}
}
var HOUSE_KINDS = [
	"Baracca",
	"Casetta",
	"Casolare",
	"Baita"
];
var M$1 = null;
function mats$1() {
	if (M$1) return M$1;
	const siding = [
		11575440,
		9073760,
		10133670,
		8018504,
		13154464
	].map((t) => pbr("woodsiding006", .5, { tint: t }));
	const plank = pbr("planks025c", .5, {
		tint: 16777215,
		metal: 0
	});
	plank.emissive = new Color(1708552);
	M$1 = {
		siding,
		plank,
		roof: [
			8022616,
			5917248,
			6974064
		].map((t) => addSnowCover(pbr("planks025c", .5, {
			tint: t,
			metal: 0
		}), .95)),
		stone: addSnowCover(pbr("rock022", 1, { tint: 10131088 }), .5),
		metal: new MeshStandardMaterial({
			color: 2762790,
			roughness: .6,
			metalness: .8
		}),
		fabric: new MeshStandardMaterial({
			color: 5982778,
			roughness: 1
		}),
		log: addSnowCover(pbr("bark014", 1, { tint: 10127984 }), .6)
	};
	return M$1;
}
/** build a house centred on (x, z), turned by rot quarter turns */
function buildHouse(scene, x, z, rot, o) {
	const R = mulberry32(o.seed * 7919 + o.kind * 131 + 17);
	const m = mats$1();
	const kind = Math.max(0, Math.min(3, Math.round(o.kind)));
	const W = [
		4.4,
		6.2,
		9.5,
		8.5
	][kind] + R() * [
		1.2,
		1.4,
		2.5,
		1.5
	][kind];
	const D = [
		3.6,
		5,
		7,
		6.5
	][kind] + R() * [
		.8,
		1,
		1.2,
		1
	][kind];
	const H = [
		2.3,
		2.5,
		2.8,
		2.6
	][kind] + R() * .2;
	const q = (Math.round(rot) % 4 + 4) % 4, ang = q * Math.PI / 2, ca = Math.round(Math.cos(ang)), sa = Math.round(Math.sin(ang));
	const toW = (lx, lz) => ({
		x: x + lx * ca + lz * sa,
		z: z - lx * sa + lz * ca
	});
	const wW = q % 2 ? D : W, wD = q % 2 ? W : D;
	let hi = -1e9, lo = 1e9;
	for (let i = 0; i <= 4; i++) for (let j = 0; j <= 4; j++) {
		const h = heightAt(x - wW / 2 - .3 + (wW + .6) * i / 4, z - wD / 2 - .3 + (wD + .6) * j / 4);
		hi = Math.max(hi, h);
		lo = Math.min(lo, h);
	}
	const g = new Group();
	g.position.set(x, hi + .1, z);
	g.rotation.y = ang;
	scene.add(g);
	const b = {
		name: "house",
		group: g,
		minX: x - wW / 2,
		maxX: x + wW / 2,
		minZ: z - wD / 2,
		maxZ: z + wD / 2,
		hideMats: [],
		inside: false,
		windows: [],
		shelter: .85,
		lights: []
	};
	buildings.push(b);
	const o0 = g.position;
	const siding = m.siding[Math.floor(R() * m.siding.length)];
	const up = cloneHide(siding, b);
	const foot = hi - lo + .45;
	boxMesh(W + .5, foot, D + .5, m.stone, 0, -foot / 2 + .02, 0, g, o0);
	boxMesh(W + .3, .25, D + .3, m.plank, 0, .05, 0, g, o0);
	const door = (len) => ({
		at: len * (.3 + R() * .4),
		w: kind === 0 ? 1 : 1.1,
		door: true
	});
	const wins = (len, n) => {
		const out = [];
		for (let i = 0; i < n; i++) out.push({
			at: len * ((i + .5) / n) + (R() - .5) * .4,
			w: .8 + R() * .3
		});
		return out;
	};
	const nw = (len) => Math.max(0, Math.floor(len / 3.2) - (R() < .3 ? 1 : 0));
	const front = door(W);
	const fw = wins(W, nw(W)).filter((w) => Math.abs(w.at - front.at) > 1.3);
	const segs = [
		[
			-W / 2,
			D / 2,
			W / 2,
			D / 2,
			[front, ...fw]
		],
		[
			-W / 2,
			-D / 2,
			W / 2,
			-D / 2,
			wins(W, nw(W))
		],
		[
			-W / 2,
			-D / 2,
			-W / 2,
			D / 2,
			wins(D, nw(D))
		],
		[
			W / 2,
			-D / 2,
			W / 2,
			D / 2,
			wins(D, nw(D))
		]
	];
	if (kind >= 2) {
		const ix = (R() - .5) * W * .3;
		segs.push([
			ix,
			-D / 2,
			ix,
			D / 2,
			[{
				at: D * (.35 + R() * .3),
				w: 1,
				door: true
			}]
		]);
	}
	for (const sg of segs) wall(b, sg[0], sg[1], sg[2], sg[3], sg[4], siding, up, H, o0);
	gableRoof(b, W, D, H, .42 + R() * .18, cloneHide(m.roof[Math.floor(R() * m.roof.length)], b), up, o0);
	const cols = [];
	const addRect = (lx, lz, w, d) => {
		const c = toW(lx, lz);
		cols.push(addBox(c.x, c.z, q % 2 ? d : w, q % 2 ? w : d));
	};
	for (const [ax, az, bx, bz, ops] of segs) {
		const alongX = az === bz, len = alongX ? Math.abs(bx - ax) : Math.abs(bz - az), s0 = alongX ? Math.min(ax, bx) : Math.min(az, bz);
		const holes = ops.filter((p) => p.door).map((p) => ({
			a: p.at - p.w / 2,
			b: p.at + p.w / 2
		})).sort((p, r) => p.a - r.a);
		let cur = 0;
		const pieces = [];
		for (const h of holes) {
			if (h.a > cur) pieces.push([cur, h.a]);
			cur = h.b;
		}
		if (cur < len) pieces.push([cur, len]);
		for (const [a, bb] of pieces) {
			const c = s0 + (a + bb) / 2;
			if (alongX) addRect(c, az, bb - a, .3);
			else addRect(ax, c, .3, bb - a);
		}
	}
	const fur = (kindF, lx, lz, r = 0) => {
		const f = new Group();
		f.position.set(lx, .17, lz);
		f.rotation.y = r;
		g.add(f);
		const wp = new Vector3(lx, 0, lz).add(o0);
		if (kindF === "table") {
			boxMesh(1.4, .08, .8, m.plank, 0, .76, 0, f, wp);
			for (const [a, c] of [
				[-.6, -.3],
				[.6, -.3],
				[-.6, .3],
				[.6, .3]
			]) boxMesh(.08, .74, .08, m.plank, a, .37, c, f, wp);
			addRect(lx, lz, 1.3, .7);
		} else if (kindF === "bed") {
			boxMesh(1, .35, 2, m.plank, 0, .18, 0, f, wp);
			boxMesh(.9, .15, 1.9, m.fabric, 0, .42, 0, f, wp);
			addRect(lx, lz, .95, 1.95);
		} else if (kindF === "stove") {
			boxMesh(.8, .9, .7, m.metal, 0, .45, 0, f, wp);
			const p = new Mesh(new CylinderGeometry(.09, .09, H, 8), m.metal);
			p.position.set(0, .9 + H / 2 - .1, -.15);
			f.add(p);
			addRect(lx, lz, .8, .7);
		} else if (kindF === "shelf") {
			for (let i = 0; i < 4; i++) boxMesh(1.3, .05, .35, m.plank, 0, .3 + i * .5, 0, f, wp);
			addRect(lx, lz, 1.3, .35);
		}
	};
	fur("bed", -W / 2 + .75, -D / 2 + 1.25);
	fur("table", W * .12, -D * .05);
	if (kind >= 1) fur("stove", W / 2 - .7, -D / 2 + .6);
	if (kind >= 1 && R() < .7) fur("shelf", -W * .1, -D / 2 + .35);
	if (kind >= 2) fur("bed", W / 2 - .75, D / 2 - 1.4);
	if (kind >= 1) {
		const cx = W / 2 - .7, cz = -D / 2 + .6;
		boxMesh(.7, 1.6, .7, cloneHide(m.stone, b), cx, H + 1.3, cz, g, o0);
	}
	if (kind === 3) {
		boxMesh(W, .2, 1.6, m.plank, 0, .05, D / 2 + .85, g, o0);
		for (let i = 0; i < 9; i++) {
			const lg = new Mesh(new CylinderGeometry(.16, .16, 1.3, 8), m.log);
			lg.rotation.z = Math.PI / 2;
			lg.position.set(-W / 2 - .8, .18 + Math.floor(i / 3) * .3, -1 + i % 3 * .34 + Math.floor(i / 3) % 2 * .17);
			lg.castShadow = true;
			g.add(lg);
		}
		addRect(-W / 2 - .8, -.6, 1.4, 1.2);
	}
	g.traverse((c) => {
		if (c.isMesh) {
			c.castShadow = true;
			c.receiveShadow = true;
		}
	});
	const floor = {
		minX: b.minX + .15,
		maxX: b.maxX - .15,
		minZ: b.minZ + .15,
		maxZ: b.maxZ - .15,
		y: o0.y + .17
	};
	floors.push(floor);
	const crates = [];
	if (o.crates) {
		const n = kind === 0 ? 1 : kind === 1 ? 1 + (R() < .5 ? 1 : 0) : 2;
		const spots = [[W / 2 - .6, D / 2 - .6], [-W / 2 + .6, D / 2 - .6]];
		for (let i = 0; i < n; i++) {
			const c = toW(spots[i][0], spots[i][1]);
			const ct = spawnContainer("ent", c.x, c.z, ang);
			ct.obj.position.y = floor.y + .02;
			const pool = LOOTS[o.loot] ?? LOOTS.mix;
			const k = 2 + Math.floor(R() * 3);
			for (let j = 0; j < k; j++) {
				const id = pool[Math.floor(R() * pool.length)];
				ct.grid.add(id, 1 + Math.floor(R() * 2));
			}
			crates.push(ct);
		}
	}
	return {
		b,
		cols,
		floor,
		crates,
		w: wW,
		d: wD
	};
}
function removeHouse(h) {
	h.b.group.removeFromParent();
	for (const c of h.cols) c.active = false;
	const i = buildings.indexOf(h.b);
	if (i >= 0) buildings.splice(i, 1);
	const f = floors.indexOf(h.floor);
	if (f >= 0) floors.splice(f, 1);
	for (const c of h.crates) {
		c.obj.removeFromParent();
		if (c.col) c.col.active = false;
		const k = containers.indexOf(c);
		if (k >= 0) containers.splice(k, 1);
	}
}
function patchFog() {
	const C = ShaderChunk;
	C.fog_pars_vertex = `#ifdef USE_FOG
varying float vFogDepth; varying vec3 vFogWPos;
#endif`;
	C.fog_vertex = `#ifdef USE_FOG
vFogDepth = - mvPosition.z;
#ifdef USE_INSTANCING
vFogWPos = (modelMatrix * instanceMatrix * vec4(transformed, 1.0)).xyz;
#else
vFogWPos = (modelMatrix * vec4(transformed, 1.0)).xyz;
#endif
#endif`;
	C.fog_pars_fragment = `#ifdef USE_FOG
uniform vec3 fogColor; varying float vFogDepth; varying vec3 vFogWPos;
#ifdef FOG_EXP2
uniform float fogDensity;
#else
uniform float fogNear; uniform float fogFar;
#endif
#endif`;
	C.fog_fragment = `#ifdef USE_FOG
#ifdef FOG_EXP2
float hfac = exp(-max(vFogWPos.y + 2.0, 0.0) * 0.07) * 0.9 + 0.3;
float nz = 1.0 + 0.3 * sin(vFogWPos.x * 0.045 + vFogWPos.z * 0.031) * sin(vFogWPos.z * 0.052 - vFogWPos.x * 0.023);
float fogFactor = 1.0 - exp(- fogDensity * fogDensity * vFogDepth * vFogDepth * hfac * nz);
#else
float fogFactor = smoothstep(fogNear, fogFar, vFogDepth);
#endif
gl_FragColor.rgb = mix(gl_FragColor.rgb, fogColor, fogFactor);
#endif`;
}
var env = {
	sun: null,
	hemi: null,
	fog: null,
	sunDir: new Vector3(),
	sunCol: new Color(),
	light: 1,
	night: 0,
	shaftI: 0,
	interiorI: 0,
	fogCol: new Color(),
	contrast: 1.08,
	sat: .88,
	cold: .5
};
/** half width of the area around the player covered by the sun's shadow map (metres) */
var SH_R = 28;
/** how far the sun's shadow camera sits from the player along the light: far enough to see trees a long way up-sun, whose shadows reach us when the sun is low */
var LD = 140;
var UPV = new Vector3(0, 1, 0);
var _lr = new Vector3();
var _lu = new Vector3();
var dark = 0;
function makeLights(scene) {
	const sun = new DirectionalLight(16777215, 3);
	sun.castShadow = true;
	const sm = Math.min(4096, G.renderer.capabilities.maxTextureSize);
	sun.shadow.mapSize.set(sm, sm);
	const c = sun.shadow.camera;
	c.left = -28;
	c.right = SH_R;
	c.top = SH_R;
	c.bottom = -28;
	c.near = 1;
	c.far = 300;
	sun.shadow.bias = -1e-4;
	sun.shadow.normalBias = .025;
	sun.shadow.radius = 1.6;
	scene.add(sun);
	scene.add(sun.target);
	const hemi = new HemisphereLight(12374250, 9082536, 1);
	scene.add(hemi);
	env.sun = sun;
	env.hemi = hemi;
	env.fog = new FogExp2(11188424, .012);
	scene.fog = env.fog;
}
var WEATHERS = [
	{
		kind: "Sereno",
		icon: "☀️",
		wind: .12,
		snow: 0,
		fog: .15,
		tempOff: 2,
		w: 2
	},
	{
		kind: "Nevicata leggera",
		icon: "🌨️",
		wind: .3,
		snow: .45,
		fog: .35,
		tempOff: 0,
		w: 3
	},
	{
		kind: "Nebbia fitta",
		icon: "🌫️",
		wind: .06,
		snow: .08,
		fog: 1,
		tempOff: -1,
		w: 2
	},
	{
		kind: "Vento gelido",
		icon: "💨",
		wind: .85,
		snow: .18,
		fog: .25,
		tempOff: -5,
		w: 2
	},
	{
		kind: "Bufera di neve",
		icon: "❄️",
		wind: 1,
		snow: 1,
		fog: .8,
		tempOff: -9,
		w: 1.2
	}
];
var stormAt = -1;
new Color();
var tmpC2 = new Color();
var STORM_NIGHT = new Color(3951198);
var FOG_STORM = new Color(14673646);
function updateEnv(dt, center) {
	G.hour += dt / 50;
	if (G.hour >= 24) {
		G.hour -= 24;
		G.day++;
		notify(`Giorno ${G.day}. Sei ancora vivo.`, "good");
	}
	const W = G.weather;
	W.next -= dt;
	if (W.next <= 0) {
		const now = G.day * 24 + G.hour;
		if (stormAt < 0) stormAt = 30 + Math.random() * 14;
		const stormy = W.kind === "Bufera di neve";
		const pool = WEATHERS.filter((w) => w.kind !== W.kind && w.kind !== "Bufera di neve");
		const tot = pool.reduce((a, b) => a + b.w, 0);
		let r = Math.random() * tot, pick = pool[0];
		for (const w of pool) {
			r -= w.w;
			if (r <= 0) {
				pick = w;
				break;
			}
		}
		if (!stormy && now >= stormAt) {
			pick = WEATHERS[4];
			stormAt = now + 40 + Math.random() * 16;
		}
		W.kind = pick.kind;
		W.icon = pick.icon;
		W.target = {
			wind: pick.wind,
			snow: pick.snow,
			fog: pick.fog,
			tempOff: pick.tempOff
		};
		W.next = pick.kind === "Bufera di neve" ? 200 + Math.random() * 120 : 160 + Math.random() * 200;
		if (pick.kind !== "Bufera di neve" && now + W.next / 50 > stormAt) W.next = Math.max(30, (stormAt - now) * 50);
		if (pick.kind === "Bufera di neve") notify("Arriva una bufera! Cerca riparo.", "bad");
		else if (pick.kind === "Nebbia fitta") notify("La nebbia sale dalla valle.", "info");
		else if (pick.kind === "Vento gelido") notify("Si alza un vento gelido.", "bad");
	}
	const k = Math.min(1, dt * .08);
	W.wind = lerp(W.wind, W.target.wind, k);
	W.snow = lerp(W.snow, W.target.snow, k);
	W.fog = lerp(W.fog, W.target.fog, k);
	W.tempOff = lerp(W.tempOff, W.target.tempOff, k);
	const gust = 1 + Math.sin(G.t * .7) * .25 + Math.sin(G.t * 2.3) * .12;
	G.windDir.set(Math.cos(G.t * .01) * .9 + .3, 0, Math.sin(G.t * .013) * .6 + .4).normalize();
	G.windVec.copy(G.windDir).multiplyScalar(W.wind * 6 * gust);
	sharedUniforms.uWindV.value.copy(G.windDir).multiplyScalar(W.wind * gust);
	const h = G.hour;
	const L = sampleLight(h);
	const dayness = smooth(.15, 1.6, L.sunI);
	const sunUp = dayness;
	env.night = 1 - dayness;
	const overcast = clamp(W.fog * .55 + W.snow * .45, 0, 1);
	const sunI = L.sunI * (1 - overcast * .55);
	const moonI = L.moonI * (1 - overcast * .5);
	const useSun = sunI >= moonI;
	const swap = smooth(0, .35, Math.abs(sunI - moonI) / Math.max(.05, sunI, moonI));
	const az = MathUtils.degToRad(useSun ? L.sunAz : L.moonAz), el = MathUtils.degToRad(useSun ? L.sunEl : L.moonEl);
	env.sunDir.set(Math.cos(el) * Math.sin(az), Math.max(.17, Math.sin(el)), Math.cos(el) * Math.cos(az)).normalize();
	env.sunCol.copy(L.sunCol);
	env.sun.intensity = (useSun ? sunI : moonI) * swap;
	env.sun.color.copy(useSun ? L.sunCol : L.moonCol);
	const ts = 56 / env.sun.shadow.mapSize.x;
	const rgt = _lr.crossVectors(UPV, env.sunDir).normalize(), upl = _lu.crossVectors(env.sunDir, rgt).normalize();
	const tg = env.sun.target.position.copy(center);
	const a1 = tg.dot(rgt), b1 = tg.dot(upl);
	tg.addScaledVector(rgt, Math.round(a1 / ts) * ts - a1).addScaledVector(upl, Math.round(b1 / ts) * ts - b1);
	env.sun.position.copy(tg).addScaledVector(env.sunDir, LD);
	env.hemi.color.copy(L.sky);
	env.hemi.groundColor.copy(L.ground);
	const darkT = dayness * (1 - overcast) * (G.insideB ? .35 : 1);
	dark += (darkT - dark) * Math.min(1, dt * 2);
	env.hemi.intensity = (L.ambI + overcast * .35 * dayness) * (1 - dark * .55);
	G.scene.environmentIntensity = L.envI * (1 + overcast * .3) * (1 - dark * .7);
	if (useSun) env.sun.intensity *= 1 + dark * .75;
	env.light = lerp(.18, 1, dayness);
	const fc = env.fogCol.copy(L.fogCol).lerp(tmpC2.copy(STORM_NIGHT).lerp(FOG_STORM, dayness), W.snow * W.snow * .85);
	env.fog.color.copy(fc);
	env.fog.density = L.fogDen + W.fog * .017 + W.snow * .006;
	if (G.scene.background instanceof Color) G.scene.background.copy(fc);
	env.shaftI = L.shafts * dayness * (.45 + W.fog * .6) * (1 - W.snow * .6);
	env.interiorI = dayness * (1 - overcast * .6);
	env.contrast = L.contrast * (1 + dark * .04);
	env.sat = L.sat;
	env.cold = L.cold;
	G.outsideT = -11 + 7 * Math.sin((h - 9) / 24 * Math.PI * 2) + W.tempOff - (1 - sunUp) * 3 - (W.snow < .1 && sunUp < .5 ? 2 : 0);
	sharedUniforms.uSunDir.value.copy(env.sunDir);
	sharedUniforms.uSunCol.value.copy(env.sun.color).multiplyScalar(Math.min(1.5, env.sun.intensity * .45));
	G.renderer.toneMappingExposure = L.exposure * (1 + dark * .1);
}
var LS = {
	sunAz: 0,
	sunEl: 0,
	sunI: 0,
	sunCol: new Color(),
	moonAz: 0,
	moonEl: 0,
	moonI: 0,
	moonCol: new Color(),
	sky: new Color(),
	ground: new Color(),
	ambI: 0,
	envI: .5,
	fogCol: new Color(),
	fogDen: 0,
	exposure: 1,
	contrast: 1,
	sat: 1,
	cold: .5,
	shafts: 1
};
var cA = new Color();
var cB = new Color();
var angLerp = (a, b, t) => {
	return a + (((b - a) % 360 + 540) % 360 - 180) * t;
};
/** the night look holds until 3 hours before the morning one; every other gap is a smooth blend */
function sampleLight(hour) {
	const P = level.light;
	const pts = [
		[P.mattina.h - 3, "notte"],
		[P.mattina.h, "mattina"],
		[P.pomeriggio.h, "pomeriggio"],
		[P.sera.h, "sera"],
		[P.notte.h, "notte"]
	];
	let a = pts[pts.length - 1], b = pts[0], t = 0;
	const hh = (hour % 24 + 24) % 24;
	let found = false;
	for (let i = 0; i < pts.length - 1; i++) if (hh >= pts[i][0] && hh < pts[i + 1][0]) {
		a = pts[i];
		b = pts[i + 1];
		t = (hh - a[0]) / Math.max(.01, b[0] - a[0]);
		found = true;
		break;
	}
	if (!found) {
		a = pts[pts.length - 1];
		b = pts[0];
		t = 0;
	}
	t = t * t * (3 - 2 * t);
	const pa = P[a[1]], pb = P[b[1]];
	const n = (k) => pa[k] + (pb[k] - pa[k]) * t;
	const c = (k, out) => out.copy(cA.set(pa[k])).lerp(cB.set(pb[k]), t);
	LS.sunAz = angLerp(pa.sunAz, pb.sunAz, t);
	LS.moonAz = angLerp(pa.moonAz, pb.moonAz, t);
	LS.sunEl = n("sunEl");
	LS.moonEl = n("moonEl");
	LS.sunI = n("sunI");
	LS.moonI = n("moonI");
	LS.ambI = n("ambI");
	LS.envI = n("envI");
	LS.fogDen = n("fogDen");
	LS.exposure = n("exposure");
	LS.contrast = n("contrast");
	LS.sat = n("sat");
	LS.cold = n("cold");
	LS.shafts = n("shafts");
	c("sunCol", LS.sunCol);
	c("moonCol", LS.moonCol);
	c("sky", LS.sky);
	c("ground", LS.ground);
	c("fogCol", LS.fogCol);
	return LS;
}
var KIND_NAMES = {
	enemy: "Nemico",
	ezone: "Zona nemici",
	azone: "Zona animali",
	trigger: "Trigger",
	house: "Casa",
	object: "Oggetto"
};
var WEAPON_NAMES = {
	rifle: "Fucile",
	axe: "Ascia",
	club: "Mazza",
	none: "Disarmato"
};
var SOUNDS = {
	"": "Nessuno",
	howl: "Ululato",
	growl: "Ringhio d'orso",
	snarl: "Ringhio",
	shot: "Sparo",
	shout: "Grido",
	thump: "Tonfo",
	engineStart: "Motore",
	chop: "Colpo d'ascia",
	hit: "Colpo",
	ignite: "Fuoco che si accende"
};
var SPAWN_TYPES = {
	"t:rifle": "Predone col fucile",
	"t:axe": "Predone con l'ascia",
	"t:club": "Predone con la mazza",
	"t:none": "Predone disarmato",
	"t:wolfpack": "Branco di lupi",
	"t:wolf": "Lupo",
	"t:bear": "Orso",
	"t:boar": "Cinghiale",
	"t:deer": "Cervo",
	"t:rabbit": "Coniglio"
};
var ANIMAL_NAMES = {
	rabbit: "Conigli",
	deer: "Cervi",
	boar: "Cinghiali",
	wolf: "Lupi",
	bear: "Orsi"
};
/** what an object entity can be */
function objectChoices() {
	const out = [
		["crate", "Cassa da rovistare"],
		["fire", "Fuoco acceso"],
		["log", "Tronco"]
	];
	for (const id in ITEMS) if (!id.startsWith("m_")) out.push(["pickup:" + id, ITEMS[id].icon + " " + ITEMS[id].name]);
	return out;
}
var live = /* @__PURE__ */ new Map();
var helpers;
var nowH = () => (G.day - 1) * 24 + G.hour;
var num$1 = (v, d = 0) => typeof v === "number" && isFinite(v) ? v : d;
var R = Math.random;
var COL = {
	enemy: 16734794,
	ezone: 16751162,
	azone: 7001706,
	trigger: 11563263,
	house: 16767050,
	object: 5949695
};
function label(text, color) {
	const c = document.createElement("canvas");
	c.width = 512;
	c.height = 96;
	const g = c.getContext("2d");
	g.font = "bold 44px system-ui, sans-serif";
	const w = Math.min(500, g.measureText(text).width + 40);
	g.fillStyle = "rgba(10,14,20,0.78)";
	g.beginPath();
	g.roundRect((512 - w) / 2, 14, w, 68, 16);
	g.fill();
	g.strokeStyle = "#" + color.toString(16).padStart(6, "0");
	g.lineWidth = 4;
	g.stroke();
	g.fillStyle = "#fff";
	g.textAlign = "center";
	g.textBaseline = "middle";
	g.fillText(text, 256, 50, 470);
	const t = new CanvasTexture(c);
	t.colorSpace = SRGBColorSpace;
	const s = new Sprite(new SpriteMaterial({
		map: t,
		depthTest: false,
		transparent: true,
		fog: false
	}));
	s.scale.set(5.3, 1, 1);
	s.renderOrder = 20;
	s.name = "label";
	return s;
}
function drawHelper(L) {
	const e = L.e, h = L.helper;
	for (const c of [...h.children]) {
		c.removeFromParent();
		c.traverse((o) => {
			const m = o;
			m.geometry?.dispose();
			const mm = m.material;
			if (mm) {
				mm.map?.dispose();
				mm.dispose();
			}
		});
	}
	const col = COL[e.k];
	const gy = heightAt(e.p[0], e.p[2]);
	h.position.set(e.p[0], gy, e.p[2]);
	h.rotation.set(0, 0, 0);
	const pole = new Mesh(new CylinderGeometry(.09, .09, 3, 6), new MeshBasicMaterial({
		color: col,
		fog: false,
		transparent: true,
		opacity: .85
	}));
	pole.position.y = 1.5;
	h.add(pole);
	const lb = label(e.name + (L.on || e.k === "house" ? "" : " (spento)"), col);
	lb.position.y = e.k === "house" ? 7 : 3.8;
	h.add(lb);
	if (e.k === "ezone" || e.k === "azone") {
		const rad = Math.max(1, e.s[0]), n = 72, pts = /* @__PURE__ */ new Float32Array(216);
		for (let i = 0; i < n; i++) {
			const a = i / n * Math.PI * 2, x = e.p[0] + Math.cos(a) * rad, z = e.p[2] + Math.sin(a) * rad;
			pts.set([
				x - e.p[0],
				heightAt(x, z) - gy + .35,
				z - e.p[2]
			], i * 3);
		}
		const gg = new BufferGeometry();
		gg.setAttribute("position", new BufferAttribute(pts, 3));
		const ln = new LineLoop(gg, new LineBasicMaterial({
			color: col,
			fog: false,
			depthTest: false,
			transparent: true
		}));
		ln.renderOrder = 19;
		h.add(ln);
		const disc = new Mesh(new CircleGeometry(rad, 48).rotateX(-Math.PI / 2), new MeshBasicMaterial({
			color: col,
			transparent: true,
			opacity: .08,
			depthWrite: false,
			fog: false
		}));
		disc.position.y = .4;
		h.add(disc);
	} else if (e.k === "trigger") {
		const box = new Group();
		box.rotation.y = e.r;
		box.position.y = e.s[1] / 2;
		h.add(box);
		const bg = new BoxGeometry(e.s[0], e.s[1], e.s[2]);
		box.add(new Mesh(bg, new MeshBasicMaterial({
			color: col,
			transparent: true,
			opacity: .13,
			depthWrite: false,
			fog: false
		})));
		box.add(new LineSegments(new EdgesGeometry(bg), new LineBasicMaterial({
			color: col,
			fog: false
		})));
	} else if ((e.k === "enemy" || e.k === "object") && !L.raider && !L.crate && !L.pick && !L.log && !L.fire) {
		const gh = new Mesh(new CapsuleGeometry(.3, 1.1, 4, 8), new MeshBasicMaterial({
			color: col,
			transparent: true,
			opacity: .35,
			depthWrite: false,
			fog: false
		}));
		gh.position.y = e.k === "enemy" ? .85 : .4;
		if (e.k === "object") gh.scale.setScalar(.5);
		h.add(gh);
		const arrow = new Mesh(new ConeGeometry(.25, .6, 8), gh.material);
		arrow.rotation.x = Math.PI / 2;
		arrow.position.set(Math.sin(e.r) * .7, 1, Math.cos(e.r) * .7);
		arrow.rotation.set(Math.PI / 2, 0, -e.r);
		h.add(arrow);
	}
}
function showHelpers(on) {
	if (helpers) helpers.visible = on;
}
function rotQ(r) {
	return (Math.round(r / (Math.PI / 2)) % 4 + 4) % 4;
}
var _m$3 = new Matrix4();
var ZERO$3 = new Matrix4().makeScale(0, 0, 0);
/** trees, rocks and grass inside a house's walls are tucked away while it stands there */
function clearUnder(minX, maxX, minZ, maxZ) {
	const u = {
		trees: [],
		inst: []
	};
	const inside = (x, z, pad) => x > minX - pad && x < maxX + pad && z > minZ - pad && z < maxZ + pad;
	for (const t of trees) {
		if (!t.alive || !inside(t.x, t.z, .8)) continue;
		const ms = t.refs.map((r) => {
			const m = new Matrix4();
			r.c.meshes.get(r.r.k)?.getMatrixAt(r.r.i, m);
			return m;
		});
		for (const r of t.refs) r.c.hide(r.r);
		t.alive = false;
		t.col.active = false;
		u.trees.push({
			t,
			ms
		});
	}
	[...layers.rocks, ...layers.plants].forEach((c, li) => {
		for (const [k, im] of c.meshes) for (let i = 0; i < im.count; i++) {
			im.getMatrixAt(i, _m$3);
			const e = _m$3.elements;
			if (e[0] === 0 && e[5] === 0) continue;
			if (!inside(e[12], e[14], li < 3 ? 1 : .3)) continue;
			const col = layers.rockColAt.get(`${li}|${k}|${i}`);
			u.inst.push({
				im,
				i,
				m: _m$3.clone(),
				col: col && col.active ? col : void 0
			});
			im.setMatrixAt(i, ZERO$3);
			im.instanceMatrix.needsUpdate = true;
			if (col) col.active = false;
		}
	});
	return u;
}
function restoreUnder(u) {
	for (const { t, ms } of u.trees) {
		t.refs.forEach((r, i) => {
			const im = r.c.meshes.get(r.r.k);
			if (im) {
				im.setMatrixAt(r.r.i, ms[i]);
				im.instanceMatrix.needsUpdate = true;
			}
		});
		t.alive = true;
		t.col.active = true;
	}
	for (const it of u.inst) {
		it.im.setMatrixAt(it.i, it.m);
		it.im.instanceMatrix.needsUpdate = true;
		if (it.col) it.col.active = true;
	}
}
function raiderOpts(o, weapon) {
	return {
		weapon: weapon ?? o.weapon,
		ammo: num$1(o.ammo, 5),
		hostile: o.hostile !== false,
		hp: Math.max(5, num$1(o.hp, 90)),
		roam: Math.max(0, num$1(o.roam, 4)),
		loot: o.loot !== false
	};
}
function spawnEnemy(L) {
	const e = L.e;
	const r = spawnRaider(e.p[0], e.p[2], raiderOpts(e.o));
	r.heading = e.r;
	r.obj.rotation.y = e.r;
	r.tag = e.id;
	L.raider = r;
}
function spawnObject(L) {
	const e = L.e, o = e.o, x = e.p[0], z = e.p[2];
	const it = String(o.item);
	if (it === "crate") {
		const c = spawnContainer("ent", x, z, e.r);
		const fy = floorAt(x, z);
		if (fy > c.obj.position.y) c.obj.position.y = fy + .02;
		const pool = LOOTS[String(o.loot)] ?? LOOTS.mix;
		let s = Math.abs(Math.floor(x * 31 + z * 17)) + 7;
		const rnd = () => (s = s * 16807 % 2147483647) / 2147483647;
		const k = 2 + Math.floor(rnd() * 3);
		for (let j = 0; j < k; j++) {
			const id = pool[Math.floor(rnd() * pool.length)];
			c.grid.add(id, 1 + Math.floor(rnd() * 2));
		}
		L.crate = c;
	} else if (it === "fire") L.fire = spawnFire(x, z, true);
	else if (it === "log") L.log = spawnLog(x, z, e.r);
	else if (it.startsWith("pickup:") && ITEMS[it.slice(7)]) L.pick = spawnPickup(it.slice(7), Math.max(1, Math.round(num$1(o.n, 1))), x, z);
}
function despawnObject(L) {
	if (L.crate) {
		const c = L.crate;
		c.obj.removeFromParent();
		if (c.col) c.col.active = false;
		const i = containers.indexOf(c);
		if (i >= 0) containers.splice(i, 1);
		L.crate = void 0;
	}
	if (L.fire) {
		const f = L.fire;
		f.obj.removeFromParent();
		G.lights.remove(f.light);
		if (f.col) f.col.active = false;
		const i = fires.indexOf(f);
		if (i >= 0) fires.splice(i, 1);
		L.fire = void 0;
	}
	if (L.log) {
		const l = L.log;
		l.obj.removeFromParent();
		const i = logs.indexOf(l);
		if (i >= 0) logs.splice(i, 1);
		L.log = void 0;
	}
	if (L.pick) {
		if (pickups.includes(L.pick)) removePickup(L.pick);
		L.pick = void 0;
	}
}
function newSlots(L) {
	const e = L.e, n = Math.max(0, Math.min(60, Math.round(num$1(e.o.count, 3)))), T = nowH(), out = [];
	for (let i = 0; i < n; i++) out.push({
		due: e.k === "ezone" ? T + R() * Math.max(0, num$1(e.o.days, 0)) * 24 : T + i * .05,
		unit: null
	});
	return out;
}
function realize(L) {
	const e = L.e, o = e.o;
	e.p[1] = heightAt(e.p[0], e.p[2]);
	if (e.k === "enemy") {
		L.on = !o.wait;
		if (L.on) spawnEnemy(L);
	} else if (e.k === "object") {
		L.on = !o.wait;
		if (L.on) spawnObject(L);
	} else if (e.k === "house") {
		L.on = true;
		const q = rotQ(e.r);
		e.r = q * Math.PI / 2;
		const x = e.p[0], z = e.p[2];
		L.house = buildHouse(G.scene, x, z, q, {
			kind: num$1(o.kind, 1),
			seed: Math.round(num$1(o.seed, 1)),
			crates: o.crates !== false,
			loot: String(o.loot)
		});
		const b = L.house.b;
		L.under = clearUnder(b.minX, b.maxX, b.minZ, b.maxZ);
		refreshSnowArea(b.minX - 1.5, b.minZ - 1.5, b.maxX + 1.5, b.maxZ + 1.5);
	} else if (e.k === "ezone" || e.k === "azone") {
		L.on = o.on !== false;
		L.slots = newSlots(L);
	} else if (e.k === "trigger") {
		L.on = o.on !== false;
		L.inside = false;
		L.pend = -1;
	}
	drawHelper(L);
}
function unrealize(L) {
	if (L.raider) {
		removeRaider(L.raider);
		L.raider = void 0;
	}
	despawnObject(L);
	if (L.house) {
		const b = L.house.b;
		removeHouse(L.house);
		L.house = void 0;
		refreshSnowArea(b.minX - 1.5, b.minZ - 1.5, b.maxX + 1.5, b.maxZ + 1.5);
	}
	if (L.under) {
		restoreUnder(L.under);
		L.under = void 0;
	}
	for (const s of L.slots ?? []) dropUnit(s);
	L.slots = void 0;
}
function dropUnit(s) {
	const u = s.unit;
	s.unit = null;
	if (!u) return;
	if ("type" in u) {
		if (animals.includes(u)) removeAnimal(u);
	} else removeRaider(u);
}
/** at boot, after the world is built */
function initEnts(scene) {
	helpers = new Group();
	helpers.visible = false;
	scene.add(helpers);
	if (!level.entsInit) {
		const names = [
			"Predone campo 1",
			"Predone campo 2",
			"Predone campo 3",
			"Predone miniera 1",
			"Predone miniera 2",
			"Predone miniera 3"
		];
		defaultRaiderSpots().forEach(([x, z], i) => level.ents.push({
			id: "e" + i + Date.now().toString(36),
			k: "enemy",
			name: names[i],
			p: [
				+x.toFixed(2),
				0,
				+z.toFixed(2)
			],
			r: R() * 6.28,
			s: [
				1,
				1,
				1
			],
			o: {
				...ENT_DEFAULTS.enemy,
				weapon: "club",
				ammo: 0
			}
		}));
		level.entsInit = true;
	}
	for (const e of level.ents) add(e);
}
function add(e) {
	const helper = new Group();
	helpers.add(helper);
	const L = {
		e,
		helper,
		on: true
	};
	live.set(e.id, L);
	realize(L);
	return L;
}
function nextName(k) {
	let n = 1;
	const base = KIND_NAMES[k];
	while (level.ents.some((x) => x.name === `${base} ${n}`)) n++;
	return `${base} ${n}`;
}
function addEnt(k, x, z, opts) {
	const s = k === "ezone" || k === "azone" ? [
		18,
		1,
		18
	] : k === "trigger" ? [
		8,
		4,
		8
	] : [
		1,
		1,
		1
	];
	const o = {
		...ENT_DEFAULTS[k],
		...opts ?? {}
	};
	if (k === "house") o.seed = 1 + Math.floor(R() * 99999);
	const e = {
		id: "e" + Date.now().toString(36) + Math.floor(R() * 1296).toString(36),
		k,
		name: nextName(k),
		p: [
			+x.toFixed(2),
			heightAt(x, z),
			+z.toFixed(2)
		],
		r: 0,
		s,
		o
	};
	level.ents.push(e);
	return add(e);
}
function removeEnt(e) {
	const L = live.get(e.id);
	if (!L) return;
	unrealize(L);
	L.helper.removeFromParent();
	live.delete(e.id);
	const i = level.ents.indexOf(e);
	if (i >= 0) level.ents.splice(i, 1);
}
/** after options or the place changed: build it again */
function rebuildEnt(e) {
	const L = live.get(e.id);
	if (!L) return;
	unrealize(L);
	realize(L);
}
/** while dragging: move what is cheap to move, the rest follows on rebuild */
function moveEnt(e) {
	const L = live.get(e.id);
	if (!L) return;
	const x = e.p[0], z = e.p[2];
	if (L.raider) {
		L.raider.pos.set(x, heightAt(x, z), z);
		L.raider.home.set(x, 0, z);
		L.raider.heading = e.r;
		L.raider.obj.rotation.y = e.r;
	}
	if (L.house) {
		L.house.b.group.position.x = x;
		L.house.b.group.position.z = z;
		L.house.b.group.rotation.y = e.r;
	}
	if (L.crate) {
		L.crate.obj.position.set(x, heightAt(x, z) + .05, z);
		L.crate.obj.rotation.y = e.r;
	}
	if (L.log) {
		L.log.obj.position.set(x, heightAt(x, z) + .3, z);
		L.log.obj.rotation.y = e.r;
	}
	if (L.pick) {
		L.pick.obj.position.set(x, heightAt(x, z), z);
		L.pick.glow.position.set(x, heightAt(x, z) + .3, z);
	}
	if (L.fire) L.fire.obj.position.set(x, heightAt(x, z), z);
	drawHelper(L);
}
function entOf(r) {
	return r.tag ? live.get(r.tag)?.e : void 0;
}
function setOn(L, mode) {
	const want = mode === "on" ? true : mode === "off" ? false : !L.on;
	if (want === L.on) return;
	L.on = want;
	if (L.e.k === "enemy") {
		if (want && !L.raider) spawnEnemy(L);
		else if (!want && L.raider && !L.raider.dead) {
			removeRaider(L.raider);
			L.raider = void 0;
		}
	} else if (L.e.k === "object") {
		if (want) spawnObject(L);
		else despawnObject(L);
	}
	drawHelper(L);
}
function byName(name) {
	return [...live.values()].filter((L) => L.e.name === name);
}
var inWin = (h, a, b) => a <= 0 && b >= 24 || a === b ? true : a < b ? h >= a && h < b : h >= a || h < b;
var _cols$1 = [];
function freeSpot(x, z) {
	if (waterDepth(x, z) > .03 || liftAt(x, z) > .6 || floorAt(x, z) > -1e8) return false;
	query(x, z, .5, _cols$1);
	for (const c of _cols$1) if (c.kind === "c" ? Math.hypot(x - c.x, z - c.z) < c.r + .4 : x > c.minX - .4 && x < c.maxX + .4 && z > c.minZ - .4 && z < c.maxZ + .4) return false;
	return true;
}
function zonePoint(e, px, pz, minD) {
	const rad = Math.max(1, e.s[0]);
	for (let k = 0; k < 10; k++) {
		const a = R() * 6.28, d = Math.sqrt(R()) * rad, x = e.p[0] + Math.cos(a) * d, z = e.p[2] + Math.sin(a) * d;
		if (Math.hypot(x - px, z - pz) < minD || !freeSpot(x, z)) continue;
		return {
			x,
			z
		};
	}
	return null;
}
function pickWeapon(w) {
	if (w !== "mix") return w;
	const r = R();
	return r < .25 ? "rifle" : r < .55 ? "axe" : r < .8 ? "club" : "none";
}
function tickZone(L, px, pz) {
	const e = L.e, o = e.o, T = nowH();
	const win = inWin(G.hour, num$1(o.hFrom, 0), num$1(o.hTo, 24));
	const respawn = Math.max(0, num$1(o.respawn, 0)) * (e.k === "ezone" ? 24 : 1);
	for (const s of L.slots ?? []) {
		const u = s.unit;
		if (u) {
			const d = Math.hypot(u.pos.x - px, u.pos.z - pz);
			if ("type" in u) {
				if (!animals.includes(u)) {
					s.unit = null;
					s.due = respawn > 0 ? T + respawn * (.6 + R() * .4) : Infinity;
					continue;
				}
				if (u.dead) continue;
				if (!win && d > 70 && u.state !== "chase" && u.state !== "attack") {
					dropUnit(s);
					s.due = T;
				}
			} else {
				if (u.dead) {
					if (respawn > 0 && d > 60 && (u.looted || u.deadT > 300)) {
						removeRaider(u);
						s.unit = null;
						s.due = T + respawn * (.6 + R() * .4);
					} else if (respawn <= 0) s.due = Infinity;
					continue;
				}
				if (!win && d > 70 && u.state !== "chase") {
					dropUnit(s);
					s.due = T;
				}
			}
			continue;
		}
		if (!L.on || !win || T < s.due) continue;
		const pt = zonePoint(e, px, pz, 35);
		if (!pt) continue;
		if (e.k === "ezone") {
			const r = spawnRaider(pt.x, pt.z, raiderOpts(o, pickWeapon(String(o.weapon))));
			r.tag = e.id;
			r.home.set(e.p[0] + (pt.x - e.p[0]) * .5, 0, e.p[2] + (pt.z - e.p[2]) * .5);
			r.roam = Math.min(15, Math.max(3, e.s[0] * .4));
			s.unit = r;
		} else {
			const kinds = [
				"rabbit",
				"deer",
				"boar",
				"wolf",
				"bear"
			].filter((k) => o[k] === true);
			const a = spawnAnimal(kinds.length ? kinds[Math.floor(R() * kinds.length)] : "rabbit", pt.x, pt.z);
			a.tag = e.id;
			a.home.set(e.p[0], 0, e.p[2]);
			s.unit = a;
		}
	}
}
function spawnNear(what, n, cx, cz, px, pz) {
	if (what === "t:wolfpack") {
		for (let i = 0; i < Math.max(1, Math.round(n)); i++) spawnWolfPack(px, pz);
		return;
	}
	for (let i = 0; i < Math.max(1, Math.min(20, Math.round(n))); i++) {
		let pt = null;
		for (let k = 0; k < 12 && !pt; k++) {
			const a = R() * 6.28, d = 20 + R() * 12, x = cx + Math.cos(a) * d, z = cz + Math.sin(a) * d;
			if (Math.hypot(x - px, z - pz) > 16 && freeSpot(x, z)) pt = {
				x,
				z
			};
		}
		if (!pt) continue;
		const t = what.slice(2);
		if (t in WEAPON_NAMES) {
			const r = spawnRaider(pt.x, pt.z, {
				weapon: t,
				ammo: 5,
				hostile: true
			});
			r.state = "chase";
			r.timer = 20;
		} else {
			const a = spawnAnimal(t, pt.x, pt.z);
			if (t === "wolf" || t === "bear" || t === "boar") {
				a.state = "chase";
				a.timer = 12;
			}
		}
	}
}
function fireTrigger(L, px, pz) {
	const o = L.e.o, cx = L.e.p[0], cz = L.e.p[2];
	const snd = String(o.sound);
	if (snd && snd in SOUNDS) {
		const f = sfx[snd];
		if (typeof f === "function") f.call(sfx);
	}
	if (String(o.msg).trim()) notify(String(o.msg).trim(), "info");
	const sp = String(o.spawn);
	if (sp.startsWith("t:")) spawnNear(sp, num$1(o.spawnN, 1), cx, cz, px, pz);
	else if (sp.startsWith("e:")) for (const T of byName(sp.slice(2))) {
		setOn(T, "on");
		if (T.slots) {
			for (const s of T.slots) if (!s.unit) s.due = Math.min(s.due, nowH());
		}
	}
	if (o.alert === true) alertRaiders(cx, cz, 70);
	const tg = String(o.toggle);
	if (tg) {
		for (const T of byName(tg)) if (T !== L) setOn(T, String(o.toggleMode));
	}
	const hr = num$1(o.hour, -1);
	if (hr >= 0 && hr < 24) G.hour = hr;
	const wx = WEATHERS.find((w) => w.kind === o.weather);
	if (wx) {
		const W = G.weather;
		W.kind = wx.kind;
		W.icon = wx.icon;
		W.target = {
			wind: wx.wind,
			snow: wx.snow,
			fog: wx.fog,
			tempOff: wx.tempOff
		};
		W.next = 300;
	}
	if (o.once !== false) {
		L.on = false;
		drawHelper(L);
	}
}
function tickTrigger(L, dt, px, pz, inCar) {
	if (L.pend !== void 0 && L.pend >= 0) {
		L.pend -= dt;
		if (L.pend < 0) fireTrigger(L, px, pz);
		return;
	}
	if (!L.on) {
		L.inside = false;
		return;
	}
	const e = L.e, dx = px - e.p[0], dz = pz - e.p[2], c = Math.cos(-e.r), s = Math.sin(-e.r);
	const lx = dx * c + dz * s, lz = -dx * s + dz * c;
	let inside = Math.abs(lx) < e.s[0] / 2 && Math.abs(lz) < e.s[2] / 2;
	if (inCar && e.o.who !== "auto") inside = false;
	const day = G.hour >= 6 && G.hour < 20;
	if (inside && !L.inside && (e.o.when === "sempre" || e.o.when === "giorno" === day)) {
		const dl = Math.max(0, num$1(e.o.delay, 0));
		if (dl > 0) L.pend = dl;
		else fireTrigger(L, px, pz);
	}
	L.inside = inside;
}
var zoneAcc = 0;
function updateEnts(dt, px, pz, inCar) {
	zoneAcc += dt;
	const doZones = zoneAcc > .5;
	if (doZones) zoneAcc = 0;
	for (const L of live.values()) if (L.e.k === "trigger") tickTrigger(L, dt, px, pz, inCar);
	else if (doZones && L.slots) tickZone(L, px, pz);
}
function liveOf(e) {
	return live.get(e.id);
}
var W = 3.4;
var D = 2.8;
var DL = .3;
var ROWS = 7;
var STEP = DL * .92;
var OVER = .3;
var H = 2.152;
var DOOR_TOP = 1.8;
var huts = [];
var M = null;
function mats() {
	if (M) return M;
	const lm = propModels.logwall?.mat;
	let log;
	if (lm) {
		const m = lm.clone();
		m.metalness = 0;
		m.roughness = 1;
		log = addSnowCover(m, .45);
	} else log = addSnowCover(pbr("bark014", 1, { tint: 10127984 }).clone(), .45);
	M = {
		log,
		roof: addSnowCover(pbr("planks025c", .5, {
			tint: 7233100,
			metal: 0
		}).clone(), .95),
		plank: pbr("planks025c", .5, {
			tint: 16777215,
			metal: 0
		}),
		stone: addSnowCover(pbr("rock022", 1, { tint: 10131088 }), .5),
		fabric: new MeshStandardMaterial({
			color: 6969920,
			roughness: 1
		})
	};
	return M;
}
/** one log of the wall, `len` long along local x, centred at (cx, y, cz); along z when `alongZ` */
function logGeo(len, cx, y, cz, alongZ, seed) {
	const src = propModels.logwall?.geo;
	let g;
	if (src) g = src.clone();
	else {
		g = new CylinderGeometry(.5, .5, 1, 9);
		g.rotateZ(Math.PI / 2);
	}
	g.scale(len, DL * (.95 + seed % 3 * .04), DL);
	g.rotateX(seed * 1.7 % 6.28);
	if (alongZ) g.rotateY(Math.PI / 2);
	g.translate(cx, y, cz);
	return g;
}
function rowGeos(i) {
	const out = [];
	const yX = .32 + i * STEP, yZ = yX + STEP * .5;
	const lx = 4, lz = 3.4;
	out.push(logGeo(lx, 0, yX, -2.8 / 2, false, i * 4 + 1));
	if (i === 3) {
		out.push(logGeo(1.35, -3.4 / 2, yZ, -2.05 / 2, true, i * 4 + 2));
		out.push(logGeo(1.35, -3.4 / 2, yZ, 2.05 / 2, true, i * 4 + 5));
	} else out.push(logGeo(lz, -3.4 / 2, yZ, 0, true, i * 4 + 2));
	out.push(logGeo(lz, W / 2, yZ, 0, true, i * 4 + 3));
	if (yX - DL / 2 < DOOR_TOP) {
		out.push(logGeo(1.5, -2.5 / 2, yX, D / 2, false, i * 4 + 4));
		out.push(logGeo(1.5, 2.5 / 2, yX, D / 2, false, i * 4 + 6));
	} else out.push(logGeo(lx, 0, yX, D / 2, false, i * 4 + 4));
	return out;
}
/** build a hut centred on (x, z), turned by q quarter turns, raised to p (0 just the floor, 1 finished) */
function buildHut(x, z, q, p) {
	const m = mats();
	q = (Math.round(q) % 4 + 4) % 4;
	const ang = q * Math.PI / 2, ca = Math.round(Math.cos(ang)), sa = Math.round(Math.sin(ang));
	const toW = (lx, lz) => ({
		x: x + lx * ca + lz * sa,
		z: z - lx * sa + lz * ca
	});
	const hw = (q % 2 ? D : W) / 2, hd = (q % 2 ? W : D) / 2;
	let hi = -1e9, lo = 1e9;
	for (let i = 0; i <= 4; i++) for (let j = 0; j <= 4; j++) {
		const h = heightAt(x - hw - .4 + (hw * 2 + .8) * i / 4, z - hd - .4 + (hd * 2 + .8) * j / 4);
		hi = Math.max(hi, h);
		lo = Math.min(lo, h);
	}
	const g = new Group();
	g.position.set(x, hi + .1, z);
	g.rotation.y = ang;
	G.scene.add(g);
	const b = {
		name: "hut",
		group: g,
		minX: x - hw,
		maxX: x + hw,
		minZ: z - hd,
		maxZ: z + hd,
		hideMats: [],
		inside: false,
		windows: [],
		shelter: .55,
		lights: []
	};
	const o0 = g.position;
	const logUp = cloneHide(m.log, b);
	const foot = hi - lo + .45;
	boxMesh(3.85, foot, 3.25, m.stone, 0, -foot / 2 + .02, 0, g, o0);
	boxMesh(3.6, .2, 3, m.plank, 0, .07, 0, g, o0);
	const rows = [];
	for (let i = 0; i < ROWS; i++) {
		const geo = mergeGeometries(rowGeos(i), false);
		const mesh = new Mesh(geo ?? new BufferGeometry(), i >= 4 ? logUp : m.log);
		mesh.castShadow = true;
		mesh.receiveShadow = true;
		g.add(mesh);
		rows.push(mesh);
	}
	const roof = new Group();
	g.add(roof);
	const before = g.children.length;
	const roofHide = cloneHide(m.roof, b);
	gableRoof(b, 3.75, 3.1999999999999997, H, .55, roofHide, roofHide, o0);
	for (const c of g.children.slice(before)) roof.add(c);
	const inner = new Group();
	g.add(inner);
	{
		const bench = new Mesh(logGeo(1.6, .5, .42, -.95, false, 9), m.log);
		bench.castShadow = true;
		inner.add(bench);
		for (const sx of [-.15, 1.15]) {
			const st = new Mesh(new CylinderGeometry(.13, .15, .3, 8), m.log);
			st.position.set(sx, .3, -.95);
			inner.add(st);
		}
		boxMesh(1, .05, 1.7, m.fabric, -.95, .2, -.1, inner, o0);
	}
	g.traverse((c) => {
		if (c.isMesh) {
			c.castShadow = true;
			c.receiveShadow = true;
		}
	});
	const cols = [];
	const rect = (lx, lz, w, d) => {
		const c = toW(lx, lz);
		cols.push(addBox(c.x, c.z, q % 2 ? d : w, q % 2 ? w : d));
	};
	rect(0, -2.8 / 2, 4, .36);
	rect(-3.4 / 2, 0, .36, 3.4);
	rect(W / 2, 0, .36, 3.4);
	const fl = 1.5;
	rect(-.5 - fl / 2, D / 2, fl, .36);
	rect(1.25, D / 2, fl, .36);
	const floor = {
		minX: b.minX + .15,
		maxX: b.maxX - .15,
		minZ: b.minZ + .15,
		maxZ: b.maxZ - .15,
		y: o0.y + .17
	};
	floors.push(floor);
	for (const pk of pickups) if (pk.pos.x > b.minX - .3 && pk.pos.x < b.maxX + .3 && pk.pos.z > b.minZ - .3 && pk.pos.z < b.maxZ + .3) {
		pk.obj.position.y = floor.y;
		pk.glow.position.y = floor.y + .3;
	}
	const under = clearUnder(b.minX - .4, b.maxX + .4, b.minZ - .4, b.maxZ + .4);
	refreshSnowArea(b.minX - 1.5, b.minZ - 1.5, b.maxX + 1.5, b.maxZ + 1.5);
	const h = {
		x,
		z,
		q,
		p: 0,
		done: false,
		b,
		rows,
		roof,
		inner,
		cols,
		floor,
		under,
		hw,
		hd
	};
	huts.push(h);
	setProgress(h, p);
	return h;
}
/** how far up the hut is: the rows of logs, then the roof, then it is finished and keeps out the wind */
function setProgress(h, p) {
	h.p = Math.max(0, Math.min(1, p));
	const k = h.p * 9;
	h.rows.forEach((r, i) => {
		r.visible = k >= i + 1 - .001;
	});
	h.roof.visible = k >= 7.999;
	h.inner.visible = h.p >= .5;
	const done = h.p >= .999;
	if (done !== h.done) {
		h.done = done;
		if (done) {
			if (!buildings.includes(h.b)) buildings.push(h.b);
		} else {
			setCutaway(h.b, false);
			const i = buildings.indexOf(h.b);
			if (i >= 0) buildings.splice(i, 1);
		}
	}
}
function removeHut(h) {
	setCutaway(h.b, false);
	h.b.group.removeFromParent();
	for (const c of h.cols) c.active = false;
	const i = buildings.indexOf(h.b);
	if (i >= 0) buildings.splice(i, 1);
	const f = floors.indexOf(h.floor);
	if (f >= 0) floors.splice(f, 1);
	restoreUnder(h.under);
	refreshSnowArea(h.b.minX - 1.5, h.b.minZ - 1.5, h.b.maxX + 1.5, h.b.maxZ + 1.5);
	const k = huts.indexOf(h);
	if (k >= 0) huts.splice(k, 1);
}
/** a lit fire close to this hut (by the door or along a wall) */
function hutFire(bb) {
	const b = bb;
	if (b.minX === void 0 || b.maxX === void 0 || b.minZ === void 0 || b.maxZ === void 0) return false;
	const cx = (b.minX + b.maxX) / 2, cz = (b.minZ + b.maxZ) / 2;
	return fires.some((f) => f.fuel > 0 && Math.hypot(f.pos.x - cx, f.pos.z - cz) < 5.5);
}
function hutDist(h, x, z) {
	const dx = Math.max(0, Math.abs(x - h.x) - h.hw), dz = Math.max(0, Math.abs(z - h.z) - h.hd);
	return Math.hypot(dx, dz);
}
/** the logs lying together near the player: the biggest group within 4 m of one another */
function findPile(r = 6) {
	const near = logs.filter((l) => l.state === "ground" && Math.hypot(l.pos.x - P.pos.x, l.pos.z - P.pos.z) < r);
	let best = [];
	for (const c of near) {
		const grp = logs.filter((l) => l.state === "ground" && Math.hypot(l.pos.x - c.pos.x, l.pos.z - c.pos.z) < 4);
		if (grp.length > best.length) best = grp;
	}
	if (!best.length) return null;
	const cx = best.reduce((a, l) => a + l.pos.x, 0) / best.length, cz = best.reduce((a, l) => a + l.pos.z, 0) / best.length;
	best.sort((a, b) => Math.hypot(a.pos.x - cx, a.pos.z - cz) - Math.hypot(b.pos.x - cx, b.pos.z - cz));
	return {
		logs: best,
		x: cx,
		z: cz
	};
}
var placing = null;
var work = null;
var confirmT = 0;
var _cols = [];
function siteProblem(x, z, q, px, pz) {
	const hw = (q % 2 ? D : W) / 2 + OVER, hd = (q % 2 ? W : D) / 2 + OVER;
	if (Math.hypot(x - px, z - pz) > 14) return "Troppo lontano dai tronchi";
	let hi = -1e9, lo = 1e9;
	for (let i = 0; i <= 4; i++) for (let j = 0; j <= 4; j++) {
		const sx = x - hw + hw * 2 * i / 4, sz = z - hd + hd * 2 * j / 4;
		const h = heightAt(sx, sz);
		hi = Math.max(hi, h);
		lo = Math.min(lo, h);
		if (waterDepth(sx, sz) > .03 || onRiver(sx, sz)) return "Non si può costruire sull'acqua o sul ghiaccio";
		if (liftAt(sx, sz) > .6) return "Sulla roccia non si può costruire";
	}
	if (hi - lo > 1.1) return "Il terreno è troppo in pendenza";
	for (const t of trees) if (t.alive && Math.abs(t.x - x) < hw + .3 && Math.abs(t.z - z) < hd + .3) return "Ci sono alberi in mezzo";
	for (const c of query(x, z, Math.max(hw, hd) + 1, _cols)) if (c.kind === "c") {
		if (c.tag === "tree") continue;
		const dx = Math.max(0, Math.abs(c.x - x) - hw), dz = Math.max(0, Math.abs(c.z - z) - hd);
		if (Math.hypot(dx, dz) < c.r) return c.tag === "rock" ? "Ci sono rocce in mezzo" : "C'è qualcosa in mezzo";
	} else if (c.minX < x + hw && c.maxX > x - hw && c.minZ < z + hd && c.maxZ > z - hd) return "C'è una costruzione in mezzo";
	for (const b of buildings) if (b.minX < x + hw + .5 && b.maxX > x - hw - .5 && b.minZ < z + hd + .5 && b.maxZ > z - hd - .5) return "C'è una costruzione in mezzo";
	for (const h of huts) if (Math.abs(h.x - x) < h.hw + hw + .5 && Math.abs(h.z - z) < h.hd + hd + .5) return "C'è una costruzione in mezzo";
	if (Math.abs(car.pos.x - x) < hw + 2 && Math.abs(car.pos.z - z) < hd + 2) return "Il fuoristrada è in mezzo";
	return "";
}
function makeGhost() {
	const g = new Group();
	const mat = new MeshBasicMaterial({
		color: 8050842,
		transparent: true,
		opacity: .22,
		depthWrite: false,
		fog: false
	});
	const line = new LineBasicMaterial({
		color: 10154168,
		transparent: true,
		opacity: .9,
		fog: false
	});
	const box = new BoxGeometry(4, 3.052, 3.4);
	box.translate(0, 3.052 / 2, 0);
	g.add(new Mesh(box, mat));
	g.add(new LineSegments(new EdgesGeometry(box), line));
	const sh = new Shape();
	sh.moveTo(-.45, 0);
	sh.lineTo(.45, 0);
	sh.lineTo(0, .7);
	sh.closePath();
	const arrow = new Mesh(new ShapeGeometry(sh), mat.clone());
	arrow.material.opacity = .7;
	arrow.material.side = 2;
	arrow.rotation.x = -Math.PI / 2;
	arrow.position.set(0, .08, 1.95);
	g.add(arrow);
	g.renderOrder = 5;
	G.scene.add(g);
	return {
		g,
		mat,
		line
	};
}
function startHutPlacing() {
	if (!G.inv.count("hammer")) {
		notify("Ti serve un martello: crealo con pietra, rametti e un pezzo di corda.", "bad");
		return false;
	}
	const pile = findPile(7);
	if (!pile || pile.logs.length < 5) {
		notify(`Raggruppa 5 tronchi nello stesso punto.`, "bad");
		return false;
	}
	if (P.carrying || P.inCar || G.insideB) return false;
	const gh = makeGhost();
	placing = {
		q: (Math.round((P.heading + Math.PI) / (Math.PI / 2)) % 4 + 4) % 4,
		px: pile.x,
		pz: pile.z,
		ghost: gh.g,
		mat: gh.mat,
		line: gh.line,
		why: "",
		x: P.pos.x,
		z: P.pos.z
	};
	notify("Scegli dove costruire la baracca: cammina per spostarla, R per girarla, E per confermare.", "info");
	return true;
}
function stopPlacing() {
	if (!placing) return;
	placing.ghost.removeFromParent();
	placing = null;
}
var hammerObj = null;
function handHammer(on) {
	if (!hammerObj && P.model) {
		const rh = findBone(P.model, "RightHand");
		if (rh) {
			const inv = 1 / (rh.getWorldScale(new Vector3()).x || 1);
			hammerObj = makeHammerMesh();
			hammerObj.scale.setScalar(inv);
			hammerObj.position.set(0, .06 * inv, .02 * inv);
			hammerObj.rotation.set(0, 0, Math.PI / 2);
			rh.add(hammerObj);
		}
	}
	if (hammerObj) hammerObj.visible = on;
	if (P.axe) P.axe.visible = !on && G.held === "axe";
	if (P.rifle) P.rifle.visible = !on && G.held === "rifle";
}
function startWork(h, dir) {
	if (!G.inv.count("hammer")) {
		notify("Ti serve un martello: crealo con pietra, rametti e un pezzo di corda.", "bad");
		return;
	}
	if (G.torchLit) {
		G.torchLit = false;
		if (P.torch) P.torch.visible = false;
	}
	work = {
		h,
		dir,
		t: .15,
		hit: -1
	};
	if (dir < 0 && h.done) setProgress(h, .998999);
	handHammer(true);
}
function stopWork(msg) {
	if (!work) return;
	work = null;
	P.lock = 0;
	handHammer(false);
	if (msg) notify(msg, "info");
}
function blow() {
	if (!work) return;
	const h = work.h;
	sfx.chop();
	sfx.thump();
	P.noise = .6;
	const cx = MathUtils.clamp(P.pos.x, h.x - h.hw, h.x + h.hw), cz = MathUtils.clamp(P.pos.z, h.z - h.hd, h.z + h.hd);
	const y = h.b.group.position.y + .4 + Math.min(1.6, h.p * 2);
	for (let i = 0; i < 7; i++) G.smoke.emit({
		x: cx,
		y,
		z: cz,
		vx: (Math.random() - .5) * 2.4,
		vy: .5 + Math.random() * 2,
		vz: (Math.random() - .5) * 2.4,
		grav: 8,
		max: .6,
		s0: .06,
		s1: .03,
		r: .75,
		g: .6,
		b: .4,
		a: 1,
		drag: .5
	});
	G.smoke.emit({
		x: cx,
		y: y + .3,
		z: cz,
		vy: .4,
		max: 1.2,
		s0: .3,
		s1: 1,
		r: .95,
		g: .97,
		b: 1,
		a: .35,
		drag: .8
	});
	setProgress(h, h.p + work.dir / (work.dir > 0 ? 14 : 7));
	G.stats.stamina = Math.max(0, G.stats.stamina - 2.2);
	if (work.dir > 0 && h.done) {
		stopWork();
		sfx.craft();
		notify("Baracca finita! Dentro il vento non ti raggiunge; un fuoco acceso vicino ti scalda di più.", "good");
		if (!G.flags.hut) {
			G.flags.hut = true;
			G.flags.shelter = true;
			tesana.gameplay.checkpoint({ levelId: "valle" });
		}
	} else if (work.dir < 0 && h.p <= .001) {
		stopWork();
		takeDown(h);
	}
}
/** the hut comes down: some logs come back whole, the broken ones give sticks */
function takeDown(h) {
	const ang = h.q * Math.PI / 2, fx = Math.sin(ang), fz = Math.cos(ang), half = h.q % 2 ? h.hw : h.hd;
	for (let i = 0; i < 3; i++) {
		const sx = Math.cos(ang) * (i - 1) * .8, sz = -Math.sin(ang) * (i - 1) * .8;
		const l = spawnLog(h.x + fx * (half + 1.6) + sx, h.z + fz * (half + 1.6) + sz, ang);
		l.obj.position.y += .6 + i * .25;
		l.obj.rotation.set(0, ang, 0, "YZX");
		launchLog(l, fx * .4, .2, fz * .4);
	}
	const sticks = 4;
	spawnPickup("stick", sticks, h.x + fx * (half + .7) - Math.cos(ang) * 1.9, h.z + fz * (half + .7) + Math.sin(ang) * 1.9);
	removeHut(h);
	sfx.thump();
	notify(`Baracca smontata: recuperi 3 tronchi e ${sticks} rametti.`, "good");
}
function buildBusy() {
	return !!placing || !!work;
}
/** Esc while choosing a spot or hammering */
function cancelBuild() {
	if (placing) {
		stopPlacing();
		notify("Costruzione annullata.", "info");
	}
	if (work) stopWork();
}
/** E: hammer an unfinished hut you stand by */
function buildPrimary(score) {
	let best = null, bd = 2.2;
	for (const h of huts) {
		if (h.done) continue;
		const d = hutDist(h, P.pos.x, P.pos.z);
		if (d < bd) {
			bd = d;
			best = h;
		}
	}
	if (!best) return null;
	const h = best;
	return {
		label: G.inv.count("hammer") > 0 ? `Martella la baracca (${Math.round(h.p * 100)}%)` : "Baracca da finire — serve un martello",
		d: score(h.x, h.z) - 1.5,
		run: () => startWork(h, 1)
	};
}
/** B: build from the logs gathered here, or take a hut down */
function buildSecondary() {
	if (P.carrying || P.inCar) return null;
	for (const h of huts) {
		if (hutDist(h, P.pos.x, P.pos.z) > 1.6) continue;
		if (!G.inv.count("hammer")) return {
			label: "Smonta la baracca — serve un martello",
			run: () => notify("Per smontarla ti serve un martello.", "bad")
		};
		return {
			label: confirmT > 0 ? "Premi ancora per smontarla" : "Smonta la baracca",
			run: () => {
				if (confirmT <= 0) {
					confirmT = 4;
					notify(`Premi ancora B per smontare la baracca: recuperi 3 tronchi e 4 rametti.`, "info");
					return;
				}
				confirmT = 0;
				startWork(h, -1);
			}
		};
	}
	const pile = findPile(4.5);
	if (!pile) return null;
	const n = pile.logs.length;
	if (n >= 5) {
		if (G.insideB) return null;
		if (!G.inv.count("hammer")) return {
			label: `Costruisci una baracca (5 tronchi) — serve un martello`,
			run: () => notify("Crea un martello nel crafting: 1 pietra, 2 rametti e 1 pezzo di corda.", "bad")
		};
		return {
			label: `Costruisci una baracca (5 tronchi)`,
			run: () => {
				startHutPlacing();
			}
		};
	}
	if (n >= 2) return {
		label: "",
		run: () => {},
		hint: `Tronchi raggruppati: ${n}/5 per una baracca`
	};
	return null;
}
/** while choosing the spot or hammering, this drives the player; returns the prompts to show */
function updateBuild(dt, mv) {
	confirmT = Math.max(0, confirmT - dt);
	if (placing) {
		const pl = placing;
		if (take("rotate")) {
			pl.q = (pl.q + 1) % 4;
			sfx.click();
		}
		const fx = Math.sin(P.heading), fz = Math.cos(P.heading);
		const ex = (pl.q % 2 ? D : W) / 2 + OVER, ez = (pl.q % 2 ? W : D) / 2 + OVER;
		const dist = Math.min(ex / Math.max(Math.abs(fx), .001), ez / Math.max(Math.abs(fz), .001)) + .8;
		const tx = P.pos.x + fx * dist, tz = P.pos.z + fz * dist;
		pl.x += (tx - pl.x) * Math.min(1, dt * 10);
		pl.z += (tz - pl.z) * Math.min(1, dt * 10);
		const hw = (pl.q % 2 ? D : W) / 2 + OVER, hd = (pl.q % 2 ? W : D) / 2 + OVER;
		let hi = -1e9;
		for (let i = 0; i <= 2; i++) for (let j = 0; j <= 2; j++) hi = Math.max(hi, heightAt(pl.x - hw + hw * i, pl.z - hd + hd * j));
		pl.ghost.position.set(pl.x, hi + .1, pl.z);
		pl.ghost.rotation.y = pl.q * Math.PI / 2;
		pl.why = siteProblem(pl.x, pl.z, pl.q, pl.px, pl.pz);
		const ok = !pl.why;
		pl.mat.color.set(ok ? 8050842 : 14704714);
		pl.line.color.set(ok ? 10154168 : 16747120);
		pl.ghost.children[2].material.color.set(ok ? 10154168 : 16747120);
		const e1 = take("interact"), e2 = take("attack");
		if (e1 || e2) {
			if (!ok) {
				notify(pl.why, "bad");
				sfx.click();
			} else {
				const pile = findPile(16);
				const use = pile ? pile.logs.filter((l) => Math.hypot(l.pos.x - pl.px, l.pos.z - pl.pz) < 6).slice(0, 5) : [];
				if (use.length < 5) {
					stopPlacing();
					notify("I tronchi non sono più tutti lì.", "bad");
					return {
						prompt: "",
						prompt2: ""
					};
				}
				for (const l of use) {
					G.smoke.emit({
						x: l.pos.x,
						y: l.pos.y + .2,
						z: l.pos.z,
						vy: .6,
						max: 1.4,
						s0: .5,
						s1: 1.6,
						r: .95,
						g: .97,
						b: 1,
						a: .4,
						drag: .8
					});
					l.obj.removeFromParent();
					const i = logs.indexOf(l);
					if (i >= 0) logs.splice(i, 1);
				}
				for (const l of logs) if (l.state === "ground" && Math.hypot(l.pos.x - pl.x, l.pos.z - pl.z) < 5) wakeLog(l);
				const x = pl.x, z = pl.z, q = pl.q;
				stopPlacing();
				const h = buildHut(x, z, q, 0);
				sfx.thump();
				P.heading = Math.atan2(h.x - P.pos.x, h.z - P.pos.z);
				startWork(h, 1);
				notify("Martella per alzare le pareti. Se ti muovi ti fermi: premi E vicino al cantiere per riprendere.", "info");
			}
		}
		return {
			prompt: ok ? "Costruisci qui" : pl.why,
			prompt2: "R gira la baracca · cammina per spostarla · Esc annulla"
		};
	}
	if (work) {
		const w = work, h = w.h;
		take("attack");
		if (take("interact")) {
			stopWork(w.dir > 0 ? "Ti fermi. Premi E vicino al cantiere per riprendere." : "Ti fermi.");
			return null;
		}
		if (Math.hypot(mv.x, mv.y) > .25 || P.carrying || P.inCar || G.uiOpen || hutDist(h, P.pos.x, P.pos.z) > 3 || !huts.includes(h)) {
			stopWork();
			return null;
		}
		if (G.stats.stamina < 4) {
			stopWork("Sei troppo stanco: riposa un attimo e riprendi.");
			return null;
		}
		const cx = MathUtils.clamp(P.pos.x, h.x - h.hw, h.x + h.hw), cz = MathUtils.clamp(P.pos.z, h.z - h.hd, h.z + h.hd);
		if (Math.hypot(cx - P.pos.x, cz - P.pos.z) > .2) P.heading = Math.atan2(cx - P.pos.x, cz - P.pos.z);
		P.speed = 0;
		P.lock = .2;
		w.t -= dt;
		if (w.t <= 0) {
			w.t = .68;
			P.anim.oneShot("Chop", .1, 1.55);
			w.hit = .36;
		}
		if (w.hit > 0) {
			w.hit -= dt;
			if (w.hit <= 0) blow();
		}
		const pct = Math.round(h.p * 100);
		return {
			prompt: w.dir > 0 ? `Martelli la baracca… ${pct}%` : `Smonti la baracca… ${100 - pct}%`,
			prompt2: "E o un passo per fermarti"
		};
	}
	return null;
}
var noop = new Proxy({}, { get: () => () => void 0 });
var tesana = { get gameplay() {
	return window.Tesana?.gameplay ?? noop;
} };
var P = {
	obj: new Group(),
	model: null,
	anim: null,
	pos: new Vector3(),
	heading: Math.PI * .8,
	speed: 0,
	carrying: null,
	inCar: false,
	lock: 0,
	actT: 0,
	pendingHit: null,
	stepD: 0,
	stepSide: 0,
	breathT: 0,
	noise: 0,
	axe: null,
	torch: null,
	rifle: null,
	flame: null,
	hitCool: 0,
	dead: false,
	wakeT: 0,
	prompt: "",
	prompt2: "",
	prompt3: "",
	aim: new Vector3(),
	wolfT: 70,
	ice: new Vector2(),
	bones: {},
	fat: 0,
	angVel: 0,
	accel: 0,
	prevSpeed: 0,
	lean: 0,
	roll: 0,
	stumble: 0,
	lastPhase: 0,
	forceBase: null,
	turnV: 0,
	inX: 0,
	inY: 0,
	stagW: 0,
	bleed: 0,
	dripT: 0,
	bleedCause: ""
};
var GAIT = {
	Walk: {
		nat: 1.6,
		off: .26,
		cyc: 1
	},
	Jog: {
		nat: 3.2,
		off: .9,
		cyc: 1
	},
	Sprint: {
		nat: 4.8,
		off: .21,
		cyc: 1
	},
	Carry: {
		nat: 1,
		off: 0,
		cyc: 1
	},
	Stagger: {
		nat: 1.2,
		off: .4,
		cyc: 3
	},
	DeepWalk: {
		nat: .65,
		off: .45,
		cyc: 2
	}
};
var _q$3 = new Quaternion();
var _pq = new Quaternion();
var _ax = new Vector3();
var _v = new Vector3();
/** rotate a bone by a world-space axis/angle on top of the animated pose */
function rotBone(b, axis, ang) {
	if (!b || !b.parent || Math.abs(ang) < 1e-4) return;
	b.parent.getWorldQuaternion(_pq);
	_q$3.setFromAxisAngle(axis, ang);
	const inv = _pq.clone().invert();
	b.quaternion.premultiply(inv.multiply(_q$3).multiply(_pq));
}
/** locomotion blend space: idle -> walk -> jog -> sprint, gait clips share one phase */
function locomotion(s, fat) {
	const a = P.anim, st = G.stats;
	if (P.forceBase) {
		a.blend({ [P.forceBase]: 1 }, .35);
		a.phaseRate = 0;
		return;
	}
	const idle = G.held === "rifle" ? "Aim" : G.torchLit ? "Torch" : fat > .55 || st.warmth < 20 ? "Tired" : "Idle";
	const w = {};
	if (P.carrying) {
		w.Carry = 1;
		a.phaseRate = s > .08 ? Math.min(1.5, Math.max(.55, s / GAIT.Carry.nat)) / (a.acts.Carry?.getClip().duration ?? 2) * (1 - .15 * fat) : 0;
		a.blend(w, .25);
		return;
	}
	const anchors = [
		[idle, 0],
		["Walk", 1.35],
		["Jog", 3],
		["Sprint", 5.2]
	];
	let i = 0;
	while (i < anchors.length - 2 && s > anchors[i + 1][1]) i++;
	const [na, sa] = anchors[i], [nb, sb] = anchors[i + 1];
	let t = Math.min(1, Math.max(0, (s - sa) / (sb - sa)));
	t = t * t * (3 - 2 * t);
	w[na] = (w[na] ?? 0) + 1 - t;
	w[nb] = (w[nb] ?? 0) + t;
	const moving = Math.min(1, s / .5);
	const deepW = a.acts.DeepWalk ? Math.min(1, Math.max(0, ((G.snowEff ?? 0) - .42) / .14)) * moving : 0;
	const stagW = a.acts.Stagger ? Math.min(1, Math.max(0, (fat - .45) / .35)) * moving * (1 - deepW) : 0;
	P.stagW = stagW;
	if (deepW > 0 && w[idle]) {
		const iw = w[idle] * deepW * Math.min(1, s / .35);
		w[idle] -= iw;
		w.DeepWalk = (w.DeepWalk ?? 0) + iw;
	}
	for (const k of [
		"Walk",
		"Jog",
		"Sprint"
	]) {
		const wk = w[k];
		if (!wk) continue;
		const kk = k === "Sprint" ? .6 : 1;
		w[k] = wk * (1 - (deepW + stagW) * kk);
		if (deepW) w.DeepWalk = (w.DeepWalk ?? 0) + wk * deepW * kk;
		if (stagW) w.Stagger = (w.Stagger ?? 0) + wk * stagW * kk;
	}
	let rate = 0, gw = 0;
	for (const k of [
		"Walk",
		"Jog",
		"Sprint",
		"DeepWalk",
		"Stagger"
	]) {
		const wk = w[k] ?? 0;
		if (!wk) continue;
		const clip = a.acts[k]?.getClip();
		if (!clip) continue;
		const g = GAIT[k];
		rate += wk * (Math.min(1.6, Math.max(.55, s / g.nat)) * g.cyc / clip.duration);
		gw += wk;
	}
	if (gw > 0) rate /= gw;
	else rate = 0;
	a.phaseRate = rate * (1 - .12 * fat);
	a.blend(w, s < .3 ? .35 : .2);
}
function createPlayer() {
	const m = spawnChar("hero");
	P.model = m;
	P.obj.add(m);
	G.scene.add(P.obj);
	P.anim = new Anim(m, clips.hero ?? {});
	P.anim.sync = [
		"Walk",
		"Jog",
		"Sprint",
		"Carry",
		"Stagger",
		"DeepWalk"
	];
	for (const k in GAIT) {
		P.anim.syncOff[k] = GAIT[k].off;
		P.anim.syncCyc[k] = GAIT[k].cyc;
	}
	P.anim.play("Idle");
	for (const b of [
		"Hips",
		"Spine",
		"Chest",
		"UpperChest",
		"Neck",
		"Head",
		"LeftFoot",
		"RightFoot"
	]) P.bones[b] = findBone(m, b);
	P.anim.guard([
		"Hips",
		"Spine",
		"Chest",
		"UpperChest",
		"Neck",
		"Head"
	].map((k) => P.bones[k]));
	const s = POI.start;
	P.pos.set(s.x, heightAt(s.x, s.z), s.z);
	const rh = findBone(m, "RightHand"), lh = findBone(m, "LeftHand");
	const inv = (b) => 1 / (b.getWorldScale(new Vector3()).x || 1);
	if (rh) {
		const axe = new Group();
		const handle = new Mesh(new CylinderGeometry(.018, .022, .55, 6), new MeshStandardMaterial({
			color: 6965802,
			roughness: .8
		}));
		handle.position.y = .12;
		axe.add(handle);
		const head = new Mesh(new BoxGeometry(.03, .09, .17), new MeshStandardMaterial({
			color: 9079434,
			metalness: .9,
			roughness: .35
		}));
		head.position.set(0, .36, .05);
		axe.add(head);
		axe.scale.setScalar(inv(rh));
		axe.position.set(0, .06 * inv(rh), .02 * inv(rh));
		axe.rotation.set(0, 0, Math.PI / 2);
		rh.add(axe);
		P.axe = axe;
		const rifle = new Group();
		const stock = new Mesh(new BoxGeometry(.05, .08, .5), new MeshStandardMaterial({
			color: 4861984,
			roughness: .7
		}));
		const barrel = new Mesh(new CylinderGeometry(.015, .015, .6, 6), new MeshStandardMaterial({
			color: 2236962,
			metalness: .9,
			roughness: .3
		}));
		barrel.rotation.x = Math.PI / 2;
		barrel.position.set(0, .02, .5);
		rifle.add(stock, barrel);
		rifle.scale.setScalar(inv(rh));
		rifle.rotation.set(0, 0, Math.PI / 2);
		rifle.visible = false;
		rh.add(rifle);
		P.rifle = rifle;
	}
	if (lh) {
		const t = new Group();
		const stick = new Mesh(new CylinderGeometry(.02, .025, .45, 6), new MeshStandardMaterial({ color: 5913120 }));
		stick.position.y = .1;
		t.add(stick);
		const rag = new Mesh(new CylinderGeometry(.04, .035, .1, 6), new MeshStandardMaterial({
			color: 2760728,
			emissive: 16734736,
			emissiveIntensity: 1.5
		}));
		rag.position.y = .33;
		rag.name = "rag";
		t.add(rag);
		t.scale.setScalar(inv(lh));
		t.rotation.set(0, 0, -Math.PI / 2);
		t.visible = false;
		lh.add(t);
		P.torch = t;
	}
	P.flame = G.lights.add(new Vector3(), 16751178, 6, 13, 1.3);
	P.flame.on = false;
	G.inv.add("axe", 1);
	P.wakeT = 4.5;
	P.lock = 4.5;
	P.anim.oneShot("Wake", .01, .6);
}
var tmpCols = [];
var fwd = new Vector3();
var right = new Vector3();
function camAxes() {
	fwd.set(-1, 0, -1).normalize();
	right.set(1, 0, -1).normalize();
}
function hurt(d, cause) {
	if (P.dead || G.mode !== "play") return;
	const armor = G.worn.jacket?.id === "fur" ? .8 : 1;
	G.stats.hp -= d * armor;
	G.flash = .6;
	G.shake = .35;
	sfx.hurt();
	if (!P.inCar && P.lock <= .1) P.anim.oneShot("Hit", .08, 1.4);
	if (P.carrying) dropLog();
	if (G.stats.hp <= 0) die(cause);
}
/** a wound that bleeds (a bullet or an axe): the blow, then health running out until it is bandaged */
function wound(d, bleed, cause, zone) {
	if (P.dead || G.mode !== "play") return;
	P.bleedCause = cause;
	hurt(zone === "head" ? d : d, cause);
	if (P.dead) return;
	if (bleed > 0) {
		const was = P.bleed;
		P.bleed = Math.min(4, P.bleed + bleed);
		if (was === 0) notify(P.bleed > .8 ? "Ferita grave: stai perdendo molto sangue! Usa subito una benda." : "Sei ferito e sanguini. Usa una benda.", "bad");
	}
	for (let k = 0; k < 3; k++) bloodDrop(P.pos.x + (Math.random() - .5) * .8, P.pos.z + (Math.random() - .5) * .8, .06 + Math.random() * .08);
}
function die(cause) {
	if (P.dead) return;
	P.dead = true;
	G.stats.hp = 0;
	G.deathCause = cause;
	P.bleed = 0;
	if (P.inCar) exitCar();
	P.anim.oneShot("Death", .1, 1, true);
	G.mode = "dead";
	tesana.gameplay.death({
		levelId: "valle",
		x: Math.round(P.pos.x),
		y: Math.round(P.pos.z)
	});
	tesana.gameplay.levelFail("valle", cause);
	window.dispatchEvent(new CustomEvent("dead"));
}
function giveItem(id, n = 1, dur) {
	const left = G.inv.add(id, n, dur);
	if (left > 0) {
		spawnPickup(id, left, P.pos.x + .6, P.pos.z + .6, dur);
		notify("Zaino pieno: " + ITEMS[id].name + " a terra.", "bad");
	}
	if (n - left > 0) notify(`+${n - left} ${ITEMS[id].name}`, "good");
	if (id === "backpack") useBackpack();
	if (id === "raw" && !G.flags.rawWarn) {
		G.flags.rawWarn = true;
		notify("L'odore della carne cruda attira i lupi. Cuocila presto.", "bad");
	}
}
function useBackpack() {
	if (G.inv.w >= 8) return;
	G.inv.remove("backpack", 1);
	G.inv.resize(8, 6);
	notify("Zaino grande: più spazio!", "good");
}
function useStack(s) {
	const d = ITEMS[s.id];
	const st = G.stats;
	if (d.wear) return wear(s);
	if (s.id === "torch") {
		toggleTorch();
		return true;
	}
	if (s.id === "rifle") {
		setHeld("rifle");
		return true;
	}
	if (s.id === "axe") {
		setHeld("axe");
		return true;
	}
	if (s.id === "backpack") {
		useBackpack();
		return true;
	}
	if (d.use === "eat") {
		st.food = Math.min(100, st.food + (s.id === "cooked" ? 45 : 30));
		if (s.id === "can") st.water = Math.min(100, st.water + 5);
		P.anim.oneShot("Eat", .15, 1.3);
		P.lock = 1.2;
	} else if (d.use === "drink") {
		st.water = Math.min(100, st.water + (s.id === "tea" ? 30 : 40));
		if (s.id === "tea") {
			st.warmth = Math.min(100, st.warmth + 25);
			st.hp = Math.min(100, st.hp + 8);
		}
		P.anim.oneShot("Eat", .15, 1.3);
		P.lock = 1.2;
	} else if (d.use === "heal") {
		if (st.hp >= 100 && P.bleed <= 0) {
			notify("Non sei ferito.");
			return false;
		}
		if (P.bleed > 0) notify("Hai fermato il sangue.", "good");
		P.bleed = 0;
		st.hp = Math.min(100, st.hp + 30);
		P.anim.oneShot("Bandage", .15, 1.5);
		P.lock = 1.5;
	} else if (d.use === "place") {
		spawnSnare(P.pos.x + Math.sin(P.heading) * 1.2, P.pos.z + Math.cos(P.heading) * 1.2);
		notify("Trappola piazzata. Torna più tardi.", "good");
	} else if (s.id === "raw") {
		st.food = Math.min(100, st.food + 12);
		st.hp -= 6;
		notify("Carne cruda... ti senti male.", "bad");
	} else return false;
	s.n--;
	if (s.n <= 0) G.inv.items.splice(G.inv.items.indexOf(s), 1);
	sfx.pick();
	return true;
}
function wear(s) {
	const d = ITEMS[s.id];
	const slot = d.wear;
	const cur = G.worn[slot];
	G.inv.items.splice(G.inv.items.indexOf(s), 1);
	G.worn[slot] = s;
	if (cur) giveItem(cur.id, 1);
	notify(`Indossi: ${d.name}`, "good");
	sfx.pick();
	return true;
}
function unwear(slot) {
	const s = G.worn[slot];
	if (!s) return;
	if (G.inv.add(s.id, 1) === 0) G.worn[slot] = null;
	else notify("Nessuno spazio nello zaino.", "bad");
}
function dropStack(s, from = G.inv) {
	from.items.splice(from.items.indexOf(s), 1);
	if (s.id === "axe" && G.held === "axe") setHeld("none");
	if (s.id === "rifle" && G.held === "rifle") setHeld(G.inv.count("axe") ? "axe" : "none");
	if (s.id === "torch" && G.torchLit && !G.inv.count("torch")) toggleTorch(false);
	const a = P.heading;
	spawnPickup(s.id, s.n, P.pos.x + Math.sin(a) * .9, P.pos.z + Math.cos(a) * .9, s.dur);
}
function setHeld(h) {
	if (h === "rifle" && !G.inv.count("rifle")) {
		notify("Non hai un fucile.");
		return;
	}
	if (h === "axe" && !G.inv.count("axe")) {
		notify("Non hai l'ascia.");
		return;
	}
	G.held = h;
	if (P.axe) P.axe.visible = h === "axe";
	if (P.rifle) P.rifle.visible = h === "rifle";
}
function toggleTorch(force) {
	if (force ?? !G.torchLit) {
		if (!G.inv.count("torch") && G.torchFuel <= 0) {
			notify("Non hai torce. Creane una: 1 rametto + 1 stoffa.");
			return;
		}
		if (G.torchFuel <= 0) {
			G.inv.remove("torch", 1);
			G.torchFuel = 100;
		}
		G.torchLit = true;
		sfx.ignite();
	} else G.torchLit = false;
	if (P.torch) P.torch.visible = G.torchLit;
}
function nearFireObj() {
	return fires.find((f) => f.fuel > 0 && f.pos.distanceTo(P.pos) < 3.2);
}
function nearLogs(r = 7) {
	return logs.filter((l) => l.state === "ground" && l.pos.distanceTo(P.pos) < r);
}
function canCraft(r) {
	for (const k in r.needs) if (G.inv.count(k) < r.needs[k]) return false;
	if (r.fire && !nearFireObj()) return false;
	for (const t of r.tools ?? []) if (!G.inv.count(t)) return false;
	if (r.outdoor && (G.insideB || P.inCar)) return false;
	if (r.logs && nearLogs().length < r.logs) return false;
	if (r.special === "sharpen" && (!G.inv.count("axe") || G.axeDur >= 100)) return false;
	if (r.special === "repairaxe" && !G.inv.count("axe")) return false;
	if (r.place && (P.inCar || G.insideB)) return false;
	return true;
}
function craft(r) {
	if (!canCraft(r)) return false;
	if (r.out && G.inv.freeSpot(r.out[0]) === null && !G.inv.items.some((i) => i.id === r.out[0] && i.n < ITEMS[i.id].stack)) {}
	if (r.special === "hut") return startHutPlacing();
	if (r.special === "firegame") {
		const fx0 = P.pos.x + Math.sin(P.heading) * 1.6, fz0 = P.pos.z + Math.cos(P.heading) * 1.6;
		if (huts.some((h) => hutDist(h, fx0, fz0) < .6)) {
			notify("Accendi il fuoco fuori dalla baracca, vicino all'ingresso.", "bad");
			return false;
		}
		startFireGame(r.needs, fx0, fz0, () => {
			spawnFire(fx0, fz0);
			sfx.ignite();
			if (!G.flags.fire) {
				G.flags.fire = true;
				notify("Il falò arde. Avvicinati per scaldarti.", "good");
				tesana.gameplay.checkpoint({ levelId: "valle" });
			}
		});
		return true;
	}
	for (const k in r.needs) G.inv.remove(k, r.needs[k]);
	if (r.out) giveItem(r.out[0], r.out[1], r.out[0] === "torch" ? 100 : void 0);
	const fx = P.pos.x + Math.sin(P.heading) * 1.8, fz = P.pos.z + Math.cos(P.heading) * 1.8;
	if (r.place === "shelter") {
		const used = nearLogs().slice(0, r.logs);
		for (const l of used) {
			G.scene.remove(l.obj);
			logs.splice(logs.indexOf(l), 1);
		}
		spawnShelter(fx, fz, P.heading + Math.PI);
		if (!G.flags.shelter) {
			G.flags.shelter = true;
			notify("Riparo costruito: qui il vento non ti raggiunge.", "good");
			tesana.gameplay.checkpoint({ levelId: "valle" });
		}
	}
	if (r.special === "sharpen") {
		G.axeDur = Math.min(100, G.axeDur + 35);
		notify("Ascia affilata.", "good");
	}
	if (r.special === "repairaxe") {
		G.axeDur = 100;
		notify("Ascia riparata.", "good");
	}
	if (r.id === "cook") P.wolfT = Math.min(P.wolfT, 25);
	P.anim.oneShot(r.fire || r.place || r.id === "snow" ? "PickUp" : "Interact", .15, 1.2);
	P.lock = .9;
	sfx.craft();
	return true;
}
function startFireGame(cost, x, z, onSuccess) {
	for (const k in cost) if (G.inv.count(k) < cost[k]) {
		notify("Ti mancano i materiali.", "bad");
		return;
	}
	P.heading = Math.atan2(x - P.pos.x, z - P.pos.z);
	P.forceBase = "Fix";
	P.speed = 0;
	const spot = new Vector3(x, heightAt(x, z) + .15, z);
	window.dispatchEvent(new CustomEvent("fireGame", { detail: {
		windy: G.weather.wind,
		spark: (hit) => {
			const n = hit ? 22 : 6;
			for (let i = 0; i < n; i++) G.add.emit({
				x: spot.x,
				y: spot.y,
				z: spot.z,
				vx: (Math.random() - .5) * 2.5,
				vy: 1 + Math.random() * 2.5,
				vz: (Math.random() - .5) * 2.5,
				grav: 6,
				max: .35 + Math.random() * .4,
				s0: .07,
				s1: .02,
				r: 1,
				g: .7,
				b: .3,
				a: 1,
				drag: 1
			});
			if (hit) G.smoke.emit({
				x: spot.x,
				y: spot.y + .1,
				z: spot.z,
				vy: .5,
				max: 1.6,
				s0: .15,
				s1: .8,
				r: .7,
				g: .7,
				b: .7,
				a: .35,
				drag: 1
			});
			if (hit) sfx.chop();
			else sfx.click();
			P.anim.oneShot("Interact", .08, 2.2);
		},
		damp: () => {
			if (G.inv.remove("stick", 1)) notify("I rametti si inumidiscono: ne hai perso uno.", "bad");
			return G.inv.count("stick") >= (cost.stick ?? 0);
		},
		done: (ok) => {
			P.forceBase = null;
			if (!ok) return;
			for (const k in cost) G.inv.remove(k, cost[k]);
			onSuccess();
		}
	} }));
}
function findInteraction() {
	const best = [];
	const p = P.pos;
	const fx = Math.sin(P.heading), fz = Math.cos(P.heading);
	const score = (x, z) => {
		const dx = x - p.x, dz = z - p.z, d = Math.hypot(dx, dz);
		return d - (dx * fx + dz * fz) / (d || 1) * .6;
	};
	if (P.inCar) return {
		label: "Scendi dal fuoristrada",
		d: 0,
		run: exitCar
	};
	const dc = car.pos.distanceTo(p);
	if (dc < 3.6) {
		if (P.carrying && car.logs.length < 6 && G.flags.repaired) best.push({
			label: "Carica il tronco sul fuoristrada",
			d: dc - 1,
			run: loadLog
		});
		else if (P.carrying) {} else if (!carReady()) {
			const need = [];
			if (!G.car.battery) need.push(G.inv.count("battery") ? "" : "batteria");
			if (G.car.parts < 2) need.push(G.inv.count("parts") ? "" : `pezzi di ricambio ${G.car.parts}/2`);
			if (!G.car.fuelIn) need.push(G.inv.count("fuel") ? "" : "benzina");
			const can = !G.car.battery && G.inv.count("battery") || G.car.parts < 2 && G.inv.count("parts") || !G.car.fuelIn && G.inv.count("fuel");
			best.push({
				label: can ? "Ripara il fuoristrada" : "Fuoristrada guasto — serve: " + need.filter(Boolean).join(", "),
				d: dc,
				run: repairCar
			});
		} else {
			best.push({
				label: "Guida il fuoristrada",
				d: dc,
				run: enterCar
			});
			if (car.logs.length) best.push({
				label: "Scarica un tronco",
				d: dc + .3,
				run: unloadLog,
				key: "R"
			});
		}
		if (!P.carrying) best.push({
			label: "Apri il bagagliaio",
			d: dc + .5,
			run: () => openContainer(carTrunk),
			key: "B"
		});
		if (G.flags.repaired && G.inv.count("fuel") && car.fuel < 80) best.push({
			label: "Rifornisci (tanica)",
			d: dc + .2,
			run: () => {
				G.inv.remove("fuel", 1);
				car.fuel = Math.min(100, car.fuel + 60);
				notify("Serbatoio rifornito.", "good");
			}
		});
		if (G.flags.repaired && G.inv.count("kit") && car.hp < 100) best.push({
			label: "Usa kit riparazione",
			d: dc + .2,
			run: () => {
				G.inv.remove("kit", 1);
				car.hp = Math.min(100, car.hp + 40);
				P.anim.oneShot("Fix", .2, 1);
				P.lock = 2;
			}
		});
	}
	if (P.carrying) best.push({
		label: "Posa il tronco",
		d: 5,
		run: dropLog
	});
	else {
		for (const pk of pickups) if (pk.pos.distanceTo(p) < 2) best.push({
			label: `Raccogli ${ITEMS[pk.id].name}${pk.n > 1 ? " ×" + pk.n : ""}`,
			d: score(pk.pos.x, pk.pos.z),
			run: () => pickUp(pk)
		});
		for (const l of logs) {
			if (l.state !== "ground") continue;
			if (l.pos.distanceTo(p) < 2.2) best.push({
				label: "Prendi il tronco in spalla",
				d: score(l.pos.x, l.pos.z) + .2,
				run: () => carryLog(l)
			});
		}
		for (const pr of props) {
			if (!pr.def.opts.pickable || pr.taken) continue;
			if (pr.obj.position.distanceTo(p) < 2.2) best.push({
				label: `Raccogli ${pr.def.name}`,
				d: score(pr.obj.position.x, pr.obj.position.z),
				run: () => pickProp(pr)
			});
		}
		for (const c of containers) if (c.pos.distanceTo(p) < 2) best.push({
			label: (c.looted ? "Apri " : "Fruga: ") + c.grid.name,
			d: score(c.pos.x, c.pos.z),
			run: () => openContainer(c)
		});
		for (const a of animals) {
			if (!a.dead || a.harvested) continue;
			if (a.pos.distanceTo(p) < 2.4) best.push({
				label: `Scuoia ${ACFG[a.type].name}`,
				d: score(a.pos.x, a.pos.z),
				run: () => harvest(a)
			});
		}
		for (const r of raiders) {
			if (!r.dead || r.looted) continue;
			if (r.pos.distanceTo(p) < 2.2) best.push({
				label: "Fruga il predone",
				d: score(r.pos.x, r.pos.z),
				run: () => lootRaider(r)
			});
		}
		for (const s of snares) if (s.pos.distanceTo(p) < 1.8) best.push({
			label: s.caught ? "Prendi la preda dalla trappola" : "Recupera la trappola",
			d: score(s.pos.x, s.pos.z),
			run: () => takeSnare(s)
		});
	}
	if (!P.carrying) {
		const ba = buildPrimary(score);
		if (ba) best.push(ba);
	}
	for (const f of fires) if (f.pos.distanceTo(p) < 2.6 && !P.carrying) {
		if (G.inv.count("stick") && f.fuel > 0) best.push({
			label: "Alimenta il fuoco (rametto)",
			d: score(f.pos.x, f.pos.z) + .3,
			run: () => {
				G.inv.remove("stick", 1);
				f.fuel = Math.min(100, f.fuel + 30);
				sfx.ignite();
				P.anim.oneShot("PickUp", .1, 1.6);
				P.lock = .6;
			}
		});
		if (f.fuel <= 0) best.push({
			label: "Riaccendi il fuoco (rametto + pietra)",
			d: score(f.pos.x, f.pos.z) + .3,
			run: () => {
				if (!G.inv.count("stone") || !G.inv.count("stick")) {
					notify("Servono un rametto secco e una pietra.", "bad");
					return;
				}
				startFireGame({ stick: 1 }, f.pos.x, f.pos.z, () => {
					f.fuel = 35;
					sfx.ignite();
				});
			}
		});
		if (f.fuel > 0 && !G.torchLit && G.inv.count("torch")) best.push({
			label: "Accendi la torcia",
			d: score(f.pos.x, f.pos.z) + .5,
			run: () => toggleTorch(true)
		});
	}
	if (!best.length) return null;
	best.sort((a, b) => a.d - b.d);
	return best[0];
}
var carTrunk;
function setCarTrunk() {
	carTrunk = {
		name: "car",
		grid: car.trunk,
		obj: car.obj,
		pos: car.pos,
		looted: true
	};
}
function pickProp(pr) {
	if (!takeProp(pr)) {
		notify("Lo zaino è pieno. Riordinalo o butta qualcosa.", "bad");
		return;
	}
	notify(`+1 ${pr.def.name}`, "good");
	P.anim.oneShot("PickUp", .12, 1.8);
	P.lock = .55;
	sfx.pick();
}
function pickUp(pk) {
	const left = G.inv.add(pk.id, pk.n, pk.dur);
	if (left === pk.n) {
		notify("Lo zaino è pieno. Riordinalo o butta qualcosa.", "bad");
		return;
	}
	notify(`+${pk.n - left} ${ITEMS[pk.id].name}`, "good");
	if (pk.id === "backpack") useBackpack();
	if (left > 0) pk.n = left;
	else removePickup(pk);
	P.anim.oneShot("PickUp", .12, 1.8);
	P.lock = .55;
	sfx.pick();
}
function openContainer(c) {
	c.looted = true;
	window.dispatchEvent(new CustomEvent("openInv", { detail: c }));
	P.anim.oneShot("Interact", .15, 1.2);
}
function harvest(a) {
	a.harvested = true;
	for (const [id, n] of ACFG[a.type].yields) giveItem(id, n);
	P.anim.oneShot("PickUp", .15, .9);
	P.lock = 1.4;
	sfx.hit();
}
function lootRaider(r) {
	r.looted = true;
	if (r.weapon === "rifle") {
		giveItem("rifle", 1);
		if (r.ammo > 0) giveItem("ammo", r.ammo);
	}
	if (!r.loot) {
		P.anim.oneShot("PickUp", .15, 1.2);
		P.lock = 1;
		return;
	}
	giveItem("scrap", 1 + Math.floor(Math.random() * 2));
	giveItem("cloth", 1);
	if (Math.random() < .35) giveItem("ammo", 1);
	if (Math.random() < .3) giveItem("powder", 1);
	if (Math.random() < .4) giveItem("can", 1);
	P.anim.oneShot("PickUp", .15, 1.2);
	P.lock = 1;
}
function takeSnare(s) {
	if (s.caught) {
		giveItem("raw", 1);
		if (Math.random() < .5) giveItem("hide", 1);
		s.caught = false;
		s.timer = 100 + Math.random() * 100;
		const c = s.obj.getObjectByName("catch");
		if (c) s.obj.remove(c);
	} else {
		G.scene.remove(s.obj);
		snares.splice(snares.indexOf(s), 1);
		giveItem("snare", 1);
	}
	P.anim.oneShot("PickUp", .12, 1.5);
	P.lock = .6;
}
function carryLog(l) {
	P.carrying = l;
	l.state = "carried";
	sfx.thump();
	notify("Tronco in spalla: sei più lento.", "info");
}
function dropLog() {
	const l = P.carrying;
	if (!l) return;
	P.carrying = null;
	l.state = "ground";
	const x = P.pos.x + Math.sin(P.heading) * .9, z = P.pos.z + Math.cos(P.heading) * .9;
	l.obj.position.set(x, Math.max(P.pos.y + 1.15, surfaceY(x, z) + .3), z);
	l.obj.rotation.set(0, P.heading + Math.PI / 2, 0, "YZX");
	launchLog(l, Math.sin(P.heading) * (.9 + P.speed * .4), .4, Math.cos(P.heading) * (.9 + P.speed * .4));
}
function loadLog() {
	const l = P.carrying;
	if (!l) return;
	P.carrying = null;
	l.state = "car";
	car.logs.push(l);
	layoutLogs();
	sfx.thump();
	notify(`Tronco caricato (${car.logs.length}/6)`, "good");
}
function unloadLog() {
	const l = car.logs.pop();
	if (!l) return;
	l.state = "carried";
	P.carrying = l;
	sfx.thump();
}
function repairCar() {
	let did = "";
	if (!G.car.battery && G.inv.remove("battery", 1)) {
		G.car.battery = true;
		did = "Batteria installata";
	} else if (G.car.parts < 2 && G.inv.count("parts")) {
		const k = Math.min(2 - G.car.parts, G.inv.count("parts"));
		G.inv.remove("parts", k);
		G.car.parts += k;
		did = `Pezzi di ricambio montati (${G.car.parts}/2)`;
	} else if (!G.car.fuelIn && G.inv.remove("fuel", 1)) {
		G.car.fuelIn = true;
		car.fuel = 60;
		did = "Benzina nel serbatoio";
	}
	if (!did) {
		notify("Ti mancano dei pezzi. Cerca nella miniera, nel covo dei predoni e nel capanno.", "bad");
		return;
	}
	P.anim.oneShot("Fix", .2, 1);
	P.lock = 2.2;
	sfx.craft();
	notify(did, "good");
	if (carReady()) {
		G.flags.repaired = true;
		setTimeout(() => {
			sfx.engineStart();
			notify("Il motore tossisce... e parte! Il fuoristrada è riparato.", "good");
		}, 1800);
		tesana.gameplay.levelComplete({ levelId: "valle" });
		tesana.gameplay.checkpoint({ levelId: "valle" });
	}
}
function enterCar() {
	if (car.hp <= 0) {
		notify("Il fuoristrada è troppo danneggiato: usa un kit riparazione.", "bad");
		return;
	}
	P.inCar = true;
	car.running = true;
	P.obj.visible = false;
	if (P.carrying) dropLog();
	if (!G.flags.drove) {
		G.flags.drove = true;
		notify("Alla guida! I tronchi si caricano sul portapacchi.", "good");
	}
	sfx.engineStart();
}
function exitCar() {
	P.inCar = false;
	car.running = false;
	car.speed = 0;
	const side = new Vector3(-1.7, 0, 0).applyAxisAngle(new Vector3(0, 1, 0), car.heading);
	const p = {
		x: car.pos.x + side.x,
		z: car.pos.z + side.z
	};
	resolve(p, .4);
	P.pos.set(p.x, heightAt(p.x, p.z), p.z);
	P.obj.visible = true;
}
function attack() {
	if (P.lock > 0 || P.carrying) return;
	const st = G.stats;
	if (G.held === "rifle") {
		shoot();
		return;
	}
	if (st.stamina < 8) {
		notify("Sei troppo stanco.", "bad");
		return;
	}
	st.stamina -= 10;
	const fx = Math.sin(P.heading), fz = Math.cos(P.heading);
	let tree = null, td = 9;
	query(P.pos.x, P.pos.z, 2.6, tmpCols);
	for (const c of tmpCols) {
		if (c.kind !== "c" || c.tag !== "tree") continue;
		const t = c.ref;
		if (!t || !t.alive) continue;
		const dx = t.x - P.pos.x, dz = t.z - P.pos.z, d = Math.hypot(dx, dz);
		if (d < 2.2 + t.s * .3 && (dx * fx + dz * fz) / d > .3 && d < td) {
			td = d;
			tree = t;
		}
	}
	const hasAxe = G.held === "axe" && G.axeDur > 0;
	let target = null, best = 9;
	for (const a of animals) {
		if (a.dead) continue;
		const dx = a.pos.x - P.pos.x, dz = a.pos.z - P.pos.z, d = Math.hypot(dx, dz);
		if (d < 2.1 + ACFG[a.type].scale * .4 && (dx * fx + dz * fz) / d > .35 && d < best) {
			best = d;
			target = a;
		}
	}
	for (const r of raiders) {
		if (r.dead) continue;
		const dx = r.pos.x - P.pos.x, dz = r.pos.z - P.pos.z, d = Math.hypot(dx, dz);
		if (d < 2.3 && (dx * fx + dz * fz) / d > .35 && d < best) {
			best = d;
			target = r;
		}
	}
	if (tree && hasAxe && !target) {
		P.heading = Math.atan2(tree.x - P.pos.x, tree.z - P.pos.z);
		const k = 1 - .38 * P.fat;
		const dur = P.anim.oneShot("Chop", .15, 1.5 * k);
		P.lock = Math.min(dur, 1.1 / k);
		const t = tree;
		P.pendingHit = () => chopHit(t);
		P.actT = .5 / k;
		return;
	}
	const ka = 1 - .32 * P.fat;
	const dur = P.anim.oneShot("Attack", .12, 1.6 * ka);
	P.lock = Math.min(dur, .75 / ka);
	sfx.swing();
	P.pendingHit = () => {
		if (!target) return;
		const dmg = hasAxe ? 22 * (.55 + .45 * G.axeDur / 100) : 6;
		if ("type" in target) damageAnimal(target, dmg, P.pos);
		else {
			damageRaider(target, dmg);
			if (hasAxe) target.bleed += .5;
		}
		if (hasAxe) G.axeDur = Math.max(0, G.axeDur - 1.2);
		sfx.hit();
		if (G.axeDur <= 0 && hasAxe) notify("L'ascia è smussata e rotta: riparala!", "bad");
	};
	P.actT = .3 / ka;
}
function chopHit(t) {
	if (!t.alive) return;
	t.hp--;
	G.axeDur = Math.max(0, G.axeDur - 1.6);
	sfx.chop();
	P.noise = 1;
	const y = heightAt(t.x, t.z);
	for (let i = 0; i < 8; i++) G.smoke.emit({
		x: t.x,
		y: y + 1,
		z: t.z,
		vx: (Math.random() - .5) * 3,
		vy: Math.random() * 2.5,
		vz: (Math.random() - .5) * 3,
		grav: 8,
		max: .7,
		s0: .07,
		s1: .04,
		r: .75,
		g: .6,
		b: .4,
		a: 1,
		drag: .5
	});
	for (let i = 0; i < 14; i++) G.smoke.emit({
		x: t.x + (Math.random() - .5) * 3 * t.s,
		y: y + 3 + Math.random() * 6 * t.s,
		z: t.z + (Math.random() - .5) * 3 * t.s,
		vy: -2.5,
		grav: 1,
		max: 1.6,
		s0: .4,
		s1: 1.4,
		r: .95,
		g: .97,
		b: 1,
		a: .5,
		drag: .6
	});
	if (t.hp <= 0) {
		felled(t);
		fallingTree(t);
		if (t.dead) {
			giveItem("stick", 3);
			return;
		}
	}
}
var falling = [];
function fallingTree(t) {
	const pr = t.prop;
	if (pr) {
		const dir = P.heading;
		falling.push({
			obj: pr.obj,
			t: 0,
			axis: new Vector3(Math.cos(dir), 0, -Math.sin(dir)),
			tree: t,
			dir,
			q0: pr.obj.quaternion.clone(),
			prop: pr
		});
		notify("Albero abbattuto!", "good");
		return;
	}
	const g = new Group();
	const s = t.s;
	if (!t.dead) {
		const f = new Mesh(treeAssets.foliage, treeAssets.fMat);
		f.scale.setScalar(s);
		g.add(f);
		const tr = new Mesh(treeAssets.trunk, treeAssets.bMat);
		tr.scale.setScalar(s);
		g.add(tr);
	} else {
		const tr = new Mesh(treeAssets.trunk, treeAssets.bMat);
		tr.scale.setScalar(s);
		g.add(tr);
	}
	g.traverse((o) => {
		o.castShadow = true;
	});
	g.position.set(t.x, heightAt(t.x, t.z), t.z);
	G.scene.add(g);
	const dir = P.heading;
	const axis = new Vector3(Math.cos(dir), 0, -Math.sin(dir));
	falling.push({
		obj: g,
		t: 0,
		axis,
		tree: t,
		dir
	});
	notify("Albero abbattuto!", "good");
}
function updateFalling(dt) {
	for (let i = falling.length - 1; i >= 0; i--) {
		const f = falling[i];
		f.t += dt;
		const a = Math.min(Math.PI / 2, f.t * f.t * 1.6);
		f.obj.quaternion.setFromAxisAngle(f.axis, a);
		if (f.q0) f.obj.quaternion.multiply(f.q0);
		if (a >= Math.PI / 2) {
			const tip = new Vector3(Math.sin(f.dir), 0, Math.cos(f.dir));
			for (let k = 0; k < 40; k++) {
				const d = Math.random() * 8 * f.tree.s;
				G.smoke.emit({
					x: f.tree.x + tip.x * d,
					y: heightAt(f.tree.x, f.tree.z) + .5,
					z: f.tree.z + tip.z * d,
					vx: (Math.random() - .5) * 3,
					vy: 1 + Math.random() * 2,
					vz: (Math.random() - .5) * 3,
					max: 2,
					s0: .6,
					s1: 2.5,
					r: .95,
					g: .97,
					b: 1,
					a: .55,
					drag: 1.2
				});
			}
			sfx.thump();
			G.shake = .3;
			{
				const L = 4.2 * f.tree.s;
				stampOval(f.tree.x + tip.x * L, f.tree.z + tip.z * L, f.dir, .55 + f.tree.s * .5, L, .75);
			}
			if (f.prop) removeProp(f.prop);
			else G.scene.remove(f.obj);
			falling.splice(i, 1);
			if (!f.tree.dead) {
				const n = f.tree.s > .9 ? 2 : 1;
				for (let k = 0; k < n; k++) {
					const lg = spawnLog(f.tree.x + tip.x * (2 + k * 2.6), f.tree.z + tip.z * (2 + k * 2.6), f.dir + Math.PI / 2);
					lg.obj.position.y += .7 + k * .3;
					lg.obj.rotation.order = "YZX";
					launchLog(lg, tip.x * (1.2 + Math.random()), .5 + Math.random(), tip.z * (1.2 + Math.random()));
				}
				spawnPickup("stick", 3, f.tree.x + tip.x * 5 + .8, f.tree.z + tip.z * 5);
			}
		}
	}
}
function shoot() {
	if (!G.inv.count("ammo")) {
		notify("Niente munizioni!", "bad");
		sfx.click();
		return;
	}
	G.inv.remove("ammo", 1);
	const aimDir = Math.atan2(P.aim.x - P.pos.x, P.aim.z - P.pos.z);
	const useAim = inp.mouse.has && !G.isTouch;
	const dir = useAim ? aimDir : P.heading;
	P.heading = dir;
	P.anim.oneShot("Shoot", .05, 1.2);
	P.lock = .6;
	sfx.shot();
	G.shake = .5;
	const fx = Math.sin(dir), fz = Math.cos(dir);
	const mx = P.pos.x + fx * .9, mz = P.pos.z + fz * .9, my = P.pos.y + 1.35;
	for (let i = 0; i < 10; i++) G.add.emit({
		x: mx,
		y: my,
		z: mz,
		vx: fx * 8 + (Math.random() - .5) * 2,
		vy: (Math.random() - .5) * 2,
		vz: fz * 8 + (Math.random() - .5) * 2,
		max: .12,
		s0: .5,
		s1: .1,
		r: 1,
		g: .8,
		b: .4,
		a: 1,
		drag: 4
	});
	for (let i = 0; i < 6; i++) G.smoke.emit({
		x: mx,
		y: my,
		z: mz,
		vx: fx * 2,
		vy: .4,
		vz: fz * 2,
		max: 1.5,
		s0: .2,
		s1: 1.2,
		r: .7,
		g: .7,
		b: .7,
		a: .35,
		drag: 2
	});
	let best = null, bs = 1e9, bAcc = 0, bD = 0;
	const cone = useAim ? .12 : .35;
	const test = (x, z, o) => {
		const dx = x - P.pos.x, dz = z - P.pos.z, d = Math.hypot(dx, dz);
		if (d > 45 || d < .3) return;
		const c = (dx * fx + dz * fz) / d;
		if (c < Math.cos(cone + .6 / d)) return;
		if (d > 3 && !lineClear(P.pos.x, P.pos.z, x, z)) return;
		const s = d * (1.2 - c);
		const off = Math.acos(Math.min(1, c)) * d;
		if (s < bs) {
			bs = s;
			best = o;
			bAcc = MathUtils.clamp(1 - off / .9, 0, 1) * (useAim ? 1 : .55) * MathUtils.clamp(1.15 - d / 45, .3, 1) * (P.speed > 2 ? .6 : 1);
			bD = d;
		}
	};
	for (const a of animals) if (!a.dead) test(a.pos.x, a.pos.z, a);
	for (const r of raiders) if (!r.dead) test(r.pos.x, r.pos.z, r);
	const b = best;
	if (b) {
		const zone = rollZone(bAcc);
		if ("type" in b) damageAnimal(b, zone === "head" ? 999 : zone === "body" ? 160 : 45, P.pos, zone);
		else damageRaider(b, 160, zone);
		if (zone === "head" && bD > 8) notify("Colpo perfetto.", "good");
	}
	for (const a of animals) if (!a.dead && a.pos.distanceTo(P.pos) < 60) {
		if (a.type === "rabbit" || a.type === "deer" || a.type === "wolf") {
			a.state = "flee";
			a.timer = 6;
		}
	}
	alertRaiders(P.pos.x, P.pos.z, 55);
}
function updatePlayer(dt) {
	const st = G.stats;
	P.anim.update(dt);
	updateFalling(dt);
	if (P.dead) {
		P.obj.position.copy(P.pos);
		return;
	}
	P.lock = Math.max(0, P.lock - dt);
	P.hitCool -= dt;
	P.noise = Math.max(0, P.noise - dt);
	if (P.pendingHit) {
		P.actT -= dt;
		if (P.actT <= 0) {
			const f = P.pendingHit;
			P.pendingHit = null;
			f();
		}
	}
	if (P.wakeT > 0) P.wakeT -= dt;
	camAxes();
	const mv = moveAxes();
	const uiBlock = G.uiOpen !== "";
	if (P.inCar) {
		if (driveCar(dt, uiBlock ? 0 : mv.y, uiBlock ? 0 : mv.x * Math.sign(car.speed >= -.3 ? 1 : -1)) > 0) notify(`Urto! Danni al veicolo (${Math.round(car.hp)}%)`, "bad");
		P.pos.copy(car.pos);
	} else {
		carIdle();
		const deep = snowDepth(P.pos.x, P.pos.z);
		const ice = onRiver(P.pos.x, P.pos.z);
		const carryK = P.carrying ? .62 : 1;
		const ahx = P.pos.x + Math.sin(P.heading) * .5, ahz = P.pos.z + Math.cos(P.heading) * .5;
		const eff = snowThick(ahx, ahz) * (1 - trailAt(ahx, ahz) * .85);
		G.snowEff = eff;
		const deepK = Math.max(.3, 1.1 - Math.min(eff, .38) * 1.35 - Math.max(0, eff - .38) * .9);
		const fatT = Math.max(smooth(45, 4, st.stamina), smooth(25, 5, st.warmth) * .6);
		P.fat += (fatT - P.fat) * Math.min(1, dt * 1.5);
		const fat = P.fat;
		const tired = (1 - .28 * fat) * (st.stamina < 3 ? .8 : 1);
		let sprint = mv.sprint && !P.carrying && st.stamina > 2 && !uiBlock && eff < .42;
		{
			const kIn = 1 - Math.exp(-dt * (Math.hypot(mv.x, mv.y) > .1 ? 9 : 14));
			P.inX += (mv.x - P.inX) * kIn;
			P.inY += (mv.y - P.inY) * kIn;
		}
		const len = Math.min(1, Math.hypot(mv.x, mv.y) > .1 ? Math.max(.35, Math.hypot(P.inX, P.inY)) : Math.hypot(P.inX, P.inY) * .5);
		if (len < .1) sprint = false;
		const wd = waterDepth(P.pos.x, P.pos.z);
		if (wd > .45) sprint = false;
		const wadeK = 1 - Math.min(.62, wd * .6);
		let target = uiBlock || P.lock > .05 ? 0 : len * (sprint ? 5.4 : 2.9) * carryK * deepK * tired * wadeK;
		const ix = Math.hypot(mv.x, mv.y) > .1 ? mv.x : P.inX, iy = Math.hypot(mv.x, mv.y) > .1 ? mv.y : P.inY;
		const dx = right.x * ix + fwd.x * iy, dz = right.z * ix + fwd.z * iy;
		const prevH = P.heading;
		if (Math.hypot(mv.x, mv.y) > .1 && P.lock <= .05 && !uiBlock) {
			const diff = angleDiff(P.heading, Math.atan2(dx, dz));
			const sp = Math.min(1, P.speed / 5.4);
			const maxTurn = (6.2 - sp * 3.6) * (1 - .35 * fat) * (P.carrying ? .6 : 1) * (1 - Math.min(.5, G.snowEff ?? 0) * .6);
			const wantV = Math.max(-maxTurn, Math.min(maxTurn, diff * 7));
			const angAcc = (30 - sp * 14) * (1 - .3 * fat);
			P.turnV += Math.max(-angAcc * dt, Math.min(angAcc * dt, wantV - P.turnV));
			if (Math.abs(diff) < Math.abs(P.turnV * dt)) P.turnV = diff / Math.max(dt, .001);
			P.heading += P.turnV * dt;
			target *= .5 + .5 * Math.max(0, Math.cos(diff));
		} else P.turnV *= Math.exp(-dt * 12);
		if (P.stumble > 0) {
			P.stumble -= dt;
			target *= .35;
		} else if (fat > .78 && P.speed > 1 && Math.random() < dt * .22 * fat) {
			P.stumble = .55;
			sfx.step(1);
		}
		const acc = (target > P.speed ? 4.2 : 7.5) * (P.carrying ? .7 : 1) * (1 - .3 * fat) * (ice ? .3 : 1);
		P.speed = target > P.speed ? Math.min(target, P.speed + acc * dt) : Math.max(target, P.speed - acc * dt);
		P.angVel += (angleDiff(prevH, P.heading) / Math.max(dt, .001) - P.angVel) * Math.min(1, dt * 8);
		P.accel += ((P.speed - P.prevSpeed) / Math.max(dt, .001) - P.accel) * Math.min(1, dt * 6);
		P.prevSpeed = P.speed;
		if (sprint && P.speed > 3.5) {
			st.stamina = Math.max(0, st.stamina - dt * (14 + Math.min(eff, .5) * 20));
			P.noise = 1;
		}
		if (P.speed > .4 && eff > .12) st.stamina = Math.max(0, st.stamina - dt * Math.min(eff, .45) * (P.carrying ? 22 : 14));
		let vx = Math.sin(P.heading) * P.speed, vz = Math.cos(P.heading) * P.speed;
		if (ice) {
			P.ice.x += (vx - P.ice.x) * Math.min(1, dt * 1.2);
			P.ice.y += (vz - P.ice.y) * Math.min(1, dt * 1.2);
			vx = P.ice.x;
			vz = P.ice.y;
		} else P.ice.set(vx, vz);
		const ox = P.pos.x, oz = P.pos.z;
		P.pos.x += vx * dt;
		P.pos.z += vz * dt;
		const p = {
			x: P.pos.x,
			z: P.pos.z
		};
		resolve(p, .35);
		const rr = Math.hypot(p.x, p.z);
		if (rr > PLAY) {
			p.x *= PLAY / rr;
			p.z *= PLAY / rr;
			if (Math.random() < dt) notify("Le montagne sono invalicabili da questa parte.");
		}
		if (waterDepth(p.x, p.z) > 1.25 && waterDepth(p.x, p.z) > waterDepth(ox, oz)) {
			p.x = ox;
			p.z = oz;
			if (Math.random() < dt * 2) notify("L'acqua qui è troppo profonda e gelida.");
		}
		P.pos.x = p.x;
		P.pos.z = p.z;
		P.pos.y = Math.max(heightAt(p.x, p.z), floorAt(p.x, p.z));
		if (wd > .3) {
			st.warmth = Math.max(0, st.warmth - dt * wd * 2.2);
			if (P.speed > .4 && Math.random() < dt * 14 * Math.min(1, wd)) {
				const lv = P.pos.y + wd;
				G.smoke.emit({
					x: P.pos.x + (Math.random() - .5) * .6,
					y: lv,
					z: P.pos.z + (Math.random() - .5) * .6,
					vx: (Math.random() - .5) * 1.2,
					vy: .8 + Math.random() * 1.2,
					vz: (Math.random() - .5) * 1.2,
					grav: 9,
					max: .6,
					s0: .06,
					s1: .03,
					r: .75,
					g: .88,
					b: .92,
					a: .8,
					drag: .4
				});
			}
		}
		const moved = Math.hypot(P.pos.x - ox, P.pos.z - oz);
		P.stepD += moved;
		const ph = P.anim.phase, lp = P.lastPhase;
		P.lastPhase = ph;
		const crossL = ph < lp, crossR = lp < .5 && ph >= .5;
		if (P.speed > .35 && P.anim.phaseRate > 0 && (crossL || crossR) || P.stepD > 1.6) {
			P.stepD = 0;
			P.stepSide = crossR ? 1 : 0;
			const foot = crossR ? P.bones.RightFoot : P.bones.LeftFoot;
			let fxp, fzp;
			if (foot) {
				P.obj.updateMatrixWorld(true);
				foot.getWorldPosition(_v);
				fxp = _v.x + Math.sin(P.heading) * .08;
				fzp = _v.z + Math.cos(P.heading) * .08;
			} else {
				const s = P.stepSide ? 1 : -1;
				fxp = P.pos.x + Math.cos(P.heading) * .14 * s;
				fzp = P.pos.z - Math.sin(P.heading) * .14 * s;
			}
			stampOval(fxp, fzp, P.heading, .075 + Math.min(eff, .6) * .14, .15 + Math.min(eff, .6) * .16, 1);
			if (roadAt(fxp, fzp)[0] < .45 && wd < .05) G.tracks.add(fxp, fzp, P.heading, 0, .36, .44, deep / 2);
			if (!G.insideB) sfx.step(deep / 2);
			if (!G.insideB) {
				const kick = Math.min(1, eff * 1.6 + .12) * (.5 + Math.min(1, P.speed / 4));
				const cnt = Math.round((1 + kick * 6) * (G.quality === 0 ? .4 : 1));
				const sy = P.pos.y + Math.min(.9, snowThick(fxp, fzp) || 0) * .7 + .05;
				for (let i = 0; i < cnt; i++) {
					const f = .4 + Math.random() * .9;
					G.smoke.emit({
						x: fxp,
						y: sy,
						z: fzp,
						vx: Math.sin(P.heading) * P.speed * .35 * f + (Math.random() - .5) * .9,
						vy: .5 + Math.random() * (.6 + kick),
						vz: Math.cos(P.heading) * P.speed * .35 * f + (Math.random() - .5) * .9,
						grav: 3.2,
						max: .5 + kick * .5,
						s0: .05 + kick * .06,
						s1: .18 + kick * .3,
						r: .95,
						g: .97,
						b: 1,
						a: .35 + kick * .3,
						drag: 1.4
					});
				}
			}
		}
		if (eff > .22 && P.speed > .2 && !G.insideB) {
			const e6 = Math.min(eff, .6);
			stampOval(P.pos.x, P.pos.z, P.heading, .14 + e6 * .42, .2 + e6 * .3, Math.min(1, (eff - .15) * 2.4) * Math.min(1, P.speed / .6));
		}
		if (eff > .42 && P.speed > .3 && !G.insideB && Math.random() < dt * (G.quality === 0 ? 6 : 16)) {
			const px = P.pos.x + Math.sin(P.heading) * .45, pz = P.pos.z + Math.cos(P.heading) * .45;
			G.smoke.emit({
				x: px + (Math.random() - .5) * .5,
				y: P.pos.y + eff * .8,
				z: pz + (Math.random() - .5) * .5,
				vx: Math.sin(P.heading) * .6 + (Math.random() - .5),
				vy: .4 + Math.random() * .7,
				vz: Math.cos(P.heading) * .6 + (Math.random() - .5),
				grav: 3,
				max: .7,
				s0: .1,
				s1: .35,
				r: .95,
				g: .97,
				b: 1,
				a: .45,
				drag: 1.6
			});
		}
		locomotion(P.speed, fat);
		P.obj.position.copy(P.pos);
		P.obj.rotation.y = P.heading;
		if (P.carrying) {
			const off = new Vector3(.22, 1.55, .05).applyAxisAngle(new Vector3(0, 1, 0), P.heading).add(P.pos);
			P.carrying.obj.position.copy(off);
			P.carrying.obj.rotation.set(0, P.heading + .25, .08);
		}
	}
	P.prompt3 = "";
	if (!uiBlock && buildBusy()) {
		const bp = updateBuild(dt, mv);
		P.prompt = bp?.prompt ?? "";
		P.prompt2 = bp?.prompt2 ?? "";
		take("torch");
		take("axe");
		take("rifle");
		take("build");
	} else if (!uiBlock) {
		updateBuild(dt, mv);
		const act = findInteraction();
		P.prompt = act ? act.label : "";
		P.prompt2 = "";
		const sec = buildSecondary();
		if (sec && sec.label) P.prompt3 = sec.label;
		if (take("build") && sec && sec.label && P.lock <= .05) sec.run();
		if (take("interact") && act && P.lock <= .05) act.run();
		if (take("attack") && !P.inCar) {
			if (P.carrying) dropLog();
			else attack();
		}
		if (take("torch")) toggleTorch();
		if (take("axe")) setHeld(G.held === "axe" ? "none" : "axe");
		if (take("rifle")) setHeld(G.held === "rifle" ? "axe" : "rifle");
		if (P.carrying) P.prompt2 = "Spazio: posa il tronco";
		else if (sec?.hint) P.prompt2 = sec.hint;
		else if (!P.inCar) {
			for (const c of query(P.pos.x, P.pos.z, 2.4, tmpCols)) if (c.kind === "c" && c.tag === "tree" && c.ref?.alive && G.held === "axe") {
				P.prompt2 = "Spazio / clic: taglia l'albero";
				break;
			}
		}
	} else {
		take("interact");
		take("attack");
		take("build");
	}
	if (G.torchLit) {
		G.torchFuel -= dt * .55;
		if (G.weather.snow > .8) G.torchFuel -= dt * .3;
		if (G.torchFuel <= 0) {
			G.torchLit = false;
			if (P.torch) P.torch.visible = false;
			notify("La torcia si è spenta.", "bad");
			if (G.inv.count("torch")) notify("Premi T per accenderne un'altra.");
		}
	}
	if (P.flame) {
		P.flame.on = G.torchLit && !P.inCar;
		if (P.torch) P.torch.getWorldPosition(P.flame.pos);
		P.flame.pos.y += .25;
		if (P.flame.on && Math.random() < dt * 30) G.add.emit({
			x: P.flame.pos.x,
			y: P.flame.pos.y,
			z: P.flame.pos.z,
			vy: 1.2,
			vx: (Math.random() - .5) * .3,
			vz: (Math.random() - .5) * .3,
			max: .35,
			s0: .25,
			s1: .05,
			r: 1,
			g: .5,
			b: .15,
			a: .9,
			drag: 1
		});
	}
	P.breathT -= dt;
	if (P.breathT <= 0 && !P.inCar) {
		P.breathT = st.stamina < 50 ? 1.4 : 2.8;
		const hx = Math.sin(P.heading), hz = Math.cos(P.heading);
		breath(P.pos.x + hx * .25, P.pos.y + 1.62, P.pos.z + hz * .25, P.heading);
	}
	G.insideB = null;
	for (const b of buildings) {
		const inside = !P.inCar && P.pos.x > b.minX - .3 && P.pos.x < b.maxX + .3 && P.pos.z > b.minZ - .3 && P.pos.z < b.maxZ + .3;
		setCutaway(b, inside);
		if (inside) {
			G.insideB = b;
			if (b.name === "cabin" && !G.flags.cabin) {
				G.flags.cabin = true;
				notify("Una baita abbandonata. Dentro il vento non morde.", "good");
			}
		}
	}
	if (!G.flags.foundCar && car.pos.distanceTo(P.pos) < 14) {
		G.flags.foundCar = true;
		notify("Un fuoristrada abbandonato! Servono batteria, 2 pezzi di ricambio e benzina.", "good");
	}
	survival(dt, mv.sprint);
	const night = G.hour > 20 || G.hour < 6;
	const meat = G.inv.count("raw") > 0;
	P.wolfT -= dt * (night ? 1 : meat ? .5 : 0) * (meat ? 1.8 : 1);
	if (P.wolfT <= 0) {
		P.wolfT = 80 + Math.random() * 70;
		if (animals.filter((a) => a.type === "wolf" && !a.dead && a.pos.distanceTo(P.pos) < 90).length < 2 && !G.insideB && !P.inCar) spawnWolfPack(P.pos.x, P.pos.z);
	}
	setLights(P.inCar && car.running, night ? 1 : 0, G.weather.fog);
	if (!P.inCar) bodyLayer(dt);
}
/** procedural weight on top of the clips: lean into acceleration and turns, slump and sway when exhausted */
function bodyLayer(dt) {
	const b = P.bones, h = P.heading, s = P.speed, fat = P.fat;
	const busy = P.anim.busy();
	const eff = Math.min(.55, G.snowEff ?? 0);
	const pitchT = (busy ? 0 : Math.max(-.1, Math.min(.16, P.accel * .035)) + Math.min(1, s / 5.4) * .1 + eff * .35 * Math.min(1, s)) + fat * (.1 + Math.min(1, s / 3) * .1) + (P.carrying ? .06 : 0);
	P.lean += (pitchT - P.lean) * Math.min(1, dt * 6);
	const rollT = busy ? 0 : Math.max(-.2, Math.min(.2, -P.angVel * Math.min(s, 5) * .022));
	P.roll += (rollT - P.roll) * Math.min(1, dt * 6);
	const ph = P.anim.phase * Math.PI * 2;
	const moving = Math.min(1, s / 1.2);
	const sway = (1 - P.stagW * .75) * fat * (Math.sin(ph) * .085 * moving + Math.sin(G.t * 1.7) * .03 + Math.sin(G.t * 4.3) * .015);
	const stum = P.stumble > 0 ? Math.sin((1 - P.stumble / .55) * Math.PI) * .4 : 0;
	_ax.set(Math.cos(h), 0, -Math.sin(h));
	const pitch = Math.min(.34, P.lean) + stum;
	rotBone(b.Spine, _ax, pitch * .45);
	rotBone(b.Chest, _ax, pitch * .35);
	rotBone(b.Neck, _ax, fat * .18 - pitch * .25);
	rotBone(b.Head, _ax, fat * .14 - pitch * .15);
	_ax.set(Math.sin(h), 0, Math.cos(h));
	rotBone(b.Hips, _ax, (P.roll + sway) * .35);
	rotBone(b.Spine, _ax, (P.roll + sway) * .4);
	rotBone(b.Chest, _ax, P.roll * .3 - sway * .3);
	if (fat > .2 && s < .5) {
		_ax.set(Math.cos(h), 0, -Math.sin(h));
		rotBone(b.UpperChest, _ax, Math.sin(G.t * (3 + fat * 3)) * .035 * fat);
	}
}
function survival(dt, sprinting) {
	const st = G.stats;
	const insul = Math.min(.75, (G.worn.jacket ? ITEMS[G.worn.jacket.id].insul ?? 0 : 0) + (G.worn.suit ? ITEMS[G.worn.suit.id].insul ?? 0 : 0));
	let heat = 0;
	for (const f of fires) {
		if (f.fuel <= 0) continue;
		const d = f.pos.distanceTo(P.pos);
		heat += 1.7 * smooth(7, 1.4, d) * Math.min(1, .4 + f.fuel / 40);
	}
	G.nearFire = heat;
	G.nearShelter = shelters.some((s) => s.pos.distanceTo(P.pos) < 3.4);
	let shelter = G.insideB ? G.insideB.shelter : G.nearShelter ? .75 : 0;
	if (G.insideB?.name === "hut" && hutFire(G.insideB)) {
		shelter = .82;
		heat += .18;
	}
	if (P.inCar) shelter = .8;
	const windChill = G.weather.wind * 9 * (1 - shelter);
	let feel = G.outsideT - windChill + shelter * 7;
	if (P.inCar && car.running) feel += 18;
	const loss = .0042 * Math.max(0, 16 - feel) * (1 - insul);
	let gain = heat * (1 + shelter * .6) + (G.torchLit ? .035 : 0) + (sprinting && P.speed > 3 ? .02 : 0);
	if (st.warmth > 99 && gain > loss) gain = loss;
	st.warmth = clamp(st.warmth + (gain - loss) * dt, 0, 100);
	st.food = Math.max(0, st.food - dt * .072);
	st.water = Math.max(0, st.water - dt * .088);
	const moving = P.speed > .4 && !P.inCar;
	if (!(P.speed > 3.5) && !(moving && (G.snowEff ?? 0) > .12)) st.stamina = Math.min(100, st.stamina + dt * (st.warmth < 20 ? 6 : 12) * (st.food > 10 ? 1 : .5) * (moving ? .7 : 1.2));
	if (P.bleed > 0) {
		st.hp -= P.bleed * dt;
		if (P.bleed < .5) P.bleed = Math.max(0, P.bleed - dt * .006);
		P.dripT -= dt * (.7 + P.bleed);
		if (P.dripT <= 0) {
			P.dripT = .3 + Math.random() * .45;
			bloodDrop(P.pos.x + (Math.random() - .5) * .3, P.pos.z + (Math.random() - .5) * .3, .04 + Math.min(.1, P.bleed * .025));
		}
		if (Math.random() < dt * .05) notify("Stai sanguinando: usa una benda!", "bad");
		if (st.hp <= 0) {
			die(P.bleedCause ? P.bleedCause + " (dissanguato)" : "Dissanguato");
			return;
		}
	}
	let drain = 0, cause = "";
	if (st.warmth <= 0) {
		drain += .35;
		cause = "Ipotermia";
	}
	if (st.food <= 0) {
		drain += .12;
		cause = cause || "Fame";
	}
	if (st.water <= 0) {
		drain += .15;
		cause = cause || "Sete";
	}
	if (drain > 0) {
		st.hp -= drain * dt;
		if (st.hp <= 0) die(cause);
	} else if (st.food > 35 && st.water > 35 && st.warmth > 40) st.hp = Math.min(100, st.hp + dt * .18);
	if (st.warmth < 25 && Math.random() < dt * .05 && !G.flags.coldWarn) {
		G.flags.coldWarn = true;
		notify("Stai congelando: trova un fuoco o un riparo!", "bad");
		setTimeout(() => G.flags.coldWarn = false, 4e4);
	}
}
var KEY = "valanga_partita";
var VER = 1;
var r1 = (v) => Math.round(v * 10) / 10;
var r2 = (v) => Math.round(v * 100) / 100;
var packGrid = (g) => g.items.map((s) => [
	s.id,
	s.n,
	s.x,
	s.y,
	s.rot ? 1 : 0,
	s.dur ?? -1
]);
function unpackGrid(g, list) {
	if (!Array.isArray(list)) return;
	const out = [];
	for (const it of list) {
		if (!Array.isArray(it) || typeof it[0] !== "string" || !ITEMS[it[0]]) continue;
		const [id, n, x, y, rot, dur] = it;
		if (typeof n !== "number" || typeof x !== "number" || typeof y !== "number") continue;
		out.push({
			id,
			n: Math.max(1, Math.min(ITEMS[id].stack, n)),
			x,
			y,
			rot: !!rot,
			dur: typeof dur === "number" && dur >= 0 ? dur : void 0,
			uid: newUid()
		});
	}
	g.items = out.filter((s) => {
		const sz = g.size(s);
		return s.x >= 0 && s.y >= 0 && s.x + sz.w <= g.w && s.y + sz.h <= g.h;
	});
}
/** a container is known by what it is and where it stands */
var contKey = (c) => `${c.name}@${Math.round(c.pos.x * 2)},${Math.round(c.pos.z * 2)}`;
var deadNames = /* @__PURE__ */ new Set();
/** copy saved values over the current ones where the type matches */
function merge(into, from) {
	if (!from || typeof from !== "object") return;
	const f = from;
	for (const k of Object.keys(into)) {
		const cur = into[k], v = f[k];
		if (v === void 0) continue;
		if (cur === null || cur === void 0) into[k] = v;
		else if (typeof cur === "object" && !Array.isArray(cur) && v && typeof v === "object" && !Array.isArray(v)) merge(cur, v);
		else if (Array.isArray(cur) ? Array.isArray(v) : typeof cur === typeof v) into[k] = v;
	}
}
function saveInfo() {
	try {
		const raw = localStorage.getItem(KEY);
		if (!raw) return null;
		const s = JSON.parse(raw);
		return {
			day: typeof s?.g?.day === "number" ? s.g.day : 1,
			hour: typeof s?.g?.hour === "number" ? s.g.hour : 8,
			at: typeof s?.at === "number" ? s.at : 0
		};
	} catch {
		return null;
	}
}
function deleteSave() {
	try {
		localStorage.removeItem(KEY);
	} catch {}
}
function saveGame() {
	for (const r of raiders) {
		const e = entOf(r);
		if (r.dead && e && e.k === "enemy") deadNames.add(e.name);
	}
	let px = P.pos.x, pz = P.pos.z;
	if (P.inCar) {
		px = car.pos.x + Math.cos(car.heading) * -1.7;
		pz = car.pos.z - Math.sin(car.heading) * -1.7;
	}
	const data = {
		saveVersion: VER,
		at: Date.now(),
		g: {
			hour: G.hour,
			day: G.day,
			weather: G.weather,
			stats: G.stats,
			axeDur: G.axeDur,
			torchFuel: G.torchFuel,
			torchLit: G.torchLit && !P.inCar,
			held: G.held,
			flags: G.flags,
			car: G.car,
			killed: G.killed,
			invW: G.inv.w,
			invH: G.inv.h,
			inv: packGrid(G.inv),
			worn: {
				jacket: G.worn.jacket ? [G.worn.jacket.id, G.worn.jacket.dur ?? -1] : null,
				suit: G.worn.suit ? [G.worn.suit.id, G.worn.suit.dur ?? -1] : null
			}
		},
		p: {
			x: r2(px),
			z: r2(pz),
			heading: r2(P.heading),
			bleed: P.bleed
		},
		car: {
			x: r2(car.pos.x),
			z: r2(car.pos.z),
			heading: r2(car.heading),
			hp: car.hp,
			fuel: car.fuel,
			trunk: packGrid(car.trunk)
		},
		logs: logs.map((l) => {
			const o = l.obj, carried = l.state === "carried";
			return [
				r2(carried ? P.pos.x + Math.sin(P.heading) * .9 : o.position.x),
				r2(carried ? P.pos.y + .5 : o.position.y),
				r2(carried ? P.pos.z + Math.cos(P.heading) * .9 : o.position.z),
				r2(carried ? 0 : o.rotation.x),
				r2(o.rotation.y),
				r2(carried ? 0 : o.rotation.z),
				l.state === "car" ? 1 : 0
			];
		}),
		felled: [...felledIdx],
		picks: pickups.map((p) => [
			p.id,
			p.n,
			r1(p.pos.x),
			r1(p.pos.z),
			p.dur ?? -1
		]),
		conts: Object.fromEntries(containers.filter((c) => c.looted).map((c) => [contKey(c), packGrid(c.grid)])),
		fires: fires.filter((f) => !f.raider).map((f) => [
			r1(f.pos.x),
			r1(f.pos.z),
			Math.round(f.fuel)
		]),
		shelters: shelters.map((s) => [
			r1(s.pos.x),
			r1(s.pos.z),
			r2(s.rot)
		]),
		snares: snares.map((s) => [
			r1(s.pos.x),
			r1(s.pos.z),
			Math.round(s.timer),
			s.caught ? 1 : 0
		]),
		huts: huts.map((h) => [
			r2(h.x),
			r2(h.z),
			h.q,
			r2(h.p)
		]),
		dead: [...deadNames],
		taken: [...takenPlaces]
	};
	try {
		localStorage.setItem(KEY, JSON.stringify(data));
		return true;
	} catch {
		return false;
	}
}
var num = (v, d) => typeof v === "number" && isFinite(v) ? v : d;
var arr$1 = (v) => Array.isArray(v) ? v.filter(Array.isArray) : [];
/** put the saved game into the world that was just built; false when there is nothing usable */
function loadGame() {
	let s;
	try {
		const raw = localStorage.getItem(KEY);
		if (!raw) return false;
		s = JSON.parse(raw);
	} catch {
		return false;
	}
	if (!s || typeof s !== "object") return false;
	const g = s.g ?? {};
	G.hour = num(g.hour, G.hour);
	G.day = num(g.day, G.day);
	merge(G.weather, g.weather);
	merge(G.stats, g.stats);
	if (g.flags && typeof g.flags === "object") {
		for (const [k, v] of Object.entries(g.flags)) if (typeof v === "boolean" && k !== "coldWarn") G.flags[k] = v;
	}
	merge(G.car, g.car);
	G.axeDur = num(g.axeDur, G.axeDur);
	G.torchFuel = num(g.torchFuel, 0);
	G.killed = num(g.killed, 0);
	G.inv.resize(Math.max(G.inv.w, num(g.invW, 6)), Math.max(G.inv.h, num(g.invH, 4)));
	unpackGrid(G.inv, g.inv);
	const worn = g.worn ?? {};
	for (const slot of ["jacket", "suit"]) {
		const w = worn[slot];
		G.worn[slot] = Array.isArray(w) && typeof w[0] === "string" && ITEMS[w[0]]?.wear === slot ? {
			id: w[0],
			n: 1,
			x: 0,
			y: 0,
			rot: false,
			dur: num(w[1], -1) >= 0 ? w[1] : void 0,
			uid: newUid()
		} : null;
	}
	const held = g.held === "rifle" || g.held === "axe" || g.held === "none" ? g.held : "axe";
	setHeld(held === "rifle" && !G.inv.count("rifle") ? "axe" : held === "axe" && !G.inv.count("axe") ? "none" : held);
	G.torchLit = g.torchLit === true && G.torchFuel > 0;
	if (P.torch) P.torch.visible = G.torchLit;
	const p = s.p ?? {};
	const px = num(p.x, P.pos.x), pz = num(p.z, P.pos.z);
	P.pos.set(px, heightAt(px, pz), pz);
	P.obj.position.copy(P.pos);
	P.heading = num(p.heading, P.heading);
	P.bleed = num(p.bleed, 0);
	P.wakeT = 0;
	P.lock = 0;
	for (const o of P.anim.ones) o.active = false;
	const c = s.car ?? {};
	const cx = num(c.x, car.pos.x), cz = num(c.z, car.pos.z);
	car.pos.set(cx, heightAt(cx, cz), cz);
	car.heading = num(c.heading, car.heading);
	car.hp = num(c.hp, car.hp);
	car.fuel = num(c.fuel, car.fuel);
	unpackGrid(car.trunk, c.trunk);
	for (const i of Array.isArray(s.felled) ? s.felled : []) {
		const t = typeof i === "number" ? trees[i] : void 0;
		if (t && t.alive) felled(t);
	}
	for (const l of logs) l.obj.removeFromParent();
	logs.length = 0;
	car.logs.length = 0;
	for (const it of arr$1(s.logs)) {
		const [x, y, z, rx, ry, rz, st] = it.map((v) => num(v, 0));
		const l = spawnLog(x, z, ry);
		if (st === 1) {
			l.state = "car";
			car.logs.push(l);
			continue;
		}
		l.obj.position.y = Math.max(y, heightAt(x, z));
		l.obj.rotation.set(rx, ry, rz, "YZX");
		wakeLog(l);
	}
	layoutLogs();
	for (const pk of [...pickups]) removePickup(pk);
	for (const it of arr$1(s.picks)) {
		const [id, n, x, z, dur] = it;
		if (typeof id !== "string" || !ITEMS[id]) continue;
		spawnPickup(id, Math.max(1, num(n, 1)), num(x, 0), num(z, 0), num(dur, -1) >= 0 ? dur : void 0);
	}
	const conts = s.conts && typeof s.conts === "object" ? s.conts : {};
	for (const ct of containers) {
		const k = contKey(ct);
		if (k in conts) {
			unpackGrid(ct.grid, conts[k]);
			ct.looted = true;
		}
	}
	for (const it of arr$1(s.fires)) {
		const f = spawnFire(num(it[0], 0), num(it[1], 0));
		f.fuel = num(it[2], 0);
	}
	for (const it of arr$1(s.shelters)) spawnShelter(num(it[0], 0), num(it[1], 0), num(it[2], 0));
	for (const it of arr$1(s.snares)) {
		const sn = spawnSnare(num(it[0], 0), num(it[1], 0));
		sn.timer = it[3] ? 0 : num(it[2], 90);
	}
	for (const it of arr$1(s.huts)) buildHut(num(it[0], 0), num(it[1], 0), num(it[2], 0), num(it[3], 0));
	deadNames.clear();
	for (const n of Array.isArray(s.dead) ? s.dead : []) if (typeof n === "string") deadNames.add(n);
	for (const r of [...raiders]) {
		const e = entOf(r);
		if (e && e.k === "enemy" && deadNames.has(e.name)) removeRaider(r);
	}
	for (const id of Array.isArray(s.taken) ? s.taken : []) {
		if (typeof id !== "string") continue;
		takenPlaces.add(id);
		const pr = props.find((x) => x.place.id === id);
		if (pr) {
			pr.taken = true;
			removeProp(pr);
		}
	}
	return true;
}
var EXT = 300;
var SZ = 768;
var MPP = EXT * 2 / SZ;
var world;
var mini;
var mctx;
var big;
var bctx;
var bigOn = false;
var R2 = Math.SQRT1_2;
function paintWorld() {
	EXT = PLAY + 50;
	SZ = PLAY > 400 ? 1280 : PLAY > 300 ? 1024 : 768;
	MPP = EXT * 2 / SZ;
	world = document.createElement("canvas");
	world.width = world.height = SZ;
	const g = world.getContext("2d");
	const img = g.createImageData(SZ, SZ);
	const d = img.data;
	for (let j = 0; j < SZ; j++) for (let i = 0; i < SZ; i++) {
		const x = -EXT + (i + .5) * MPP, z = -EXT + (j + .5) * MPP;
		const h = heightAt(x, z);
		const hx = heightAt(x + MPP, z) - h, hz = heightAt(x, z + MPP) - h;
		const shade = Math.max(.45, Math.min(1.15, .92 + (hx + hz) * .9 / MPP * .35));
		const slope = Math.hypot(hx, hz) / MPP;
		const rk = Math.min(1, Math.max(0, (slope - .45) * 2.2)) * .8;
		let r = 222, gg = 230, b = 240;
		r = r * (1 - rk) + 120 * rk;
		gg = gg * (1 - rk) + 128 * rk;
		b = b * (1 - rk) + 140 * rk;
		const rd = roadAt(x, z)[0];
		if (onRiver(x, z)) {
			r = 150;
			gg = 192;
			b = 214;
		} else if (waterDepth(x, z) > .05) {
			r = 70;
			gg = 130;
			b = 140;
		} else if (rd > .35) {
			r = 112;
			gg = 100;
			b = 88;
		} else if (pathDist(x, z) < 1.4 && Math.hypot(x, z) < PLAY) {
			r *= .86;
			gg *= .86;
			b *= .88;
		}
		const out = Math.hypot(x, z) > PLAY ? .72 : 1;
		const k = (j * SZ + i) * 4;
		d[k] = r * shade * out;
		d[k + 1] = gg * shade * out;
		d[k + 2] = b * shade * out;
		d[k + 3] = 255;
	}
	g.putImageData(img, 0, 0);
	g.fillStyle = "rgba(38,58,58,0.55)";
	for (const t of trees) {
		if (!t.alive) continue;
		g.beginPath();
		g.arc((t.x + EXT) / MPP, (t.z + EXT) / MPP, 1.6, 0, Math.PI * 2);
		g.fill();
	}
	g.fillStyle = "#4a3a2c";
	for (const b of buildings) {
		if (b.name === "cave") continue;
		g.fillRect((b.minX + EXT) / MPP, (b.minZ + EXT) / MPP, Math.max(2, (b.maxX - b.minX) / MPP), Math.max(2, (b.maxZ - b.minZ) / MPP));
	}
}
var ICONS = [];
function setupIcons() {
	ICONS.push({
		...POI.cabin,
		ic: "🏠",
		label: "Baita"
	}, {
		...POI.shack,
		ic: "🏚️",
		label: "Capanno del cacciatore"
	}, {
		...POI.mine,
		ic: "⛏️",
		label: "Miniera"
	}, {
		...POI.cave,
		ic: "🕳️",
		label: "Grotta"
	}, {
		...POI.camp,
		ic: "⛺",
		label: "Campo dei predoni"
	});
	for (const h of HUTS) ICONS.push({
		x: h.x,
		z: h.z,
		ic: "🛖",
		label: "Baracca"
	});
}
/** world offset (dx, dz) -> screen offset, turned like the camera (camera looks toward -x,-z) */
function toScreen(dx, dz, s) {
	return [(dx - dz) * R2 * s, (dx + dz) * R2 * s];
}
function drawMap(ctx, cx, cy, s, px, pz) {
	const k = MPP * R2 * s;
	const ox = -EXT - px, oz = -EXT - pz;
	ctx.setTransform(k, k, -k, k, cx + (ox - oz) * R2 * s, cy + (ox + oz) * R2 * s);
	ctx.imageSmoothingEnabled = true;
	ctx.drawImage(world, 0, 0);
	ctx.setTransform(1, 0, 0, 1, 0, 0);
}
function drawIcons(ctx, cx, cy, s, px, pz, rad, labels) {
	ctx.textAlign = "center";
	ctx.textBaseline = "middle";
	const put = (x, z, f) => {
		const [sx, sy] = toScreen(x - px, z - pz, s);
		if (sx * sx + sy * sy > rad * rad) return;
		f(cx + sx, cy + sy);
	};
	ctx.font = labels ? "18px sans-serif" : "13px sans-serif";
	for (const ic of ICONS) put(ic.x, ic.z, (x, y) => {
		ctx.fillText(ic.ic, x, y);
		if (labels) {
			ctx.font = "11px sans-serif";
			ctx.fillStyle = "rgba(10,14,20,.85)";
			ctx.fillText(ic.label, x, y + 15);
			ctx.fillStyle = "#fff";
			ctx.font = "18px sans-serif";
		}
	});
	for (const f of fires) if (f.fuel > 0) put(f.pos.x, f.pos.z, (x, y) => {
		ctx.fillStyle = "#ffa040";
		ctx.beginPath();
		ctx.arc(x, y, 3.5, 0, 7);
		ctx.fill();
	});
	put(car.pos.x, car.pos.z, (x, y) => {
		ctx.font = labels ? "16px sans-serif" : "12px sans-serif";
		ctx.fillText("🚙", x, y);
	});
}
function arrow(ctx, x, y, h, size) {
	const [fx, fy] = toScreen(Math.sin(h), Math.cos(h), 1);
	const a = Math.atan2(fy, fx);
	ctx.save();
	ctx.translate(x, y);
	ctx.rotate(a);
	ctx.fillStyle = "#ffd84a";
	ctx.strokeStyle = "#1a1206";
	ctx.lineWidth = 1.5;
	ctx.beginPath();
	ctx.moveTo(size, 0);
	ctx.lineTo(-size * .7, size * .65);
	ctx.lineTo(-size * .35, 0);
	ctx.lineTo(-size * .7, -size * .65);
	ctx.closePath();
	ctx.fill();
	ctx.stroke();
	ctx.restore();
}
function north(ctx, cx, cy, rad) {
	const [nx, ny] = toScreen(0, -1, 1);
	const x = cx + nx * (rad - 11), y = cy + ny * (rad - 11);
	ctx.fillStyle = "rgba(10,14,20,.75)";
	ctx.beginPath();
	ctx.arc(x, y, 8, 0, 7);
	ctx.fill();
	ctx.fillStyle = "#e8eef5";
	ctx.font = "bold 10px sans-serif";
	ctx.textAlign = "center";
	ctx.textBaseline = "middle";
	ctx.fillText("N", x, y + .5);
}
function repaintMinimap() {
	if (world) paintWorld();
}
function initMinimap() {
	paintWorld();
	setupIcons();
	const wrap = document.createElement("div");
	wrap.className = "minimap";
	mini = document.createElement("canvas");
	mini.width = mini.height = 200;
	wrap.appendChild(mini);
	const hint = document.createElement("div");
	hint.className = "mm-hint";
	hint.textContent = "M · mappa";
	wrap.appendChild(hint);
	(document.getElementById("ui") ?? document.body).appendChild(wrap);
	mctx = mini.getContext("2d");
	big = document.createElement("div");
	big.className = "bigmap";
	const bc = document.createElement("canvas");
	bc.width = bc.height = 720;
	big.innerHTML = "<div class=\"bm-title\">LA VALLE <span>M o Esc per chiudere</span></div>";
	big.appendChild(bc);
	document.body.appendChild(big);
	bctx = bc.getContext("2d");
	window.addEventListener("keydown", (e) => {
		if (e.code === "KeyM" && !e.repeat) {
			bigOn = !bigOn;
			big.classList.toggle("on", bigOn);
		} else if (e.code === "Escape" && bigOn) {
			bigOn = false;
			big.classList.remove("on");
		}
	});
	big.addEventListener("pointerdown", () => {
		bigOn = false;
		big.classList.remove("on");
	});
}
var tick$1 = 0;
function updateMinimap(px, pz, heading, show) {
	if (!mini) return;
	mini.parentElement.style.display = show ? "block" : "none";
	if (!show) return;
	if ((tick$1++ & 1) === 0) {
		const W = 200, c = W / 2, rad = W / 2 - 4, s = rad / 62;
		mctx.setTransform(1, 0, 0, 1, 0, 0);
		mctx.clearRect(0, 0, W, W);
		mctx.save();
		mctx.beginPath();
		mctx.arc(c, c, rad, 0, Math.PI * 2);
		mctx.clip();
		mctx.fillStyle = "#9aa6b2";
		mctx.fillRect(0, 0, W, W);
		drawMap(mctx, c, c, s, px, pz);
		drawIcons(mctx, c, c, s, px, pz, 90, false);
		mctx.restore();
		arrow(mctx, c, c, heading, 9);
		north(mctx, c, c, rad);
	}
	if (bigOn) {
		const W = 720, c = W / 2, s = (W / 2 - 20) / (PLAY + 40);
		bctx.setTransform(1, 0, 0, 1, 0, 0);
		bctx.clearRect(0, 0, W, W);
		bctx.save();
		bctx.beginPath();
		bctx.arc(c, c, W / 2 - 4, 0, Math.PI * 2);
		bctx.clip();
		bctx.fillStyle = "#7d8996";
		bctx.fillRect(0, 0, W, W);
		drawMap(bctx, c, c, s, 0, 0);
		bctx.fillStyle = "#fff";
		drawIcons(bctx, c, c, s, 0, 0, W / 2, true);
		bctx.restore();
		const [sx, sy] = toScreen(px, pz, s);
		arrow(bctx, c + sx, c + sy, heading, 11);
		north(bctx, c, c, W / 2 - 4);
	}
}
var ROAD_TYPES = [
	"Fango",
	"Ghiaia",
	"Asfalto"
];
var VERGE = 3.2;
var EDGE = .9;
var texOf = (x) => (x + WORLD) / (WORLD * 2) * RS - .5;
var worldOf = (i) => (i + .5) / RS * WORLD * 2 - WORLD;
function strokeBox$1(r, from = 0, to = r.p.length) {
	const pad = r.w / 2 + EDGE + (r.g ? VERGE : 0) + 1;
	let x0 = 1e9, z0 = 1e9, x1 = -1e9, z1 = -1e9;
	for (let k = from; k < to; k += 2) {
		x0 = Math.min(x0, r.p[k]);
		x1 = Math.max(x1, r.p[k]);
		z0 = Math.min(z0, r.p[k + 1]);
		z1 = Math.max(z1, r.p[k + 1]);
	}
	return {
		x0: x0 - pad,
		z0: z0 - pad,
		x1: x1 + pad,
		z1: z1 + pad
	};
}
var join$1 = (a, b) => a ? {
	x0: Math.min(a.x0, b.x0),
	z0: Math.min(a.z0, b.z0),
	x1: Math.max(a.x1, b.x1),
	z1: Math.max(a.z1, b.z1)
} : { ...b };
var overlaps = (a, b) => a.x0 <= b.x1 && a.x1 >= b.x0 && a.z0 <= b.z1 && a.z1 >= b.z0;
/** draw one segment (or a dot) of a road into the mask, limited to the clip box */
function rasterSeg(r, ax, az, bx, bz, clip) {
	const hw = r.w / 2, reach = hw + EDGE + (r.g ? VERGE : 0);
	const i0 = Math.max(0, Math.floor(texOf(Math.max(Math.min(ax, bx) - reach, clip.x0)))), i1 = Math.min(RS - 1, Math.ceil(texOf(Math.min(Math.max(ax, bx) + reach, clip.x1))));
	const j0 = Math.max(0, Math.floor(texOf(Math.max(Math.min(az, bz) - reach, clip.z0)))), j1 = Math.min(RS - 1, Math.ceil(texOf(Math.min(Math.max(az, bz) + reach, clip.z1))));
	const dx = bx - ax, dz = bz - az, L2 = dx * dx + dz * dz;
	const ch = r.t;
	for (let j = j0; j <= j1; j++) {
		const wz = worldOf(j);
		for (let i = i0; i <= i1; i++) {
			const wx = worldOf(i);
			let u = L2 > 1e-6 ? ((wx - ax) * dx + (wz - az) * dz) / L2 : 0;
			u = u < 0 ? 0 : u > 1 ? 1 : u;
			const d = Math.hypot(wx - ax - dx * u, wz - az - dz * u);
			if (d > reach) continue;
			const k = (j * RS + i) * 4;
			const w = Math.round(smooth(hw + EDGE, hw - EDGE, d) * 255);
			if (w > roadData[k + ch]) roadData[k + ch] = w;
			if (r.g) {
				const v = Math.round(smooth(hw + EDGE + VERGE, hw + EDGE * .3 + VERGE * .45, d) * 255);
				if (v > roadData[k + 3]) roadData[k + 3] = v;
			}
		}
	}
}
function rasterStroke(r, clip, from = 0) {
	const p = r.p;
	if (p.length === 2) {
		rasterSeg(r, p[0], p[1], p[0], p[1], clip);
		return;
	}
	for (let k = Math.max(0, from); k + 3 < p.length; k += 2) if (overlaps({
		x0: Math.min(p[k], p[k + 2]) - r.w - VERGE - 2,
		x1: Math.max(p[k], p[k + 2]) + r.w + VERGE + 2,
		z0: Math.min(p[k + 1], p[k + 3]) - r.w - VERGE - 2,
		z1: Math.max(p[k + 1], p[k + 3]) + r.w + VERGE + 2
	}, clip)) rasterSeg(r, p[k], p[k + 1], p[k + 2], p[k + 3], clip);
}
/** send the changed rows of the mask to the GPU */
function upload(b) {
	if (!b) {
		roadTex.clearUpdateRanges();
		roadTex.needsUpdate = true;
		return;
	}
	const i0 = Math.max(0, Math.floor(texOf(b.x0)) - 1), i1 = Math.min(RS - 1, Math.ceil(texOf(b.x1)) + 1);
	const j0 = Math.max(0, Math.floor(texOf(b.z0)) - 1), j1 = Math.min(RS - 1, Math.ceil(texOf(b.z1)) + 1);
	if (i1 < i0 || j1 < j0) return;
	for (let j = j0; j <= j1; j++) roadTex.addUpdateRange((j * RS + i0) * 4, (i1 - i0 + 1) * 4);
	roadTex.needsUpdate = true;
}
/** redraw every road that touches the box (after erasing or undoing) */
function redrawBox(b) {
	const i0 = Math.max(0, Math.floor(texOf(b.x0))), i1 = Math.min(RS - 1, Math.ceil(texOf(b.x1)));
	const j0 = Math.max(0, Math.floor(texOf(b.z0))), j1 = Math.min(RS - 1, Math.ceil(texOf(b.z1)));
	for (let j = j0; j <= j1; j++) roadData.fill(0, (j * RS + i0) * 4, (j * RS + i1 + 1) * 4);
	const clip = {
		x0: worldOf(i0) - .01,
		x1: worldOf(i1) + .01,
		z0: worldOf(j0) - .01,
		z1: worldOf(j1) + .01
	};
	for (const r of level.roads) if (overlaps(strokeBox$1(r), clip)) rasterStroke(r, clip);
}
function initRoadMask() {
	allocRoads();
	const all = {
		x0: -WORLD,
		z0: -WORLD,
		x1: WORLD,
		z1: WORLD
	};
	for (const r of level.roads) rasterStroke(r, all);
	roadU.uRoadOn.value = 1;
	upload(null);
	loadRoadTextures();
}
var verge = null;
var sceneRef;
var VMAX = 24e3;
function buildVerges() {
	if (!verge) {
		verge = new InstancedMesh(vegAssets.grassGeo, vegAssets.grassMat, VMAX);
		verge.castShadow = false;
		verge.receiveShadow = true;
		verge.frustumCulled = false;
		sceneRef.add(verge);
	}
	const m = new Matrix4(), q = new Quaternion(), s = new Vector3(), v = new Vector3(), up = new Vector3(0, 1, 0);
	let n = 0;
	level.roads.forEach((r, ri) => {
		if (!r.g) return;
		const R = mulberry32(1013 + ri * 7919);
		const p = r.p;
		for (let k = 0; k + 3 < p.length && n < VMAX; k += 2) {
			const ax = p[k], az = p[k + 1], dx = p[k + 2] - ax, dz = p[k + 3] - az, L = Math.hypot(dx, dz);
			if (L < .01) continue;
			const nx = -dz / L, nz = dx / L;
			for (let t = 0; t < L && n < VMAX; t += .55 + R() * .5) for (const side of [-1, 1]) {
				if (R() < .28) continue;
				const off = r.w / 2 + .2 + Math.pow(R(), 1.6) * VERGE * .85;
				const x = ax + dx * (t / L) + nx * off * side + (R() - .5) * .4, z = az + dz * (t / L) + nz * off * side + (R() - .5) * .4;
				if (roadAt(x, z)[0] > .18 || onRiver(x, z) || waterDepth(x, z) > .02 || liftAt(x, z) > .6) continue;
				const sc = .45 + R() * .6;
				q.setFromAxisAngle(up, R() * 6.28);
				s.set(sc, sc * (.8 + R() * .5), sc);
				v.set(x, heightAt(x, z) - .04, z);
				verge.setMatrixAt(n++, m.compose(v, q, s));
				if (n >= VMAX) break;
			}
		}
	});
	verge.count = n;
	verge.instanceMatrix.needsUpdate = true;
	verge.computeBoundingSphere();
}
var ZERO$2 = new Matrix4().makeScale(0, 0, 0);
var roadHid = /* @__PURE__ */ new Set();
var _m$2 = new Matrix4();
var _p$2 = new Vector3();
var _q$2 = new Quaternion();
var _s$2 = new Vector3();
/** bushes and grass tufts standing on a road are tucked away; they come back if the road is erased */
function plantsInBox(b) {
	layers.plants.forEach((c, pi) => {
		const li = 3 + pi;
		for (const [k, list] of c.buckets) {
			const im = c.meshes.get(k);
			if (!im) continue;
			let changed = false;
			for (let i = 0; i < list.length; i++) {
				const key = `${li}|${k}|${i}`;
				const e = level.props.edits.find((x) => x.l === li && x.k === k && x.i === i);
				if (e?.del) continue;
				const o = list[i].elements;
				const x = e?.p ? e.p[0] : o[12], z = e?.p ? e.p[2] : o[14];
				if (b && (x < b.x0 || x > b.x1 || z < b.z0 || z > b.z1)) continue;
				const on = roadAt(x, z)[0] > .3 || waterDepth(x, z) > .03 || liftAt(x, z) > .6 || pi === 0 && (waterDepth(x + .5, z) > .03 || waterDepth(x - .5, z) > .03 || waterDepth(x, z + .5) > .03 || waterDepth(x, z - .5) > .03);
				const hid = roadHid.has(key);
				if (on && !hid) {
					im.setMatrixAt(i, ZERO$2);
					roadHid.add(key);
					changed = true;
				} else if (!on && hid) {
					list[i].decompose(_p$2, _q$2, _s$2);
					if (e?.p) _p$2.fromArray(e.p);
					if (e?.q) _q$2.fromArray(e.q);
					if (e?.s) _s$2.fromArray(e.s);
					im.setMatrixAt(i, _m$2.compose(_p$2, _q$2, _s$2));
					roadHid.delete(key);
					changed = true;
				}
			}
			if (changed) im.instanceMatrix.needsUpdate = true;
		}
	});
}
/** things lying on the snow follow it down to the road (or back up) */
function settle(b) {
	const inside = (x, z) => x >= b.x0 && x <= b.x1 && z >= b.z0 && z <= b.z1;
	for (const pk of pickups) if (inside(pk.pos.x, pk.pos.z)) {
		pk.obj.position.y = surfaceY(pk.pos.x, pk.pos.z) - .04;
		pk.glow.position.y = pk.obj.position.y + .3;
	}
	for (const l of logs) if (l.state === "ground" && inside(l.pos.x, l.pos.z)) wakeLog(l);
}
/** after the vegetation exists */
function initRoadWorld(scene) {
	sceneRef = scene;
	plantsInBox(null);
	buildVerges();
}
var onChange$1 = null;
function onRoadsChanged(f) {
	onChange$1 = f;
}
function afterChange(b, final) {
	upload(b);
	refreshSnowArea(b.x0, b.z0, b.x1, b.z1);
	plantsInBox(b);
	settle(b);
	if (final) {
		buildVerges();
		onChange$1?.();
	}
}
var cur$1 = null;
var pend$1 = null;
function beginRoad(t, w, g, x, z) {
	cur$1 = {
		t,
		w: +w.toFixed(2),
		g,
		p: [+x.toFixed(2), +z.toFixed(2)]
	};
	level.roads.push(cur$1);
	const b = strokeBox$1(cur$1);
	rasterStroke(cur$1, b);
	afterChange(b, false);
}
/** extend the road being drawn; points are kept a short step apart so the eraser can cut anywhere */
function extendRoad(x, z) {
	if (!cur$1) return;
	const p = cur$1.p, lx = p[p.length - 2], lz = p[p.length - 1];
	const step = Math.max(.8, Math.min(3, cur$1.w * .3));
	const d = Math.hypot(x - lx, z - lz);
	if (d < step) return;
	const from = p.length - 2;
	const n = Math.floor(d / step);
	for (let i = 1; i <= n; i++) p.push(+(lx + (x - lx) * i / n).toFixed(2), +(lz + (z - lz) * i / n).toFixed(2));
	const b = strokeBox$1(cur$1, from);
	rasterStroke(cur$1, b, from);
	pend$1 = join$1(pend$1, b);
	afterChange(b, false);
}
function endRoad() {
	if (!cur$1) return;
	cur$1 = null;
	const b = pend$1;
	pend$1 = null;
	afterChange(b ?? {
		x0: 0,
		z0: 0,
		x1: 0,
		z1: 0
	}, true);
}
/** cut every road inside a circle */
function eraseRoads(x, z, rad) {
	let box = null;
	const out = [];
	for (const r of level.roads) {
		let hit = false;
		for (let k = 0; k < r.p.length; k += 2) if (Math.hypot(r.p[k] - x, r.p[k + 1] - z) < rad + r.w * .15) {
			hit = true;
			break;
		}
		if (!hit) {
			out.push(r);
			continue;
		}
		box = join$1(box, strokeBox$1(r));
		let piece = [];
		for (let k = 0; k < r.p.length; k += 2) if (Math.hypot(r.p[k] - x, r.p[k + 1] - z) < rad + r.w * .15) {
			if (piece.length >= 4) out.push({
				...r,
				p: piece
			});
			piece = [];
		} else piece.push(r.p[k], r.p[k + 1]);
		if (piece.length >= 4) out.push({
			...r,
			p: piece
		});
	}
	if (!box) return false;
	level.roads.length = 0;
	level.roads.push(...out);
	redrawBox(box);
	afterChange(box, true);
	return true;
}
function undoRoad() {
	const r = level.roads.pop();
	if (!r) return false;
	const b = strokeBox$1(r);
	redrawBox(b);
	afterChange(b, true);
	return true;
}
function clearRoads() {
	if (!level.roads.length) return false;
	let b = null;
	for (const r of level.roads) b = join$1(b, strokeBox$1(r));
	level.roads.length = 0;
	redrawBox(b);
	afterChange(b, true);
	return true;
}
var group;
var mat;
var flowU = {
	uFlow: { value: new Vector2() },
	uWindS: { value: .3 }
};
function updateWater(dt) {
	const W = sharedUniforms.uWindV.value;
	const k = Math.min(1, dt * .8);
	flowU.uWindS.value += (Math.min(1.3, Math.hypot(W.x, W.z)) - flowU.uWindS.value) * k;
	const f = flowU.uFlow.value;
	f.x += (W.x * .05 + .012) * dt;
	f.y += (W.z * .05 + .008) * dt;
	if (Math.abs(f.x) > 512) f.x %= 512;
	if (Math.abs(f.y) > 512) f.y %= 512;
}
function material() {
	const m = new MeshStandardMaterial({
		color: 16777215,
		roughness: .04,
		metalness: 0,
		transparent: true,
		depthWrite: false,
		envMapIntensity: 2.6
	});
	m.onBeforeCompile = (sh) => {
		Object.assign(sh.uniforms, {
			uTime: sharedUniforms.uTime,
			uWindV: sharedUniforms.uWindV,
			uSunDir: sharedUniforms.uSunDir,
			uSunCol: sharedUniforms.uSunCol,
			uNoise: roadArrU.uNoise,
			...flowU
		});
		sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nattribute float aDepth; varying float vDepth; varying vec3 vWP; uniform float uTime; uniform vec3 uWindV; uniform float uWindS;").replace("#include <begin_vertex>", `#include <begin_vertex>
{
  vec3 wp = (modelMatrix * vec4(transformed, 1.0)).xyz;
  float a = 0.5 + uWindS * 0.8;
  float wv = sin(wp.x * 0.9 + uTime * 1.7) * 0.5 + sin(wp.z * 1.3 - uTime * 2.1) * 0.35 + sin((wp.x + wp.z) * 2.3 + uTime * 3.1) * 0.15;
  transformed.y += wv * 0.035 * a * smoothstep(0.0, 0.5, aDepth);
}`).replace("#include <worldpos_vertex>", "#include <worldpos_vertex>\nvWP = (modelMatrix * vec4(transformed, 1.0)).xyz; vDepth = aDepth;");
		sh.fragmentShader = sh.fragmentShader.replace("#include <common>", `#include <common>
varying float vDepth; varying vec3 vWP; uniform float uTime; uniform vec3 uWindV; uniform vec2 uFlow; uniform float uWindS; uniform vec3 uSunDir; uniform vec3 uSunCol; uniform sampler2D uNoise;
vec2 slope(vec2 uv, float e) {
  float c = texture2D(uNoise, uv).r;
  return vec2(texture2D(uNoise, uv + vec2(e, 0.0)).r - c, texture2D(uNoise, uv + vec2(0.0, e)).r - c) / e;
}`).replace("#include <map_fragment>", `
float dpt = max(vDepth, 0.0);
vec3 shallow = vec3(0.16, 0.42, 0.42), deep = vec3(0.015, 0.09, 0.11);
vec3 wc = mix(shallow, deep, smoothstep(0.1, 2.2, dpt));
// foam where it laps the shore
float fn = texture2D(uNoise, vWP.xz / 3.0 + vec2(uTime * 0.02, -uTime * 0.015)).b;
float foam = smoothstep(0.22, 0.0, dpt) * smoothstep(0.35, 0.65, fn + sin(uTime * 1.3 + dpt * 30.0) * 0.12);
wc = mix(wc, vec3(0.86, 0.9, 0.92), foam * 0.8);
diffuseColor.rgb = wc;
diffuseColor.a = mix(0.55, 0.95, smoothstep(0.0, 1.0, dpt)) + foam * 0.3;
diffuseColor.a *= smoothstep(0.0, 0.06, dpt);
`).replace("#include <roughnessmap_fragment>", "float roughnessFactor = mix(0.035, 0.5, foam);").replace("#include <normal_fragment_maps>", `
{
  // two layers of ripples drifting with the wind, plus fine chop
  // three layers of ripples at different sizes, each drifting its own way so no single pattern slides as a sheet
  vec2 f = uFlow;
  vec2 s1 = slope(vWP.xz / 9.0 + f * 0.11, 1.0 / 512.0) * 0.03;
  vec2 s2 = slope(vWP.xz / 3.1 + vec2(-f.y, f.x) * 0.32 + 0.21, 1.0 / 512.0) * 0.022;
  vec2 s3 = slope(vWP.xz / 1.1 + vec2(f.x, -f.y) * 0.9 + 0.37 + uTime * vec2(0.021, -0.017), 1.0 / 512.0) * 0.012;
  // fine, always-moving chop: this is what makes the surface glitter
  vec2 s4 = slope(vWP.xz / 0.42 + f * 1.7 + uTime * vec2(-0.043, 0.051), 1.0 / 512.0) * 0.006;
  vec2 sl = (s1 + s2 + s3 + s4) * (0.85 + uWindS * 0.9);
  vec3 wn = normalize(vec3(-sl.x, 1.0, -sl.y));
  normal = normalize((viewMatrix * vec4(wn, 0.0)).xyz);
}`).replace("#include <emissivemap_fragment>", `#include <emissivemap_fragment>
{
  // sparkle of the low sun on the ripples
  vec3 V = normalize(cameraPosition - vWP);
  vec3 Nw = normalize((inverse(viewMatrix) * vec4(normal, 0.0)).xyz);
  vec3 Hh = normalize(V + normalize(uSunDir));
  float nh = max(dot(Nw, Hh), 0.0);
  float sp = pow(nh, 380.0) * 4.0 + pow(nh, 60.0) * 0.35;
  // twinkling points of light on the wave crests
  float tw = texture2D(uNoise, vWP.xz / 0.8 + uFlow * 2.3 + uTime * vec2(0.031, -0.027)).b;
  float spark = smoothstep(0.86, 0.95, tw) * pow(nh, 14.0) * 3.0;
  totalEmissiveRadiance += uSunCol * (sp + spark) * (1.0 - foam);
  // fresnel: grazing views mirror more of the sky
  float fr = pow(1.0 - max(dot(Nw, V), 0.0), 4.0);
  diffuseColor.a = clamp(diffuseColor.a + fr * 0.4, 0.0, 1.0);
}`);
	};
	m.customProgramCacheKey = () => "pondwater";
	return m;
}
function initWater(scene) {
	group = new Group();
	group.name = "ponds";
	scene.add(group);
	mat = material();
	rebuildWater();
}
/** one mesh per patch of water cells (rebuilt after every sculpt stroke) */
function rebuildWater() {
	if (!group) return;
	for (const c of [...group.children]) {
		c.geometry.dispose();
		group.remove(c);
	}
	const { N, CELL, WORLD, H } = grid$1();
	const T = 64;
	for (let tj = 0; tj < N - 1; tj += T) for (let ti = 0; ti < N - 1; ti += T) {
		const pos = [], dep = [], idx = [];
		const vid = /* @__PURE__ */ new Map();
		const v = (i, j, lv) => {
			const k = j * N + i;
			let id = vid.get(k);
			if (id === void 0) {
				id = pos.length / 3;
				vid.set(k, id);
				pos.push(-WORLD + i * CELL, lv, -WORLD + j * CELL);
				dep.push(lv - H[k]);
			}
			return id;
		};
		for (let j = tj; j < Math.min(tj + T, N - 1); j++) for (let i = ti; i < Math.min(ti + T, N - 1); i++) {
			const a = WL[j * N + i], b = WL[j * N + i + 1], c = WL[(j + 1) * N + i], d = WL[(j + 1) * N + i + 1];
			const lv = Math.max(a, b, c, d);
			if (lv < -1e8) continue;
			if (Math.min(H[j * N + i], H[j * N + i + 1], H[(j + 1) * N + i], H[(j + 1) * N + i + 1]) > lv) continue;
			const p0 = v(i, j, lv), p1 = v(i + 1, j, lv), p2 = v(i, j + 1, lv), p3 = v(i + 1, j + 1, lv);
			idx.push(p0, p2, p1, p1, p2, p3);
		}
		if (!idx.length) continue;
		const g = new BufferGeometry();
		g.setAttribute("position", new Float32BufferAttribute(pos, 3));
		g.setAttribute("aDepth", new Float32BufferAttribute(dep, 1));
		g.setIndex(idx);
		g.computeVertexNormals();
		g.computeBoundingSphere();
		const m = new Mesh(g, mat);
		m.receiveShadow = true;
		m.renderOrder = 2;
		group.add(m);
	}
}
var SHAPES = [
	"Tondo",
	"Roccioso",
	"Squadrato"
];
/** brush strength 0..1 at offset (dx, dz) from a dab */
function falloff(st, dx, dz, wx, wz) {
	const r = st.r;
	if (st.s === 2) {
		const c = Math.cos(st.a), s = Math.sin(st.a);
		const lx = dx * c - dz * s, lz = dx * s + dz * c;
		return smooth(r, r * .86, Math.max(Math.abs(lx), Math.abs(lz)));
	}
	const d = Math.hypot(dx, dz);
	if (st.s === 1) {
		const rr = r * (.82 + .4 * fbm(wx * .11 + 3.7, wz * .11 - 1.3, 3));
		let f = smooth(rr, rr * .4, d) * (.82 + .36 * fbm(wx * .35 - 9, wz * .35 + 4, 2));
		const k = f * 4, fl = Math.floor(k);
		f = f * .35 + (fl + smooth(.55, .9, k - fl)) / 4 * .65;
		return Math.max(0, Math.min(1.15, f));
	}
	return smooth(r, r * .3, d);
}
/** houses, huts, camps and the start keep their flat ground */
function protect(x, z) {
	let p = 1;
	for (const f of flatTargets) p = Math.min(p, smooth(f.r * .7, f.r * 1.15, Math.hypot(x - f.x, z - f.z)));
	return p;
}
function dabBox(st, x, z) {
	const R = st.r * (st.s === 2 ? 1.45 : 1.3) + 1;
	return {
		x0: x - R,
		z0: z - R,
		x1: x + R,
		z1: z + R
	};
}
var join = (a, b) => a ? {
	x0: Math.min(a.x0, b.x0),
	z0: Math.min(a.z0, b.z0),
	x1: Math.max(a.x1, b.x1),
	z1: Math.max(a.z1, b.z1)
} : { ...b };
function strokeBox(st) {
	let b = null;
	for (let k = 0; k < st.p.length; k += 2) b = join(b, dabBox(st, st.p[k], st.p[k + 1]));
	return b;
}
/** write one dab into the lift grid (raising keeps the highest, digging the deepest) */
function dab(st, x, z, clip) {
	const { N, CELL, WORLD } = grid$1();
	let b = dabBox(st, x, z);
	if (clip) b = {
		x0: Math.max(b.x0, clip.x0),
		z0: Math.max(b.z0, clip.z0),
		x1: Math.min(b.x1, clip.x1),
		z1: Math.min(b.z1, clip.z1)
	};
	const i0 = Math.max(0, Math.ceil((b.x0 + WORLD) / CELL)), i1 = Math.min(N - 1, Math.floor((b.x1 + WORLD) / CELL));
	const j0 = Math.max(0, Math.ceil((b.z0 + WORLD) / CELL)), j1 = Math.min(N - 1, Math.floor((b.z1 + WORLD) / CELL));
	for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
		const wx = -WORLD + i * CELL, wz = -WORLD + j * CELL;
		const f = falloff(st, wx - x, wz - z, wx, wz);
		if (f <= 0) continue;
		const v = st.h * f * protect(wx, wz), k = j * N + i;
		if (st.h > 0) {
			if (v > DL$1[k]) DL$1[k] = v;
		} else if (v < DL$1[k]) DL$1[k] = v;
	}
}
/** H = generated ground + lift, inside the box */
function bake(b) {
	const { N, CELL, WORLD, H, H0 } = grid$1();
	const i0 = Math.max(0, Math.floor((b.x0 + WORLD) / CELL)), i1 = Math.min(N - 1, Math.ceil((b.x1 + WORLD) / CELL));
	const j0 = Math.max(0, Math.floor((b.z0 + WORLD) / CELL)), j1 = Math.min(N - 1, Math.ceil((b.z1 + WORLD) / CELL));
	for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
		const k = j * N + i;
		H[k] = H0[k] + DL$1[k];
	}
}
/** redo every stroke touching the box (undo, clear) */
function replay(b) {
	const { N, CELL, WORLD } = grid$1();
	const i0 = Math.max(0, Math.floor((b.x0 + WORLD) / CELL)), i1 = Math.min(N - 1, Math.ceil((b.x1 + WORLD) / CELL));
	const j0 = Math.max(0, Math.floor((b.z0 + WORLD) / CELL)), j1 = Math.min(N - 1, Math.ceil((b.z1 + WORLD) / CELL));
	for (let j = j0; j <= j1; j++) DL$1.fill(0, j * N + i0, j * N + i1 + 1);
	const clip = {
		x0: -WORLD + i0 * CELL - .01,
		x1: -WORLD + i1 * CELL + .01,
		z0: -WORLD + j0 * CELL - .01,
		z1: -WORLD + j1 * CELL + .01
	};
	for (const st of level.sculpt) for (let k = 0; k < st.p.length; k += 2) {
		const db = dabBox(st, st.p[k], st.p[k + 1]);
		if (db.x0 <= clip.x1 && db.x1 >= clip.x0 && db.z0 <= clip.z1 && db.z1 >= clip.z0) dab(st, st.p[k], st.p[k + 1], clip);
	}
	bake(b);
}
/** ponds: every dug hollow fills with water up to its lowest rim */
function computeWater() {
	const { N, H, H0 } = grid$1();
	WL.fill(-1e9);
	const seen = new Uint8Array(N * N);
	const q = [];
	for (let s = 0; s < N * N; s++) {
		if (seen[s] || DL$1[s] > -.35) continue;
		const comp = [];
		q.length = 0;
		q.push(s);
		seen[s] = 1;
		while (q.length) {
			const k = q.pop();
			comp.push(k);
			const i = k % N, j = k / N | 0;
			for (const n of [
				i > 0 ? k - 1 : -1,
				i < N - 1 ? k + 1 : -1,
				j > 0 ? k - N : -1,
				j < N - 1 ? k + N : -1
			]) if (n >= 0 && !seen[n] && DL$1[n] < -.12) {
				seen[n] = 1;
				q.push(n);
			}
		}
		let rim = 1e9, bottom = 1e9, top0 = -1e9;
		const inC = new Set(comp);
		for (const k of comp) {
			bottom = Math.min(bottom, H[k]);
			top0 = Math.max(top0, H0[k]);
			const i = k % N;
			for (const n of [
				i > 0 ? k - 1 : -1,
				i < N - 1 ? k + 1 : -1,
				k - N,
				k + N
			]) if (n >= 0 && n < N * N && !inC.has(n)) rim = Math.min(rim, H[n]);
		}
		const lv = Math.min(rim - .12, top0 - .1);
		if (lv < bottom + .15) continue;
		for (const k of comp) if (H[k] < lv + .4) WL[k] = lv;
		for (let pass = 0; pass < 2; pass++) for (const k of comp) {
			const i = k % N;
			for (const n of [
				i > 0 ? k - 1 : -1,
				i < N - 1 ? k + 1 : -1,
				k - N,
				k + N
			]) if (n >= 0 && n < N * N && WL[n] < -1e8 && H[n] < lv + .5) WL[n] = lv;
		}
	}
}
/** at boot, right after the heights */
function initSculptBoot() {
	initSculpt();
	const { WORLD } = grid$1();
	for (const st of level.sculpt) for (let k = 0; k < st.p.length; k += 2) dab(st, st.p[k], st.p[k + 1]);
	if (level.sculpt.length) bake({
		x0: -WORLD,
		z0: -WORLD,
		x1: WORLD,
		z1: WORLD
	});
	computeWater();
}
var _m$1 = new Matrix4();
function gather(b) {
	const out = [];
	const inside = (x, z) => x >= b.x0 && x <= b.x1 && z >= b.z0 && z <= b.z1;
	const add = (x, z, set) => {
		if (inside(x, z)) out.push({
			x,
			z,
			y0: heightAt(x, z),
			set
		});
	};
	for (const t of trees) {
		if (!t.alive) continue;
		add(t.x, t.z, (dy) => {
			t.h += dy;
			for (const a of level.trees.added) if (a.p[1] != null && Math.abs((a.p[0] ?? 0) - t.x) < .02 && Math.abs((a.p[2] ?? 0) - t.z) < .02) a.p[1] = +(a.p[1] + dy).toFixed(3);
			for (const e of level.trees.edits) if (e.p && Math.abs(e.p[0] - t.x) < .02 && Math.abs(e.p[2] - t.z) < .02) e.p[1] = +(e.p[1] + dy).toFixed(3);
			for (const r of t.refs) {
				const im = r.c.meshes.get(r.r.k);
				if (!im) continue;
				im.getMatrixAt(r.r.i, _m$1);
				_m$1.elements[13] += dy;
				im.setMatrixAt(r.r.i, _m$1);
				im.instanceMatrix.needsUpdate = true;
			}
		});
	}
	[...layers.rocks, ...layers.plants].forEach((c, li) => {
		for (const [k, list] of c.buckets) {
			const im = c.meshes.get(k);
			if (!im) continue;
			list.forEach((o, i) => add(o.elements[12], o.elements[14], (dy) => {
				o.elements[13] += dy;
				im.getMatrixAt(i, _m$1);
				if (_m$1.elements[0] !== 0 || _m$1.elements[5] !== 0) {
					_m$1.elements[13] += dy;
					im.setMatrixAt(i, _m$1);
				}
				im.instanceMatrix.needsUpdate = true;
				const e = level.props.edits.find((x) => x.l === li && x.k === k && x.i === i);
				if (e?.p) e.p[1] = +(e.p[1] + dy).toFixed(3);
			}));
		}
	});
	for (let i = 0; i < stumpMesh.count; i++) {
		stumpMesh.getMatrixAt(i, _m$1);
		const e = _m$1.elements;
		add(e[12], e[14], (dy) => {
			stumpMesh.getMatrixAt(i, _m$1);
			_m$1.elements[13] += dy;
			stumpMesh.setMatrixAt(i, _m$1);
			stumpMesh.instanceMatrix.needsUpdate = true;
		});
	}
	for (const c of containers) add(c.pos.x, c.pos.z, (dy) => {
		c.obj.position.y += dy;
		if (c.pos !== c.obj.position) c.pos.y += dy;
	});
	for (const f of fires) add(f.pos.x, f.pos.z, (dy) => {
		f.obj.position.y += dy;
		if (f.pos !== f.obj.position) f.pos.y += dy;
		if (f.light.pos !== f.pos && f.light.pos !== f.obj.position) f.light.pos.y += dy;
	});
	for (const pr of props) add(pr.obj.position.x, pr.obj.position.z, (dy) => {
		pr.obj.position.y += dy;
		pr.place.p[1] = pr.obj.position.y;
		refreshCol(pr);
	});
	return out;
}
function after(b, snaps) {
	bake(b);
	for (const s of snaps) {
		const dy = heightAt(s.x, s.z) - s.y0;
		if (Math.abs(dy) > 1e-4) s.set(dy);
	}
	refreshTerrainArea(b.x0, b.z0, b.x1, b.z1);
	refreshSnowArea(b.x0 - 1, b.z0 - 1, b.x1 + 1, b.z1 + 1, true);
	settle(b);
	treesInBox(b);
}
var LIFT_MAX = .6;
var WATER_MAX = .03;
var blockedPt = (x, z) => liftAt(x, z) > LIFT_MAX || waterDepth(x, z) > WATER_MAX;
/** is this spot (with this footprint radius) in water or on raised rock? */
function sculptBlocked(x, z, r = 0) {
	if (blockedPt(x, z)) return true;
	if (r < .3) return false;
	const d = r * .7;
	return blockedPt(x + d, z) || blockedPt(x - d, z) || blockedPt(x, z + d) || blockedPt(x, z - d);
}
var sculptHid = /* @__PURE__ */ new Map();
var rockHid = /* @__PURE__ */ new Set();
var stumpHid = /* @__PURE__ */ new Map();
var pickHid = [];
var logHid = [];
var contHid = [];
var propHid = [];
var hidG0 = /* @__PURE__ */ new WeakMap();
var ZERO$1 = new Matrix4().makeScale(0, 0, 0);
var _p$1 = new Vector3();
var _q$1 = new Quaternion();
var _s$1 = new Vector3();
function treesInBox(b) {
	const out = (x, z) => !!b && (x < b.x0 || x > b.x1 || z < b.z0 || z > b.z1);
	for (const t of trees) {
		if (out(t.x, t.z)) continue;
		const hid = sculptHid.get(t);
		const blocked = sculptBlocked(t.x, t.z, .4 * t.s);
		if (blocked && !hid && t.alive) {
			const ms = t.refs.map((r) => {
				const m = new Matrix4();
				r.c.meshes.get(r.r.k)?.getMatrixAt(r.r.i, m);
				return m;
			});
			sculptHid.set(t, {
				ms,
				g0: heightAt(t.x, t.z)
			});
			for (const r of t.refs) r.c.hide(r.r);
			t.alive = false;
			t.col.active = false;
		} else if (!blocked && hid) {
			const dy = heightAt(t.x, t.z) - hid.g0;
			t.refs.forEach((r, i) => {
				const im = r.c.meshes.get(r.r.k);
				if (!im) return;
				const m = hid.ms[i];
				m.elements[13] += dy;
				im.setMatrixAt(r.r.i, m);
				im.instanceMatrix.needsUpdate = true;
			});
			t.h += dy;
			t.alive = true;
			t.col.active = true;
			sculptHid.delete(t);
		}
	}
	layers.rocks.forEach((c, li) => {
		for (const [k, list] of c.buckets) {
			const im = c.meshes.get(k);
			if (!im) continue;
			let changed = false;
			for (let i = 0; i < list.length; i++) {
				const e = level.props.edits.find((x) => x.l === li && x.k === k && x.i === i);
				if (e?.del) continue;
				const o = list[i].elements;
				const x = e?.p ? e.p[0] : o[12], z = e?.p ? e.p[2] : o[14];
				if (out(x, z)) continue;
				const key = `${li}|${k}|${i}`;
				const blocked = sculptBlocked(x, z, (e?.s ? Math.max(e.s[0], e.s[2]) : Math.max(Math.hypot(o[0], o[1], o[2]), Math.hypot(o[8], o[9], o[10]))) * .8);
				const hid = rockHid.has(key), col = layers.rockColAt.get(key);
				if (blocked && !hid) {
					im.setMatrixAt(i, ZERO$1);
					rockHid.add(key);
					if (col) col.active = false;
					changed = true;
				} else if (!blocked && hid) {
					list[i].decompose(_p$1, _q$1, _s$1);
					if (e?.p) _p$1.fromArray(e.p);
					if (e?.q) _q$1.fromArray(e.q);
					if (e?.s) _s$1.fromArray(e.s);
					im.setMatrixAt(i, _m$1.compose(_p$1, _q$1, _s$1));
					rockHid.delete(key);
					if (col) col.active = true;
					changed = true;
				}
			}
			if (changed) im.instanceMatrix.needsUpdate = true;
		}
	});
	let sch = false;
	for (let i = 0; i < stumpMesh.count; i++) {
		const hid = stumpHid.get(i);
		let x, z;
		if (hid) {
			x = hid.m.elements[12];
			z = hid.m.elements[14];
		} else {
			stumpMesh.getMatrixAt(i, _m$1);
			x = _m$1.elements[12];
			z = _m$1.elements[14];
			if (_m$1.elements[0] === 0) continue;
		}
		if (out(x, z)) continue;
		const blocked = sculptBlocked(x, z);
		if (blocked && !hid) {
			stumpHid.set(i, {
				m: _m$1.clone(),
				g0: heightAt(x, z)
			});
			stumpMesh.setMatrixAt(i, ZERO$1);
			sch = true;
		} else if (!blocked && hid) {
			hid.m.elements[13] += heightAt(x, z) - hid.g0;
			stumpMesh.setMatrixAt(i, hid.m);
			stumpHid.delete(i);
			sch = true;
		}
	}
	if (sch) stumpMesh.instanceMatrix.needsUpdate = true;
	for (const p of [...pickups]) if (!out(p.pos.x, p.pos.z) && sculptBlocked(p.pos.x, p.pos.z)) {
		pickups.splice(pickups.indexOf(p), 1);
		p.obj.visible = false;
		p.glow.visible = false;
		pickHid.push(p);
	}
	for (const p of [...pickHid]) if (!out(p.pos.x, p.pos.z) && !sculptBlocked(p.pos.x, p.pos.z)) {
		pickHid.splice(pickHid.indexOf(p), 1);
		pickups.push(p);
		p.obj.visible = true;
		p.glow.visible = true;
		p.obj.position.y = surfaceY(p.pos.x, p.pos.z) - .04;
		p.glow.position.y = p.obj.position.y + .3;
	}
	for (const l of [...logs]) if (l.state === "ground" && !out(l.pos.x, l.pos.z) && sculptBlocked(l.pos.x, l.pos.z, 1)) {
		logs.splice(logs.indexOf(l), 1);
		l.obj.visible = false;
		logHid.push(l);
	}
	for (const l of [...logHid]) if (!out(l.pos.x, l.pos.z) && !sculptBlocked(l.pos.x, l.pos.z, 1)) {
		logHid.splice(logHid.indexOf(l), 1);
		logs.push(l);
		l.obj.visible = true;
		l.obj.position.y = surfaceY(l.pos.x, l.pos.z) + .6;
		wakeLog(l);
	}
	const propConts = new Set(props.map((pr) => pr.cont).concat(propHid.map((pr) => pr.cont)));
	for (const c of [...containers]) if (!propConts.has(c) && !out(c.pos.x, c.pos.z) && sculptBlocked(c.pos.x, c.pos.z, .5)) {
		containers.splice(containers.indexOf(c), 1);
		c.obj.visible = false;
		hidG0.set(c, heightAt(c.pos.x, c.pos.z));
		contHid.push(c);
	}
	for (const c of [...contHid]) if (!out(c.pos.x, c.pos.z) && !sculptBlocked(c.pos.x, c.pos.z, .5)) {
		contHid.splice(contHid.indexOf(c), 1);
		containers.push(c);
		c.obj.visible = true;
		const dy = heightAt(c.pos.x, c.pos.z) - (hidG0.get(c) ?? heightAt(c.pos.x, c.pos.z));
		c.obj.position.y += dy;
		if (c.pos !== c.obj.position) c.pos.y += dy;
	}
	for (const pr of [...props]) {
		const p = pr.obj.position;
		if (out(p.x, p.z) || !sculptBlocked(p.x, p.z, Math.min(3, Math.max(pr.size.x, pr.size.z) * .5))) continue;
		props.splice(props.indexOf(pr), 1);
		pr.obj.visible = false;
		dropCols(pr);
		pr.awake = false;
		if (pr.cont) {
			const i = containers.indexOf(pr.cont);
			if (i >= 0) containers.splice(i, 1);
		}
		hidG0.set(pr, heightAt(p.x, p.z));
		propHid.push(pr);
	}
	for (const pr of [...propHid]) {
		const p = pr.obj.position;
		if (!level.models.placed.includes(pr.place)) {
			propHid.splice(propHid.indexOf(pr), 1);
			pr.obj.removeFromParent();
			continue;
		}
		if (out(p.x, p.z) || sculptBlocked(p.x, p.z, Math.min(3, Math.max(pr.size.x, pr.size.z) * .5))) continue;
		propHid.splice(propHid.indexOf(pr), 1);
		props.push(pr);
		pr.obj.visible = true;
		pr.awake = true;
		pr.still = 0;
		p.y += heightAt(p.x, p.z) - (hidG0.get(pr) ?? heightAt(p.x, p.z));
		pr.place.p[1] = p.y;
		if (pr.cont && !containers.includes(pr.cont)) containers.push(pr.cont);
		refreshCol(pr);
	}
}
var cur = null;
var pend = null;
var onChange = null;
function onSculptChanged(f) {
	onChange = f;
}
function finish(b) {
	computeWater();
	rebuildWater();
	if (b) {
		plantsInBox(b);
		treesInBox(b);
		settle(b);
		refreshSnowArea(b.x0, b.z0, b.x1, b.z1, true);
	}
	buildVerges();
	onChange?.();
}
function put(st, x, z) {
	const b = dabBox(st, x, z);
	const snaps = gather(b);
	dab(st, x, z);
	after(b, snaps);
	pend = join(pend, b);
}
function beginSculpt(s, r, h, a, x, z) {
	cur = {
		s,
		r: +r.toFixed(2),
		h: +h.toFixed(2),
		a: +a.toFixed(3),
		p: [+x.toFixed(2), +z.toFixed(2)]
	};
	level.sculpt.push(cur);
	pend = null;
	put(cur, x, z);
}
function extendSculpt(x, z) {
	if (!cur) return;
	const p = cur.p, lx = p[p.length - 2], lz = p[p.length - 1];
	const step = Math.max(.7, cur.r * .3), d = Math.hypot(x - lx, z - lz);
	if (d < step) return;
	const n = Math.floor(d / step);
	for (let i = 1; i <= n; i++) {
		const px = +(lx + (x - lx) * i / n).toFixed(2), pz = +(lz + (z - lz) * i / n).toFixed(2);
		p.push(px, pz);
		put(cur, px, pz);
	}
}
function endSculpt() {
	if (!cur) return;
	cur = null;
	const b = pend;
	pend = null;
	finish(b);
}
function redo(b) {
	const snaps = gather(b);
	replay(b);
	after(b, snaps);
	finish(b);
}
function undoSculpt() {
	const st = level.sculpt.pop();
	if (!st) return false;
	redo(strokeBox(st));
	return true;
}
function clearSculpt() {
	if (!level.sculpt.length) return false;
	let b = null;
	for (const st of level.sculpt) b = join(b, strokeBox(st));
	level.sculpt.length = 0;
	redo(b);
	return true;
}
/** brush outline for the editor cursor: radius per angle (round/rocky) or a square */
function brushOutline(s, r, a, cx, cz, n, out) {
	for (let i = 0; i < n; i++) {
		const t = i / n * Math.PI * 2;
		let rr = r;
		if (s === 2) {
			const c = Math.abs(Math.cos(t - a)), sn = Math.abs(Math.sin(t - a));
			rr = r / Math.max(c, sn);
		} else if (s === 1) rr = r * (.82 + .4 * fbm((cx + Math.cos(t) * r) * .11 + 3.7, (cz + Math.sin(t) * r) * .11 - 1.3, 3));
		out(i, cx + Math.cos(t) * rr, cz + Math.sin(t) * rr);
	}
}
var _m = new Matrix4();
var _p = new Vector3();
var _q = new Quaternion();
var _s = new Vector3();
var baseCount = 0;
var orig = [];
var addedOf = /* @__PURE__ */ new Map();
var poolF;
var poolT;
var poolD;
var dirtyMeshes = /* @__PURE__ */ new Set();
function pool(geo, mat, scene) {
	const c = new Chunked(geo, mat);
	const im = new InstancedMesh(geo, mat, 2048);
	im.count = 0;
	im.castShadow = true;
	im.receiveShadow = true;
	im.frustumCulled = false;
	c.meshes.set("x", im);
	scene.add(im);
	return c;
}
function poolAdd(c, m) {
	const im = c.meshes.get("x");
	const i = im.count++;
	im.setMatrixAt(i, m);
	im.instanceMatrix.needsUpdate = true;
	return {
		k: "x",
		i
	};
}
/** call once right after the forest is generated */
function initTreeEdit(scene) {
	baseCount = trees.length;
	for (const t of trees) orig.push({
		x: t.x,
		z: t.z
	});
	poolF = pool(treeAssets.foliage, treeAssets.fMat, scene);
	poolT = pool(treeAssets.trunk, treeAssets.bMat, scene);
	poolD = pool(treeAssets.dead, treeAssets.bMat, scene);
}
function getM(t, out) {
	const r = t.refs[0];
	r.c.meshes.get(r.r.k)?.getMatrixAt(r.r.i, out);
	return out;
}
function setM(t, m) {
	for (const r of t.refs) {
		const im = r.c.meshes.get(r.r.k);
		if (!im) continue;
		im.setMatrixAt(r.r.i, m);
		im.instanceMatrix.needsUpdate = true;
		if (im.frustumCulled) dirtyMeshes.add(im);
	}
	m.decompose(_p, _q, _s);
	t.x = _p.x;
	t.z = _p.z;
	t.h = _p.y + .15;
	t.s = _s.y;
	t.col.active = false;
	t.col = addCircle(t.x, t.z, .35 * Math.max(.2, Math.min(_s.x, _s.z)) + .1, "tree");
	t.col.ref = t;
}
function hideTree(t) {
	for (const r of t.refs) r.c.hide(r.r);
	t.alive = false;
	t.col.active = false;
}
function addTree(type, m) {
	const refs = type === "dead" ? [{
		c: poolD,
		r: poolAdd(poolD, m)
	}] : [{
		c: poolF,
		r: poolAdd(poolF, m)
	}, {
		c: poolT,
		r: poolAdd(poolT, m)
	}];
	m.decompose(_p, _q, _s);
	const col = addCircle(_p.x, _p.z, .35 * _s.x + .1, "tree");
	const t = {
		x: _p.x,
		z: _p.z,
		s: _s.y,
		hp: 5,
		alive: true,
		dead: type === "dead",
		col,
		refs,
		h: _p.y + .15
	};
	col.ref = t;
	trees.push(t);
	return t;
}
function flushBounds() {
	for (const im of dirtyMeshes) im.computeBoundingSphere();
	dirtyMeshes.clear();
}
var arr = (v) => v.toArray().map((n) => +n.toFixed(4));
/** hide whole layers the creator cleared ("Svuota mappa") */
function applyClear() {
	if (level.clear.trees) for (let i = 0; i < baseCount; i++) {
		const t = trees[i];
		if (t.alive) hideTree(t);
	}
	for (const c of layers.rocks) for (const im of c.meshes.values()) im.visible = !level.clear.rocks;
	for (const col of layers.rockCols) col.active = !level.clear.rocks;
	for (const c of layers.plants) for (const im of c.meshes.values()) im.visible = !level.clear.plants;
}
/** apply the level's tree changes to the freshly generated forest */
function applyLevelTrees() {
	applyClear();
	for (const e of level.trees.edits) {
		const t = trees[e.i];
		if (!t || e.i >= baseCount || level.clear.trees || Math.hypot(t.x - e.ox, t.z - e.oz) > .75) continue;
		if (e.del) {
			hideTree(t);
			continue;
		}
		getM(t, _m).decompose(_p, _q, _s);
		if (e.p) _p.fromArray(e.p);
		if (e.q) _q.fromArray(e.q);
		if (e.s) _s.fromArray(e.s);
		setM(t, _m.compose(_p, _q, _s));
	}
	for (const a of level.trees.added) {
		const x = a.p[0] ?? 0, z = a.p[2] ?? 0, y = a.p[1] ?? heightAt(x, z) - .15;
		const t = addTree(a.type, _m.compose(_p.set(x, y, z), _q.fromArray(a.q), _s.fromArray(a.s)));
		addedOf.set(t, a);
	}
	applyProps();
	flushBounds();
}
function recordTree(t) {
	getM(t, _m).decompose(_p, _q, _s);
	const a = addedOf.get(t);
	if (a) {
		a.p = arr(_p);
		a.q = arr(_q);
		a.s = arr(_s);
		return;
	}
	const i = trees.indexOf(t);
	if (i < 0 || i >= baseCount) return;
	let e = level.trees.edits.find((x) => x.i === i);
	if (!e) {
		e = {
			i,
			ox: +orig[i].x.toFixed(3),
			oz: +orig[i].z.toFixed(3)
		};
		level.trees.edits.push(e);
	}
	e.p = arr(_p);
	e.q = arr(_q);
	e.s = arr(_s);
	delete e.del;
}
function recordDelete(t) {
	const a = addedOf.get(t);
	if (a) {
		level.trees.added.splice(level.trees.added.indexOf(a), 1);
		addedOf.delete(t);
		return;
	}
	const i = trees.indexOf(t);
	if (i < 0 || i >= baseCount) return;
	let e = level.trees.edits.find((x) => x.i === i);
	if (!e) {
		e = {
			i,
			ox: +orig[i].x.toFixed(3),
			oz: +orig[i].z.toFixed(3)
		};
		level.trees.edits.push(e);
	}
	e.del = true;
	delete e.p;
	delete e.q;
	delete e.s;
}
var treeItem = (t) => ({
	kind: "tree",
	name: t.dead ? "Albero secco" : "Abete",
	r0: 2.2,
	tree: t,
	get: (m) => getM(t, m),
	set: (m) => setM(t, m),
	record: () => recordTree(t),
	del: () => {
		recordDelete(t);
		hideTree(t);
	},
	gy: (x, z) => heightAt(x, z) - .15
});
var logItem = (l) => ({
	kind: "log",
	name: "Tronco a terra",
	r0: 1.4,
	note: "I tronchi nascono giocando: li sposti solo per questa sessione, non vanno nel file.",
	get: (m) => m.compose(l.obj.position, l.obj.quaternion, l.obj.scale),
	set: (m) => {
		m.decompose(l.obj.position, l.obj.quaternion, l.obj.scale);
	},
	record: () => {},
	del: () => {
		l.obj.removeFromParent();
		const i = logs.indexOf(l);
		if (i >= 0) logs.splice(i, 1);
	},
	gy: (x, z) => surfaceY(x, z) + .1
});
var modelItem = (pr) => ({
	kind: "model",
	name: pr.def.name,
	r0: Math.max(.6, Math.max(pr.size.x, pr.size.z) * .6),
	note: pr.def.file.startsWith("local:") ? "Modello caricato da questo computer: per metterlo nel gioco per tutti mandami il file .glb in chat." : void 0,
	get: (m) => m.compose(pr.obj.position, pr.obj.quaternion, pr.obj.scale),
	set: (m) => {
		m.decompose(pr.obj.position, pr.obj.quaternion, pr.obj.scale);
		pr.vel.set(0, 0, 0);
		refreshCol(pr);
	},
	record: () => {
		pr.place.p = arr(pr.obj.position);
		pr.place.q = arr(pr.obj.quaternion);
		pr.place.s = arr(pr.obj.scale);
	},
	del: () => {
		const i = level.models.placed.indexOf(pr.place);
		if (i >= 0) level.models.placed.splice(i, 1);
		removeProp(pr);
	},
	gy: (x, z) => heightAt(x, z)
});
var UP = new Vector3(0, 1, 0);
var entItem = (e) => ({
	kind: "ent",
	name: e.name,
	ent: e,
	r0: e.k === "ezone" || e.k === "azone" ? 1 : e.k === "trigger" ? .55 : e.k === "house" ? 5 : 1,
	note: e.k === "house" ? "Le case girano solo a quarti di giro (0°, 90°, 180°, 270°)." : e.k === "ezone" || e.k === "azone" ? "Scala per allargare o stringere la zona." : e.k === "trigger" ? "Scala X, Y e Z per dare la forma alla zona invisibile (togli \"Scala uniforme\")." : void 0,
	get: (m) => m.compose(_p.set(e.p[0], heightAt(e.p[0], e.p[2]), e.p[2]), _q.setFromAxisAngle(UP, e.r), _s.set(e.s[0], e.s[1], e.s[2])),
	set: (m) => {
		m.decompose(_p, _q, _s);
		e.p[0] = +_p.x.toFixed(2);
		e.p[2] = +_p.z.toFixed(2);
		e.p[1] = heightAt(_p.x, _p.z);
		e.r = +new Euler().setFromQuaternion(_q, "YXZ").y.toFixed(4);
		if (e.k === "ezone" || e.k === "azone") {
			const r = Math.max(2, +((_s.x + _s.z) / 2).toFixed(2));
			e.s = [
				r,
				1,
				r
			];
		} else if (e.k === "trigger") e.s = [
			Math.max(.5, +_s.x.toFixed(2)),
			Math.max(.5, +_s.y.toFixed(2)),
			Math.max(.5, +_s.z.toFixed(2))
		];
		moveEnt(e);
	},
	record: () => {},
	done: () => {
		if (e.k !== "trigger" && e.k !== "ezone" && e.k !== "azone") {
			rebuildEnt(e);
			if (sel?.ent === e) select(entItem(e));
		}
	},
	del: () => removeEnt(e),
	gy: (x, z) => heightAt(x, z)
});
var ZERO = new Matrix4().makeScale(0, 0, 0);
var stumpItem = (i) => ({
	kind: "stump",
	name: "Ceppo",
	r0: .9,
	note: "I ceppi nascono giocando: li sposti solo per questa sessione, non vanno nel file.",
	get: (m) => {
		stumpMesh.getMatrixAt(i, m);
		return m;
	},
	set: (m) => {
		stumpMesh.setMatrixAt(i, m);
		stumpMesh.instanceMatrix.needsUpdate = true;
	},
	record: () => {},
	del: () => {
		stumpMesh.setMatrixAt(i, ZERO);
		stumpMesh.instanceMatrix.needsUpdate = true;
	},
	gy: (x, z) => heightAt(x, z) - .1
});
var allLayers = () => [...layers.rocks, ...layers.plants];
var rockBase = /* @__PURE__ */ new Map();
function instSet(li, c, k, i, m) {
	const im = c.meshes.get(k);
	if (!im) return;
	im.setMatrixAt(i, m);
	im.instanceMatrix.needsUpdate = true;
	im.computeBoundingSphere();
	const key = `${li}|${k}|${i}`;
	const col = layers.rockColAt.get(key);
	if (col) {
		m.decompose(_p, _q, _s);
		let b = rockBase.get(key);
		if (!b) {
			const o = c.buckets.get(k)[i].elements;
			b = {
				r: col.r,
				s: Math.hypot(o[0], o[1], o[2]) || 1
			};
			rockBase.set(key, b);
		}
		col.active = false;
		const nc = addCircle(_p.x, _p.z, b.r * _s.x / b.s, "rock");
		nc.active = !level.clear.rocks;
		layers.rockColAt.set(key, nc);
		const ix = layers.rockCols.indexOf(col);
		if (ix >= 0) layers.rockCols[ix] = nc;
	}
}
function instHide(li, c, k, i) {
	instSet(li, c, k, i, ZERO);
	const col = layers.rockColAt.get(`${li}|${k}|${i}`);
	if (col) col.active = false;
}
function instItem(li, k, i) {
	const c = allLayers()[li];
	const kind = li < 3 ? "rock" : li === 3 ? "bush" : "grass";
	const o = c.buckets.get(k)[i];
	const oy = o.elements[13], ox = o.elements[12], oz = o.elements[14];
	const off = oy - heightAt(ox, oz);
	return {
		kind,
		name: kind === "rock" ? "Roccia" : kind === "bush" ? "Cespuglio" : "Ciuffo d'erba",
		r0: kind === "rock" ? 1.2 : kind === "bush" ? 1 : .7,
		get: (m) => {
			c.meshes.get(k).getMatrixAt(i, m);
			return m;
		},
		set: (m) => instSet(li, c, k, i, m),
		record: () => {
			c.meshes.get(k).getMatrixAt(i, _m).decompose(_p, _q, _s);
			let e = level.props.edits.find((x) => x.l === li && x.k === k && x.i === i);
			if (!e) {
				e = {
					l: li,
					k,
					i,
					ox: +ox.toFixed(3),
					oz: +oz.toFixed(3)
				};
				level.props.edits.push(e);
			}
			e.p = arr(_p);
			e.q = arr(_q);
			e.s = arr(_s);
			delete e.del;
		},
		del: () => {
			instHide(li, c, k, i);
			let e = level.props.edits.find((x) => x.l === li && x.k === k && x.i === i);
			if (!e) {
				e = {
					l: li,
					k,
					i,
					ox: +ox.toFixed(3),
					oz: +oz.toFixed(3)
				};
				level.props.edits.push(e);
			}
			e.del = true;
			delete e.p;
			delete e.q;
			delete e.s;
		},
		gy: (x, z) => heightAt(x, z) + off
	};
}
/** rocks, bushes and grass the creator moved or removed */
function applyProps() {
	const L = allLayers();
	for (const e of level.props.edits) {
		const c = L[e.l];
		const b = c?.buckets.get(e.k)?.[e.i];
		if (!b || !c.meshes.get(e.k) || Math.hypot(b.elements[12] - e.ox, b.elements[14] - e.oz) > .75) continue;
		if (e.del) {
			instHide(e.l, c, e.k, e.i);
			continue;
		}
		b.decompose(_p, _q, _s);
		if (e.p) _p.fromArray(e.p);
		if (e.q) _q.fromArray(e.q);
		if (e.s) _s.fromArray(e.s);
		instSet(e.l, c, e.k, e.i, new Matrix4().compose(_p, _q, _s));
	}
}
var dbg = {
	on: false,
	target: new Vector3(),
	yaw: Math.PI / 4,
	pitch: MathUtils.degToRad(56),
	dist: 30,
	hour: 12
};
var tc;
var proxy;
var ring;
var sel = null;
var root$1;
var dirty = false;
var savedWeather = null;
var savedHour = 12;
var camera;
var dom;
var $$1 = (h) => {
	const d = document.createElement("div");
	d.innerHTML = h.trim();
	return d.firstElementChild;
};
function initEditor(scene, cam, canvas) {
	camera = cam;
	dom = canvas;
	proxy = new Object3D();
	scene.add(proxy);
	tc = new TransformControls(cam, canvas);
	tc.setSize(.9);
	tc.addEventListener("objectChange", () => {
		if (!sel) return;
		proxy.updateMatrix();
		sel.set(proxy.matrix.clone());
		sel.record();
		markDirty();
		fillSel();
	});
	tc.addEventListener("dragging-changed", (e) => {
		if (!e.value) {
			flushBounds();
			sel?.done?.();
		}
	});
	const helper = tc.getHelper();
	helper.visible = false;
	scene.add(helper);
	ring = new Mesh(new TorusGeometry(1, .06, 6, 40), new MeshBasicMaterial({
		color: 16767050,
		fog: false,
		depthTest: false,
		transparent: true
	}));
	ring.rotation.x = Math.PI / 2;
	ring.visible = false;
	ring.renderOrder = 9;
	scene.add(ring);
	const cg = new BufferGeometry();
	cg.setAttribute("position", new BufferAttribute(/* @__PURE__ */ new Float32Array(192), 3));
	cursor = new LineLoop(cg, new LineBasicMaterial({
		color: 16767050,
		depthTest: false,
		transparent: true,
		fog: false
	}));
	cursor.visible = false;
	cursor.renderOrder = 10;
	cursor.frustumCulled = false;
	scene.add(cursor);
	onRoadsChanged(() => repaintMinimap());
	onSculptChanged(() => repaintMinimap());
	buildUI();
	window.addEventListener("keydown", onKey, true);
	window.addEventListener("keyup", (e) => keys.delete(e.code));
	canvas.addEventListener("pointerdown", onDown);
	window.addEventListener("pointermove", onMove);
	window.addEventListener("pointerup", onUp);
	canvas.addEventListener("wheel", (e) => {
		if (dbg.on) dbg.dist = MathUtils.clamp(dbg.dist * (e.deltaY > 0 ? 1.12 : .89), 6, 900);
	}, { passive: true });
	if (sessionStorage.getItem("valanga_dbg_reopen")) {
		sessionStorage.removeItem("valanga_dbg_reopen");
		setTimeout(() => toggle$1(true), 300);
	}
}
var camTargetRef = null;
function setCamTargetRef(v) {
	camTargetRef = v;
}
function toggle$1(force) {
	const on = force ?? !dbg.on;
	if (on === dbg.on) return;
	dbg.on = on;
	showHelpers(on);
	document.body.classList.toggle("dbg-on", on);
	root$1.style.display = on ? "flex" : "none";
	tc.getHelper().visible = on && !!sel;
	ring.visible = on && !!sel;
	inp.keys.clear();
	inp.edges.clear();
	if (on) {
		if (camTargetRef) dbg.target.copy(camTargetRef);
		dbg.hour = G.hour;
		savedHour = G.hour;
		savedWeather = JSON.stringify(G.weather);
		root$1.querySelector("#dz-hour").value = String(dbg.hour);
		refreshLight();
	} else {
		camera.far = 700;
		camera.updateProjectionMatrix();
		if (cursor) cursor.visible = false;
		G.hour = savedHour;
		if (savedWeather) Object.assign(G.weather, JSON.parse(savedWeather));
		select(null);
	}
}
function markDirty() {
	dirty = true;
	status("");
}
var keys = /* @__PURE__ */ new Set();
function typing(e) {
	const t = e.target;
	return t && (t.tagName === "INPUT" || t.tagName === "SELECT" || t.tagName === "TEXTAREA");
}
function onKey(e) {
	if (e.code === "F9" || e.code === "KeyD" && e.ctrlKey && e.shiftKey) {
		e.preventDefault();
		e.stopPropagation();
		toggle$1();
		return;
	}
	if (!dbg.on) return;
	if (typing(e)) {
		e.stopPropagation();
		return;
	}
	e.stopPropagation();
	if (e.code === "Escape") {
		if (sel) select(null);
		else toggle$1(false);
		return;
	}
	if (roadMode() && e.code === "KeyZ" && (e.ctrlKey || e.metaKey)) {
		if (sculptMode() ? undoSculpt() : undoRoad()) markDirty();
		return;
	}
	if (e.code === "Digit1") setMode("translate");
	else if (e.code === "Digit2") setMode("rotate");
	else if (e.code === "Digit3") setMode("scale");
	else if ((e.code === "Delete" || e.code === "Backspace") && sel) delSel();
	else if (e.code === "KeyF" && sel) focusSel();
	keys.add(e.code);
}
var down = null;
var mainTab = "map";
var road = {
	tool: "draw",
	t: 1,
	w: 5,
	g: true
};
var cursor;
var _ray = new Raycaster();
/** where the mouse points on the ground (walks the ray over the height field) */
function groundAt(cx, cy) {
	const r = dom.getBoundingClientRect();
	_ray.setFromCamera(new Vector2((cx - r.left) / r.width * 2 - 1, -((cy - r.top) / r.height) * 2 + 1), camera);
	const o = _ray.ray.origin, d = _ray.ray.direction;
	let prev = 0, step = 1.5;
	for (let t = 0; t < 4e3; t += step) {
		const x = o.x + d.x * t;
		if (o.y + d.y * t < heightAt(x, o.z + d.z * t)) {
			let a = prev, b = t;
			for (let k = 0; k < 14; k++) {
				const m = (a + b) / 2;
				if (o.y + d.y * m < heightAt(o.x + d.x * m, o.z + d.z * m)) b = m;
				else a = m;
			}
			return new Vector3(o.x + d.x * b, 0, o.z + d.z * b);
		}
		prev = t;
		step = Math.min(6, 1.5 + t * .004);
	}
	return null;
}
var roadMode = () => dbg.on && (mainTab === "roads" || mainTab === "sculpt");
var sculptMode = () => dbg.on && mainTab === "sculpt";
var sc = {
	s: 0,
	r: 8,
	h: 6
};
function brushR() {
	return road.tool === "erase" ? Math.max(2, road.w * .6) : road.w / 2;
}
function moveCursor(cx, cy) {
	if (!cursor) return;
	const g = roadMode() ? groundAt(cx, cy) : null;
	cursor.visible = !!g;
	if (!g) return;
	const pos = cursor.geometry.attributes.position, R = brushR();
	if (sculptMode()) {
		brushOutline(sc.s, sc.r, dbg.yaw, g.x, g.z, pos.count, (i, x, z) => pos.setXYZ(i, x, heightAt(x, z) + .3, z));
		pos.needsUpdate = true;
		cursor.geometry.computeBoundingSphere();
		cursor.material.color.set(sc.h >= 0 ? 16756816 : 5622015);
		return;
	}
	for (let i = 0; i < pos.count; i++) {
		const a = i / pos.count * Math.PI * 2, x = g.x + Math.cos(a) * R, z = g.z + Math.sin(a) * R;
		pos.setXYZ(i, x, heightAt(x, z) + .25, z);
	}
	pos.needsUpdate = true;
	cursor.geometry.computeBoundingSphere();
	cursor.material.color.set(road.tool === "erase" ? 16737877 : 16767050);
}
function paintAt(cx, cy, first) {
	const g = groundAt(cx, cy);
	if (!g) return;
	if (sculptMode()) {
		if (first) beginSculpt(sc.s, sc.r, sc.h, dbg.yaw, g.x, g.z);
		else extendSculpt(g.x, g.z);
		markDirty();
		return;
	}
	if (road.tool === "erase") {
		if (eraseRoads(g.x, g.z, brushR())) markDirty();
		return;
	}
	if (first) beginRoad(road.t, road.w, road.g, g.x, g.z);
	else extendRoad(g.x, g.z);
	markDirty();
}
function onDown(e) {
	if (!dbg.on) return;
	if (roadMode() && e.button === 0 && !e.shiftKey) {
		down = {
			x: e.clientX,
			y: e.clientY,
			b: 0,
			moved: true,
			gizmo: false,
			paint: true
		};
		paintAt(e.clientX, e.clientY, true);
		return;
	}
	down = {
		x: e.clientX,
		y: e.clientY,
		b: e.button,
		moved: false,
		gizmo: e.button === 0 && tc.axis !== null && !!sel
	};
}
function onMove(e) {
	if (dbg.on && e.target === dom) moveCursor(e.clientX, e.clientY);
	if (!dbg.on || !down || down.gizmo) return;
	if (down.paint) {
		paintAt(e.clientX, e.clientY, false);
		return;
	}
	const dx = e.clientX - down.x, dy = e.clientY - down.y;
	if (!down.moved && Math.hypot(dx, dy) < 4) return;
	down.moved = true;
	if (down.b === 2 || e.shiftKey) {
		dbg.yaw -= e.movementX * .005;
		dbg.pitch = MathUtils.clamp(dbg.pitch + e.movementY * .004, .25, 1.5);
	} else {
		const k = dbg.dist * .0016;
		const fx = -Math.sin(dbg.yaw), fz = -Math.cos(dbg.yaw), rx = Math.cos(dbg.yaw), rz = -Math.sin(dbg.yaw);
		dbg.target.x -= (rx * e.movementX - fx * e.movementY) * k;
		dbg.target.z -= (rz * e.movementX - fz * e.movementY) * k;
	}
}
function onUp(e) {
	if (!dbg.on || !down) return;
	const d = down;
	down = null;
	if (d.paint) {
		if (sculptMode()) endSculpt();
		else if (road.tool === "draw") endRoad();
		return;
	}
	if (d.gizmo || d.moved || d.b !== 0 || e.target !== dom) return;
	pick(e.clientX, e.clientY);
}
function pick(cx, cy) {
	const r = dom.getBoundingClientRect();
	const W = r.width, H = r.height;
	let best = null, bd = 1e9;
	const a = new Vector3(), b = new Vector3();
	const fovK = H / (2 * Math.tan(MathUtils.degToRad(camera.fov) / 2));
	const reach = dbg.dist * 2 + 40;
	const near = (x, z, pad = 0) => Math.abs(x - dbg.target.x) <= reach + pad && Math.abs(z - dbg.target.z) <= reach + pad;
	const consider = (ax, ay, az, bx2, by2, bz2, rad, bias, mk) => {
		a.set(ax, ay, az);
		const dist = a.distanceTo(camera.position);
		a.project(camera);
		b.set(bx2, by2, bz2).project(camera);
		if (a.z > 1 || b.z > 1) return;
		const sx = (a.x * .5 + .5) * W + r.left, sy = (-a.y * .5 + .5) * H + r.top;
		const ex = (b.x * .5 + .5) * W + r.left, ey = (-b.y * .5 + .5) * H + r.top;
		const vx = ex - sx, vy = ey - sy, L2 = vx * vx + vy * vy || 1;
		const u = MathUtils.clamp(((cx - sx) * vx + (cy - sy) * vy) / L2, 0, 1);
		const d = Math.hypot(sx + vx * u - cx, sy + vy * u - cy);
		const tol = Math.max(10, rad * fovK / Math.max(1, dist));
		if (d < tol) {
			const score = d / tol + a.z * .5 + bias;
			if (score < bd) {
				bd = score;
				best = mk;
			}
		}
	};
	for (const t of trees) {
		if (!t.alive || !near(t.x, t.z)) continue;
		consider(t.x, t.h, t.z, t.x, t.h + 8.5 * t.s, t.z, 1.9 * t.s, 0, () => treeItem(t));
	}
	for (const l of logs) {
		if (l.state !== "ground") continue;
		const p = l.obj.position;
		if (!near(p.x, p.z)) continue;
		const ax = new Vector3(1.2, 0, 0).applyQuaternion(l.obj.quaternion).multiply(l.obj.scale);
		consider(p.x - ax.x, p.y - ax.y, p.z - ax.z, p.x + ax.x, p.y + ax.y, p.z + ax.z, .45, .04, () => logItem(l));
	}
	for (let i = 0; i < stumpMesh.count; i++) {
		stumpMesh.getMatrixAt(i, _m);
		const e = _m.elements;
		const sc = Math.hypot(e[0], e[1], e[2]);
		if (sc < .01 || !near(e[12], e[14])) continue;
		consider(e[12], e[13], e[14], e[12], e[13] + .6 * sc, e[14], .5 * sc, .04, () => stumpItem(i));
	}
	for (const pr of props) {
		const p = pr.obj.position;
		if (!near(p.x, p.z)) continue;
		const sc = Math.max(pr.obj.scale.x, pr.obj.scale.z);
		consider(p.x, p.y + .1, p.z, p.x, p.y + pr.size.y * pr.obj.scale.y * .8, p.z, Math.max(.5, Math.max(pr.size.x, pr.size.z) * .5 * sc), .03, () => modelItem(pr));
	}
	for (const e of level.ents) {
		const L = liveOf(e);
		if (!L || !near(e.p[0], e.p[2], 60)) continue;
		const gy = heightAt(e.p[0], e.p[2]);
		consider(e.p[0], gy, e.p[2], e.p[0], gy + 3.2, e.p[2], .8, -.05, () => entItem(e));
		if (L.raider && !L.raider.dead) {
			const p = L.raider.pos;
			consider(p.x, p.y + .1, p.z, p.x, p.y + 1.8, p.z, .45, -.04, () => entItem(e));
		}
		if (L.house) {
			const b = L.house.b;
			consider(e.p[0], b.group.position.y + .5, e.p[2], e.p[0], b.group.position.y + 4, e.p[2], Math.min(b.maxX - b.minX, b.maxZ - b.minZ) * .45, .02, () => entItem(e));
		}
	}
	allLayers().forEach((c, li) => {
		for (const [k, im] of c.meshes) {
			if (!im.visible) continue;
			const [kx, kz] = k.split(",").map(Number);
			if (!near(kx * 60 + 30, kz * 60 + 30, 60)) continue;
			for (let i = 0; i < im.count; i++) {
				im.getMatrixAt(i, _m);
				const e = _m.elements;
				const sx = Math.hypot(e[0], e[1], e[2]);
				if (sx < .01 || !near(e[12], e[14])) continue;
				const sy = Math.hypot(e[4], e[5], e[6]);
				if (li < 3) consider(e[12], e[13] + .25 * sy, e[14], e[12], e[13] + .9 * sy, e[14], .9 * sx, .06, () => instItem(li, k, i));
				else if (li === 3) consider(e[12], e[13] + .1, e[14], e[12], e[13] + .6 * sy, e[14], .6 * sx, .08, () => instItem(li, k, i));
				else consider(e[12], e[13], e[14], e[12], e[13] + .8 * sy, e[14], .4 * sx, .1, () => instItem(li, k, i));
			}
		}
	});
	select(best ? best() : null);
}
function select(it) {
	sel = it;
	if (it) {
		it.get(_m).decompose(proxy.position, proxy.quaternion, proxy.scale);
		tc.attach(proxy);
	} else tc.detach();
	tc.getHelper().visible = dbg.on && !!it;
	ring.visible = dbg.on && !!it;
	root$1.querySelector("#dz-sel").style.display = it ? "block" : "none";
	root$1.querySelector("#dz-nosel").style.display = it ? "none" : "block";
	root$1.querySelector("#dz-dup").style.display = it?.tree || it?.ent ? "" : "none";
	renderEntOpts();
	if (it?.ent && mainTab !== "ents") root$1.querySelector(".dz-tabs button[data-t=ents]").click();
	root$1.querySelector("#dz-selname").textContent = it ? it.name : "";
	root$1.querySelector("#dz-selnote").textContent = it?.note ?? "";
	fillSel();
}
function focusSel() {
	if (!sel) return;
	sel.get(_m);
	dbg.target.set(_m.elements[12], _m.elements[13] + 1, _m.elements[14]);
}
function setMode(m) {
	tc.setMode(m);
	root$1.querySelectorAll(".dz-mode button").forEach((b) => b.classList.toggle("on", b.dataset.m === m));
}
function delSel() {
	if (!sel) return;
	const it = sel;
	select(null);
	it.del();
	markDirty();
	if (it.ent) renderEntList();
}
function placeNew(type, from) {
	const m = new Matrix4();
	if (from) {
		getM(from, m).decompose(_p, _q, _s);
		_p.x += 3;
		_p.y = heightAt(_p.x, _p.z) - .15;
	} else {
		_p.set(dbg.target.x, heightAt(dbg.target.x, dbg.target.z) - .15, dbg.target.z);
		_q.setFromAxisAngle(new Vector3(0, 1, 0), Math.random() * 6.28);
		_s.setScalar(.8);
	}
	m.compose(_p, _q, _s);
	const t = addTree(type, m);
	const a = {
		type,
		p: arr(_p),
		q: arr(_q),
		s: arr(_s)
	};
	level.trees.added.push(a);
	addedOf.set(t, a);
	select(treeItem(t));
	markDirty();
}
function updateEditor(dt) {
	if (!dbg.on) return;
	const sp = dbg.dist * 1.1 * dt * (keys.has("ShiftLeft") ? 3 : 1);
	const fx = -Math.sin(dbg.yaw), fz = -Math.cos(dbg.yaw), rx = Math.cos(dbg.yaw), rz = -Math.sin(dbg.yaw);
	if (keys.has("KeyW") || keys.has("ArrowUp")) {
		dbg.target.x += fx * sp;
		dbg.target.z += fz * sp;
	}
	if (keys.has("KeyS") || keys.has("ArrowDown")) {
		dbg.target.x -= fx * sp;
		dbg.target.z -= fz * sp;
	}
	if (keys.has("KeyD") || keys.has("ArrowRight")) {
		dbg.target.x += rx * sp;
		dbg.target.z += rz * sp;
	}
	if (keys.has("KeyA") || keys.has("ArrowLeft")) {
		dbg.target.x -= rx * sp;
		dbg.target.z -= rz * sp;
	}
	if (keys.has("KeyQ")) dbg.yaw += dt * 1.4;
	if (keys.has("KeyE")) dbg.yaw -= dt * 1.4;
	dbg.target.y += (heightAt(dbg.target.x, dbg.target.z) + 1 - dbg.target.y) * Math.min(1, dt * 6);
	const D = dbg.dist;
	camera.position.set(dbg.target.x + Math.cos(dbg.pitch) * D * Math.sin(dbg.yaw), dbg.target.y + Math.sin(dbg.pitch) * D, dbg.target.z + Math.cos(dbg.pitch) * D * Math.cos(dbg.yaw));
	camera.lookAt(dbg.target);
	const far = Math.max(700, D * 3 + 200);
	if (Math.abs(camera.far - far) > 50) {
		camera.far = far;
		camera.updateProjectionMatrix();
	}
	G.hour = dbg.hour;
	if (sel) {
		sel.get(_m).decompose(_p, _q, _s);
		ring.position.set(_p.x, _p.y + .15, _p.z);
		ring.scale.setScalar(Math.max(.6, sel.r0 * (sel.kind === "tree" ? _s.y : (_s.x + _s.z) / 2)));
	}
}
var LIGHT_FIELDS = [
	[
		"h",
		"Ora di questo momento",
		0,
		24,
		.25
	],
	[
		"sunAz",
		"Sole: direzione (°)",
		0,
		360,
		1
	],
	[
		"sunEl",
		"Sole: altezza (°)",
		-20,
		85,
		.5
	],
	[
		"sunI",
		"Sole: intensità",
		0,
		5,
		.05
	],
	[
		"moonAz",
		"Luna: direzione (°)",
		0,
		360,
		1
	],
	[
		"moonEl",
		"Luna: altezza (°)",
		-20,
		85,
		.5
	],
	[
		"moonI",
		"Luna: intensità",
		0,
		1.5,
		.01
	],
	[
		"ambI",
		"Luce ambiente",
		0,
		2,
		.01
	],
	[
		"envI",
		"Luce del cielo (riflessi)",
		0,
		1.5,
		.01
	],
	[
		"fogDen",
		"Nebbia: densità",
		0,
		.03,
		5e-4
	],
	[
		"exposure",
		"Luminosità (esposizione)",
		.3,
		2.5,
		.01
	],
	[
		"contrast",
		"Contrasto",
		.7,
		1.5,
		.01
	],
	[
		"sat",
		"Saturazione",
		0,
		1.5,
		.01
	],
	[
		"cold",
		"Tono freddo",
		0,
		1,
		.01
	],
	[
		"shafts",
		"Raggi di luce",
		0,
		3,
		.05
	]
];
var LIGHT_COLORS = [
	["sunCol", "Colore sole"],
	["moonCol", "Colore luna"],
	["sky", "Colore cielo"],
	["ground", "Luce dal suolo"],
	["fogCol", "Colore nebbia"]
];
var NAMES = {
	mattina: "Mattina",
	pomeriggio: "Pomeriggio",
	sera: "Sera",
	notte: "Notte"
};
var tab = "mattina";
var WEATHER_PREVIEW = {
	"Tempo attuale": null,
	Sereno: {
		wind: .12,
		snow: 0,
		fog: .15
	},
	"Nevicata leggera": {
		wind: .3,
		snow: .45,
		fog: .35
	},
	"Nebbia fitta": {
		wind: .06,
		snow: .08,
		fog: 1
	},
	"Vento gelido": {
		wind: .85,
		snow: .18,
		fog: .25
	},
	"Bufera di neve": {
		wind: 1,
		snow: 1,
		fog: .8
	}
};
function row(label, inner) {
	return `<label class="dz-row"><span>${label}</span>${inner}</label>`;
}
function buildUI() {
	root$1 = $$1(`<div class="dz" style="display:none">
    <div class="dz-head"><b>DEBUG · EDITOR</b><span id="dz-status"></span><button id="dz-exit" title="Esci (F9)">✕</button></div>
    <div class="dz-tabs"><button data-t="map" class="on">Mappa</button><button data-t="models">Modelli</button><button data-t="roads">Strade</button><button data-t="sculpt">Terreno</button><button data-t="ents">Entità</button><button data-t="light">Luce</button><button data-t="save">Salva</button></div>
    <div class="dz-body">
      <section data-p="map">
        <div class="dz-help">Trascina per muoverti · tasto destro (o Shift) per ruotare la visuale · rotella per lo zoom · WASD/frecce per scorrere · Q/E per girare · clic su qualsiasi elemento per sceglierlo</div>
        <div class="dz-btns"><button id="dz-addp">+ Abete</button><button id="dz-addd">+ Albero secco</button></div>
        <div class="dz-btns">${LIBRARY.map((l) => `<button data-lib="${l.id}">+ ${l.name}</button>`).join("")}</div>
        <details class="dz-clear dz-scale"><summary>Dimensione della mappa</summary>
          <label class="dz-row"><span>Scala</span><select id="dz-mscale"><option value="1">1× · 500 m</option><option value="1.5">1,5× · 750 m</option><option value="2">2× · 1 km</option><option value="3">3× · 1,5 km</option><option value="4">4× · 2 km</option></select></label>
          <div class="dz-btns"><button id="dz-mapply">Applica e ricarica</button></div>
          <div class="dz-help">Valle, montagne, lago e luoghi si allontanano tra loro; case e oggetti restano della stessa misura. Gli alberi aggiunti da te vengono spostati in proporzione; le modifiche a ciò che c'era già (alberi, rocce, erba) si azzerano. Le mappe molto grandi impiegano qualche secondo in più a caricarsi.</div>
        </details>
        <details class="dz-clear"><summary>Svuota mappa</summary>
          <label class="dz-row"><span>Alberi della mappa</span><input type="checkbox" id="dz-ct" checked></label>
          <label class="dz-row"><span>Rocce</span><input type="checkbox" id="dz-cr" checked></label>
          <label class="dz-row"><span>Cespugli ed erba</span><input type="checkbox" id="dz-cp" checked></label>
          <div class="dz-btns"><button id="dz-clear" class="warn">Svuota</button><button id="dz-unclear">Ripristina elementi</button></div>
          <div class="dz-help">Gli alberi aggiunti da te restano. Case, miniera e campi restano al loro posto.</div>
        </details>
        <div id="dz-nosel" class="dz-help">Nessun elemento scelto: clicca un albero, un tronco, un ceppo, una roccia, un cespuglio o un ciuffo d'erba.</div>
      </section>
      <section data-p="models" style="display:none">
        <div class="dz-drop" id="dz-drop">Trascina qui un file <b>.glb</b><br><button id="dz-glbpick">Scegli file…</button><input type="file" id="dz-glb" accept=".glb,model/gltf-binary" multiple style="display:none"></div>
        <div class="dz-help">Il modello resta in questo browser. Poi lo aggiungi alla mappa e gli dai le opzioni. Per metterlo nel gioco per tutti, mandami il file .glb in chat insieme al livello esportato.</div>
        <label class="dz-row"><span>Cerca</span><input type="text" id="dz-msearch" placeholder="nome del modello"></label>
        <div id="dz-mlist"></div>
      </section>
      <section data-p="roads" style="display:none">
        <div class="dz-help">Clic e trascina sul terreno per disegnare · rotella per lo zoom · tasto destro per ruotare · tasto centrale o WASD per spostarti · Ctrl+Z annulla l'ultima strada</div>
        <div class="dz-btns dz-rtool"><button data-rt="draw" class="on">✏️ Disegna</button><button data-rt="erase">🧽 Gomma</button></div>
        <div class="dz-btns dz-rtype">${ROAD_TYPES.map((n, i) => `<button data-ty="${i}" class="${i === 1 ? "on" : ""}">${n}</button>`).join("")}</div>
        ${row("Larghezza (m)", "<input type=\"range\" id=\"dz-rw\" min=\"1.5\" max=\"16\" step=\"0.5\" value=\"5\"><em id=\"dz-rwv\">5</em>")}
        <label class="dz-row"><span>Erba secca ai lati</span><input type="checkbox" id="dz-rg" checked></label>
        <div class="dz-btns"><button id="dz-rundo">↶ Annulla ultima</button><button id="dz-rclear" class="warn">Cancella tutte le strade</button></div>
        <div class="dz-help">Sulla strada la neve alta sparisce e resta solo un velo sottile che non si riaccumula; ai lati cresce erba secca. Cespugli ed erba finiti sulla strada spariscono e tornano se la cancelli. Il terreno non si alza né si abbassa, quindi alberi, case e oggetti restano appoggiati.</div>
      </section>
      <section data-p="sculpt" style="display:none">
        <div class="dz-help">Clic e trascina sul terreno · tasto destro per ruotare · tasto centrale o WASD per spostarti · Ctrl+Z annulla l'ultimo tratto. Il pennello squadrato segue la direzione della visuale.</div>
        <div class="dz-btns dz-sshape">${SHAPES.map((n, i) => `<button data-sh="${i}" class="${i === 0 ? "on" : ""}">${n}</button>`).join("")}</div>
        ${row("Altezza (m)", "<input type=\"range\" id=\"dz-sh\" min=\"-6\" max=\"30\" step=\"0.5\" value=\"6\"><em id=\"dz-shv\">+6</em>")}
        ${row("Raggio (m)", "<input type=\"range\" id=\"dz-sr\" min=\"1.5\" max=\"40\" step=\"0.5\" value=\"8\"><em id=\"dz-srv\">8</em>")}
        <div class="dz-btns"><button id="dz-sundo">↶ Annulla ultimo</button><button id="dz-sclear" class="warn">Ripristina tutto il terreno</button></div>
        <div class="dz-help">Altezza positiva: il terreno sale e, più sale, più la roccia esce dalla neve. Altezza negativa: scavi, e la buca si riempie d'acqua fino al bordo più basso. Case, baracche e campi restano in piano; alberi, rocce e oggetti seguono il terreno.</div>
      </section>
      <section data-p="ents" style="display:none">
        <div class="dz-help">Ogni cosa compare al centro della visuale: poi la sposti, la giri e la scali col gizmo. Clic sul palo colorato o sul nome per sceglierla. I segni colorati si vedono solo nell'editor.</div>
        <div class="dz-btns dz-eadd">${ENT_KINDS.map((k) => `<button data-ek="${k}">+ ${k === "house" ? "Casa casuale" : KIND_NAMES[k]}</button>`).join("")}</div>
        <div id="dz-entopts"></div>
        <label class="dz-row"><span>Cerca</span><input type="text" id="dz-esearch" placeholder="nome"></label>
        <div id="dz-elist"></div>
      </section>
      <section data-p="light" style="display:none">
        ${row("Anteprima ora", "<input type=\"range\" id=\"dz-hour\" min=\"0\" max=\"24\" step=\"0.05\"><em id=\"dz-hourv\"></em>")}
        ${row("Anteprima meteo", `<select id="dz-wx">${Object.keys(WEATHER_PREVIEW).map((k) => `<option>${k}</option>`).join("")}</select>`)}
        <div class="dz-tabs dz-sub">${PRESET_KEYS.map((k) => `<button data-k="${k}" class="${k === tab ? "on" : ""}">${NAMES[k]}</button>`).join("")}</div>
        <div class="dz-help">Ciò che imposti qui è l'aspetto del gioco a quell'ora; tra un momento e l'altro la luce sfuma da sola.</div>
        <div id="dz-lf"></div>
        <div class="dz-btns"><button id="dz-lreset">Valori iniziali di questo momento</button></div>
      </section>
      <section data-p="save" style="display:none">
        ${row("Nome versione", "<input type=\"text\" id=\"dz-vname\" placeholder=\"es. bosco a nord\">")}
        <div class="dz-btns"><button id="dz-save" class="main">💾 Salva versione</button></div>
        <div class="dz-help">Le versioni restano in questo browser. Per renderle fisse nel gioco: <b>Esporta</b>: il testo si copia da solo, incollalo in chat e lo inserisco io.</div>
        <div class="dz-btns"><button id="dz-export">⬇ Esporta (copia)</button><button id="dz-import">⬆ Importa file</button><button id="dz-build">Torna alla versione del gioco</button></div>
        <input type="file" id="dz-file" accept=".json,application/json" style="display:none">
        <div id="dz-vers"></div>
      </section>
      <div id="dz-sel" style="display:none">
          <div class="dz-selname" id="dz-selname"></div><div class="dz-help" id="dz-selnote"></div>
          <div class="dz-mode dz-btns"><button data-m="translate" class="on">Sposta (1)</button><button data-m="rotate">Ruota (2)</button><button data-m="scale">Scala (3)</button></div>
          <div id="dz-tf"></div>
          <label class="dz-row"><span>Scala uniforme</span><input type="checkbox" id="dz-uni" checked></label>
          <div class="dz-btns"><button id="dz-ground">A terra</button><button id="dz-dup">Duplica</button><button id="dz-focus">Centra (F)</button><button id="dz-del" class="warn">Elimina (Canc)</button></div>
        </div>
    </div>
    <div class="dz-exp" id="dz-exp" style="display:none"><b>Esporta livello</b><div class="dz-help" id="dz-expmsg"></div>
      <textarea id="dz-exptxt" readonly spellcheck="false"></textarea>
      <div class="dz-btns"><button id="dz-expcopy" class="main">📋 Copia</button><button id="dz-expdl">⬇ Scarica file</button><button id="dz-expx">Chiudi</button></div></div></div>`);
	document.body.appendChild(root$1);
	const q = (s) => root$1.querySelector(s);
	root$1.addEventListener("pointerdown", (e) => e.stopPropagation());
	root$1.addEventListener("wheel", (e) => e.stopPropagation(), { passive: true });
	q("#dz-exit").onclick = () => toggle$1(false);
	root$1.querySelectorAll(".dz-tabs:not(.dz-sub) button").forEach((b) => b.onclick = () => {
		root$1.querySelectorAll(".dz-tabs:not(.dz-sub) button").forEach((x) => x.classList.toggle("on", x === b));
		root$1.querySelectorAll("section").forEach((s) => s.style.display = s.dataset.p === b.dataset.t ? "block" : "none");
		if (b.dataset.t === "save") listVersions();
		if (b.dataset.t === "models") renderModels();
		if (b.dataset.t === "ents") renderEntList();
		mainTab = b.dataset.t ?? "map";
		if (mainTab === "roads" || mainTab === "sculpt" || mainTab === "light" || mainTab === "save") select(null);
		if (mainTab !== "roads" && mainTab !== "sculpt" && cursor) cursor.visible = false;
	});
	q("#dz-addp").onclick = () => placeNew("pine");
	q("#dz-addd").onclick = () => placeNew("dead");
	root$1.querySelectorAll("button[data-lib]").forEach((b) => b.onclick = () => void placeLib(b.dataset.lib));
	root$1.querySelectorAll(".dz-mode button").forEach((b) => b.onclick = () => setMode(b.dataset.m));
	q("#dz-del").onclick = delSel;
	q("#dz-mscale").value = String(level.mapScale);
	q("#dz-mapply").onclick = () => {
		const k = parseFloat(q("#dz-mscale").value);
		if (!isFinite(k) || k === level.mapScale) return;
		if (!confirm("Cambiare la dimensione della mappa? Salvo una nuova versione e ricarico il gioco.")) return;
		const f = k / level.mapScale;
		for (const a of level.trees.added) a.p = [
			(a.p[0] ?? 0) * f,
			null,
			(a.p[2] ?? 0) * f
		];
		for (const r of level.roads) r.p = r.p.map((n) => +(n * f).toFixed(2));
		for (const r of level.sculpt) r.p = r.p.map((n) => +(n * f).toFixed(2));
		for (const a of level.models.placed) a.p = [
			(a.p[0] ?? 0) * f,
			null,
			(a.p[2] ?? 0) * f
		];
		for (const e of level.ents) {
			e.p[0] = +(e.p[0] * f).toFixed(2);
			e.p[2] = +(e.p[2] * f).toFixed(2);
		}
		level.trees.edits = [];
		level.props.edits = [];
		level.mapScale = k;
		const st = readStore();
		st.active = snapshot();
		st.versions.unshift({
			name: "Mappa " + k + "×",
			t: Date.now(),
			data: st.active
		});
		writeStore(st);
		reopen();
	};
	q("#dz-clear").onclick = () => {
		const t = q("#dz-ct").checked, r = q("#dz-cr").checked, p = q("#dz-cp").checked;
		if (!t && !r && !p) return;
		if (!confirm("Svuotare la mappa? Puoi sempre tornare a una versione salvata.")) return;
		if (sel && !(sel.tree && addedOf.has(sel.tree))) select(null);
		level.clear.trees ||= t;
		level.clear.rocks ||= r;
		level.clear.plants ||= p;
		applyClear();
		markDirty();
	};
	q("#dz-unclear").onclick = () => {
		if (!level.clear.trees && !level.clear.rocks && !level.clear.plants) return;
		if (!confirm("Rimettere alberi, rocce ed erba? Salvo la versione attuale e ricarico il gioco.")) return;
		level.clear = {
			trees: false,
			rocks: false,
			plants: false
		};
		const st = readStore();
		st.active = snapshot();
		st.versions.unshift({
			name: "Elementi ripristinati",
			t: Date.now(),
			data: st.active
		});
		writeStore(st);
		reopen();
	};
	q("#dz-dup").onclick = () => {
		if (sel?.tree) placeNew(sel.tree.dead ? "dead" : "pine", sel.tree);
		else if (sel?.ent) {
			const e = sel.ent;
			const L = addEnt(e.k, e.p[0] + 4, e.p[2] + 4, {
				...e.o,
				...e.k === "house" ? { seed: 1 + Math.floor(Math.random() * 99999) } : {}
			});
			L.e.r = e.r;
			L.e.s = e.s.slice();
			rebuildEnt(L.e);
			select(entItem(L.e));
			markDirty();
			renderEntList();
		}
	};
	root$1.querySelectorAll(".dz-eadd button").forEach((b) => b.onclick = () => {
		const L = addEnt(b.dataset.ek, dbg.target.x, dbg.target.z);
		markDirty();
		select(entItem(L.e));
		renderEntList();
	});
	q("#dz-esearch").oninput = () => renderEntList();
	q("#dz-focus").onclick = focusSel;
	q("#dz-ground").onclick = () => {
		if (!sel) return;
		proxy.position.y = sel.gy(proxy.position.x, proxy.position.z);
		applyProxy();
	};
	const tf = q("#dz-tf");
	tf.innerHTML = [
		[
			"px",
			"Posizione X",
			-1100,
			1100,
			.05
		],
		[
			"py",
			"Posizione Y (altezza)",
			-50,
			300,
			.02
		],
		[
			"pz",
			"Posizione Z",
			-1100,
			1100,
			.05
		],
		[
			"rx",
			"Rotazione X (°)",
			-180,
			180,
			.5
		],
		[
			"ry",
			"Rotazione Y (°)",
			-180,
			180,
			.5
		],
		[
			"rz",
			"Rotazione Z (°)",
			-180,
			180,
			.5
		],
		[
			"sx",
			"Scala X",
			.05,
			12,
			.01
		],
		[
			"sy",
			"Scala Y",
			.05,
			12,
			.01
		],
		[
			"sz",
			"Scala Z",
			.05,
			12,
			.01
		]
	].map(([k, l, a, b, st]) => row(l, `<input type="range" data-k="${k}" min="${a}" max="${b}" step="${st}"><input type="number" data-n="${k}" step="${st}">`)).join("");
	const onTf = (k, v) => {
		if (!sel || !isFinite(v)) return;
		const e = new Euler().setFromQuaternion(proxy.quaternion, "YXZ");
		const R = MathUtils.degToRad;
		if (k === "px") proxy.position.x = v;
		else if (k === "py") proxy.position.y = v;
		else if (k === "pz") proxy.position.z = v;
		else if (k === "rx") {
			e.x = R(v);
			proxy.quaternion.setFromEuler(e);
		} else if (k === "ry") {
			e.y = R(v);
			proxy.quaternion.setFromEuler(e);
		} else if (k === "rz") {
			e.z = R(v);
			proxy.quaternion.setFromEuler(e);
		} else if (k[0] === "s") {
			if (q("#dz-uni").checked) {
				const f = v / (proxy.scale[k[1]] || 1);
				proxy.scale.multiplyScalar(f);
			} else proxy.scale[k[1]] = v;
		}
		applyProxy();
	};
	tf.querySelectorAll("input").forEach((inp2) => {
		inp2.oninput = () => onTf(inp2.dataset.k ?? inp2.dataset.n ?? "", parseFloat(inp2.value));
	});
	const hour = q("#dz-hour");
	hour.oninput = () => {
		dbg.hour = parseFloat(hour.value);
		q("#dz-hourv").textContent = hhmm(dbg.hour);
	};
	q("#dz-wx").onchange = (e) => {
		const w = WEATHER_PREVIEW[e.target.value];
		if (!w) {
			if (savedWeather) Object.assign(G.weather, JSON.parse(savedWeather));
			return;
		}
		Object.assign(G.weather, w, { target: {
			...G.weather.target,
			...w
		} });
	};
	root$1.querySelectorAll(".dz-sub button").forEach((b) => b.onclick = () => {
		tab = b.dataset.k;
		root$1.querySelectorAll(".dz-sub button").forEach((x) => x.classList.toggle("on", x === b));
		dbg.hour = level.light[tab].h;
		refreshLight();
	});
	q("#dz-lreset").onclick = () => {
		level.light[tab] = defaultLight()[tab];
		markDirty();
		refreshLight();
	};
	q("#dz-save").onclick = () => {
		const st = readStore();
		const name = q("#dz-vname").value.trim() || "Versione " + (st.versions.length + 1);
		const data = snapshot();
		st.active = data;
		st.versions.unshift({
			name,
			t: Date.now(),
			data
		});
		if (st.versions.length > 40) st.versions.length = 40;
		if (writeStore(st)) {
			dirty = false;
			status("Salvato ✓");
		} else status("Spazio pieno: elimina qualche versione", true);
		q("#dz-vname").value = "";
		listVersions();
	};
	const expBox = q("#dz-exp"), expTxt = q("#dz-exptxt"), expMsg = q("#dz-expmsg");
	const copyNow = async () => {
		expTxt.focus();
		expTxt.select();
		let ok = false;
		try {
			await navigator.clipboard.writeText(expTxt.value);
			ok = true;
		} catch {}
		if (!ok) try {
			expTxt.focus();
			expTxt.select();
			ok = document.execCommand("copy");
		} catch {
			ok = false;
		}
		expMsg.textContent = ok ? "Copiato! Incollalo qui in chat e lo inserisco nel gioco." + (expMsg.textContent?.includes("glb") ? " " + expMsg.textContent.slice(expMsg.textContent.indexOf("Mandami")) : "") : "Non riesco a copiare da solo: il testo qui sotto è già selezionato, premi Ctrl+C e incollalo in chat.";
		expTxt.focus();
		expTxt.select();
	};
	q("#dz-export").onclick = () => {
		const json = JSON.stringify(snapshot());
		expTxt.value = json;
		expBox.style.display = "flex";
		const loc = level.models.defs.filter((d) => d.file.startsWith("local:")).map((d) => d.name);
		expMsg.textContent = `Livello pronto (${Math.max(1, Math.round(json.length / 1024))} KB).` + (loc.length ? ` Mandami anche i file .glb di: ${loc.join(", ")}.` : "");
		copyNow();
	};
	q("#dz-expcopy").onclick = () => void copyNow();
	q("#dz-expx").onclick = () => {
		expBox.style.display = "none";
	};
	q("#dz-expdl").onclick = () => {
		try {
			const blob = new Blob([expTxt.value], { type: "application/json" });
			const url = URL.createObjectURL(blob);
			const a = document.createElement("a");
			a.href = url;
			a.download = "valanga_livello.json";
			a.style.display = "none";
			document.body.appendChild(a);
			a.click();
			a.remove();
			setTimeout(() => URL.revokeObjectURL(url), 4e3);
			expMsg.textContent = "Download avviato. Se non compare nessun file, usa \"Copia\".";
		} catch {
			expMsg.textContent = "Il download non è disponibile qui: usa \"Copia\".";
		}
	};
	const file = q("#dz-file");
	q("#dz-import").onclick = () => file.click();
	file.onchange = async () => {
		const f = file.files?.[0];
		if (!f) return;
		try {
			const data = JSON.parse(await f.text());
			const st = readStore();
			adopt(data);
			st.active = snapshot();
			st.versions.unshift({
				name: "Importato: " + f.name,
				t: Date.now(),
				data: st.active
			});
			writeStore(st);
			reopen();
		} catch {
			status("File non valido", true);
		}
	};
	root$1.querySelectorAll(".dz-rtool button").forEach((b) => b.onclick = () => {
		road.tool = b.dataset.rt;
		root$1.querySelectorAll(".dz-rtool button").forEach((x) => x.classList.toggle("on", x === b));
	});
	root$1.querySelectorAll(".dz-rtype button").forEach((b) => b.onclick = () => {
		road.t = +b.dataset.ty;
		road.tool = "draw";
		root$1.querySelectorAll(".dz-rtype button").forEach((x) => x.classList.toggle("on", x === b));
		root$1.querySelectorAll(".dz-rtool button").forEach((x) => x.classList.toggle("on", x.dataset.rt === "draw"));
	});
	const rw = q("#dz-rw");
	rw.oninput = () => {
		road.w = parseFloat(rw.value);
		q("#dz-rwv").textContent = rw.value;
	};
	q("#dz-rg").onchange = (e) => {
		road.g = e.target.checked;
	};
	q("#dz-rundo").onclick = () => {
		if (undoRoad()) markDirty();
	};
	q("#dz-rclear").onclick = () => {
		if (confirm("Cancellare tutte le strade? Puoi sempre tornare a una versione salvata.") && clearRoads()) markDirty();
	};
	root$1.querySelectorAll(".dz-sshape button").forEach((b) => b.onclick = () => {
		sc.s = +b.dataset.sh;
		root$1.querySelectorAll(".dz-sshape button").forEach((x) => x.classList.toggle("on", x === b));
	});
	const shI = q("#dz-sh"), srI = q("#dz-sr");
	shI.oninput = () => {
		sc.h = parseFloat(shI.value);
		q("#dz-shv").textContent = (sc.h > 0 ? "+" : "") + sc.h;
	};
	srI.oninput = () => {
		sc.r = parseFloat(srI.value);
		q("#dz-srv").textContent = srI.value;
	};
	q("#dz-sundo").onclick = () => {
		if (undoSculpt()) markDirty();
	};
	q("#dz-sclear").onclick = () => {
		if (confirm("Riportare tutto il terreno com'era? Puoi sempre tornare a una versione salvata.") && clearSculpt()) markDirty();
	};
	const glb = q("#dz-glb");
	q("#dz-glbpick").onclick = () => glb.click();
	glb.onchange = () => {
		if (glb.files) addModelFiles(glb.files);
		glb.value = "";
	};
	q("#dz-msearch").oninput = renderModels;
	window.addEventListener("dragover", (e) => {
		if (dbg.on) e.preventDefault();
	});
	window.addEventListener("drop", (e) => {
		if (!dbg.on) return;
		e.preventDefault();
		if (e.dataTransfer?.files?.length) {
			addModelFiles(e.dataTransfer.files);
			root$1.querySelector(".dz-tabs button[data-t=models]").click();
		}
	});
	q("#dz-build").onclick = () => {
		if (!confirm("Tornare alla versione del gioco? Le versioni salvate restano nella lista.")) return;
		const st = readStore();
		st.active = null;
		writeStore(st);
		adopt(bakedLevel);
		reopen();
	};
}
var mOpen = "";
function modelNote(d) {
	const o = d.opts, t = [];
	if (o.house) t.push("casa");
	if (o.pickable) t.push("raccoglibile");
	if (o.container) t.push("contenitore");
	if (o.physics) t.push("fisica");
	if (o.tree) t.push("albero da tagliare");
	if (o.solid && !o.house && !o.pickable && !o.physics) t.push("solido");
	if (d.file.startsWith("local:")) t.push("solo qui");
	return t.join(" · ") || "senza opzioni";
}
function renderModels() {
	const box = root$1.querySelector("#dz-mlist");
	const f = root$1.querySelector("#dz-msearch").value.trim().toLowerCase();
	const defs = level.models.defs.filter((d) => !f || d.name.toLowerCase().includes(f));
	if (!defs.length) {
		box.innerHTML = `<div class="dz-help">${level.models.defs.length ? "Nessun modello con questo nome." : "Nessun modello: trascina un file .glb qui sopra."}</div>`;
		return;
	}
	box.innerHTML = defs.map((d) => {
		const o = d.opts, open = mOpen === d.id;
		return `<div class="dz-mdl"><div class="dz-ver"><span>${esc(d.name)}<small>${modelNote(d)}</small></span><button data-a="${d.id}">+ Aggiungi</button><button data-o="${d.id}" class="${open ? "on" : ""}">Opzioni</button><button data-x="${d.id}" class="warn">✕</button></div>
      ${open ? `<div class="dz-opts" data-id="${d.id}">
        ${row("Nome", `<input type="text" data-f="name" value="${esc(d.name)}">`)}
        ${row("Altezza (m, 0 = originale)", `<input type="number" data-f="height" step="0.1" min="0" value="${o.height}">`)}
        ${row("Solido (blocca il passo)", `<input type="checkbox" data-f="solid" ${o.solid ? "checked" : ""}>`)}
        ${row("Raccoglibile (zaino)", `<input type="checkbox" data-f="pickable" ${o.pickable ? "checked" : ""}>`)}
        ${row("Contenitore da rovistare", `<input type="checkbox" data-f="container" ${o.container ? "checked" : ""}>`)}
        ${row("Contenuto", `<select data-f="loot">${Object.entries(LOOT_NAMES).map(([k, n]) => `<option value="${k}" ${o.loot === k ? "selected" : ""}>${n}</option>`).join("")}</select>`)}
        ${row("Con fisica (si spinge)", `<input type="checkbox" data-f="physics" ${o.physics ? "checked" : ""}>`)}
        ${row("Albero da tagliare (ascia)", `<input type="checkbox" data-f="tree" ${o.tree ? "checked" : ""}>`)}
        ${row("Casa (tetto/pareti si aprono)", `<input type="checkbox" data-f="house" ${o.house ? "checked" : ""}>`)}
        ${row("Altezza di taglio casa (m)", `<input type="number" data-f="cut" step="0.1" min="0.5" value="${o.cut}">`)}
        <div class="dz-help">Casa: se il modello ha parti chiamate tetto/roof o pareti/wall, spariscono (le pareti diventano trasparenti) quando entri; altrimenti il modello viene tagliato all'altezza indicata. Le pareti di una casa non bloccano ancora il passo.</div>
        <div class="dz-btns"><button data-ap="${d.id}" class="main">Applica e ricarica</button></div>
      </div>` : ""}</div>`;
	}).join("");
	box.querySelectorAll("button[data-a]").forEach((b) => b.onclick = () => addModel(b.dataset.a));
	box.querySelectorAll("button[data-o]").forEach((b) => b.onclick = () => {
		mOpen = mOpen === b.dataset.o ? "" : b.dataset.o;
		renderModels();
	});
	box.querySelectorAll("button[data-x]").forEach((b) => b.onclick = () => removeModelDef(b.dataset.x));
	box.querySelectorAll("button[data-ap]").forEach((b) => b.onclick = () => {
		const st = readStore();
		st.active = snapshot();
		st.versions.unshift({
			name: "Modelli",
			t: Date.now(),
			data: st.active
		});
		writeStore(st);
		reopen();
	});
	box.querySelectorAll(".dz-opts [data-f]").forEach((el) => {
		el.onchange = () => {
			const d = level.models.defs.find((x) => x.id === el.closest(".dz-opts").dataset.id);
			if (!d) return;
			const k = el.dataset.f;
			if (k === "name") d.name = el.value.trim() || d.name;
			else if (el.type === "checkbox") d.opts[k] = el.checked;
			else if (k === "loot") d.opts.loot = el.value;
			else {
				const v = parseFloat(el.value);
				if (isFinite(v)) d.opts[k] = Math.max(0, v);
			}
			if (k === "house" && el.checked) d.opts.solid = false;
			markDirty();
			if (k === "name" || k === "house") renderModels();
		};
	});
}
async function addModelFiles(files) {
	for (const f of Array.from(files)) {
		if (!/\.glb$/i.test(f.name)) {
			status("Serve un file .glb", true);
			continue;
		}
		if (f.size > 62914560) {
			status("File troppo grande (max 60 MB)", true);
			continue;
		}
		const buf = await f.arrayBuffer();
		if (new TextDecoder().decode(buf.slice(0, 4)) !== "glTF") {
			status("Non sembra un .glb valido", true);
			continue;
		}
		const id = "m" + Date.now().toString(36) + Math.floor(Math.random() * 1296).toString(36);
		try {
			await saveLocal(id, buf);
		} catch {
			status("Non riesco a salvare il modello in questo browser", true);
			continue;
		}
		level.models.defs.push({
			id,
			name: f.name.replace(/\.glb$/i, "").replace(/[_-]+/g, " "),
			file: "local:" + id,
			opts: defaultOpts()
		});
		mOpen = id;
		markDirty();
	}
	renderModels();
}
async function addModel(id) {
	if (!level.models.defs.find((x) => x.id === id)) return;
	const place = {
		id,
		p: arr(_p.set(dbg.target.x, heightAt(dbg.target.x, dbg.target.z), dbg.target.z)),
		q: [
			0,
			0,
			0,
			1
		],
		s: [
			1,
			1,
			1
		]
	};
	status("Carico il modello…");
	const pr = await spawnProp(place);
	if (!pr) {
		status("Questo modello non si carica (file mancante o non valido)", true);
		return;
	}
	level.models.placed.push(place);
	select(modelItem(pr));
	markDirty();
}
var LIBRARY = [
	{
		id: "lib_cassa",
		name: "Cassa",
		file: "assets/models/crate.glb",
		opts: {
			container: true,
			loot: "mix"
		},
		spin: false
	},
	{
		id: "lib_casse",
		name: "Casse impilate",
		file: "assets/models/crates_stack.glb",
		opts: {
			container: true,
			loot: "materiali",
			height: 1.15
		},
		spin: false
	},
	{
		id: "lib_roccia",
		name: "Roccia innevata",
		file: "assets/models/rock_snow.glb",
		opts: {},
		spin: true
	},
	{
		id: "lib_roccia2",
		name: "Roccia",
		file: "assets/models/rock_bare.glb",
		opts: {},
		spin: true
	},
	{
		id: "lib_sacco",
		name: "Sacco a pelo",
		file: "assets/models/sleeping_bag.glb",
		opts: {
			solid: false,
			pickable: true
		},
		spin: false
	},
	{
		id: "lib_staccionata",
		name: "Staccionata",
		file: "assets/models/fence.glb",
		opts: { height: 1 },
		spin: false
	}
];
async function placeLib(id) {
	const lib = LIBRARY.find((l) => l.id === id);
	if (!lib) return;
	if (!level.models.defs.some((d) => d.id === id)) {
		level.models.defs.push({
			id,
			name: lib.name,
			file: lib.file,
			opts: {
				...defaultOpts(),
				...lib.opts
			}
		});
		renderModels();
	}
	const k = lib.spin ? .85 + Math.random() * .3 : 1;
	_q.setFromAxisAngle(new Vector3(0, 1, 0), lib.spin ? Math.random() * 6.28 : 0);
	const place = {
		id,
		p: arr(_p.set(dbg.target.x, heightAt(dbg.target.x, dbg.target.z), dbg.target.z)),
		q: arr(_q),
		s: [
			k,
			k,
			k
		]
	};
	status("Carico il modello…");
	const pr = await spawnProp(place);
	if (!pr) {
		status("Questo modello non si carica", true);
		return;
	}
	status("");
	level.models.placed.push(place);
	select(modelItem(pr));
	markDirty();
}
function removeModelDef(id) {
	const n = level.models.placed.filter((p) => p.id === id).length;
	if (!confirm(n ? `Eliminare il modello e i suoi ${n} esemplari sulla mappa?` : "Eliminare il modello dalla libreria?")) return;
	if (sel?.kind === "model") select(null);
	for (const pr of [...props]) if (pr.def.id === id) removeProp(pr);
	level.models.placed = level.models.placed.filter((p) => p.id !== id);
	if (level.models.defs.find((x) => x.id === id)?.file.startsWith("local:")) dropLocal(id);
	level.models.defs = level.models.defs.filter((x) => x.id !== id);
	forgetTemplates(id);
	markDirty();
	renderModels();
}
function reopen() {
	sessionStorage.setItem("valanga_dbg_reopen", "1");
	location.reload();
}
function listVersions() {
	const box = root$1.querySelector("#dz-vers");
	const st = readStore();
	if (!st.versions.length) {
		box.innerHTML = "<div class=\"dz-help\">Nessuna versione salvata.</div>";
		return;
	}
	box.innerHTML = st.versions.map((v, i) => `<div class="dz-ver"><span>${esc(v.name)}<small>${new Date(v.t).toLocaleString("it-IT")}</small></span><button data-l="${i}">Carica</button><button data-d="${i}" class="warn">✕</button></div>`).join("");
	box.querySelectorAll("button[data-l]").forEach((b) => b.onclick = () => {
		if (dirty && !confirm("Hai modifiche non salvate. Caricare comunque?")) return;
		const s2 = readStore();
		s2.active = s2.versions[+b.dataset.l].data;
		writeStore(s2);
		reopen();
	});
	box.querySelectorAll("button[data-d]").forEach((b) => b.onclick = () => {
		const s2 = readStore();
		s2.versions.splice(+b.dataset.d, 1);
		writeStore(s2);
		listVersions();
	});
}
var esc = (s) => s.replace(/[&<>"]/g, (c) => ({
	"&": "&amp;",
	"<": "&lt;",
	">": "&gt;",
	"\"": "&quot;"
})[c]);
var hhmm = (h) => `${String(Math.floor(h) % 24).padStart(2, "0")}:${String(Math.floor(h % 1 * 60)).padStart(2, "0")}`;
function status(t, bad = false) {
	const el = root$1.querySelector("#dz-status");
	el.textContent = t || (dirty ? "● modifiche non salvate" : "");
	el.style.color = bad ? "#f87" : t ? "#9e9" : "#fc6";
}
var doneT = 0;
function applyProxy() {
	if (!sel) return;
	proxy.updateMatrix();
	sel.set(proxy.matrix.clone());
	flushBounds();
	sel.record();
	markDirty();
	fillSel();
	if (sel.done) {
		const it = sel;
		clearTimeout(doneT);
		doneT = window.setTimeout(() => {
			if (sel === it) it.done?.();
		}, 450);
	}
}
function fillSel() {
	if (!sel) return;
	const e = new Euler().setFromQuaternion(proxy.quaternion, "YXZ");
	const D = MathUtils.radToDeg;
	const v = {
		px: proxy.position.x,
		py: proxy.position.y,
		pz: proxy.position.z,
		rx: D(e.x),
		ry: D(e.y),
		rz: D(e.z),
		sx: proxy.scale.x,
		sy: proxy.scale.y,
		sz: proxy.scale.z
	};
	root$1.querySelectorAll("#dz-tf input").forEach((i) => {
		const k = i.dataset.k ?? i.dataset.n ?? "";
		if (document.activeElement === i) return;
		i.value = (Math.round(v[k] * 100) / 100).toString();
	});
}
function refreshLight() {
	const box = root$1.querySelector("#dz-lf");
	const P = level.light[tab];
	root$1.querySelector("#dz-hour").value = String(dbg.hour);
	root$1.querySelector("#dz-hourv").textContent = hhmm(dbg.hour);
	box.innerHTML = LIGHT_FIELDS.map(([k, l, a, b, st]) => row(l, `<input type="range" data-k="${k}" min="${a}" max="${b}" step="${st}" value="${P[k]}"><input type="number" data-n="${k}" step="${st}" value="${P[k]}">`)).join("") + LIGHT_COLORS.map(([k, l]) => row(l, `<input type="color" data-c="${k}" value="${P[k]}">`)).join("");
	box.querySelectorAll("input").forEach((inp2) => {
		inp2.oninput = () => {
			const P2 = level.light[tab];
			if (inp2.dataset.c) {
				P2[inp2.dataset.c] = inp2.value;
				markDirty();
				return;
			}
			const k = inp2.dataset.k ?? inp2.dataset.n;
			let v = parseFloat(inp2.value);
			if (!isFinite(v)) return;
			if (k === "h") {
				v = clampHour(tab, v);
				dbg.hour = v;
				root$1.querySelector("#dz-hour").value = String(v);
				root$1.querySelector("#dz-hourv").textContent = hhmm(v);
			}
			P2[k] = v;
			box.querySelectorAll(`input[data-k="${k}"],input[data-n="${k}"]`).forEach((o) => {
				if (o !== inp2) o.value = String(v);
			});
			markDirty();
		};
	});
}
/** keep the four moments in order through the day */
function clampHour(k, v) {
	const L = level.light;
	if (k === "mattina") return MathUtils.clamp(v, 4, L.pomeriggio.h - .5);
	if (k === "pomeriggio") return MathUtils.clamp(v, L.mattina.h + .5, L.sera.h - .5);
	if (k === "sera") return MathUtils.clamp(v, L.pomeriggio.h + .5, L.notte.h - .5);
	return MathUtils.clamp(v, L.sera.h + .5, 23.75);
}
var opt = (o) => () => o;
var hoursHelp = "Ore da 0 a 24. Dalle 0 alle 24 = sempre; dalle 20 alle 6 = solo di notte.";
var ENT_FIELDS = {
	enemy: [
		[
			"hostile",
			"Ostile (attacca a vista)",
			"cb"
		],
		[
			"weapon",
			"Arma",
			"sel",
			opt(WEAPON_NAMES)
		],
		[
			"ammo",
			"Munizioni (fucile)",
			"num"
		],
		[
			"hp",
			"Salute",
			"num"
		],
		[
			"roam",
			"Raggio di ronda (m)",
			"num"
		],
		[
			"loot",
			"Bottino da frugare",
			"cb"
		],
		[
			"wait",
			"Compare solo da un trigger",
			"cb"
		]
	],
	ezone: [
		[
			"on",
			"Attiva",
			"cb"
		],
		[
			"count",
			"Quanti nemici",
			"num"
		],
		[
			"days",
			"Compaiono entro (giorni)",
			"num"
		],
		[
			"hFrom",
			"Dalle ore",
			"num"
		],
		[
			"hTo",
			"Alle ore",
			"num"
		],
		[
			"weapon",
			"Armi",
			"sel",
			opt({
				mix: "Misto",
				...WEAPON_NAMES
			})
		],
		[
			"ammo",
			"Munizioni (fucile)",
			"num"
		],
		[
			"hostile",
			"Ostili",
			"cb"
		],
		[
			"respawn",
			"Tornano dopo la morte (giorni, 0 = mai)",
			"num"
		]
	],
	azone: [
		[
			"on",
			"Attiva",
			"cb"
		],
		[
			"count",
			"Quanti animali",
			"num"
		],
		...Object.entries(ANIMAL_NAMES).map(([k, n]) => [
			k,
			n,
			"cb"
		]),
		[
			"hFrom",
			"Dalle ore",
			"num"
		],
		[
			"hTo",
			"Alle ore",
			"num"
		],
		[
			"respawn",
			"Ne torna uno dopo (ore, 0 = mai)",
			"num"
		]
	],
	trigger: [
		[
			"on",
			"Attivo",
			"cb"
		],
		[
			"once",
			"Una volta sola",
			"cb"
		],
		[
			"delay",
			"Ritardo (secondi)",
			"num"
		],
		[
			"when",
			"Quando",
			"sel",
			opt({
				sempre: "Sempre",
				giorno: "Solo di giorno",
				notte: "Solo di notte"
			})
		],
		[
			"who",
			"Chi lo fa scattare",
			"sel",
			opt({
				piedi: "Giocatore a piedi",
				auto: "A piedi o in auto"
			})
		],
		[
			"sound",
			"Riproduci suono",
			"sel",
			opt(SOUNDS)
		],
		[
			"msg",
			"Messaggio a schermo",
			"txt"
		],
		[
			"spawn",
			"Fai comparire",
			"sel",
			() => ({
				"": "Niente",
				...SPAWN_TYPES,
				...Object.fromEntries(level.ents.filter((x) => x.k !== "trigger" && x.k !== "house").map((x) => ["e:" + x.name, "« " + x.name + " »"]))
			})
		],
		[
			"spawnN",
			"Quanti (per i tipi)",
			"num"
		],
		[
			"alert",
			"Allerta i nemici vicini",
			"cb"
		],
		[
			"toggle",
			"Accendi o spegni",
			"sel",
			() => ({
				"": "Niente",
				...Object.fromEntries(level.ents.filter((x) => x.k !== "house").map((x) => [x.name, x.name]))
			})
		],
		[
			"toggleMode",
			"Azione",
			"sel",
			opt({
				on: "Accendi",
				off: "Spegni",
				switch: "Inverti"
			})
		],
		[
			"hour",
			"Porta l'ora a (-1 = no)",
			"num"
		],
		[
			"weather",
			"Cambia meteo",
			"sel",
			() => ({
				"": "No",
				...Object.fromEntries(WEATHERS.map((w) => [w.kind, w.kind]))
			})
		]
	],
	house: [
		[
			"kind",
			"Tipo",
			"sel",
			() => Object.fromEntries(HOUSE_KINDS.map((n, i) => [String(i), n]))
		],
		[
			"seed",
			"Variante (numero)",
			"num"
		],
		[
			"crates",
			"Casse da rovistare",
			"cb"
		],
		[
			"loot",
			"Contenuto casse",
			"sel",
			opt(LOOT_NAMES)
		]
	],
	object: [
		[
			"item",
			"Oggetto",
			"sel",
			() => Object.fromEntries(objectChoices())
		],
		[
			"n",
			"Quantità",
			"num"
		],
		[
			"loot",
			"Contenuto (cassa)",
			"sel",
			opt(LOOT_NAMES)
		],
		[
			"wait",
			"Compare solo da un trigger",
			"cb"
		]
	]
};
var ENT_HELP = {
	enemy: "Col fucile spara da lontano quando ti vede (mira, spara, ricarica) e a colpi finiti lotta a mani nude. Con l'ascia carica e ferisce. Se non è ostile attacca solo se colpito. Da morto lascia arma e munizioni rimaste.",
	ezone: "Ogni nemico compare dopo un ritardo a caso, entro i giorni indicati, in un punto della zona lontano da te. Fuori dalle ore scelte se ne vanno (se non ti stanno inseguendo). " + hoursHelp,
	azone: "Gli animali compaiono in un punto a caso della zona e ci girano intorno. Si aggiungono a quelli che il gioco sparge per la valle. " + hoursHelp,
	trigger: "Zona invisibile: quando il giocatore ci entra fa tutto quello che è impostato qui. \"Fai comparire\" può chiamare per nome un nemico o un oggetto con \"Compare solo da un trigger\", o accendere una zona.",
	house: "Ogni variante è una casa diversa. Le case sono sempre dritte (quarti di giro), hanno la base in pietra che segue il pendio, dentro non nevica e il tetto si apre quando entri.",
	object: "Le casse si rovistano, il fuoco resta acceso, gli oggetti si raccolgono."
};
function renderEntOpts() {
	const box = root$1?.querySelector("#dz-entopts");
	if (!box) return;
	const e = sel?.ent;
	if (!e) {
		box.innerHTML = "";
		return;
	}
	const o = e.o;
	box.innerHTML = `<div class="dz-opts dz-eopts"><div class="dz-selname">${esc(KIND_NAMES[e.k])}</div>
    ${row("Nome", `<input type="text" data-eo="name" value="${esc(e.name)}">`)}
    ${ENT_FIELDS[e.k].map(([k, l, t, ch]) => {
		const v = o[k];
		if (t === "cb") return row(l, `<input type="checkbox" data-eo="${k}" ${v ? "checked" : ""}>`);
		if (t === "num") return row(l, `<input type="number" data-eo="${k}" step="${k === "hFrom" || k === "hTo" || k === "hour" ? .5 : 1}" value="${v}">`);
		if (t === "txt") return row(l, `<input type="text" data-eo="${k}" value="${esc(String(v ?? ""))}">`);
		const c = ch();
		return row(l, `<select data-eo="${k}">${Object.entries(c).map(([a, n]) => `<option value="${esc(a)}" ${String(v) === a ? "selected" : ""}>${esc(n)}</option>`).join("")}</select>`);
	}).join("")}
    ${e.k === "house" ? "<div class=\"dz-btns\"><button id=\"dz-reroll\" class=\"main\">🎲 Rigenera casa</button></div>" : ""}
    <div class="dz-help">${ENT_HELP[e.k]}</div></div>`;
	box.querySelectorAll("[data-eo]").forEach((el) => {
		el.onchange = () => {
			const k = el.dataset.eo;
			if (k === "name") {
				const nn = el.value.trim();
				if (!nn) return;
				const old = e.name;
				e.name = nn;
				for (const t of level.ents) {
					if (t.o.spawn === "e:" + old) t.o.spawn = "e:" + nn;
					if (t.o.toggle === old) t.o.toggle = nn;
				}
				if (sel) sel.name = nn;
				root$1.querySelector("#dz-selname").textContent = nn;
			} else {
				const d = o[k];
				if (typeof d === "boolean") o[k] = el.checked;
				else if (typeof d === "number") {
					const v = parseFloat(el.value);
					if (!isFinite(v)) return;
					o[k] = k === "hour" ? v : k === "hFrom" || k === "hTo" ? Math.max(0, Math.min(24, v)) : Math.max(0, v);
				} else o[k] = el.value;
			}
			rebuildEnt(e);
			markDirty();
			renderEntList();
		};
	});
	const rr = box.querySelector("#dz-reroll");
	if (rr) rr.onclick = () => {
		e.o.seed = 1 + Math.floor(Math.random() * 99999);
		rebuildEnt(e);
		markDirty();
		renderEntOpts();
	};
}
function renderEntList() {
	const box = root$1?.querySelector("#dz-elist");
	if (!box) return;
	const f = root$1.querySelector("#dz-esearch").value.trim().toLowerCase();
	const list = level.ents.filter((e) => !f || e.name.toLowerCase().includes(f));
	if (!list.length) {
		box.innerHTML = `<div class="dz-help">${level.ents.length ? "Nessuna entità con questo nome." : "Nessuna entità: usa i pulsanti qui sopra."}</div>`;
		return;
	}
	box.innerHTML = list.map((e) => `<div class="dz-ver ${sel?.ent === e ? "on" : ""}"><span>${esc(e.name)}<small>${KIND_NAMES[e.k]}${liveOf(e)?.on === false ? " · spento" : ""}</small></span><button data-eg="${e.id}">Vai</button><button data-ex="${e.id}" class="warn">✕</button></div>`).join("");
	box.querySelectorAll("button[data-eg]").forEach((b) => b.onclick = () => {
		const e = level.ents.find((x) => x.id === b.dataset.eg);
		if (!e) return;
		select(entItem(e));
		focusSel();
		renderEntList();
	});
	box.querySelectorAll("button[data-ex]").forEach((b) => b.onclick = () => {
		const e = level.ents.find((x) => x.id === b.dataset.ex);
		if (!e) return;
		if (sel?.ent === e) select(null);
		removeEnt(e);
		markDirty();
		renderEntList();
	});
}
var $ = (h) => {
	const d = document.createElement("div");
	d.innerHTML = h.trim();
	return d.firstElementChild;
};
var root = () => document.getElementById("ui");
var hud = {};
function buildHUD() {
	const r = root();
	const bar = (k, ic, lbl, col, small = false) => `<div class="bar ${small ? "small" : ""}"><span class="ic">${ic}</span><div class="lbl"><span>${lbl}</span><span id="v-${k}"></span></div><div class="track"><div class="fill" id="b-${k}" style="background:${col}"></div></div></div>`;
	r.appendChild($(`<div class="hud-tl" id="hudtl"><div class="portrait"><svg viewBox="0 0 64 64"><path d="M32 10c-10 0-16 8-16 17 0 6 2 10 5 13-8 3-13 9-15 24h52c-2-15-7-21-15-24 3-3 5-7 5-13 0-9-6-17-16-17z" fill="#1c2128" stroke="#4a525c" stroke-width="1.5"/><path d="M22 28c2-7 6-10 10-10s8 3 10 10c-3 4-6 6-10 6s-7-2-10-6z" fill="#07090c"/></svg></div><div class="bars">
    ${bar("hp", "❤️", "Salute", "linear-gradient(90deg,#8a1c1c,#d03a3a)")}
    ${bar("warm", "❄️", "Calore corporeo", "linear-gradient(90deg,#2a5aa8,#5aa0e8)")}
    ${bar("sta", "🏃", "Stamina", "linear-gradient(90deg,#8a8a8a,#e0e0e0)")}
    ${bar("food", "🍖", "Fame", "linear-gradient(90deg,#8a5a22,#d8964a)", true)}
    ${bar("water", "💧", "Sete", "linear-gradient(90deg,#2a6a80,#6ac0d8)", true)}
  </div></div>`));
	r.appendChild($(`<div class="hud-tr"><div class="temp" id="h-temp"></div><div class="wx" id="h-wx"></div><div class="sep"></div><div class="clock" id="h-clock"></div><div class="day" id="h-day"></div><div class="wind" id="h-wind"><svg viewBox="0 0 24 24" id="h-warr"><path d="M12 2 L18 20 L12 15 L6 20 Z" fill="#e8eef5"/></svg><div class="wb"><div id="h-wbar"></div></div><span id="h-wtxt"></span></div><div class="feel" id="h-feel"></div></div>`));
	r.appendChild($(`<div class="obj desk-only" id="h-obj"></div>`));
	r.appendChild($(`<div class="feed" id="h-feed"></div>`));
	r.appendChild($(`<div class="prompt" id="h-prompt"></div>`));
	const btns = $(`<div class="btns"><button class="btn" id="bt-menu">≡ Menu <span class="desk-only">(Esc)</span></button><button class="btn" id="bt-inv">🎒 Zaino <span class="desk-only">(I)</span></button><button class="btn" id="bt-craft">🔨 Crafting <span class="desk-only">(C)</span></button></div>`);
	r.appendChild(btns);
	const hb = $(`<div class="hotbar" id="h-hot"></div>`);
	r.appendChild(hb);
	btns.querySelector("#bt-inv").addEventListener("click", () => toggle("inv"));
	btns.querySelector("#bt-craft").addEventListener("click", () => toggle("craft"));
	btns.querySelector("#bt-menu").addEventListener("click", () => {
		if (G.uiOpen === "pause") closePanel();
		else openPause();
		sfx.click();
	});
	for (const k of [
		"hp",
		"warm",
		"sta",
		"food",
		"water"
	]) {
		hud["b" + k] = document.getElementById("b-" + k);
		hud["v" + k] = document.getElementById("v-" + k);
	}
	for (const k of [
		"temp",
		"wx",
		"clock",
		"day",
		"feel",
		"obj",
		"prompt",
		"hot",
		"feed"
	]) hud[k] = document.getElementById("h-" + k);
	window.addEventListener("notify", (e) => feed(e.detail.msg, e.detail.kind));
	window.addEventListener("openInv", (e) => {
		openInv(e.detail);
	});
}
function feed(msg, kind) {
	const f = hud.feed;
	if (!f) return;
	const last = f.lastElementChild;
	if (last && last.textContent === msg) return;
	const d = document.createElement("div");
	d.className = kind;
	d.textContent = msg;
	f.appendChild(d);
	while (f.children.length > 5) f.firstElementChild.remove();
	setTimeout(() => {
		d.style.opacity = "0";
		setTimeout(() => d.remove(), 800);
	}, 4200);
}
var hotSlots = [
	{
		key: "1",
		label: "Ascia",
		icon: "🪓",
		act: () => setHeld(G.held === "axe" ? "none" : "axe"),
		count: () => "",
		on: () => G.held === "axe",
		own: () => G.inv.count("axe") > 0,
		dur: () => G.axeDur
	},
	{
		key: "2",
		label: "Fucile",
		icon: "🔫",
		act: () => setHeld(G.held === "rifle" ? "axe" : "rifle"),
		count: () => String(G.inv.count("ammo")),
		on: () => G.held === "rifle",
		own: () => G.inv.count("rifle") > 0
	},
	{
		key: "T",
		label: "Torcia",
		icon: "🔥",
		act: () => toggleTorch(),
		count: () => G.inv.count("torch") ? String(G.inv.count("torch")) : "",
		on: () => G.torchLit,
		own: () => G.torchLit || G.inv.count("torch") > 0,
		dur: () => G.torchLit ? G.torchFuel : -1
	}
];
var hotEls = [];
function buildHot() {
	hud.hot.innerHTML = "";
	hotEls = hotSlots.map((s) => {
		const el = $(`<div class="slot" title="${s.label}"><span class="k">${s.key}</span>${s.icon}<span class="n"></span>${s.dur ? "<div class=\"dur\"><i></i></div>" : ""}</div>`);
		el.addEventListener("click", () => {
			s.act();
			sfx.click();
		});
		hud.hot.appendChild(el);
		return el;
	});
}
var hh = (h) => `${String(Math.floor(h)).padStart(2, "0")}:${String(Math.floor(h % 1 * 60)).padStart(2, "0")}`;
var tick = 0;
function updateHUD() {
	if (!hotEls.length) buildHot();
	if (tick++ % 6) return;
	const s = G.stats;
	const set = (k, v, txt = "") => {
		hud["b" + k].style.width = Math.max(0, v) + "%";
		hud["v" + k].textContent = txt;
	};
	set("hp", s.hp, String(Math.ceil(s.hp)));
	const bodyT = 33 + s.warmth / 100 * 4.2;
	set("warm", s.warmth, bodyT.toFixed(1) + "°C");
	hud.bwarm.style.background = s.warmth < 25 ? "linear-gradient(90deg,#a0d0ff,#e8f4ff)" : G.nearFire > .1 ? "linear-gradient(90deg,#c86a2a,#f0b050)" : "linear-gradient(90deg,#2a5aa8,#5aa0e8)";
	set("sta", s.stamina);
	set("food", s.food);
	set("water", s.water);
	hud.temp.textContent = `${(G.hour > 18 || G.hour < 7) && G.weather.kind === "Sereno" ? "🌙" : G.weather.icon} ${Math.round(G.outsideT)}°C`;
	hud.wx.textContent = G.weather.kind;
	hud.clock.textContent = hh(G.hour);
	{
		const s = Math.min(1, G.windVec.length() / 7);
		const d = G.windDir, sx = d.x - d.z, sy = d.x + d.z;
		const ang = Math.atan2(sx, -sy) * 180 / Math.PI;
		document.getElementById("h-warr").style.transform = `rotate(${ang.toFixed(0)}deg)`;
		const bar = document.getElementById("h-wbar");
		bar.style.width = (s * 100).toFixed(0) + "%";
		bar.style.background = s > .75 ? "#e46" : s > .45 ? "#eb5" : "#9cd";
		document.getElementById("h-wtxt").textContent = s > .75 ? "Bufera" : s > .45 ? "Forte" : s > .2 ? "Fresco" : "Calmo";
	}
	hud.day.textContent = "Giorno " + G.day + (G.hour > 20 || G.hour < 6 ? " · Notte" : "");
	const where = P.inCar ? `Fuoristrada · benzina ${Math.round(car.fuel)}% · danni ${Math.round(100 - car.hp)}%` : G.insideB?.name === "hut" ? hutFire(G.insideB) ? "Nella baracca · il fuoco vicino ti scalda" : "Nella baracca · con un fuoco vicino staresti più caldo" : G.insideB ? "Al riparo dal vento" : G.nearShelter ? "Al riparo" : G.nearFire > .15 ? "🔥 Ti scaldi al fuoco" : "";
	const e = G.snowEff;
	const sn = P.inCar ? "" : e > .42 ? "Cumulo di neve: affondi fino alle gambe, non puoi correre" : e > .24 ? "Neve profonda: fatichi" : e > .12 ? "Neve accumulata" : "Neve leggera: sei agile";
	hud.feel.textContent = [where, sn].filter(Boolean).join(" · ");
	hotSlots.forEach((h, i) => {
		const el = hotEls[i];
		el.style.display = h.own() ? "flex" : "none";
		el.querySelector(".n").textContent = h.count();
		el.classList.toggle("on", h.on());
		if (h.dur) {
			const d = h.dur();
			const bar = el.querySelector(".dur");
			bar.style.display = d < 0 ? "none" : "block";
			bar.firstElementChild.style.width = Math.max(0, d) + "%";
			bar.firstElementChild.style.background = d < 25 ? "#d55" : "#9c6";
		}
	});
	const key = G.isTouch ? "Azione" : "E";
	hud.prompt.innerHTML = (P.prompt ? `<div><span class="key">${key}</span>${P.prompt}</div>` : "") + (P.prompt3 ? `<div><span class="key">B</span>${P.prompt3}</div>` : "") + (P.prompt2 ? `<div class="p2">${G.isTouch ? P.prompt2.replace("Spazio / clic", "Attacca").replace("Spazio", "Attacca") : P.prompt2}</div>` : "");
	hud.prompt.style.display = G.mode === "play" && !G.uiOpen ? "block" : "none";
	const F = G.flags, o = [];
	if (!F.fire) {
		o.push(["Raccogli rametti secchi e una pietra", G.inv.count("stick") >= 4 && G.inv.count("stone") >= 1]);
		o.push(["Accendi un falò (Crafting)", false]);
	} else if (!F.cabin && !F.shelter) {
		o.push(["Riparati dal freddo", false]);
		o.push(["Trova la baita a ovest o costruisci un riparo", false]);
	} else if (!F.foundCar) {
		o.push(["Esplora la valle verso sud-est", false]);
		o.push(["Trova il fuoristrada vicino al fiume", false]);
	} else if (!F.repaired) {
		o.push(["Batteria (vecchia miniera, a sud)", G.car.battery || G.inv.count("battery") > 0]);
		o.push([`Pezzi di ricambio ${G.car.parts + G.inv.count("parts")}/2 (covo predoni, caverna)`, G.car.parts + G.inv.count("parts") >= 2]);
		o.push(["Benzina (capanno del cacciatore, oltre il fiume)", G.car.fuelIn || G.inv.count("fuel") > 0]);
	} else {
		o.push(["Sopravvivi al gelo — giorno " + G.day, false]);
		o.push(["Trasporta tronchi col fuoristrada", car.logs.length > 0]);
		o.push(["Costruisci un riparo con un falò", F.shelter]);
	}
	hud.obj.innerHTML = "<h4>SOPRAVVIVENZA</h4>" + o.map(([t, d]) => `<div class="${d ? "done" : ""}">${d ? "✔" : "◇"} ${t}</div>`).join("");
}
var panel = null;
var openCont = null;
var selected = null;
var grids = [];
function toggle(which) {
	if (G.mode !== "play") return;
	if (G.uiOpen === which) closePanel();
	else if (which === "inv") openInv(null);
	else openCraft();
	sfx.click();
}
function closePanel() {
	panel?.remove();
	panel = null;
	G.uiOpen = "";
	openCont = null;
	selected = null;
}
function cellSize(cols) {
	return Math.max(28, Math.min(46, Math.floor(Math.min((innerWidth * .86 - (openCont ? 60 : 280)) / cols, innerHeight * .62 / 6))));
}
function openInv(c) {
	closePanel();
	openCont = c;
	G.uiOpen = "inv";
	panel = $(`<div class="panel"><div class="win"><div class="invrow" id="ir"></div><div style="margin-top:10px;display:flex;gap:8px;flex-wrap:wrap;align-items:center"><button class="btn" id="i-close">Chiudi (Esc)</button><span style="font-size:11px;opacity:.6" class="desk-only">Trascina per spostare · R per ruotare mentre trascini · rilascia fuori per buttare a terra · doppio clic per usare</span></div></div></div>`);
	root().appendChild(panel);
	panel.querySelector("#i-close").addEventListener("click", closePanel);
	panel.addEventListener("pointerdown", (e) => {
		if (e.target === panel) closePanel();
	});
	renderInv();
}
function renderInv() {
	if (!panel) return;
	const ir = panel.querySelector("#ir");
	ir.innerHTML = "";
	grids = [];
	const cell = cellSize(G.inv.w + (openCont ? openCont.grid.w : 0));
	const mk = (g, title) => {
		const box = $(`<div><h3>${title}</h3></div>`);
		const el = $(`<div class="grid" style="width:${g.w * cell}px;height:${g.h * cell}px;--c:${cell}px"></div>`);
		box.appendChild(el);
		ir.appendChild(box);
		grids.push({
			g,
			el,
			cell
		});
		for (const s of g.items) el.appendChild(itemEl(s, g, cell));
		return box;
	};
	const left = mk(G.inv, `ZAINO ${G.inv.w}×${G.inv.h}`);
	const wr = $(`<div class="wearrow"></div>`);
	for (const slot of ["jacket", "suit"]) {
		const w = G.worn[slot];
		const el = $(`<div class="wear" data-slot="${slot}"><b>${w ? ITEMS[w.id].icon : slot === "jacket" ? "🧥" : "🥼"}</b>${w ? ITEMS[w.id].name : slot === "jacket" ? "Strato esterno" : "Strato termico"}</div>`);
		if (!w) el.style.opacity = "0.45";
		el.addEventListener("click", () => {
			if (w) {
				unwear(slot);
				renderInv();
			}
		});
		wr.appendChild(el);
	}
	left.appendChild(wr);
	if (openCont) mk(openCont.grid, openCont.grid.name.toUpperCase());
	const det = $(`<div class="detail"><h3>DETTAGLI</h3><div id="det"></div></div>`);
	ir.appendChild(det);
	renderDetail();
}
function renderDetail() {
	const d = panel?.querySelector("#det");
	if (!d) return;
	if (!selected) {
		d.innerHTML = `<div class="ds">Seleziona un oggetto.</div><div class="ds" style="font-size:12px">Insulazione: ${Math.round(Math.min(.75, (G.worn.jacket ? ITEMS[G.worn.jacket.id].insul ?? 0 : 0) + (G.worn.suit ? ITEMS[G.worn.suit.id].insul ?? 0 : 0)) * 100)}%</div>`;
		return;
	}
	const { s, g } = selected;
	const it = ITEMS[s.id];
	let extra = "";
	if (s.id === "axe") extra = `<div>Filo: ${Math.round(G.axeDur)}%</div>`;
	d.innerHTML = `<div class="nm">${it.icon} ${it.name}${s.n > 1 ? " ×" + s.n : ""}</div><div class="ds">${it.desc}</div>${extra}<div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:8px"></div>`;
	const row = d.lastElementChild;
	const btn = (t, f) => {
		const b = $(`<button class="btn">${t}</button>`);
		b.addEventListener("click", () => {
			f();
			sfx.click();
			renderInv();
		});
		row.appendChild(b);
	};
	if (g === G.inv) {
		if (it.wear) btn("Indossa", () => {
			useStack(s);
			selected = null;
		});
		else if (it.use || [
			"torch",
			"rifle",
			"axe",
			"raw"
		].includes(s.id)) btn(s.id === "torch" ? "Accendi" : s.id === "rifle" || s.id === "axe" ? "Impugna" : s.id === "raw" ? "Mangia cruda" : "Usa", () => {
			useStack(s);
			if (!G.inv.items.includes(s)) selected = null;
		});
	}
	btn("Ruota", () => {
		const sz = g.size({
			id: s.id,
			rot: !s.rot
		});
		if (g.fits(s.x, s.y, sz.w, sz.h, s)) s.rot = !s.rot;
	});
	if (openCont) btn(g === G.inv ? "Sposta →" : "← Prendi", () => {
		const left = (g === G.inv ? openCont.grid : G.inv).add(s.id, s.n, s.dur);
		if (left < s.n) {
			s.n = left;
			if (s.n <= 0) {
				g.items.splice(g.items.indexOf(s), 1);
				selected = null;
			}
		}
	});
	btn("Getta", () => {
		dropStack(s, g);
		selected = null;
	});
}
function itemEl(s, g, cell) {
	const it = ITEMS[s.id];
	const sz = g.size(s);
	const el = $(`<div class="item${selected?.s === s ? " sel" : ""}" style="left:${s.x * cell}px;top:${s.y * cell}px;width:${sz.w * cell}px;height:${sz.h * cell}px;background:linear-gradient(160deg,${it.color}cc,${it.color}55)"><span class="ico" style="${s.rot ? "transform:rotate(90deg)" : ""}">${it.icon}</span>${s.n > 1 ? `<span class="cnt">${s.n}</span>` : ""}</div>`);
	el.title = it.name;
	let lastTap = 0;
	el.addEventListener("pointerdown", (e) => {
		e.preventDefault();
		e.stopPropagation();
		const now = performance.now();
		if (now - lastTap < 320 && g === G.inv) {
			useStack(s);
			renderInv();
			return;
		}
		lastTap = now;
		selected = {
			s,
			g
		};
		startDrag(e, s, g, el, cell);
	});
	return el;
}
var drag = null;
function startDrag(e, s, g, el, cell) {
	const r = el.getBoundingClientRect();
	drag = {
		s,
		g,
		rot: s.rot,
		ghost: null,
		sx: e.clientX,
		sy: e.clientY,
		ox: e.clientX - r.left,
		oy: e.clientY - r.top,
		cell,
		hl: null,
		moved: false
	};
	const move = (ev) => {
		if (!drag) return;
		if (!drag.moved && Math.hypot(ev.clientX - drag.sx, ev.clientY - drag.sy) < 6) return;
		if (!drag.moved) {
			drag.moved = true;
			drag.ghost = el.cloneNode(true);
			drag.ghost.classList.add("ghost");
			document.body.appendChild(drag.ghost);
			el.style.opacity = "0.3";
		}
		positionGhost(ev.clientX, ev.clientY);
	};
	const up = (ev) => {
		window.removeEventListener("pointermove", move);
		window.removeEventListener("pointerup", up);
		window.removeEventListener("keydown", rot);
		if (!drag) return;
		const d = drag;
		drag = null;
		d.ghost?.remove();
		d.hl?.remove();
		if (!d.moved) {
			renderInv();
			return;
		}
		const tgt = targetCell(ev.clientX, ev.clientY, d);
		const wr = (panel?.querySelector(".win"))?.getBoundingClientRect();
		const overWin = wr && ev.clientX > wr.left && ev.clientX < wr.right && ev.clientY > wr.top && ev.clientY < wr.bottom;
		if (document.elementFromPoint(ev.clientX, ev.clientY)?.closest(".wear") && ITEMS[d.s.id].wear && d.g === G.inv) {
			useStack(d.s);
			selected = null;
		} else if (tgt && tgt.ok) {
			const other = tgt.g.at(tgt.x, tgt.y);
			if (other && other !== d.s && other.id === d.s.id && other.n < ITEMS[other.id].stack) {
				const k = Math.min(d.s.n, ITEMS[other.id].stack - other.n);
				other.n += k;
				d.s.n -= k;
				if (d.s.n <= 0) d.g.items.splice(d.g.items.indexOf(d.s), 1);
			} else {
				d.g.items.splice(d.g.items.indexOf(d.s), 1);
				d.s.x = tgt.x;
				d.s.y = tgt.y;
				d.s.rot = d.rot;
				tgt.g.items.push(d.s);
				selected = {
					s: d.s,
					g: tgt.g
				};
			}
			sfx.click();
		} else if (!overWin) {
			dropStack(d.s, d.g);
			selected = null;
			sfx.thump();
		}
		renderInv();
	};
	const rot = (ke) => {
		if (ke.code === "KeyR" && drag) {
			drag.rot = !drag.rot;
			take("rotate");
			if (drag.ghost) {
				const it = ITEMS[drag.s.id];
				const w = drag.rot ? it.h : it.w, h = drag.rot ? it.w : it.h;
				drag.ghost.style.width = w * drag.cell + "px";
				drag.ghost.style.height = h * drag.cell + "px";
				drag.ox = drag.cell / 2;
				drag.oy = drag.cell / 2;
			}
		}
	};
	window.addEventListener("pointermove", move);
	window.addEventListener("pointerup", up);
	window.addEventListener("keydown", rot);
}
function positionGhost(x, y) {
	if (!drag || !drag.ghost) return;
	drag.ghost.style.left = x - drag.ox + "px";
	drag.ghost.style.top = y - drag.oy + "px";
	const t = targetCell(x, y, drag);
	drag.hl?.remove();
	drag.hl = null;
	if (t) {
		const it = ITEMS[drag.s.id];
		const w = drag.rot ? it.h : it.w, h = drag.rot ? it.w : it.h;
		const hl = $(`<div class="hl ${t.ok ? "" : "bad"}" style="left:${t.x * t.cell}px;top:${t.y * t.cell}px;width:${w * t.cell}px;height:${h * t.cell}px"></div>`);
		t.el.appendChild(hl);
		drag.hl = hl;
	}
}
function targetCell(x, y, d) {
	for (const gr of grids) {
		const r = gr.el.getBoundingClientRect();
		if (x < r.left || x > r.right || y < r.top || y > r.bottom) continue;
		const it = ITEMS[d.s.id];
		const w = d.rot ? it.h : it.w, h = d.rot ? it.w : it.h;
		const cx = Math.round((x - d.ox - r.left) / gr.cell), cy = Math.round((y - d.oy - r.top) / gr.cell);
		const other = gr.g.at(Math.floor((x - r.left) / gr.cell), Math.floor((y - r.top) / gr.cell));
		if (!!other && other !== d.s && other.id === d.s.id && other.n < ITEMS[other.id].stack) return {
			g: gr.g,
			x: Math.floor((x - r.left) / gr.cell),
			y: Math.floor((y - r.top) / gr.cell),
			ok: true,
			el: gr.el,
			cell: gr.cell
		};
		return {
			g: gr.g,
			x: cx,
			y: cy,
			ok: gr.g.fits(cx, cy, w, h, d.s),
			el: gr.el,
			cell: gr.cell
		};
	}
	return null;
}
function openCraft() {
	closePanel();
	G.uiOpen = "craft";
	panel = $(`<div class="panel"><div class="win"><h3>CRAFTING</h3><div class="recipes" id="rl"></div><div style="margin-top:10px"><button class="btn" id="c-close">Chiudi (Esc)</button></div></div></div>`);
	root().appendChild(panel);
	panel.querySelector("#c-close").addEventListener("click", closePanel);
	panel.addEventListener("pointerdown", (e) => {
		if (e.target === panel) closePanel();
	});
	renderCraft();
}
function renderCraft() {
	const rl = panel?.querySelector("#rl");
	if (!rl) return;
	rl.innerHTML = "";
	const fire = !!nearFireObj();
	for (const r of RECIPES) {
		const needs = Object.entries(r.needs).map(([k, n]) => {
			const have = G.inv.count(k);
			return `<span class="${have >= n ? "ok" : "no"}">${ITEMS[k].icon} ${ITEMS[k].name} ${have}/${n}</span>`;
		});
		if (r.logs) {
			const n = nearLogs().length;
			needs.push(`<span class="${n >= r.logs ? "ok" : "no"}">🪵 Tronchi vicini ${n}/${r.logs}</span>`);
		}
		for (const t of r.tools ?? []) needs.push(`<span class="${G.inv.count(t) ? "ok" : "no"}">${ITEMS[t].icon} ${ITEMS[t].name} (attrezzo)</span>`);
		if (r.fire) needs.push(`<span class="${fire ? "ok" : "no"}">🔥 Vicino a un falò</span>`);
		if (r.outdoor) needs.push(`<span class="${!G.insideB && !P.inCar ? "ok" : "no"}">🌲 All'aperto</span>`);
		if (r.special === "sharpen") needs.push(`<span>Filo: ${Math.round(G.axeDur)}%</span>`);
		const el = $(`<div class="rec"><div class="t">${r.out ? ITEMS[r.out[0]].icon + " " : r.place === "campfire" ? "🔥 " : r.icon ? r.icon + " " : r.place === "shelter" ? "🛖 " : "🪓 "}${r.name}</div><div class="d">${r.desc}</div><div class="n">${needs.join(" ") || "<span class=\"ok\">—</span>"}</div></div>`);
		const b = $(`<button class="btn"${canCraft(r) ? "" : " disabled"}>Crea</button>`);
		b.addEventListener("click", () => {
			if (r.special === "firegame") {
				closePanel();
				craft(r);
				return;
			}
			if (craft(r)) {
				if (r.place) closePanel();
				else renderCraft();
			}
		});
		el.appendChild(b);
		rl.appendChild(el);
	}
}
function uiKeys() {
	if (G.uiOpen === "fire") {
		take("inv");
		take("craft");
		return;
	}
	if (take("inv")) toggle("inv");
	if (take("craft")) toggle("craft");
	if (take("close")) {
		if (G.uiOpen) closePanel();
		else if (buildBusy()) cancelBuild();
		else if (G.mode === "play") openPause();
	}
}
var when = (h, d) => `giorno ${d}, ore ${hh(h)}`;
function savedLine() {
	const i = saveInfo();
	if (!i) return "Nessuna partita salvata.";
	const dt = new Date(i.at);
	return `Ultimo salvataggio: ${when(i.hour, i.day)} <span style="opacity:.6">(${dt.toLocaleDateString("it-IT")} ${dt.toLocaleTimeString("it-IT", {
		hour: "2-digit",
		minute: "2-digit"
	})})</span>`;
}
function openPause() {
	if (G.mode !== "play") return;
	closePanel();
	G.uiOpen = "pause";
	panel = $(`<div class="panel"><div class="win" style="width:min(380px,92vw);text-align:center">
    <h3>PAUSA</h3>
    <div style="display:flex;flex-direction:column;gap:10px;margin:14px 0">
      <button class="btn big" id="pz-go">Riprendi</button>
      <button class="btn big" id="pz-save">💾 Salva partita</button>
      <button class="btn" id="pz-menu">Torna al menu iniziale</button>
    </div>
    <div id="pz-info" style="font-size:12px;opacity:.85;min-height:32px;line-height:1.5">${savedLine()}</div></div></div>`);
	root().appendChild(panel);
	const info = panel.querySelector("#pz-info");
	panel.querySelector("#pz-go").addEventListener("click", () => {
		closePanel();
		sfx.click();
	});
	panel.querySelector("#pz-save").addEventListener("click", () => {
		sfx.click();
		if (P.dead) {
			info.textContent = "Non puoi salvare adesso.";
			return;
		}
		if (saveGame()) {
			info.innerHTML = `<b style="color:#9c6">Partita salvata ✓</b><br>${savedLine()}`;
			sfx.pick();
		} else info.innerHTML = "<b style=\"color:#e66\">Non riesco a salvare in questo browser.</b>";
	});
	const menuB = panel.querySelector("#pz-menu");
	let sure = false;
	menuB.addEventListener("click", () => {
		sfx.click();
		if (!sure) {
			sure = true;
			menuB.textContent = "Sicuro? Quello che non hai salvato andrà perso";
			return;
		}
		location.reload();
	});
	panel.addEventListener("pointerdown", (e) => {
		if (e.target === panel) closePanel();
	});
}
function fireGame(o) {
	closePanel();
	G.uiOpen = "fire";
	const el = $(`<div class="panel firegame" style="background:rgba(4,7,11,.15);backdrop-filter:none;align-items:flex-end;padding-bottom:6vh"><div class="win" style="width:min(520px,92vw);text-align:center">
    <h3>ACCENDI IL FUOCO</h3>
    <div style="font-size:13px;opacity:.8;margin-bottom:10px">Sfrega la pietra sui rametti secchi: premi <b>Spazio</b> o <b>clic</b> quando il segno è nella zona chiara.</div>
    <div id="fg-bar" style="position:relative;height:34px;background:linear-gradient(90deg,#1a1410,#2a1c12,#1a1410);border:1px solid rgba(255,255,255,.25);border-radius:4px;overflow:hidden;cursor:pointer">
      <div id="fg-zone" style="position:absolute;top:0;bottom:0;background:linear-gradient(90deg,rgba(255,170,60,.25),rgba(255,210,120,.65),rgba(255,170,60,.25));border-left:1px solid #fc6;border-right:1px solid #fc6"></div>
      <div id="fg-mark" style="position:absolute;top:-2px;bottom:-2px;width:4px;background:#fff;box-shadow:0 0 8px #fff"></div>
    </div>
    <div style="display:flex;align-items:center;gap:8px;margin-top:12px;font-size:12px"><span>🔥 Brace</span><div style="flex:1;height:8px;background:rgba(0,0,0,.5);border-radius:4px;overflow:hidden"><div id="fg-heat" style="height:100%;width:0;background:linear-gradient(90deg,#a33,#f93,#fd6);transition:width .15s"></div></div></div>
    <div id="fg-msg" style="min-height:18px;font-size:13px;margin-top:8px;opacity:.9"></div>
    <button class="btn" id="fg-x" style="margin-top:8px">Rinuncia (Esc)</button></div></div>`);
	root().appendChild(el);
	const bar = el.querySelector("#fg-bar"), zone = el.querySelector("#fg-zone"), mark = el.querySelector("#fg-mark");
	const heatEl = el.querySelector("#fg-heat"), msg = el.querySelector("#fg-msg");
	let p = 0, dir = 1, speed = .75, heat = 0, misses = 0, zw = Math.max(.09, .2 - o.windy * .08), zx = .4, over = false, cool = 0;
	const placeZone = () => {
		zx = .08 + Math.random() * (.84 - zw);
		zone.style.left = zx * 100 + "%";
		zone.style.width = zw * 100 + "%";
	};
	placeZone();
	let last = performance.now();
	const end = (ok) => {
		if (over) return;
		over = true;
		window.removeEventListener("keydown", key, true);
		msg.textContent = ok ? "La scintilla prende... il fuoco si accende!" : "Hai rinunciato.";
		setTimeout(() => {
			el.remove();
			if (G.uiOpen === "fire") G.uiOpen = "";
			o.done(ok);
		}, ok ? 700 : 150);
	};
	const strike = () => {
		if (over || cool > 0) return;
		cool = .18;
		if (p >= zx && p <= zx + zw) {
			const centre = 1 - Math.abs(p - (zx + zw / 2)) / (zw / 2);
			heat = Math.min(100, heat + 26 + centre * 14);
			misses = 0;
			speed += .22;
			zw = Math.max(.07, zw * .92);
			msg.textContent = heat >= 100 ? "" : centre > .6 ? "Scintille! La brace si scalda." : "Una scintilla...";
			o.spark(true);
			placeZone();
			if (heat >= 100) end(true);
		} else {
			heat = Math.max(0, heat - 14);
			misses++;
			msg.textContent = "Colpo a vuoto.";
			o.spark(false);
			if (misses >= 3) {
				misses = 0;
				if (!o.damp()) {
					msg.textContent = "Non hai più abbastanza rametti secchi.";
					setTimeout(() => end(false), 900);
					over = true;
					window.removeEventListener("keydown", key, true);
					setTimeout(() => {
						el.remove();
						if (G.uiOpen === "fire") G.uiOpen = "";
						o.done(false);
					}, 900);
					return;
				}
			}
		}
		heatEl.style.width = heat + "%";
	};
	const key = (e) => {
		if (e.code === "Space") {
			e.preventDefault();
			e.stopPropagation();
			if (!e.repeat) strike();
		} else if (e.code === "Escape") {
			e.preventDefault();
			e.stopPropagation();
			end(false);
		}
	};
	window.addEventListener("keydown", key, true);
	bar.addEventListener("pointerdown", (e) => {
		e.preventDefault();
		strike();
	});
	el.querySelector("#fg-x").addEventListener("click", () => end(false));
	const tick = () => {
		if (over) return;
		const now = performance.now(), dt = Math.min(.05, (now - last) / 1e3);
		last = now;
		cool -= dt;
		p += dir * speed * dt;
		if (p > 1) {
			p = 1;
			dir = -1;
		} else if (p < 0) {
			p = 0;
			dir = 1;
		}
		heat = Math.max(0, heat - dt * 3);
		heatEl.style.width = heat + "%";
		mark.style.left = `calc(${p * 100}% - 2px)`;
		if (G.mode !== "play") {
			end(false);
			return;
		}
		requestAnimationFrame(tick);
	};
	requestAnimationFrame(tick);
}
window.addEventListener("fireGame", (e) => fireGame(e.detail));
var goLabel = "INIZIA";
function showTitle(onStart) {
	document.getElementById("boot-splash")?.remove();
	const info = saveInfo();
	goLabel = info ? "CONTINUA" : "INIZIA";
	const t = $(`<div class="title" id="title"><h1>VALANGA</h1><p>La valanga ti ha travolto durante l'escursione. Ti risvegli sepolto nella neve, ferito, con addosso solo vestiti leggeri e una piccola ascia. Il freddo è il vero nemico.</p><button class="btn big t-btn" id="t-go">${goLabel}</button>
  ${info ? `<div style="font-size:12px;opacity:.7;margin-top:6px">Partita salvata: ${when(info.hour, info.day)}</div><div id="t-newbox" style="margin-top:12px;display:flex;gap:8px;align-items:center;flex-wrap:wrap;justify-content:center"><button class="btn t-btn" id="t-new">NUOVA PARTITA</button></div>` : ""}
  <div class="keys desk-only">WASD muovi · Shift corri · E interagisci · Spazio/clic attacca e taglia<br>I zaino (mangia, bevi, curati) · C crafting (falò, acqua, attrezzi) · T torcia · 1 ascia · 2 fucile · M mappa · rotella zoom</div>
  <div class="keys touch-only">Stick a sinistra per muoverti · pulsanti a destra per agire</div></div>`);
	root().appendChild(t);
	t.querySelector("#t-go").addEventListener("click", () => {
		t.remove();
		onStart(!!info);
	});
	const nb = t.querySelector("#t-new");
	if (nb) nb.addEventListener("click", () => {
		const box = t.querySelector("#t-newbox");
		box.innerHTML = "<span style=\"font-size:13px;opacity:.9\">La partita salvata verrà cancellata.</span><button class=\"btn t-btn\" id=\"t-yes\">Cancella e ricomincia</button><button class=\"btn t-btn\" id=\"t-no\">Annulla</button>";
		box.querySelector("#t-yes").addEventListener("click", () => {
			deleteSave();
			t.remove();
			onStart(false);
		});
		box.querySelector("#t-no").addEventListener("click", () => {
			box.innerHTML = "";
			box.appendChild(nb);
		});
	});
}
function setLoading(f) {
	const b = document.getElementById("t-go");
	if (!b) return;
	b.disabled = f < 1;
	b.textContent = f < 1 ? `CARICAMENTO ${Math.round(f * 100)}%` : goLabel;
	for (const o of document.querySelectorAll("#title .t-btn")) if (o !== b) o.disabled = f < 1;
}
function showDeath() {
	closePanel();
	const t = $(`<div class="title death"><h1>SEI MORTO</h1><p>${G.deathCause}. Sei sopravvissuto ${G.day} ${G.day === 1 ? "giorno" : "giorni"} nella valle.</p><button class="btn big" id="d-go">${saveInfo() ? "TORNA AL MENU" : "RICOMINCIA"}</button>${saveInfo() ? "<div style=\"font-size:12px;opacity:.7;margin-top:8px\">Dal menu puoi riprendere l'ultima partita salvata.</div>" : ""}</div>`);
	setTimeout(() => root().appendChild(t), 2200);
	t.querySelector("#d-go").addEventListener("click", () => location.reload());
}
function gameHost() {
	const el = document.getElementById("game");
	if (!el) throw new Error("manca il contenitore del gioco");
	return el;
}
async function waitSize(host) {
	while (host.clientWidth < 2 || host.clientHeight < 2) await new Promise((r) => requestAnimationFrame(r));
}
async function boot() {
	const host = gameHost();
	await waitSize(host);
	setBaked((await loadLevel()).baked);
	setMapScale(level.mapScale);
	patchFog();
	const renderer = new WebGLRenderer({
		antialias: false,
		powerPreference: "high-performance"
	});
	renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
	renderer.setSize(host.clientWidth, host.clientHeight);
	renderer.shadowMap.enabled = true;
	renderer.shadowMap.type = 2;
	renderer.toneMapping = 4;
	renderer.outputColorSpace = SRGBColorSpace;
	host.appendChild(renderer.domElement);
	const scene = new Scene();
	scene.background = new Color(11188424);
	const camera = new PerspectiveCamera(30, host.clientWidth / host.clientHeight, .5, 700);
	G.scene = scene;
	G.camera = camera;
	G.renderer = renderer;
	{
		const pm = new PMREMGenerator(renderer);
		const es = new Scene();
		const sky = new Mesh(new SphereGeometry(10, 32, 16), new ShaderMaterial({
			side: 1,
			vertexShader: "varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }",
			fragmentShader: "varying vec3 vP; void main(){ float h = normalize(vP).y; vec3 c = mix(vec3(0.55,0.6,0.68), vec3(0.75,0.82,0.92), smoothstep(-0.2, 0.6, h)); gl_FragColor = vec4(c, 1.0); }"
		}));
		es.add(sky);
		scene.environment = pm.fromScene(es, .04).texture;
		scene.environmentIntensity = .5;
	}
	makeLights(scene);
	G.add = new Particles(scene, 900, true, softDot, 0);
	G.smoke = new Particles(scene, 1600, false, smokeTex, 1);
	G.tracks = new Tracks(scene);
	G.lights = new LightPool(scene, 6);
	buildHeights();
	initSculptBoot();
	initRoadMask();
	scene.add(makeTerrain());
	scene.add(makeRiver());
	initWater(scene);
	initBlood(scene);
	makeSnowLayer(scene);
	await loadProps();
	buildVegetation(scene);
	updateTreeLod(POI.start.x, POI.start.z);
	initTreeEdit(scene);
	applyLevelTrees();
	initRoadWorld(scene);
	treesInBox(null);
	await initProps(scene);
	buildStructures(scene);
	const snow = makeSnowfall(scene);
	const shafts = new Shafts(scene);
	for (const b of buildings) for (const w of b.windows) shafts.addShaft(w.p, w.w * .9, 5, true, w.n);
	const banks = new FogBanks(scene);
	const fills = buildings.map((b) => {
		const s = G.lights.add(new Vector3((b.minX + b.maxX) / 2, b.group.position.y + 2.3, (b.minZ + b.maxZ) / 2), 16765600, 7, 12, 0);
		s.on = false;
		return {
			b,
			s
		};
	});
	for (const b of buildings) for (const l of b.lights) {
		G.lights.add(l, 16756832, 5, 11, .6);
		const lamp = new Mesh(new BoxGeometry(.16, .24, .16), new MeshBasicMaterial({ color: new Color(4, 2.6, 1.2) }));
		lamp.position.copy(l);
		scene.add(lamp);
	}
	const { composer, bloom, grade } = makeComposer(renderer, scene, camera);
	buildHUD();
	initInput(renderer.domElement);
	escOwner.busy = () => dbg.on || !!document.querySelector(".bigmap.on");
	let started = false;
	showTitle((cont) => {
		if (cont && !loadGame()) notify("Non sono riuscito a caricare la partita salvata: ne inizia una nuova.", "bad");
		else if (cont) notify(`Bentornato: giorno ${G.day}.`, "good");
		if (cont) {
			camTarget.copy(P.pos);
			whiteT = 4;
			grade.uniforms.uWhite.value = 0;
		}
		started = true;
		sfx.start();
		G.mode = "play";
		grade.uniforms.uWhite.value = 1;
		tesana.gameplay.levelStart({
			levelId: "valle",
			levelIndex: 0
		});
	});
	setLoading(0);
	await loadAll((f) => setLoading(f * .95));
	populate();
	populateAnimals();
	initEnts(scene);
	treesInBox(null);
	refreshTerrainThick();
	makeCar();
	setCarTrunk();
	createPlayer();
	setLoading(1);
	window.addEventListener("dead", () => showDeath());
	initMinimap();
	initEditor(scene, camera, renderer.domElement);
	window.__q = {
		G,
		P,
		car,
		buildings,
		snowThick,
		trailAt,
		trees,
		camera,
		layers,
		logs,
		spawnLog,
		heightAt,
		huts,
		pickups,
		props,
		resolve,
		refreshCol
	};
	let zoom = 18, zoomT = 18;
	renderer.domElement.addEventListener("wheel", (e) => {
		zoomT = MathUtils.clamp(zoomT + Math.sign(e.deltaY) * 2.5, 10, 36);
	}, { passive: true });
	const camTarget = new Vector3().copy(P.pos);
	setCamTargetRef(camTarget);
	const ray = new Raycaster(), plane = new Plane(new Vector3(0, 1, 0), 0), ndc = new Vector2();
	const resize = () => {
		const w = host.clientWidth, h = host.clientHeight;
		if (w < 2 || h < 2) return;
		renderer.setSize(w, h);
		composer.setSize(w, h);
		camera.aspect = w / h;
		camera.updateProjectionMatrix();
		grade.uniforms.uRes.value.set(w, h);
		bloom.resolution.set(w / 2, h / 2);
	};
	new ResizeObserver(resize).observe(host);
	resize();
	let slow = 0, frames = 0;
	const applyQuality = () => {
		if (G.quality === 1) {
			renderer.setPixelRatio(1);
			env.sun.shadow.mapSize.set(2048, 2048);
			env.sun.shadow.map?.dispose();
			env.sun.shadow.map = null;
			resize();
		}
		if (G.quality === 0) {
			bloom.enabled = false;
			grade.uniforms.uTilt.value = 0;
			snow.geo.setDrawRange(0, 4e3);
			env.sun.shadow.mapSize.set(1024, 1024);
			env.sun.shadow.map?.dispose();
			env.sun.shadow.map = null;
			renderer.setPixelRatio(.85);
			resize();
		}
	};
	const clock = new Clock();
	let whiteT = 0;
	const loop = () => {
		requestAnimationFrame(loop);
		const rdt = Math.min(clock.getDelta(), .1);
		frames++;
		if (rdt > 1 / 38) slow++;
		if (frames >= 150) {
			if (slow > 90 && G.quality > 0) {
				G.quality--;
				applyQuality();
			}
			frames = 0;
			slow = 0;
		}
		const dt = dbg.on || G.uiOpen === "pause" ? 0 : G.uiOpen && G.uiOpen !== "fire" ? rdt * .25 : rdt;
		G.t += dt;
		sharedUniforms.uTime.value = G.t;
		sharedUniforms.uPlayerP.value.set(P.pos.x, P.pos.y + 1, P.pos.z);
		if (dbg.on) sharedUniforms.uPlayerP.value.set(0, -9999, 0);
		if (!dbg.on) uiKeys();
		const playing = started && G.mode !== "title" && !dbg.on;
		if (playing) {
			updatePlayer(dt);
			updateAnimals(dt, {
				pos: P.pos,
				hurt,
				noise: P.noise,
				torch: G.torchLit,
				inCar: P.inCar,
				carPos: car.pos,
				carSpeed: Math.abs(car.speed)
			});
			updateRaiders(dt, {
				pos: P.pos,
				hurt,
				wound,
				inCar: P.inCar,
				speed: P.speed
			});
			updateEnts(dt, P.pos.x, P.pos.z, P.inCar);
			updateFires(dt);
			updateTreeLod(P.pos.x, P.pos.z);
			updateSnares(dt);
			updateProps(dt, P.pos.x, P.pos.z, P.pos.y);
			updateLogs(dt, P.pos.x, P.pos.z, P.inCar ? Math.sin(car.heading) * car.speed : Math.sin(P.heading) * P.speed, P.inCar ? Math.cos(car.heading) * car.speed : Math.cos(P.heading) * P.speed);
		} else if (P.anim) {
			P.anim.update(0);
			P.obj.position.copy(P.pos);
		}
		updateEnv(playing ? dt : dt * .2, dbg.on ? dbg.target : camTarget);
		updateWater(rdt);
		updateBlood(dt);
		updateSnowLayer(dt, dbg.on ? dbg.target.x : P.pos.x, dbg.on ? dbg.target.z : P.pos.z, .004 + G.weather.snow * .02 + G.weather.wind * .006);
		zoom += ((P.inCar ? Math.max(zoomT, 26) : G.insideB ? Math.min(zoomT, 15) : zoomT) - zoom) * Math.min(1, rdt * 2.5);
		const lead = P.inCar ? new Vector3(Math.sin(car.heading), 0, Math.cos(car.heading)).multiplyScalar(car.speed * .45) : new Vector3(Math.sin(P.heading), 0, Math.cos(P.heading)).multiplyScalar(P.speed * .35);
		const want = new Vector3().copy(P.pos).add(lead);
		want.y = P.pos.y + 1;
		if (!started) {
			const a = G.t * .05;
			want.set(POI.start.x + Math.cos(a) * 6, P.pos.y + 1, POI.start.z - 10 + Math.sin(a) * 6);
			zoom = 30;
		}
		camTarget.lerp(want, Math.min(1, rdt * 4));
		const pitch = MathUtils.degToRad(P.inCar ? 52 : 56), D = zoom;
		camera.position.set(camTarget.x + Math.cos(pitch) * D * .7071, camTarget.y + Math.sin(pitch) * D, camTarget.z + Math.cos(pitch) * D * .7071);
		if (G.shake > 0) {
			G.shake = Math.max(0, G.shake - rdt);
			camera.position.x += (Math.random() - .5) * G.shake * .6;
			camera.position.y += (Math.random() - .5) * G.shake * .6;
		}
		camera.lookAt(camTarget);
		updateEditor(rdt);
		if (inp.mouse.has) {
			const r = renderer.domElement.getBoundingClientRect();
			ndc.set((inp.mouse.x - r.left) / r.width * 2 - 1, -((inp.mouse.y - r.top) / r.height) * 2 + 1);
			ray.setFromCamera(ndc, camera);
			plane.constant = -(P.pos.y + 1);
			ray.ray.intersectPlane(plane, P.aim);
		}
		const W = G.weather;
		snow.mat.uniforms.uTime.value = G.t;
		snow.mat.uniforms.uCenter.value.copy(camera.position).lerp(camTarget, .55);
		snow.mat.uniforms.uWind.value.copy(G.windVec).multiplyScalar(1.4);
		snow.mat.uniforms.uFall.value = 1 + W.snow * 1.6 + W.wind * .8;
		snow.mat.uniforms.uFocus.value = camera.position.distanceTo(camTarget);
		snow.mat.uniforms.uScale.value = renderer.domElement.height * .9;
		snow.mat.uniforms.uCol.value.setScalar(.55 + env.light * .45);
		snow.mat.uniforms.uAlpha.value = .75;
		snow.geo.setDrawRange(0, Math.floor((G.quality === 0 ? 4e3 : snow.N) * Math.min(1, .04 + W.snow)));
		G.tracks.real.value += dt;
		G.tracks.clock.value += dt * (.25 + W.snow * 1.6 + W.wind * .9);
		const lit = new Color().copy(env.hemi.color).multiplyScalar(env.hemi.intensity * .8).lerp(new Color(1, 1, 1), .15);
		G.smoke.mesh.material.uniforms.uLight.value.copy(lit);
		G.add.update(dt, G.windVec);
		G.smoke.update(dt, G.windVec);
		if (playing && W.wind > .35 && Math.random() < dt * W.wind * W.wind * 34) {
			const a = Math.random() * 6.28, rr = 4 + Math.random() * 18;
			const x = camTarget.x + Math.cos(a) * rr, z = camTarget.z + Math.sin(a) * rr;
			G.smoke.emit({
				x,
				y: P.pos.y + .2,
				z,
				vx: G.windVec.x * 1.5,
				vy: .5,
				vz: G.windVec.z * 1.5,
				max: 2.5,
				s0: .5,
				s1: 3,
				r: .95,
				g: .97,
				b: 1,
				a: .22 * W.wind,
				drag: .2
			});
		}
		shafts.update(camTarget, env.sunDir, env.sunCol, env.shaftI, camera.position, G.t, env.interiorI);
		banks.update(dt, camTarget, G.windVec, new Color().copy(env.fog.color).lerp(new Color(1, 1, 1), .15 * env.light), .3 + W.fog * .9);
		for (const f of fills) f.s.on = f.b.inside && buildings.includes(f.b);
		for (const b of buildings) if (b.inside && !fills.some((f) => f.b === b)) {
			const s = G.lights.add(new Vector3((b.minX + b.maxX) / 2, b.group.position.y + 2.3, (b.minZ + b.maxZ) / 2), 16765600, 7, 12, 0);
			fills.push({
				b,
				s
			});
		}
		G.lights.update(camTarget, G.t, G.quality > 0);
		grade.uniforms.uTime.value = G.t;
		grade.uniforms.uContrast.value = env.contrast;
		grade.uniforms.uSat.value = env.sat;
		grade.uniforms.uCold.value = env.cold;
		grade.uniforms.uTilt.value = dbg.on || G.quality === 0 ? 0 : 1;
		grade.uniforms.uFrost.value = MathUtils.clamp((35 - G.stats.warmth) / 35, 0, 1);
		G.flash = Math.max(0, G.flash - rdt * 2);
		grade.uniforms.uFlash.value = G.flash * .5;
		if (started && whiteT < 4) {
			whiteT += rdt;
			grade.uniforms.uWhite.value = Math.max(0, 1 - whiteT / 3.5);
		}
		bloom.strength = .45 + env.night * .5;
		sfx.setAmb(W.wind, !!G.insideB || P.inCar, Math.max(0, ...fires.map((f) => f.fuel > 0 ? Math.max(0, 1 - f.pos.distanceTo(P.pos) / 12) : 0), 0), P.inCar && car.running ? 1 : 0, Math.abs(car.speed));
		if (!P.inCar) setLights(false, 0, 0);
		if (playing) updateHUD();
		updateMinimap(P.inCar ? car.pos.x : P.pos.x, P.inCar ? car.pos.z : P.pos.z, P.inCar ? car.heading : P.heading, playing);
		composer.render(rdt);
	};
	loop();
}
function startValanga() {
	if (typeof document === "undefined") return;
	const w = window;
	if (w.__valangaBoot) return;
	w.__valangaBoot = true;
	boot();
}
//#endregion
export { startValanga };
