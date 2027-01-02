// @ts-nocheck
import * as THREE from 'three';
import { G, notify } from './state';
import { heightAt, POI, PLAY, MAPK, normalAt, snowThick, waterDepth } from './terrain';
import { navMaskOn, navSpawnRank, navOffCamera, navLineBlocked, navFlowAt, navChase, navMayChase, navShoreDir, navRedStuck, raiderMouth, NAV_FAR } from './nav';
import { agentSteer, settleAgentY, getWalkableSurfaceY, matchIdleClip, pinIdleFrame, steerAround } from './steer';
import { applyFit, dominantClip, ENEMY_AXE_ANIMS, ENEMY_RIFLE_ANIMS, laserEnds, laserStart, readLaserFit } from './gear';
import { spawnChar, gltfs, clips, Anim, findBone, makeRifleMesh, makeAxeMesh, tuneRaiderAnim } from './models';
import { blocked, query, moveCircle, blockingCol } from './collide';
import { bloodDrop, bloodPool } from './blood';
import { angleDiff, clamp, mulberry32 } from './util';
import { sfx } from './audio';
import { fires } from './entities';
import { cookFire } from './cook';
import { spots } from './world';
import { stamp, tossClumps } from './snowlayer';
import { buildWolf, armWolf, stepWolf, directPack, noteWolfDeath, noteWolfHit, dropWolf } from './wolf';
import { buildRabbit, armRabbit, stepRabbit, noteRabbitDeath } from './rabbit';
import { faunaSuspended } from './blizzard';
import { bestCover, advanceCover, atSpot, peekSide, visionClear, clipShot, bulletImpact, shotTracer, pushOffTrunks } from './cover';
const R = mulberry32(31);
export const ACFG: Record<string, any> = {
	rabbit: {
		scale: 1,
		hp: 10,
		walk: .8,
		run: 7,
		base: .8,
		flee: 9,
		aggro: 0,
		dmg: 0,
		yields: [["raw", 1], ["hide", 1]],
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
export const animals: any[] = [];
export function spawnAnimal(type, x, z) {
	const c = ACFG[type];
	let obj = null;
	let wanim = null;
	let ranim = null;
	if (type === "wolf") {
		const built = buildWolf();
		if (built) {
			obj = built.obj;
			wanim = built.wanim;
			obj.scale.setScalar(0.92);
		}
	}
	if (type === "rabbit") {
		const built = buildRabbit();
		if (built) {
			obj = built.obj;
			ranim = built.ranim;
		}
	}
	if (!obj) {
		obj = spawnChar(type);
		obj.scale.setScalar(c.scale);
	}
	G.scene.add(obj);
	let anim = null;
	const g = gltfs[type];
	if (!wanim && !ranim && g && g.animations.length) {
		const set = {};
		for (const a of g.animations) set[a.name] = a;
		anim = new Anim(obj, set);
		anim.play("Idle");
		anim.mixer.setTime(R() * 3);
	}
	const a = {
		type,
		obj,
		anim,
		wanim,
		ranim,
		pos: obj.position,
		heading: R() * 6.28,
		speed: 0,
		hp: c.hp,
		state: "idle",
		timer: R() * 3,
		tx: x,
		tz: z,
		dead: false,
		harvested: false,
		cool: 0,
		orbit: R() * 6.28,
		scared: 0,
		home: new THREE.Vector3(x, 0, z),
		hitFlash: 0,
		stepD: 0,
		tag: '' as string,
		zone: 0
	};
	obj.position.set(x, heightAt(x, z), z);
	animals.push(a);
	if (wanim) armWolf(a);
	if (ranim) armRabbit(a);
	return a;
}
export function removeAnimal(a) {
	if (a.wanim) dropWolf(a);
	G.scene.remove(a.obj);
	animals.splice(animals.indexOf(a), 1);
}
export function populateAnimals() {
	const rnd = (r) => {
		if (!navMaskOn()) {
			for (;;) {
				const x = (R() * 2 - 1) * r, z = (R() * 2 - 1) * r;
				if (Math.hypot(x, z) < r && Math.hypot(x - POI.start.x, z - POI.start.z) > 40) return { x, z };
			}
		}
		let mid = null;
		for (let t = 0; t < 64; t++) {
			const x = (R() * 2 - 1) * r, z = (R() * 2 - 1) * r;
			if (Math.hypot(x, z) >= r || Math.hypot(x - POI.start.x, z - POI.start.z) <= 40) continue;
			const rank = navSpawnRank('fauna', x, z);
			if (!rank) continue;
			if (rank === 2 && navOffCamera(x, z)) return { x, z };
			if (!mid) mid = { x, z };
		}
		if (mid) return mid;
		for (;;) {
			const x = (R() * 2 - 1) * r, z = (R() * 2 - 1) * r;
			if (Math.hypot(x, z) < r && Math.hypot(x - POI.start.x, z - POI.start.z) > 40) return { x, z };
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
export function fireNear(x, z, r) {
	for (const f of fires) if (f.fuel > 0 && Math.hypot(f.pos.x - x, f.pos.z - z) < r) return true;
	return false;
}
export function damageAnimal(a, dmg, from, zone) {
	if (a.dead) return;
	a.hp -= dmg;
	a.barT = G.t;
	if (zone === "body") a.bleed = (a.bleed ?? 0) + ACFG[a.type].hp * .03;
	else if (zone === "limb") a.bleed = (a.bleed ?? 0) + ACFG[a.type].hp * .012;
	if (zone) for (let k = 0; k < 3; k++) bloodDrop(a.pos.x + (Math.random() - .5), a.pos.z + (Math.random() - .5), .06 + Math.random() * .08);
	a.hitFlash = zone === "head" ? .32 : .18;
	a.stun = a.hitFlash;
	bloodPuff(a.pos.x, a.pos.y + (zone === "head" ? .85 : .45) * ACFG[a.type].scale * .5, a.pos.z);
	if (zone === "head") for (let k = 0; k < 4; k++) bloodDrop(a.pos.x + (Math.random() - .5) * .6, a.pos.z + (Math.random() - .5) * .6, .1);
	if (a.hp <= 0) {
		a.dead = true;
		a.state = "dead";
		a.timer = 0;
		if (zoneOrBleed(a)) bloodPool(a.pos.x, a.pos.z, .4 + ACFG[a.type].scale * .25);
		if (a.anim) a.anim.mixer.timeScale = 0;
		if (a.type === "wolf") sfx.wolfDie();
		if (a.wanim) noteWolfDeath(a);
		if (a.ranim) noteRabbitDeath(a);
		G.killed++;
		notify(`${ACFG[a.type].name} abbattuto. [E] per scuoiarlo`, "good");
		return;
	}
	if (a.type === "rabbit" || a.type === "deer") {
		a.state = "flee";
		a.timer = 6;
	} else if (a.type === "wolf" && a.wanim) {
		noteWolfHit(a);
	} else if (a.type === "wolf") {
		a.state = "flee";
		a.timer = 2.5 + R() * 2;
		a.scared = 3;
	} else {
		a.state = "chase";
		a.timer = 10;
	}
	if (a.type === "wolf") sfx.wolfHit();
	else if (a.type === "bear") sfx.growl();
	else if (a.type === "boar") sfx.snarl();
	void from;
}
const zoneOrBleed = (a) => (a.bleed ?? 0) > 0 || a.type !== "rabbit";
export function bloodPuff(x, y, z) {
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
let packId = 1;
function litOrbit(x, z) {
	for (const f of fires) if (f.fuel > 0 && Math.hypot(f.pos.x - x, f.pos.z - z) < 11) return true;
	return false;
}
function spawnBlocked(x, z) {
	if (Math.hypot(x, z) > PLAY - 8) return true;
	if (waterDepth(x, z) > 0.05) return true;
	if (litOrbit(x, z)) return true;
	query(x, z, 1.6, _cols);
	for (const c of _cols) {
		if (c.kind !== "c" || !c.active) continue;
		if (c.tag !== "tree" && c.tag !== "rock") continue;
		if (Math.hypot(x - c.x, z - c.z) < c.r + 0.9) return true;
	}
	return false;
}
/** outside the camera, and still outside 6 m closer to the framed centre */
function offScreen(x, z, cx, cz) {
	frameFrustum();
	if (!_frOn) return !spawnBlocked(x, z);
	_fp.set(x, heightAt(x, z) + 0.9, z);
	if (_fr.containsPoint(_fp)) return false;
	const dx = cx - x, dz = cz - z, L = Math.hypot(dx, dz) || 1;
	const mx = x + dx / L * 6, mz = z + dz / L * 6;
	_fp.set(mx, heightAt(mx, mz) + 0.9, mz);
	return !_fr.containsPoint(_fp);
}
function hiddenSpot(cx, cz) {
	let mid = null;
	for (let i = 0; i < 36; i++) {
		const ang = R() * Math.PI * 2;
		const dist = 26 + R() * 10;
		const x = cx + Math.cos(ang) * dist, z = cz + Math.sin(ang) * dist;
		if (spawnBlocked(x, z) || !offScreen(x, z, cx, cz)) continue;
		if (!navMaskOn()) return { x, z };
		const rank = navSpawnRank('fauna', x, z);
		if (rank === 2) return { x, z };
		if (rank === 1 && !mid) mid = { x, z };
	}
	return mid;
}
export function wildWolfChance() {
	const raw = (G.inv?.count?.("raw") ?? 0) > 0;
	return raw || !!cookFire() ? 0.5 : 0.3;
}
export function spawnWolfPack(px, pz, toward = null, zone = false) {
	const aim = toward && isFinite(toward.x) && isFinite(toward.z) ? toward : { x: px, z: pz };
	const atFire = Math.hypot(aim.x - px, aim.z - pz) > 1.5;
	const spot = hiddenSpot(aim.x, aim.z) || hiddenSpot(px, pz);
	if (!spot) return;
	const id = packId++;
	const face = Math.atan2(aim.x - spot.x, aim.z - spot.z);
	const rx = Math.cos(face), rz = -Math.sin(face);
	for (let i = 0; i < 3; i++) {
		const side = (i - 1) * 2.1;
		let x = spot.x + rx * side, z = spot.z + rz * side;
		if (spawnBlocked(x, z) || !offScreen(x, z, aim.x, aim.z) || (navMaskOn() && !navSpawnRank('fauna', x, z))) { x = spot.x; z = spot.z; }
		const w = spawnAnimal("wolf", x, z);
		w.pack = id;
		w.state = "approach";
		w.timer = 12;
		w.heading = Math.atan2(aim.x - x, aim.z - z);
		w.speed = 5.2;
		w.home.set(spot.x, 0, spot.z);
		w.zone = zone ? 1 : 0;
		if (atFire) {
			const vx = x - aim.x, vz = z - aim.z, L = Math.hypot(vx, vz) || 1;
			w.beacon = { x: aim.x + vx / L * 9.2, z: aim.z + vz / L * 9.2 };
		}
	}
	notify("Ululati vicini... un branco di lupi ti ha fiutato.", "bad");
}
const _fr = new THREE.Frustum();
const _fm = new THREE.Matrix4();
const _fp = new THREE.Vector3();
let _frOn = false;
function frameFrustum() {
	const cam = G.camera;
	_frOn = !!cam;
	if (!cam) return;
	_fm.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse);
	_fr.setFromProjectionMatrix(_fm);
}
function offCamera(a) {
	if (!_frOn) return false;
	_fp.set(a.pos.x, a.pos.y + 1, a.pos.z);
	return !_fr.containsPoint(_fp);
}
function parkStorm(a) {
	a.stormHide = true;
	a.stormRun = true;
	a.obj.visible = false;
	if (a.col) a.col.active = false;
}
function wakeStorm(a) {
	a.stormHide = false;
	a.stormRun = false;
	a.obj.visible = true;
	a.pos.x = a.home.x;
	a.pos.z = a.home.z;
	a.pos.y = getWalkableSurfaceY(a.pos.x, a.pos.z);
	a.state = "idle";
	a.timer = 2 + R() * 2;
	a.speed = 0;
	a.atk = undefined;
	if (a.col) { a.col.active = true; moveCircle(a.col, a.pos.x, a.pos.z); }
}
function releaseStorm(a) {
	a.stormRun = false;
	if (a.dead) return;
	a.state = "idle";
	a.timer = 1.4 + R() * 2;
	a.speed = 0;
	a.atk = undefined;
}
/** don't start a charge that can only run into a red river, and don't growl every frame about it */
function faunaMayStart(a, px, pz, need) {
	if ((a.navCool ?? 0) > 0) return false;
	if (Math.hypot(px - a.pos.x, pz - a.pos.z) >= need) return false;
	if (a.zone && a.type === "wolf" && !navMayChase("fauna", a.pos.x, a.pos.z, px, pz, 14, 28)) return false;
	if (navLineBlocked("fauna", a.pos.x, a.pos.z, px, pz)) {
		const flow = navFlowAt("fauna", a.pos.x, a.pos.z);
		if (flow.dist >= NAV_FAR || (flow.x === 0 && flow.z === 0)) {
			a.navCool = 6;
			return false;
		}
	}
	return true;
}
let preyChase = false;
function wolfPrey(player) {
	let best = null, bestD = 16;
	for (const w of animals) {
		if (w.type !== "wolf" || w.dead || !w.wanim) continue;
		const dp = Math.hypot(player.pos.x - w.pos.x, player.pos.z - w.pos.z);
		for (const p of animals) {
			if (p.dead || p.state === "trapped" || (p.type !== "rabbit" && p.type !== "deer")) continue;
			const d = Math.hypot(p.pos.x - w.pos.x, p.pos.z - w.pos.z);
			if (d < 16 && d + 0.4 < dp && d < bestD) { best = p; bestD = d; }
		}
	}
	if (best) {
		preyChase = true;
		return {
			pos: best.pos, inCar: false, torch: false, heading: best.heading || 0,
			hurt: (d) => damageAnimal(best, d, best.pos), dmg: ACFG.wolf.dmg, prey: true
		};
	}
	if (preyChase) {
		preyChase = false;
		for (const w of animals) {
			if (w.type !== "wolf" || w.dead || !w.wanim) continue;
			const dp = Math.hypot(player.pos.x - w.pos.x, player.pos.z - w.pos.z);
			const lost = player.inCar || dp >= 22;
			if (w.state === "attack" || w.state === "stalk" || w.state === "leap" || w.state === "stalk_hold") {
				w.state = "circle"; w.atk = undefined; w.hop = 0;
			}
			if (lost && !w.beacon) w.beacon = { x: w.home.x, z: w.home.z };
		}
	}
	return null;
}
/** shared AI for animals; player is passed as target */
export function updateAnimals(dt, player) {
	frameFrustum();
	const prey = wolfPrey(player);
	directPack(dt, animals, prey || { pos: player.pos, heading: player.heading, torch: !!player.torch, inCar: !!player.inCar });
	for (let i = animals.length - 1; i >= 0; i--) {
		const a = animals[i];
		const c = ACFG[a.type];
		const dx = player.pos.x - a.pos.x, dz = player.pos.z - a.pos.z;
		const dist = Math.hypot(dx, dz);
		const storm = faunaSuspended();
		if (a.stormHide && !a.dead) {
			if (storm) { a.obj.visible = false; if (a.col) a.col.active = false; continue; }
			wakeStorm(a);
		}
		if (!storm && a.stormRun && !a.dead) releaseStorm(a);
		const seenPose = a.dead || dist < 34 || !offCamera(a);
		if (a.anim && a.type !== "rabbit") {
			if (seenPose) a.anim.update(dt * (a.dead ? 0 : 1));
			else if (((a.poseN = ((a.poseN ?? 0) + 1) | 0) & 3) === 0) a.anim.update(dt * 4);
		}
		if (a.dead) {
			a.timer += dt;
			if (a.wanim) a.wanim.update(dt);
			else if (a.ranim) a.ranim.update(dt);
			else {
				a.obj.rotation.z = Math.min(Math.PI / 2, a.timer * 4);
				a.obj.position.y = heightAt(a.pos.x, a.pos.z) + Math.min(1, a.timer * 4) * .12 * c.scale;
			}
			if (a.harvested || a.timer > 400 && dist > 60) removeAnimal(a);
			continue;
		}
		if (!storm && dist > 140 && a.type === "wolf" && !a.tag) {
			removeAnimal(a);
			continue;
		}
		if (dist > 170 && !storm) continue;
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
		if (a.hitFlash > 0) a.hitFlash -= dt;
		if ((a.stun ?? 0) > 0) a.stun = Math.max(0, a.stun - dt);
		if (a.type === "rabbit") {
			a.speed = 0;
			if (a.ranim) {
				if (storm) a.stormRun = true;
				if (stepRabbit(a, dt, player, animals)) { removeAnimal(a); continue; }
				if (storm && (offCamera(a) || dist > 96)) parkStorm(a);
			}
			continue;
		}
		if (a.wanim) {
			if (storm) { a.stormRun = true; a.state = "flee"; a.timer = 1e6; a.atk = undefined; }
			const focus = prey || {
				pos: player.pos, inCar: !!player.inCar, torch: !!player.torch, heading: player.heading,
				hurt: player.hurt, dmg: ACFG.wolf.dmg
			};
			const fdx = focus.pos.x - a.pos.x, fdz = focus.pos.z - a.pos.z;
			stepWolf(a, dt, focus, Math.hypot(fdx, fdz), fdx, fdz, prey ? false : !!(player.torch || fireNear(player.pos.x, player.pos.z, 8)), animals);
			if ((a.stun ?? 0) > 0) a.obj.rotation.z = Math.sin(G.t * 28) * 0.08;
			if (storm && (offCamera(a) || dist > 96)) parkStorm(a);
			continue;
		}
		if ((a.navCool ?? 0) > 0) a.navCool = Math.max(0, a.navCool - dt);
		const fireRepel = player.torch || fireNear(player.pos.x, player.pos.z, 7);
		let want = 0;
		let navPress = false;
		let tx = a.tx, tz = a.tz;
		const sees = dist < (player.noise > .5 ? 1.6 : 1) * (c.flee || c.aggro);
		if (storm) {
			tx = a.pos.x - dx * 4;
			tz = a.pos.z - dz * 4;
			want = Math.max(4.5, c.run || 4);
			a.stormRun = true;
			a.state = "flee";
			a.timer = 1e6;
		} else switch (a.type) {
			case "rabbit":
			case "deer": {
				let fox = null, fd = 16;
				if (a.type === "deer") {
					for (const w of animals) {
						if (w.type !== "wolf" || w.dead) continue;
						const d = Math.hypot(w.pos.x - a.pos.x, w.pos.z - a.pos.z);
						if (d < fd) { fd = d; fox = w; }
					}
				}
				if (a.state !== "flee" && ((sees && !player.inCar) || fox)) {
					a.state = "flee";
					a.timer = 5 + R() * 3;
				}
				if (a.state !== "flee" && player.inCar && dist < 14) {
					a.state = "flee";
					a.timer = 4;
				}
				if (a.state === "flee") {
					const sx = fox && fd < dist ? fox.pos.x : player.pos.x;
					const sz = fox && fd < dist ? fox.pos.z : player.pos.z;
					tx = a.pos.x + (a.pos.x - sx) * 3 + Math.sin(G.t * 3 + i) * (a.type === "rabbit" ? 6 : 1);
					tz = a.pos.z + (a.pos.z - sz) * 3;
					want = c.run;
					if (a.timer <= 0) a.state = "idle";
				} else wander(a, dt);
				want = a.state === "flee" ? c.run : a.state === "walk" ? c.walk : 0;
				break;
			}
			case "boar": {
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
					if (!player.inCar && faunaMayStart(a, player.pos.x, player.pos.z, c.aggro)) {
						a.state = "warn";
						a.timer = 1.2;
						sfx.snarl();
					}
				}
				break;
			}
			case "bear": {
				if (a.state === "den") {
					want = 0;
					if (!player.inCar && faunaMayStart(a, player.pos.x, player.pos.z, 12)) {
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
						if (dist < 6) {
							a.state = "idle";
						}
					}
					if (fireRepel && dist < 5 && R() < dt) {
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
					if (!player.inCar && faunaMayStart(a, player.pos.x, player.pos.z, c.aggro)) {
						a.state = "chase";
						sfx.growl();
					}
				}
				break;
			}
			case "wolf": {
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
						if (fireRepel && dist > 3) {
							a.state = "stalk";
						}
						if (dist < 1.3) {
							if (a.cool <= 0) {
								player.hurt(c.dmg, "Sbranato dai lupi");
								a.cool = 1;
								sfx.wolfAttack();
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
						// circle the prey
						tx = player.pos.x + Math.cos(a.orbit) * keep;
						tz = player.pos.z + Math.sin(a.orbit) * keep;
						const d2 = Math.hypot(tx - a.pos.x, tz - a.pos.z);
						want = d2 > 3 ? dist > 20 ? c.run * .75 : c.walk * 2.2 : c.walk * .8;
						if (a.timer <= 0 && !fireRepel && faunaMayStart(a, player.pos.x, player.pos.z, 12) && R() < dt * .35) {
							a.state = "lunge";
							a.timer = 2.5;
							sfx.wolfCircle();
						}
						if (a.timer <= 0) a.timer = 1 + R() * 2;
					}
				}
				break;
			}
		}
		if (!storm) {
			const pursuing = a.state === "chase" || a.state === "charge" || a.state === "lunge" || a.state === "warn" || a.state === "attack" || a.state === "stalk";
			if (pursuing && navLineBlocked("fauna", a.pos.x, a.pos.z, player.pos.x, player.pos.z)) {
				const opt = a.zone && a.type === "wolf" ? { aggro: 14, pathMax: 28 } : undefined;
				const ch = navChase("fauna", a.pos.x, a.pos.z, player.pos.x, player.pos.z, opt);
				if (ch.mode === "detour") {
					tx = ch.x;
					tz = ch.z;
					navPress = want > 1;
				} else if (ch.mode === "none") {
					a.navCool = 6;
					a.state = "idle";
					want = 0;
				}
			}
		}
		// run-over by the car
		if (player.inCar && player.carSpeed > 6 && Math.hypot(player.carPos.x - a.pos.x, player.carPos.z - a.pos.z) < 2) damageAnimal(a, player.carSpeed * 8, player.carPos);
		// steer — horizontal only; the shared controller owns Y and obstacle slide
		const ddx = tx - a.pos.x, ddz = tz - a.pos.z;
		if ((a.stun ?? 0) > 0) want *= 0.12;
		if (want > 0 && Math.hypot(ddx, ddz) > .3) a.heading += angleDiff(a.heading, Math.atan2(ddx, ddz)) * Math.min(1, dt * (a.type === "rabbit" ? 8 : 4));
		a.speed += (want - a.speed) * Math.min(1, dt * 3);
		const px = a.pos.x, pz = a.pos.z;
		const radA = .3 * c.scale;
		const stepped = agentSteer.step(a, {
			kind: "fauna", heading: a.heading, wishSpeed: a.speed, dt, radius: radA, footOffset: 0,
			pressing: want > .2, followFlow: navPress,
		});
		a.heading = stepped.heading;
		if (Math.hypot(a.pos.x, a.pos.z) > PLAY - .05) a.heading += Math.PI * dt;
		const travel = agentSteer.commit(a, "fauna", px, pz, dt, want > .2, radA);
		const movedA = Math.hypot(a.pos.x - px, a.pos.z - pz);
		const stuckA = navRedStuck(a, "fauna", a.pos.x, a.pos.z, dt, movedA, navPress && a.speed > 1);
		if (stuckA === "giveup") {
			a.navCool = 6;
			a.state = "idle";
			a.speed = 0;
		} else if (stuckA === "slide") {
			const shore = navShoreDir("fauna", a.pos.x, a.pos.z);
			if (shore && shore.dist < NAV_FAR && (shore.x || shore.z)) {
				const nx = a.pos.x + shore.x * 0.35, nz = a.pos.z + shore.z * 0.35;
				if (!navLineBlocked("fauna", a.pos.x, a.pos.z, nx, nz)) {
					a.pos.x = nx;
					a.pos.z = nz;
				}
			}
		}
		const hop = a.type === "rabbit" && travel.actual > .5 ? Math.abs(Math.sin(G.t * 12 + i)) * .25 : 0;
		settleAgentY(a.pos, dt, 0, hop, false);
		if (storm && (offCamera(a) || dist > 96)) parkStorm(a);
		a.obj.rotation.y = a.heading;
		const n = normalAt(a.pos.x, a.pos.z);
		a.obj.rotation.x = clamp(-(n.z * Math.cos(a.heading) + n.x * Math.sin(a.heading)) * .8, -.4, .4) * 0 + (a.type === "rabbit" && travel.actual > .5 ? -Math.sin(G.t * 12 + i) * .2 : 0);
		a.obj.rotation.z = (a.hitFlash ?? 0) > 0 ? Math.sin(G.t * 42) * 0.16 * Math.min(1, a.hitFlash / 0.16) : 0;
		if (a.anim) {
			if (!travel.idle) {
				const rate = travel.actual / (c.base || 1);
				const speed = storm ? Math.min(2.4, Math.max(1.35, rate)) : Math.max(.6, rate);
				a.anim.play("Walk", .25, speed);
				const act = a.anim.acts.Walk;
				if (act) act.timeScale = speed;
			} else {
				const fromGltf = matchIdleClip(gltfs[a.type]?.animations?.map((clip) => clip.name));
				const idle = fromGltf && a.anim.acts[fromGltf] ? fromGltf : matchIdleClip(Object.keys(a.anim.acts));
				if (idle && a.anim.acts[idle]) {
					a.anim.play(idle, .3, 1);
					a.anim.acts[idle].timeScale = 1;
				} else pinIdleFrame(a.anim.acts[a.anim.base] || a.anim.acts.Walk);
			}
		}
		// tracks
		a.stepD += movedA;
		if (a.stepD > .7 * c.scale && dist < 50) {
			a.stepD = 0;
			stamp(a.pos.x, a.pos.z, .12 * c.scale + .05, .85);
			if (travel.actual > Math.max(1.8, (c.walk || 1) * 1.45) && snowThick(a.pos.x, a.pos.z) > .14) tossClumps(a.pos.x, a.pos.z, a.heading, 1, .65 + Math.min(.5, travel.actual / 5), Math.random() < .5 ? 1 : -1);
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
		// breath vapour
		if (dist < 30 && R() < dt * .5) breath(a.pos.x + Math.sin(a.heading) * .5 * c.scale, a.pos.y + .55 * c.scale * (a.type === "deer" ? 1.6 : 1), a.pos.z + Math.cos(a.heading) * .5 * c.scale, a.heading);
	}
}
function wander(a, dt) {
	if (a.timer <= 0) {
		if (a.state === "walk") {
			a.state = "idle";
			a.timer = 2 + R() * 4;
		} else {
			a.state = "walk";
			a.timer = 3 + R() * 5;
			const ang = R() * 6.28;
			a.tx = a.home.x + Math.cos(ang) * 25 * R();
			a.tz = a.home.z + Math.sin(ang) * 25 * R();
		}
	}
	void dt;
}
export function breath(x, y, z, heading) {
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
export const raiders: any[] = [];
const wood = new THREE.MeshStandardMaterial({
	color: 4864554,
	roughness: .9
});
const steel = new THREE.MeshStandardMaterial({
	color: 5593696,
	metalness: .85,
	roughness: .38
});
function weaponMesh(w) {
	const g = new THREE.Group();
	if (w === "rifle") {
		const m = makeRifleMesh();
		if (m) g.add(m);
		else {
			const stock = new THREE.Mesh(new THREE.BoxGeometry(.06, .12, .55), wood);
			stock.position.set(0, -.02, -.12);
			const barrel = new THREE.Mesh(new THREE.CylinderGeometry(.018, .018, .75, 6), steel);
			barrel.rotation.x = Math.PI / 2;
			barrel.position.set(0, .03, .48);
			g.add(stock, barrel);
			g.rotation.set(0, 0, Math.PI / 2);
		}
	} else if (w === "axe") {
		const m = makeAxeMesh("raider");
		if (m) g.add(m);
		else {
			const h = new THREE.Mesh(new THREE.CylinderGeometry(.025, .03, .75, 6), wood);
			h.position.y = .3;
			const head = new THREE.Mesh(new THREE.BoxGeometry(.03, .14, .2), steel);
			head.position.set(0, .6, .08);
			g.add(h, head);
		}
	} else if (w === "club") {
		const club = new THREE.Mesh(new THREE.CylinderGeometry(.03, .05, .8, 6), wood);
		club.position.set(0, .35, .02);
		const spike = new THREE.Mesh(new THREE.BoxGeometry(.12, .12, .12), steel);
		spike.position.y = .38;
		club.add(spike);
		g.add(club);
	}
	return g;
}
export function spawnRaider(x, z, o = {}) {
	const obj = spawnChar("raider");
	G.scene.add(obj);
	const weapon = o.weapon ?? "club";
	const set = { ...clips.raider ?? {} };
	const anim = new Anim(obj, set);
	tuneRaiderAnim(anim);
	anim.play("Idle");
	anim.mixer.setTime(R() * 2);
	const hand = findBone(obj, "RightHand");
	let weaponObj = null;
	if (hand && weapon !== "none") {
		const m = weaponMesh(weapon);
		m.scale.setScalar(1 / (hand.getWorldScale(new THREE.Vector3()).x || 1));
		hand.add(m);
		weaponObj = m;
	}
	obj.position.set(x, heightAt(x, z), z);
	obj.rotation.order = 'YXZ';
	const hp = o.hp ?? 90;
	const r = {
		obj,
		anim,
		pos: obj.position,
		heading: R() * 6.28,
		hp,
		maxHp: hp,
		state: "idle",
		timer: R() * 3,
		home: new THREE.Vector3(x, 0, z),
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
		deadT: 0,
		weaponObj,
		tag: '' as string,
		heals: 2,
		alert: 0,
		seeker: Math.random() < 0.15,
		mad: weapon === "axe" || Math.random() < 0.2,
		marksman: (o.weapon ?? "club") === "rifle" && Math.random() < 0.2,
		route: copyRoute(o.patrol),
		healT: 0,
		lose: 0,
		susT: 0,
		holdAim: false,
		aimNeed: 0.6,
		side: 1,
		flankT: 0,
		useAlt: false,
		face: R() * 6.28,
		bank: 0,
		stormHide: false,
		reflex: 0.12 + R() * 0.38
	};
	raiders.push(r);
	return r;
}
export function removeRaider(r) {
	if (r.laser) {
		r.laser.removeFromParent();
		r.laser.geometry.dispose();
		(r.laser.material as THREE.Material).dispose();
		r.laser = null;
	}
	if (r.laserDot) {
		r.laserDot.removeFromParent();
		r.laserDot.geometry.dispose();
		(r.laserDot.material as THREE.Material).dispose();
		r.laserDot = null;
	}
	r.obj.removeFromParent();
	const i = raiders.indexOf(r);
	if (i >= 0) raiders.splice(i, 1);
}
/** the game's own raiders, used when the map has none of its own yet */
export function defaultRaiderSpots() {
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
export function populateRaiders() {/* raiders now come from the map's entities (see spawns.ts) */}
export function rollZone(precision) {
	// precision 0..1: how well the shot was placed
	const r = Math.random();
	if (r < .04 + precision * .16) return "head";
	if (r < .35 + precision * .45) return "body";
	return "limb";
}
export function damageRaider(r, dmg, zone, shot) {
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
	r.barT = G.t;
	r.healT = 0;
	r.holdAim = false;
	r.aim = 0;
	r.alert = 2;
	r.lose = 8;
	r.susT = 0;
	r.flinch = zone === "head" ? 0.28 : 0.16;
	bloodPuff(r.pos.x, r.pos.y + (zone === "head" ? 1.55 : 1.2), r.pos.z);
	if (zone) for (let k = 0; k < 4; k++) bloodDrop(r.pos.x + (Math.random() - .5) * 1.2, r.pos.z + (Math.random() - .5) * 1.2, .08 + Math.random() * .1);
	if (r.hp <= 0) {
		killRaider(r);
		return;
	}
	r.anim.oneShot("Hit", .08, 1.3);
	r.state = "chase";
	r.timer = 15;
	r.fleeT = 0;
	if (lastPrey) { r.seenX = lastPrey.pos.x; r.seenZ = lastPrey.pos.z; }
	if (shot && r.weapon === "axe") {
		r.fleeHeal = true;
		r.axeYell = false;
	}
	sfx.shout(r);
}
function killRaider(r) {
	r.dead = true;
	r.state = "dead";
	r.deadT = 0;
	r.anim.oneShot("Death", .1, 1, true);
	if (r.laser) r.laser.visible = false;
	G.killed++;
	bloodPool(r.pos.x, r.pos.z, .6 + Math.min(.6, r.bleed * .1));
	notify("Predone a terra. [E] per frugare", "good");
}
export function executeRaider(r) {
	if (!r || r.dead) return;
	r.hp = 0;
	r.healT = 0;
	killRaider(r);
}
export function alertRaiders(x, z, rad) {
	for (const rd of raiders) {
		if (rd.dead || Math.hypot(rd.pos.x - x, rd.pos.z - z) >= rad) continue;
		if ((rd.alert ?? 0) >= 2) continue;
		if (rd.onShot && (rd.susT ?? 0) > 0) continue;
		rd.hostile = true;
		if (rd.hunt && (rd.susT ?? 0) > 0) continue;
		rd.searchX = x;
		rd.searchZ = z;
		if (rd.searchX != null) {
			const open = nearestOpen(rd.searchX, rd.searchZ);
			rd.searchX = open.x; rd.searchZ = open.z;
		}
		if ((rd.alert ?? 0) < 1) {
			if (rd.fromX == null) { rd.fromX = rd.pos.x; rd.fromZ = rd.pos.z; }
		}
		rd.back = false;
		rd.lookT = null;
		rd.alert = 1;
		rd.susT = 7;
		if (rd.state !== "chase") {
			rd.state = "patrol";
			rd.timer = 6;
		}
	}
}
/** one invisible gunshot mark. Replaced by the next shot, gone 50 real seconds after the last one. */
let gunWp: { x: number; z: number; life: number } | null = null;
function nearestOpen(x, z) {
	if (!navMaskOn()) {
		if (!blocked(x, z, x + 0.05, z + 0.05)) return { x, z };
	} else {
		const rank = navSpawnRank('raider', x, z);
		const solid = blocked(x, z, x + 0.05, z + 0.05);
		if (rank !== 0 && !solid) return { x, z };
		for (let rad = 2; rad <= 80; rad += 2) {
			const n = Math.max(8, Math.round(rad * 1.6));
			for (let k = 0; k < n; k++) {
				const a = (k / n) * 6.28;
				const px = x + Math.sin(a) * rad, pz = z + Math.cos(a) * rad;
				if (navSpawnRank('raider', px, pz) !== 2) continue;
				if (blocked(px, pz, px + 0.05, pz)) continue;
				return { x: px, z: pz };
			}
		}
	}
	for (let rad = 1.6; rad <= 8; rad += 1.6) {
		for (let k = 0; k < 8; k++) {
			const a = (k / 8) * 6.28;
			const px = x + Math.sin(a) * rad, pz = z + Math.cos(a) * rad;
			if (!spotOpen(px, pz)) continue;
			if (blocked(px, pz, px + 0.05, pz)) continue;
			return { x: px, z: pz };
		}
	}
	return { x, z };
}
/** player rifle only. One invisible mark, replaced every shot, gone 50 real seconds after the last.
 *  The raider closest to the player walks onto it. The others stop short, each on his own patch of ground. */
export function markGunshot(x, z) {
	const spot = nearestOpen(x, z);
	gunWp = { x: spot.x, z: spot.z, life: 50 };
	const hearers = [];
	for (const rd of raiders) {
		if (rd.dead || (rd.alert ?? 0) >= 2) continue;
		if (Math.hypot(rd.pos.x - x, rd.pos.z - z) >= 70) {
			if (rd.onShot) calmShot(rd);
			continue;
		}
		hearers.push(rd);
	}
	if (!hearers.length) return;
	hearers.sort((a, b) => Math.hypot(a.pos.x - x, a.pos.z - z) - Math.hypot(b.pos.x - x, b.pos.z - z));
	const taken = [];
	for (let i = 0; i < hearers.length; i++) {
		const rd = hearers[i];
		const post = i === 0 ? { x: spot.x, z: spot.z } : hangBack(rd, spot, i, taken);
		taken.push(post);
		if (rd.fromX == null) { rd.fromX = rd.pos.x; rd.fromZ = rd.pos.z; }
		rd.back = false;
		rd.lookT = null;
		rd.hostile = true;
		rd.alert = 1;
		rd.hunt = true;
		rd.onShot = true;
		rd.susT = 40;
		rd.searchX = post.x;
		rd.searchZ = post.z;
		rd.sweepX = null;
		rd.sweeping = false;
		rd.sweepLook = false;
		rd.scanYaw = null;
		rd.arriveYaw = null;
		rd.stuckN = 0;
		rd.cruise = Math.max(rd.cruise || 0, SPD_WALK);
		rd.holdAim = false;
		rd.state = "search";
	}
}
/** short of the shot, off to one side, never on a spot another raider already has */
function hangBack(rd, spot, i, taken) {
	const dx = spot.x - rd.pos.x, dz = spot.z - rd.pos.z;
	const len = Math.hypot(dx, dz) || 1;
	const ux = dx / len, uz = dz / len;
	const tx = -uz, tz = ux;
	for (let n = 0; n < 8; n++) {
		const row = Math.floor((i - 1) / 2) + n;
		const side = (i % 2 === 0 ? 1 : -1) * (2.2 + row * 0.4);
		const back = 3.6 + row * 1.8;
		const open = nearestOpen(spot.x - ux * back + tx * side, spot.z - uz * back + tz * side);
		let clear = true;
		for (const p of taken) if (Math.hypot(p.x - open.x, p.z - open.z) < 2) { clear = false; break; }
		if (clear) return open;
	}
	return nearestOpen(rd.pos.x, rd.pos.z);
}
/** yellow only. Neighbours look up, but they do not walk to the spot the spotter saw. */
function warnNearby(src, rad) {
	for (const rd of raiders) {
		if (rd === src || rd.dead) continue;
		if (Math.hypot(rd.pos.x - src.pos.x, rd.pos.z - src.pos.z) >= rad) continue;
		if ((rd.alert ?? 0) >= 1) continue;
		rd.hostile = true;
		rd.alert = 1;
		rd.susT = Math.max(rd.susT ?? 0, 16);
		rd.back = false;
	}
}
function calmShot(rd) {
	if (!rd.onShot || (rd.alert ?? 0) >= 2) return;
	rd.onShot = false;
	rd.hunt = false;
	rd.alert = 0;
	rd.searchX = null;
	rd.sweepX = null;
	rd.sweeping = false;
	rd.routeLook = null;
	if (rd.route) { rd.route.phase = "walk"; }
}
/** nothing solid (a wall, a tree trunk, a rock) between the two points */
const _cols = [];
export function lineClear(ax, az, bx, bz) {
	if (blocked(ax, az, bx, bz)) return false;
	const L = Math.hypot(bx - ax, bz - az), steps = Math.ceil(L / 1.2);
	for (let s = 1; s < steps; s++) {
		const x = ax + (bx - ax) * s / steps, z = az + (bz - az) * s / steps;
		query(x, z, .1, _cols);
		for (const c of _cols) if (c.kind === "c" && Math.hypot(x - c.x, z - c.z) < c.r * .6) return false;
	}
	return true;
}
const _chest = new THREE.Vector3();
function laserClipOf(r, shooting) {
	if (shooting || (r.shotPose ?? 0) > 0) return "Shoot";
	if (r.aimMove || (r.animSpd ?? 0) > 0.4) return "AimWalk";
	return "Aim";
}
function beamFrom(r, shooting) {
	return laserStart(r.obj, r.weaponObj, laserClipOf(r, shooting), _chest);
}
function ensureLaser(r) {
	if (r.laser) return r.laser;
	const geo = new THREE.BufferGeometry();
	geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(6), 3));
	const mat = new THREE.LineBasicMaterial({ color: 0xff2218, transparent: true, opacity: 0.92, depthTest: false, depthWrite: false });
	const line = new THREE.Line(geo, mat);
	line.frustumCulled = false;
	line.visible = false;
	line.renderOrder = 3;
	G.scene.add(line);
	r.laser = line;
	const dot = new THREE.Mesh(
		new THREE.SphereGeometry(0.055, 8, 6),
		new THREE.MeshBasicMaterial({ color: 0xff2218, transparent: true, opacity: 0.95, depthTest: false, depthWrite: false })
	);
	dot.frustumCulled = false;
	dot.renderOrder = 3;
	dot.visible = false;
	G.scene.add(dot);
	r.laserDot = dot;
	return line;
}
function hideLaser(r) {
	if (r.laser) r.laser.visible = false;
	if (r.laserDot) r.laserDot.visible = false;
}
/** the beam of the pose on screen. Height and length are the ones saved for Mira, Mira e camminata or Sparo. The dot sits on the player unless a wall is in the way. */
function paintLaser(r, player, pose) {
	const line = ensureLaser(r);
	const moving = !!r.aimMove || (r.animSpd ?? 0) >= 0.35 || (r.speed ?? 0) >= 0.45;
	let clip = pose === "Shoot" || (r.shotPose ?? 0) > 0 ? "Shoot" : moving ? "AimWalk" : "Aim";
	if (pose === "Aim" || pose === "AimWalk" || pose === "Shoot") clip = pose;
	if ((r.shotPose ?? 0) > 0 || pose === "Shoot") clip = "Shoot";
	const fit = readLaserFit(clip, "enemy");
	const m = laserStart(r.obj, r.weaponObj, clip, _chest, "enemy");
	const tx = player.pos.x, ty = player.pos.y + 1.15, tz = player.pos.z;
	const hit = clipShot(m.x, m.y, m.z, tx, ty, tz, 0.08, 0.98, false);
	const bx = hit ? hit.x : tx, by = hit ? hit.y : ty, bz = hit ? hit.z : tz;
	const seg = laserEnds(m.x, m.y, m.z, bx, by, bz, fit.len);
	const pos = line.geometry.attributes.position;
	pos.setXYZ(0, seg.x0, seg.y0, seg.z0);
	pos.setXYZ(1, seg.x1, seg.y1, seg.z1);
	pos.needsUpdate = true;
	line.geometry.computeBoundingSphere();
	line.visible = true;
	if (r.laserDot) {
		r.laserDot.position.set(seg.x1, seg.y1, seg.z1);
		r.laserDot.visible = true;
	}
}
function trackAim(r, player, dt) {
	const cx = player.pos.x, cy = player.pos.y + 1.15, cz = player.pos.z;
	if (!r.aimAt) r.aimAt = { x: cx, y: cy, z: cz };
	const still = (player.speed ?? 0) < 0.35;
	const tau = still ? 0.06 : (r.marksman ? 0.1 : 0.38);
	const k = 1 - Math.exp(-dt / Math.max(0.04, tau));
	r.aimAt.x += (cx - r.aimAt.x) * k;
	r.aimAt.y += (cy - r.aimAt.y) * k;
	r.aimAt.z += (cz - r.aimAt.z) * k;
}
function yawStep(from, to, dt, rate) {
	const d = angleDiff(from, to);
	const m = rate * dt;
	return from + Math.max(-m, Math.min(m, d));
}
function wakeRaiderStorm(r) {
	let x = 0, z = 0, found = false;
	for (let i = 0; i < 24; i++) {
		const a = R() * 6.28, rad = 18 + R() * 28;
		const sx = r.home.x + Math.cos(a) * rad, sz = r.home.z + Math.sin(a) * rad;
		if (navMaskOn() && !navSpawnRank('raider', sx, sz)) continue;
		if (!navOffCamera(sx, sz)) continue;
		x = sx; z = sz; found = true; break;
	}
	if (!found) return;
	r.pos.x = x;
	r.pos.z = z;
	r.pos.y = getWalkableSurfaceY(x, z);
	r.obj.visible = true;
	r.stormHide = false;
	r.alert = 0;
	r.state = 'patrol';
	r.speed = 0;
	r.holdAim = false;
	r.aim = 0;
	r.timer = 2 + R() * 2;
}
function fireAt(r, player, dist, onMove) {
	if (r.ammo <= 0 || !r.aimAt) return false;
	const chestX = player.pos.x, chestY = player.pos.y + 1.15, chestZ = player.pos.z;
	const ax = r.aimAt.x - chestX, ay = r.aimAt.y - chestY, az = r.aimAt.z - chestZ;
	if (ax * ax + ay * ay + az * az > 1.75 * 1.75) return false;
	const m = beamFrom(r, true);
	let dx = r.aimAt.x - m.x, dy = r.aimAt.y - m.y, dz = r.aimAt.z - m.z;
	const L = Math.hypot(dx, dy, dz) || 1;
	dx /= L; dy /= L; dz /= L;
	const px = chestX - m.x, py = chestY - m.y, pz = chestZ - m.z;
	const along = px * dx + py * dy + pz * dz;
	const off = Math.hypot(px - dx * along, py - dy * along, pz - dz * along);
	const reach = Math.min(26, Math.max(4, along + 2, dist));
	r.ammo--;
	const mx = m.x, my = m.y, mz = m.z;
	sfx.shot(dist);
	if (dist < 25) G.shake = Math.max(G.shake, .25);
	r.shotPose = 0.55;
	for (let i = 0; i < 4; i++) G.add.emit({
		x: mx, y: my, z: mz,
		vx: dx * 1.4 + (Math.random() - .5) * 0.6,
		vy: (Math.random() - .5) * 0.5,
		vz: dz * 1.4 + (Math.random() - .5) * 0.6,
		max: .08, s0: .28, s1: .04, r: 1, g: .82, b: .45, a: 1, drag: 6
	});
	for (let i = 0; i < 4; i++) G.smoke.emit({
		x: mx, y: my, z: mz,
		vx: dx * 1.2, vy: .35, vz: dz * 1.2,
		max: 0.7, s0: .12, s1: .55, r: .7, g: .7, b: .7, a: .3, drag: 2.4
	});
	alertRaiders(r.pos.x, r.pos.z, 40);
	const ex = mx + dx * reach, ey = my + dy * reach, ez = mz + dz * reach;
	const blockedShot = clipShot(mx, my, mz, ex, ey, ez);
	const span = Math.hypot(ex - mx, ey - my, ez - mz);
	const hitDist = blockedShot ? blockedShot.t * span : reach;
	const hitBody = !player.inCar && along > 0.6 && along < hitDist + 0.2 && off < 0.5;
	const end = hitBody ? Math.max(0.4, along) : (blockedShot ? blockedShot.t * span : Math.min(reach, 18));
	shotTracer(mx, my, mz, mx + dx * end, my + dy * end, mz + dz * end);
	if (player.inCar) return true;
	if (hitBody) {
		const zone = rollZone(off < 0.18 ? 0.85 : 0.45);
		if (player.wound) player.wound(zone === "head" ? 95 : zone === "body" ? 42 : 16, zone === "head" ? 3 : zone === "body" ? 1.1 : .35, "Colpito da un fucile", zone);
		else player.hurt(zone === "head" ? 95 : 40, "Colpito da un fucile");
		return true;
	}
	if (blockedShot) bulletImpact(blockedShot.x, blockedShot.y, blockedShot.z);
	return true;
}
const R_GAIT = {
	Walk: { nat: 1.6, cyc: 1 },
	Jog: { nat: 3.2, cyc: 1 },
	Sprint: { nat: 4.8, cyc: 1 },
	NativeWalk: { nat: 1.6, cyc: 1 },
	NativeRun: { nat: 4.8, cyc: 1 }
};
const SPD_WALK = 1.6, SPD_JOG = 3.2, SPD_SPRINT = 4.8;
/** keep the clip until the speed has clearly left its band, so the body does not pop at the edge */
function gaitOf(r, speed) {
	let g = r.gaitName || 'Idle';
	if (g === 'Sprint') g = speed < 3.35 ? 'Jog' : 'Sprint';
	else if (g === 'Jog') g = speed >= 4.25 ? 'Sprint' : speed < 1.9 ? 'Walk' : 'Jog';
	else if (g === 'Walk') g = speed >= 2.75 ? 'Jog' : speed < 0.18 ? 'Idle' : 'Walk';
	else g = speed >= 0.46 ? 'Walk' : 'Idle';
	if (g === 'Jog' && speed < 1.9) g = speed < 0.18 ? 'Idle' : 'Walk';
	if (g === 'Walk' && speed < 0.18) g = 'Idle';
	if (g === 'Jog' && speed >= 4.25) g = 'Sprint';
	r.gaitName = g;
	return g;
}
function driveLegs(anim, name, speed) {
	const act = anim.acts[name];
	const g = R_GAIT[name];
	if (!act || !g || speed < 0.05) { anim.phaseRate = 0; return; }
	anim.phaseRate = (speed / g.nat) * g.cyc / act.getClip().duration;
}
function dropAimUpper(anim) {
	const up = anim.uppers && anim.uppers.Aim;
	if (up) up.setEffectiveWeight(0);
}
function holdAimUpper(anim) {
	const up = anim.upperAct('Aim');
	if (!up) return;
	up.enabled = true;
	up.paused = true;
	up.timeScale = 0;
	const dur = up.getClip().duration;
	if (up.time < 0.02 || up.time > dur - 0.02) up.time = Math.min(0.12, dur * 0.72);
	if (!up.isRunning()) up.play();
	up.setEffectiveWeight(0.985 / 0.015);
}
function raiderMove(anim, r, s) {
	releaseAimLegs(anim);
	dropAimUpper(anim);
	let name = gaitOf(r, s);
	if (!anim.acts[name]) {
		if (name === 'Sprint' && anim.acts.Jog) name = 'Jog';
		else if ((name === 'Sprint' || name === 'Jog') && anim.acts.Walk) name = 'Walk';
		else name = 'Idle';
	}
	anim.blend({ [name]: 1 }, 0.38);
	if (anim.acts.Aim) anim.acts.Aim.paused = false;
	if (name === 'Idle') anim.phaseRate = 0;
	else driveLegs(anim, name, Math.max(s, 0.32));
	return name;
}
const AIM_LEG_LIM = 78 * Math.PI / 180;
const _yawAxis = new THREE.Vector3(0, 1, 0);
const _boneQ = new THREE.Quaternion();
const _parentQ = new THREE.Quaternion();
const _invQ = new THREE.Quaternion();
/** world-yaw on top of the posed bone, same stack the player uses while aiming */
function rotBoneYaw(b, ang) {
	if (!b || !b.parent || Math.abs(ang) < 1e-4) return;
	b.parent.getWorldQuaternion(_parentQ);
	_boneQ.setFromAxisAngle(_yawAxis, ang);
	_invQ.copy(_parentQ).invert();
	b.quaternion.premultiply(_invQ.multiply(_boneQ).multiply(_parentQ));
}
function torsoBones(r) {
	if (r._torso) return r._torso;
	r._torso = {
		Spine: findBone(r.obj, 'Spine'),
		Chest: findBone(r.obj, 'Chest'),
		UpperChest: findBone(r.obj, 'UpperChest'),
	};
	return r._torso;
}
function syncAimClock(anim, name, act) {
	const dur = act.getClip().duration || 1;
	const cyc = anim.syncCyc[name] ?? 1;
	const off = anim.syncOff[name] ?? 0;
	let u = act.time / dur;
	u -= Math.floor(u);
	anim.acc = u * cyc - off;
	while (anim.acc < 0) anim.acc += 12;
}
/** hand the feet back to the shared clock on the frame they were on, playing forward */
function releaseAimLegs(anim) {
	for (const n of ['NativeWalk', 'NativeRun', 'Walk']) {
		const a = anim.acts[n];
		if (!a || !a.aimDrive) continue;
		syncAimClock(anim, n, a);
		a.aimDrive = false;
		a.clampWhenFinished = false;
		if (a.timeScale < 0) a.timeScale = -a.timeScale;
	}
}
/** NativeWalk under 3 m/s (stride 1.35), NativeRun above it (stride 3.2). Sign follows the step. */
function driveAimLegs(anim, name, speed, back) {
	const stride = name === 'NativeRun' ? 3.2 : 1.35;
	const mag = Math.max(speed, 0.05) / stride;
	for (const n of ['NativeWalk', 'NativeRun', 'Walk']) {
		const a = anim.acts[n];
		if (!a) continue;
		if (n !== name) {
			if (a.aimDrive) {
				syncAimClock(anim, n, a);
				a.aimDrive = false;
				if (a.timeScale < 0) a.timeScale = -a.timeScale;
			}
			continue;
		}
		a.aimDrive = true;
		a.clampWhenFinished = false;
		a.setLoop(THREE.LoopRepeat, Infinity);
		a.paused = false;
		a.enabled = true;
		a.timeScale = back ? -mag : mag;
	}
	anim.phaseRate = 0;
}
/** after the saved pose: shoulders, rifle and laser stay on the player while the legs face the step */
function aimTorso(r, dt, on) {
	const want = on ? angleDiff(r.obj.rotation.y, r.aimYaw ?? r.face) : 0;
	const k = 1 - Math.exp(-dt * (on ? 12 : 8));
	r.torsoYaw = (r.torsoYaw || 0) + (want - (r.torsoYaw || 0)) * k;
	if (!on && Math.abs(r.torsoYaw) < 0.004) { r.torsoYaw = 0; return; }
	if (Math.abs(r.torsoYaw) < 1e-4) return;
	const b = torsoBones(r);
	rotBoneYaw(b.Spine, r.torsoYaw * 0.35);
	rotBoneYaw(b.Chest, r.torsoYaw * 0.35);
	rotBoneYaw(b.UpperChest, r.torsoYaw * 0.30);
}
/** Aim stays held on the torso. Legs are the native walk under 3 m/s and the native run above it. */
function raiderAim(anim, r, s, shootUpper) {
	const aim = anim.acts.Aim;
	if (!aim) return raiderMove(anim, r, s);
	if (aim.time < 0.02) aim.time = Math.min(0.12, aim.getClip().duration);
	aim.paused = true;
	aim.timeScale = 0;
	let moving = r.aimMove === true;
	if (s >= 0.08) moving = true;
	else moving = false;
	r.aimMove = moving;
	if (!moving) {
		releaseAimLegs(anim);
		dropAimUpper(anim);
		r.aimRun = false;
		r.aimBack = false;
		anim.blend({ Aim: 1 }, 0.28);
		anim.phaseRate = 0;
		return 'Aim';
	}
	let run = r.aimRun === true;
	if (s >= 3) run = true;
	else if (s < 2.85) run = false;
	r.aimRun = run;
	const legs = run && anim.acts.NativeRun ? 'NativeRun' : anim.acts.NativeWalk ? 'NativeWalk' : anim.acts.Walk ? 'Walk' : '';
	if (!legs) {
		releaseAimLegs(anim);
		dropAimUpper(anim);
		anim.blend({ Aim: 1 }, 0.28);
		anim.phaseRate = 0;
		return 'Aim';
	}
	anim.blend({ [legs]: 1 }, 0.16);
	driveAimLegs(anim, legs, s, r.aimBack === true);
	if (shootUpper) dropAimUpper(anim);
	else holdAimUpper(anim);
	return 'Aim';
}
/** rifle cone: 60° wide and 20 m long. Axe stays 88° and 12 m. The minimap reads the same numbers. */
export function visionCone(weapon: string) {
	if (weapon === 'rifle') return { reach: 20, half: 30 * Math.PI / 180 };
	return { reach: 12, half: 44 * Math.PI / 180 };
}
function seenCone(r, player, los) {
	const { reach, half } = visionCone(r.weapon === 'rifle' ? 'rifle' : 'axe');
	const dx = player.pos.x - r.pos.x, dz = player.pos.z - r.pos.z;
	const dist = Math.hypot(dx, dz);
	if (dist > reach || dist < 0.05) return dist < 1.8 && los;
	const ang = Math.atan2(dx, dz);
	return Math.abs(angleDiff(r.heading, ang)) <= half && los;
}
/** drop from combat into a yellow search of the last place the player was seen. */
function beginSearch(r) {
	if (r.hunt && r.alert === 1 && (r.susT ?? 0) > 0 && !r.back) return;
	if (r.fromX == null) { r.fromX = r.pos.x; r.fromZ = r.pos.z; }
	r.back = false;
	r.lookT = null;
	r.alert = 1;
	r.susT = 40;
	r.axeYell = false;
	r.hunt = true;
	r.searchX = r.seenX != null ? r.seenX : r.searchX;
	r.searchZ = r.seenZ != null ? r.seenZ : r.searchZ;
	if (r.searchX != null) {
		const open = nearestOpen(r.searchX, r.searchZ);
		r.searchX = open.x; r.searchZ = open.z;
	}
	r.sweepX = null;
	r.sweeping = false;
	r.holdAim = false;
	r.aim = 0;
	r.state = "search";
	warnNearby(r, 30);
}
function copyRoute(raw) {
	if (!raw || !Array.isArray(raw.stops) || raw.stops.length < 2) return null;
	return {
		mode: raw.mode === "ping" ? "ping" : "loop",
		stops: raw.stops.slice(0, 24).map((s) => ({
			x: s.x, z: s.z,
			pause: Math.max(0, Math.min(6, typeof s.pause === "number" ? s.pause : 2)),
			look: s.look !== false
		})),
		idx: 0, dir: 1, phase: "walk", pauseT: 0, base: 0, resume: true
	};
}
function smooth01(t) { const x = Math.max(0, Math.min(1, t)); return x * x * (3 - 2 * x); }
function advancePatrol(p) {
	const n = p.stops.length;
	if (p.mode === "ping") {
		let i = p.idx + (p.dir || 1);
		if (i >= n || i < 0) { p.dir = -(p.dir || 1); i = p.idx + p.dir; }
		p.idx = Math.max(0, Math.min(n - 1, i));
	} else p.idx = (p.idx + 1) % n;
	p.phase = "walk";
}
function stepPatrol(r, dt) {
	const p = r.route;
	r.routeLook = null;
	r.routeHold = false;
	if (!p || p.stops.length < 2) return null;
	if (p.resume) {
		let best = 0, bd = 1e9;
		for (let i = 0; i < p.stops.length; i++) {
			const d = Math.hypot(p.stops[i].x - r.pos.x, p.stops[i].z - r.pos.z);
			if (d < bd) { bd = d; best = i; }
		}
		p.idx = best;
		p.resume = false;
		p.phase = "walk";
	}
	const stop = p.stops[p.idx];
	const dist = Math.hypot(stop.x - r.pos.x, stop.z - r.pos.z);
	if (p.phase !== "pause") {
		if (dist > 0.7) return { tx: stop.x, tz: stop.z, want: SPD_WALK };
		p.phase = "pause";
		p.pauseT = stop.pause;
		p.base = r.heading;
		if (stop.pause <= 0) {
			advancePatrol(p);
			const n = p.stops[p.idx];
			return { tx: n.x, tz: n.z, want: SPD_WALK };
		}
	}
	p.pauseT -= dt;
	if (p.pauseT <= 0) {
		advancePatrol(p);
		const n = p.stops[p.idx];
		return { tx: n.x, tz: n.z, want: SPD_WALK };
	}
	r.routeHold = true;
	if (stop.look) {
		const u = 1 - p.pauseT / Math.max(0.05, stop.pause);
		const turn = 45 * Math.PI / 180;
		let off = 0;
		if (u < 0.4) off = turn * smooth01(u / 0.4);
		else if (u < 0.8) off = turn - 2 * turn * smooth01((u - 0.4) / 0.4);
		else off = -turn * (1 - smooth01((u - 0.8) / 0.2));
		r.routeLook = p.base + off;
	}
	return { tx: r.pos.x, tz: r.pos.z, want: 0 };
}
export function bindRaiderRoute(r, patrol) {
	r.route = copyRoute(patrol);
	r.routeLook = null;
	r.routeHold = false;
}
function calmYellow(r) {
	r.alert = 0;
	r.hunt = false;
	r.onShot = false;
	r.back = false;
	r.lookT = null;
	r.fromX = null;
	r.searchX = null;
	r.sweepX = null;
	r.sweeping = false;
	r.susT = 0;
	r.eyed = false;
	r.routeLook = null;
	r.routeHold = false;
	if (r.route) { r.route.phase = "walk"; }
}
/** stand beside an ally, never inside him */
function beside(r, tx, tz) {
	let x = tx, z = tz, close = false;
	for (const o of raiders) {
		if (o === r || o.dead) continue;
		const dx = r.pos.x - o.pos.x, dz = r.pos.z - o.pos.z;
		const d = Math.hypot(dx, dz);
		if (d > 1.7 || d < 0.02) continue;
		const s = (1.7 - d) / 1.7;
		x += (dx / d) * s * 1.7;
		z += (dz / d) * s * 1.7;
		close = true;
	}
	return { x, z, close };
}
const coverClaim = new Map();
/** first raider keeps the pocket. The others take a step along the wall, or a flank if that step is blocked. */
function claimCover(spot, px, pz) {
	const n = coverClaim.get(spot.id) ?? 0;
	coverClaim.set(spot.id, n + 1);
	if (n === 0) return { x: spot.x, z: spot.z, owner: true };
	const sx = spot.rx - spot.lx, sz = spot.rz - spot.lz;
	const sl = Math.hypot(sx, sz) || 1;
	const sign = n % 2 === 1 ? 1 : -1;
	const mag = 0.9 * Math.ceil(n / 2);
	let x = spot.x + (sx / sl) * sign * mag;
	let z = spot.z + (sz / sl) * sign * mag;
	if (!spotOpen(x, z) || blocked(spot.x, spot.z, x, z)) {
		const dx = px - spot.x, dz = pz - spot.z;
		const pl = Math.hypot(dx, dz) || 1;
		x = spot.x + (-dz / pl) * sign * 2.4;
		z = spot.z + (dx / pl) * sign * 2.4;
		if (!spotOpen(x, z) || blocked(spot.x, spot.z, x, z)) return { x: spot.x, z: spot.z, owner: false };
	}
	return { x, z, owner: false };
}
/** a soft sideways shove so a group does not stack into a single file. Dropped if it would walk into a wall. */
function separate(r, tx, tz) {
	const gx = tx - r.pos.x, gz = tz - r.pos.z;
	const gl = Math.hypot(gx, gz) || 1;
	const fx = gx / gl, fz = gz / gl;
	let ox = 0, oz = 0, n = 0;
	for (const o of raiders) {
		if (o === r || o.dead) continue;
		const dx = r.pos.x - o.pos.x, dz = r.pos.z - o.pos.z;
		const d = Math.hypot(dx, dz);
		if (d > 2.6 || d < 0.05) continue;
		let sx = -fz, sz = fx;
		if (sx * dx + sz * dz < 0) { sx = -sx; sz = -sz; }
		const w = (2.6 - d) / 2.6;
		ox += sx * w * 1.6;
		oz += sz * w * 1.6;
		n++;
	}
	if (!n) return { x: tx, z: tz };
	const nx = tx + ox, nz = tz + oz;
	if (!spotOpen(nx, nz) || blocked(r.pos.x, r.pos.z, nx, nz)) return { x: tx, z: tz };
	return { x: nx, z: nz };
}
function shoveAllies(r) {
	for (const o of raiders) {
		if (o === r || o.dead) continue;
		let dx = r.pos.x - o.pos.x, dz = r.pos.z - o.pos.z;
		let d = Math.hypot(dx, dz);
		if (d >= 1.05) continue;
		if (d < 0.02) { dx = 0.02; dz = 0; d = 0.02; }
		const push = (1.05 - d) * 0.5;
		const nx = r.pos.x + (dx / d) * push, nz = r.pos.z + (dz / d) * push;
		if (blocked(r.pos.x, r.pos.z, nx, nz)) continue;
		r.pos.x = nx; r.pos.z = nz;
	}
}
function spotOpen(x, z) {
	return !navMaskOn() || navSpawnRank('raider', x, z) !== 0;
}
function pathOpen(ax, az, bx, bz) {
	if (!spotOpen(bx, bz)) return false;
	if (navLineBlocked('raider', ax, az, bx, bz)) return false;
	if (blocked(ax, az, bx, bz)) return false;
	return true;
}
/** a point past the near corner, offset off the face, so the path arcs around instead of sliding along the wall. */
function skirt(ax, az, gx, gz) {
	const wall = steerAround(ax, az, gx, gz);
	const legOpen = (x0, z0, x1, z1) => !blockingCol(x0, z0, x1, z1);
	if (wall && legOpen(ax, az, wall.x, wall.z) && legOpen(wall.x, wall.z, gx, gz)) return wall;
	const col = blockingCol(ax, az, gx, gz);
	if (!col) return wall;
	const b = col.kind === 'c'
		? { minX: col.x - col.r, maxX: col.x + col.r, minZ: col.z - col.r, maxZ: col.z + col.r }
		: col;
	if (b.maxX - b.minX > 70 || b.maxZ - b.minZ > 70) return wall;
	const pick = (pad) => {
		const pts = [
			{ x: b.minX - pad, z: b.minZ - pad },
			{ x: b.maxX + pad, z: b.minZ - pad },
			{ x: b.minX - pad, z: b.maxZ + pad },
			{ x: b.maxX + pad, z: b.maxZ + pad },
		];
		let best = null, cost = 1e9;
		for (const p of pts) {
			if (navMaskOn() && navSpawnRank('raider', p.x, p.z) === 0) continue;
			if (!legOpen(ax, az, p.x, p.z) || !legOpen(p.x, p.z, gx, gz)) continue;
			const c = Math.hypot(p.x - ax, p.z - az) + Math.hypot(gx - p.x, gz - p.z);
			if (c < cost) { cost = c; best = p; }
		}
		return best;
	};
	return pick(2.8) || pick(4.6) || wall;
}
/** something solid within a couple of metres along the way they want to go. */
function aheadBlocked(x, z, gx, gz) {
	const dx = gx - x, dz = gz - z;
	const len = Math.hypot(dx, dz) || 1;
	const reach = Math.min(2.2, len);
	const px = x + (dx / len) * reach, pz = z + (dz / len) * reach;
	if (blockingCol(x, z, px, pz)) return true;
	if (navMaskOn() && navLineBlocked('raider', x, z, px, pz)) return true;
	return false;
}
/** a short sideways step off a wall, rock or scene prop. Null when the way ahead is open. */
function slipOff(x, z, gx, gz) {
	if (!aheadBlocked(x, z, gx, gz)) return null;
	const dx = gx - x, dz = gz - z;
	const len = Math.hypot(dx, dz) || 1;
	const fx = dx / len, fz = dz / len;
	const sides = [{ x: -fz, z: fx }, { x: fz, z: -fx }];
	let best = null, score = 1e9;
	for (const s of sides) {
		const px = x + s.x * 2.6, pz = z + s.z * 2.6;
		if (blockingCol(x, z, px, pz)) continue;
		if (navMaskOn() && navSpawnRank('raider', px, pz) === 0) continue;
		const farx = x + s.x * 4.4, farz = z + s.z * 4.4;
		const dead = !!blockingCol(px, pz, farx, farz) || (navMaskOn() && navSpawnRank('raider', farx, farz) === 0);
		const c = Math.hypot(gx - px, gz - pz) + (dead ? 9 : 0);
		if (c < score) { score = c; best = { x: px, z: pz }; }
	}
	if (best) return best;
	const bx = x - fx * 1.7, bz = z - fz * 1.7;
	if (!blockingCol(x, z, bx, bz) && (!navMaskOn() || navSpawnRank('raider', bx, bz) !== 0)) return { x: bx, z: bz };
	return null;
}
function pickLook(r) {
	const a = (r.face || 0) + (R() < 0.5 ? -1 : 1) * (0.7 + R() * 1.5);
	r.sweepX = r.pos.x + Math.sin(a) * 1.4;
	r.sweepZ = r.pos.z + Math.cos(a) * 1.4;
	r.sweepT = 1.3 + R() * 0.9;
	r.sweepLook = true;
}
function pickSweep(r) {
	const sx = r.searchX as number, sz = r.searchZ as number;
	for (let n = 0; n < 10; n++) {
		const a = R() * 6.28, rad = 2 + R() * 4;
		const x = sx + Math.sin(a) * rad, z = sz + Math.cos(a) * rad;
		if (Math.hypot(x - r.pos.x, z - r.pos.z) < 1.5) continue;
		if (!pathOpen(r.pos.x, r.pos.z, x, z)) continue;
		r.sweepX = x;
		r.sweepZ = z;
		r.sweepT = 5 + R() * 2;
		r.sweepLook = false;
		return;
	}
	pickLook(r);
}
/** Colpo from colpo di ascia.glb, upper body only. Legs stay on the gait. */
function swingColpo(r) {
	if (!r.anim?.acts?.Axe) return false;
	const playing = r.anim.ones?.some((o) => o.active && o.upper && /Axe/i.test(o.a?.getClip?.().name || ''));
	if (playing) return true;
	const dur = r.anim.oneShot('Axe', 0.1, 1.15, false, true);
	const shot = r.anim.ones?.find((o) => o.active && o.upper);
	if (shot) shot.fout = 0.15;
	r.axeHit = 0.42 / 1.15;
	r.axeKind = 'axe';
	r.cool = (dur || 2.4 / 1.15) + 0.15;
	return true;
}
/** a short step toward cover that stays sideways to the player, so the approach is not a straight sprint */
function strafeToward(r, spot, player) {
	const dx = spot.x - r.pos.x, dz = spot.z - r.pos.z;
	const len = Math.hypot(dx, dz) || 1;
	if (len < 2.2) return { x: spot.x, z: spot.z };
	const px = player.pos.x - r.pos.x, pz = player.pos.z - r.pos.z;
	const pl = Math.hypot(px, pz) || 1;
	let sx = -pz / pl, sz = px / pl;
	if (sx * dx + sz * dz < 0) { sx = -sx; sz = -sz; }
	return { x: r.pos.x + sx * 2.1 + (dx / len) * 1.15, z: r.pos.z + sz * 2.1 + (dz / len) * 1.15 };
}
let lastPrey = null;
/** hey and the lost-sight grunt, each once, until the search ends or the player is 40 m clear */
let heySaid = false;
let lostSaid = false;
let hadEyes = false;
function resetVoices() {
	heySaid = false;
	lostSaid = false;
	hadEyes = false;
}
function sayHey() {
	if (heySaid) return;
	heySaid = true;
	sfx.spotted();
}
function sayLost() {
	if (lostSaid) { hadEyes = false; return; }
	lostSaid = true;
	hadEyes = false;
	sfx.alertYellow();
}
function voicesFar(player) {
	if (!heySaid && !lostSaid) return;
	let near = Infinity;
	for (const rd of raiders) {
		if (rd.dead || (rd.alert ?? 0) < 1) continue;
		const d = Math.hypot(rd.pos.x - player.pos.x, rd.pos.z - player.pos.z);
		if (d < near) near = d;
	}
	if (near > 40) resetVoices();
}
export function updateRaiders(dt, player) {
	lastPrey = player;
	frameFrustum();
	coverClaim.clear();
	let sawNow = false;
	let searchOver = false;
	if (gunWp) {
		gunWp.life -= dt;
		if (gunWp.life <= 0) {
			gunWp = null;
			for (const rd of raiders) calmShot(rd);
		}
	}
	for (const r of raiders) {
		const dx = player.pos.x - r.pos.x, dz = player.pos.z - r.pos.z, dist = Math.hypot(dx, dz);
		if (r.stormHide && !r.dead) {
			if (faunaSuspended()) { r.obj.visible = false; hideLaser(r); continue; }
			wakeRaiderStorm(r);
			if (r.stormHide) continue;
		}
		if (dist > 150 && !r.bleed && !r.stormHide) continue;
		if (r.dead) {
			r.anim.update(dt);
			r.deadT += dt;
			hideLaser(r);
			if (r.weaponObj && (r.weapon === "rifle" || r.weapon === "axe")) applyFit(r.obj, r.weaponObj, "enemy", r.weapon, "Idle", dt, true);
			continue;
		}
		r.cool -= dt;
		r.timer -= dt;
		if ((r.shotPose ?? 0) > 0) r.shotPose -= dt;
		r.routeLook = null;
		r.routeHold = false;
		if ((r.axeHit ?? 0) > 0) {
			r.axeHit -= dt;
			if (r.axeHit <= 0) {
				r.axeHit = 0;
				if (!player.inCar && Math.hypot(player.pos.x - r.pos.x, player.pos.z - r.pos.z) <= 2.3) {
					if (r.axeKind === "axe") {
						if (player.wound) player.wound(24, Math.random() < .6 ? .45 : 0, "Ucciso da un predone con l'ascia");
						else player.hurt(24, "Ucciso dai predoni");
					} else player.hurt(r.axeKind === "none" ? 7 : 12, "Ucciso dai predoni");
				}
			}
		}
		if (r.bleed > 0) {
			r.hp -= r.bleed * dt;
			r.dripT -= dt * (.6 + r.bleed * .8);
			if (r.dripT <= 0) {
				r.dripT = .35 + Math.random() * .4;
				bloodDrop(r.pos.x + (Math.random() - .5) * .3, r.pos.z + (Math.random() - .5) * .3, .05 + Math.min(.12, r.bleed * .02));
			}
			if (r.hp <= 0) { killRaider(r); continue; }
		}
		trackAim(r, player, dt);
		const gun = r.weapon === "rifle" && r.ammo > 0;
		const melee = r.weapon === "axe" || r.weapon === "none" || r.weapon === "club" || (r.weapon === "rifle" && r.ammo <= 0);
		const eye = r.pos.y + 1.55, ply = player.pos.y + 1.15;
		const los = visionClear(r.pos.x, eye, r.pos.z, player.pos.x, ply, player.pos.z);
		const cone = seenCone(r, player, los);
		const carSafe = player.inCar && !gun;
		const storm = faunaSuspended();
		const playerGun = G.held === "rifle" || G.held === "bow";
		const inCam = !offCamera(r);
		if ((r.navCool ?? 0) > 0) r.navCool = Math.max(0, r.navCool - dt);
		// a rifle opens only when it is on screen and its cone is already on the player
		const rifleLive = gun && inCam && cone && los;
		const axeLive = !gun && los && (cone || (r.alert === 2 && dist < 14));
		const saw = cone && los && r.hostile !== false && !carSafe && !storm;
		if (saw) { sawNow = true; r.eyed = true; }
		if (r.hostile !== false && (rifleLive || axeLive) && !carSafe && !storm) {
			if ((r.alert ?? 0) < 1) warnNearby(r, 30);
			if ((r.alert ?? 0) < 2) {
				r.react = r.reflex ?? 0.3;
				if (!heySaid) {
					sayHey();
					notify(gun ? "Un predone col fucile ti ha visto!" : "Predoni! Ti hanno visto.", "bad");
				}
			}
			r.alert = 2;
			r.hunt = false;
			r.onShot = false;
			r.back = false;
			r.lookT = null;
			r.seenX = player.pos.x;
			r.seenZ = player.pos.z;
			r.lose = 1.15;
			r.state = "chase";
			r.timer = 12;
		} else if (saw && (r.alert ?? 0) < 2) {
			if ((r.alert ?? 0) < 1) warnNearby(r, 30);
			r.seenX = player.pos.x;
			r.seenZ = player.pos.z;
			const far = r.searchX == null || Math.hypot(player.pos.x - r.searchX, player.pos.z - r.searchZ) > 2.5;
			if (far && !r.onShot) {
				const open = nearestOpen(player.pos.x, player.pos.z);
				r.searchX = open.x;
				r.searchZ = open.z;
			}
			if (r.fromX == null) { r.fromX = r.pos.x; r.fromZ = r.pos.z; }
			r.back = false;
			r.lookT = null;
			r.alert = 1;
			r.susT = Math.max(r.susT ?? 0, 40);
			r.hunt = false;
			r.state = "search";
		} else if (r.alert === 2 && !storm) {
			r.lose = (r.lose ?? 0.4) - dt;
			if (r.lose <= 0) beginSearch(r);
		}
		if (r.alert === 1) {
			r.susT = (r.susT ?? 4) - dt;
			if (r.susT <= 0) {
				const spotter = r.eyed;
				calmYellow(r);
				if (spotter) searchOver = true;
			}
		}
		const sees = r.alert === 2 && !carSafe && !storm;
		let want = 0, tx = r.home.x, tz = r.home.z, healing = false;
		r.holdAim = false;
		const needsCover = sees && ((melee && playerGun && !r.mad) || (gun && playerGun) || r.hp < r.maxHp * 0.98 || (r.weapon === "axe" && r.fleeHeal));
		let spot = null;
		if (needsCover) {
			if (r.coverT == null) r.coverT = G.t + Math.random() * 0.4;
			if (r.coverT <= G.t) {
				r.coverT = G.t + 0.45;
				r.cover = bestCover(r.pos.x, r.pos.z, player.pos.x, player.pos.z);
				r.hop = r.useAlt && r.cover ? advanceCover(r.pos.x, r.pos.z, player.pos.x, player.pos.z, r.cover) : null;
			}
			spot = r.cover || null;
		} else { r.cover = null; r.hop = null; }
		if (storm) {
			tx = r.pos.x - dx;
			tz = r.pos.z - dz;
			want = SPD_SPRINT;
			r.alert = Math.min(r.alert ?? 0, 1);
			r.holdAim = false;
			r.aim = 0;
		} else if (!sees) {
			r.scanYaw = null;
			if (r.alert === 1 && (r.back || r.searchX != null)) {
				if (r.fromX == null) { r.fromX = r.home.x; r.fromZ = r.home.z; }
				if (r.back) {
					r.scanYaw = null;
					const bx = r.fromX as number, bz = r.fromZ as number;
					const at = Math.hypot(bx - r.pos.x, bz - r.pos.z);
					tx = bx; tz = bz;
					want = at < 1.8 ? 0 : at > 8 ? SPD_JOG : SPD_WALK;
					if (at < 1.8) calmYellow(r);
				} else {
					const gx = r.searchX as number, gz = r.searchZ as number;
					const at = Math.hypot(gx - r.pos.x, gz - r.pos.z);
					if (at < 1.15) {
						tx = gx; tz = gz;
						want = 0;
						if (r.lookT == null) { r.lookT = 2; r.arriveYaw = r.face; }
						r.lookT -= dt;
						const u = 1 - Math.max(0, r.lookT) / 2;
						const turn = 1.05;
						let off = 0;
						if (u < 0.45) off = turn * smooth01(u / 0.45);
						else if (u < 0.9) off = turn - 2 * turn * smooth01((u - 0.45) / 0.45);
						else off = -turn * (1 - smooth01((u - 0.9) / 0.1));
						r.scanYaw = (r.arriveYaw ?? r.face) + off;
						if (r.lookT <= 0) {
							r.lookT = null;
							r.scanYaw = null;
							r.arriveYaw = null;
							r.stuckN = 0;
							if (r.route && r.route.stops.length >= 2) calmYellow(r);
							else r.back = true;
						}
					} else {
						r.lookT = null;
						tx = gx; tz = gz;
						want = at > 5 ? SPD_JOG : SPD_WALK;
					}
				}
				r.state = "search";
			} else {
				const mouth = raiderMouth(r.pos.x, r.pos.z);
				if (mouth) {
					tx = mouth.x; tz = mouth.z;
					want = Math.hypot(tx - r.pos.x, tz - r.pos.z) > 1.15 ? SPD_WALK : 0;
					r.state = "patrol";
				} else if (r.alert === 1 && r.searchX != null) {
					let gx = r.searchX, gz = r.searchZ;
					const at = Math.hypot(gx - r.pos.x, gz - r.pos.z);
					if (r.hunt) {
						if (!r.sweeping) {
							if (at > 2.2 && pathOpen(r.pos.x, r.pos.z, gx, gz)) want = at > 12 ? SPD_JOG : SPD_WALK;
							else { r.sweeping = true; r.sweepX = null; }
						}
						if (r.sweeping) {
							const going = r.sweepX != null && !r.sweepLook;
							const sd = going ? Math.hypot((r.sweepX as number) - r.pos.x, (r.sweepZ as number) - r.pos.z) : 99;
							const lost = going && !pathOpen(r.pos.x, r.pos.z, r.sweepX, r.sweepZ);
							if (r.sweepX == null || (r.sweepT ?? 0) <= 0 || (going && sd < 1.35) || lost) pickSweep(r);
							r.sweepT -= dt;
							gx = r.sweepX; gz = r.sweepZ;
							if (r.sweepLook) want = 0;
							else {
								const left = Math.hypot((gx as number) - r.pos.x, (gz as number) - r.pos.z);
								want = left < 1.2 ? 0 : left > 10 ? SPD_JOG : SPD_WALK;
							}
						}
					} else want = at > 1.2 ? SPD_WALK : 0;
					tx = gx; tz = gz;
					r.state = "search";
				} else if (r.route && r.route.stops.length >= 2 && (r.alert ?? 0) < 1) {
					const g = stepPatrol(r, dt);
					if (g) { tx = g.tx; tz = g.tz; want = g.want; }
					r.state = "patrol";
				} else if (r.seeker) {
					r.seekT = (r.seekT ?? 0) - dt;
					const arrived = r.seekX != null && Math.hypot((r.seekX as number) - r.pos.x, (r.seekZ as number) - r.pos.z) < 1.7;
					if (r.seekT <= 0 || r.seekX == null || arrived) {
						if (r.backHome) {
							let hx = r.home.x, hz = r.home.z, bd = 1e9;
							for (const o of raiders) {
								if (!o.home || o.dead) continue;
								const d = Math.hypot(o.home.x - r.pos.x, o.home.z - r.pos.z);
								if (d < bd) { bd = d; hx = o.home.x; hz = o.home.z; }
							}
							r.seekX = hx; r.seekZ = hz; r.backHome = false; r.seekT = 12;
						} else {
							let sx = r.home.x, sz = r.home.z;
							for (let n = 0; n < 8; n++) {
								const a = R() * 6.28, rad = 12 + R() * 22;
								const px = r.home.x + Math.cos(a) * rad, pz = r.home.z + Math.sin(a) * rad;
								if (navMaskOn() && !navSpawnRank('raider', px, pz)) continue;
								sx = px; sz = pz; break;
							}
							r.seekX = sx; r.seekZ = sz; r.backHome = true; r.seekT = 12;
						}
					}
					tx = r.seekX; tz = r.seekZ;
					want = Math.hypot(tx - r.pos.x, tz - r.pos.z) > 1.4 ? SPD_WALK : 0;
					r.state = "patrol";
				} else if (r.state === "idle") {
					want = 0;
					if (r.idleYaw == null) r.idleYaw = r.face || 0;
					r.scanYaw = r.idleYaw + Math.sin(G.t * 1.15) * 0.95;
					if (r.timer <= 0) { r.state = "patrol"; r.timer = 5 + R() * 4; r.scanYaw = null; r.idleYaw = null; }
				} else {
					const roam = r.roam || 4;
					const ang = Math.atan2(r.pos.x - r.home.x, r.pos.z - r.home.z);
					const ring = Math.hypot(r.pos.x - r.home.x, r.pos.z - r.home.z);
					const ahead = (ring < 0.4 ? (r.face || 0) : ang) + 0.9;
					tx = r.home.x + Math.sin(ahead) * roam;
					tz = r.home.z + Math.cos(ahead) * roam;
					want = SPD_WALK;
					r.state = "patrol";
					if (r.timer <= 0) { r.state = "idle"; r.timer = 1.3 + R() * 1.1; r.idleYaw = null; }
				}
			}
		} else {
			r.state = "chase";
			r.timer = 12;
			const wounded = r.hp < r.maxHp * 0.98;
			const low = r.hp < r.maxHp * 0.3 && (r.heals ?? 0) <= 0;
			const here = !!(spot && atSpot(r.pos.x, r.pos.z, spot, 1.05));
			const hidden = here && !los;
			if ((r.healGap ?? 0) > 0) r.healGap = Math.max(0, r.healGap - dt);
			const canHeal = (r.heals ?? 0) > 0 && wounded && hidden && dist > 3 && (r.healGap ?? 0) <= 0 && !(r.anim.busy() && !(r.anim.ones && r.anim.ones.some((o) => o.upper)));
			if (canHeal && spot) {
				want = 0;
				tx = spot.x; tz = spot.z;
				healing = true;
				if ((r.healT ?? 0) <= 0) r.healT = 2.5;
				r.healT -= dt;
				if (r.healT <= 0) {
					r.hp = Math.min(r.maxHp, r.hp + r.maxHp * 0.35);
					r.heals = (r.heals ?? 1) - 1;
					r.healT = 0;
					r.healGap = 0.45;
					healing = false;
				}
			} else if (!hidden || (r.anim.busy() && !(r.anim.ones && r.anim.ones.some((o) => o.upper)))) r.healT = 0;
			const axeFlee = r.weapon === "axe" && r.fleeHeal;
			const blind = !los && dist > 1.8 && !hidden && !axeFlee;
			if (blind) {
				r.holdAim = false;
				const sx = r.seenX != null ? r.seenX : player.pos.x;
				const sz = r.seenZ != null ? r.seenZ : player.pos.z;
				tx = sx; tz = sz;
				const ld = Math.hypot(tx - r.pos.x, tz - r.pos.z);
				want = ld < 1.2 ? SPD_WALK : SPD_JOG;
			} else if (!healing && axeFlee) {
				const cover = spot && spot.d < 14 ? spot : null;
				const off = offCamera(r);
				r.fleeT = (r.fleeT ?? 0) + dt;
				const safe = (cover && hidden) || off || (r.fleeT > 6.5 && dist > 11);
				if (!safe) {
					if (cover && !here) {
						const step = strafeToward(r, cover, player);
						tx = step.x; tz = step.z;
					} else {
						tx = r.pos.x - dx;
						tz = r.pos.z - dz;
					}
					want = SPD_SPRINT;
					r.holdAim = false;
				} else if ((r.heals ?? 0) > 0 && wounded && (r.healGap ?? 0) <= 0) {
					want = 0;
					tx = cover ? cover.x : r.pos.x;
					tz = cover ? cover.z : r.pos.z;
					healing = true;
					if ((r.healT ?? 0) <= 0) r.healT = 2.2;
					r.healT -= dt;
					if (r.healT <= 0) {
						r.hp = Math.min(r.maxHp, r.hp + r.maxHp * 0.35);
						r.heals = (r.heals ?? 1) - 1;
						r.healT = 0;
						r.healGap = 0.45;
						r.fleeHeal = false;
						r.fleeT = 0;
						r.axeYell = false;
						healing = false;
					}
				} else {
					r.fleeHeal = false;
					r.fleeT = 0;
					r.axeYell = false;
				}
			} else if (!healing && low) {
				tx = r.pos.x - dx; tz = r.pos.z - dz;
				want = dist < 18 ? SPD_SPRINT : SPD_JOG;
				r.holdAim = false;
			} else if (!healing && melee) {
				const useCover = playerGun && !r.mad && spot;
				if (useCover) {
					if ((r.flankT ?? 0) <= G.t) {
						r.flankT = G.t + 3.2;
						r.useAlt = !r.useAlt;
						r.hop = r.useAlt && spot ? advanceCover(r.pos.x, r.pos.z, player.pos.x, player.pos.z, spot) : null;
					}
					const hop = r.useAlt ? r.hop : null;
					const goal = hop || spot;
					const slot = claimCover(goal, player.pos.x, player.pos.z);
					tx = slot.owner ? goal.x : slot.x;
					tz = slot.owner ? goal.z : slot.z;
					const left = Math.hypot(tx - r.pos.x, tz - r.pos.z);
					want = left < 0.9 ? 0 : left > 7 ? SPD_SPRINT : SPD_JOG;
					if (!hop && here && dist < 7) { tx = player.pos.x; tz = player.pos.z; want = dist > 2.2 ? SPD_SPRINT : 0; }
				} else if (dist <= 2.2) {
					if (r.weapon !== "axe" && r.cool <= 0 && !player.inCar && (r.axeHit ?? 0) <= 0) {
						const scale = r.weapon === "none" ? 1.5 : 1.2;
						r.cool = 1.53 / scale;
						want = 0;
						r.anim.oneShot("Attack", .1, scale);
						r.axeHit = 0.42 / scale;
						r.axeKind = r.weapon;
					}
					if (r.weapon === "axe") {
						if (r.cool <= 0 && !player.inCar && (r.axeHit ?? 0) <= 0) swingColpo(r);
						tx = player.pos.x; tz = player.pos.z;
						want = dist > 1.15 ? SPD_WALK : 0;
					} else if ((r.axeHit ?? 0) <= 0) {
						const side = r.side || 1;
						const nx = -dz / (dist || 1), nz = dx / (dist || 1);
						tx = r.pos.x + nx * side * 1.6;
						tz = r.pos.z + nz * side * 1.6;
						want = SPD_WALK;
						if (r.cool < 0.45) r.side = -side;
					} else want = 0;
				} else {
					tx = player.pos.x; tz = player.pos.z;
					want = SPD_SPRINT;
					if (r.weapon === "axe" && r.cool <= 0 && dist < 3.6 && !player.inCar) swingColpo(r);
					if (r.weapon === "axe" && !r.axeYell && dist < 8 && (r.yellAt ?? 0) <= G.t) {
						r.axeYell = true;
						r.yellAt = G.t + 5;
						sfx.axeRush();
					}
				}
			} else if (!healing && gun) {
				const nearCover = spot && spot.d < 14 ? spot : null;
				const slot = nearCover ? claimCover(nearCover, player.pos.x, player.pos.z) : null;
				const pocket = slot || nearCover;
				const atPocket = pocket ? Math.hypot(r.pos.x - pocket.x, r.pos.z - pocket.z) < 1.05 : false;
				const aimed = !!(player.aiming && (G.held === "rifle" || G.held === "bow"));
				let distracted = false;
				if (!aimed) {
					for (const o of raiders) {
						if (o === r || o.dead || (o.alert ?? 0) < 2) continue;
						if (Math.hypot(o.pos.x - player.pos.x, o.pos.z - player.pos.z) + 1.2 < dist) { distracted = true; break; }
					}
				}
				const open = !aimed || distracted || (player.lock ?? 0) > 0.25;
				const ready = (r.react ?? 0) <= 0;
				r.holdAim = inCam && los && dist < 24 && ready;
				if (dist < 6) {
					if (pocket && !atPocket) {
						const step = strafeToward(r, pocket, player);
						tx = step.x; tz = step.z;
						want = SPD_JOG;
					} else {
						tx = r.pos.x - dx; tz = r.pos.z - dz;
						want = SPD_WALK;
					}
				} else if (pocket && !atPocket) {
					const step = strafeToward(r, pocket, player);
					tx = step.x; tz = step.z;
					want = SPD_WALK;
				} else if (atPocket && nearCover && slot?.owner && open && ready) {
					const peek = peekSide(nearCover, player.pos.x, ply, player.pos.z, eye);
					if (peek) {
						tx = peek.x; tz = peek.z;
						want = Math.hypot(r.pos.x - peek.x, r.pos.z - peek.z) < 0.4 ? 0 : SPD_WALK;
					} else { tx = pocket.x; tz = pocket.z; want = 0; }
				} else if (atPocket && pocket) {
					tx = pocket.x; tz = pocket.z;
					want = 0;
					if (!los) r.holdAim = false;
				} else if (dist > 13) {
					tx = player.pos.x; tz = player.pos.z;
					want = SPD_WALK;
				} else {
					const side = r.side || 1;
					const nx = -dz / (dist || 1), nz = dx / (dist || 1);
					tx = r.pos.x + nx * side * 2.4;
					tz = r.pos.z + nz * side * 2.4;
					want = SPD_WALK;
					r.sideT = (r.sideT ?? 1.2) - dt;
					if (r.sideT <= 0) { r.side = -side; r.sideT = 1.3 + Math.random() * 0.9; }
				}
			}
			if (!healing && gun && r.holdAim && los && !r.anim.busy()) {
				if (!r.aimNeed) r.aimNeed = playerGun ? 0.45 + Math.random() * 0.25 : 0.7 + Math.random() * 0.25;
				r.aim = (r.aim ?? 0) + dt;
				if (r.aim > r.aimNeed && (r.aimCool ?? 0) <= 0 && fireAt(r, player, dist, want >= 0.8)) {
					r.aim = 0;
					r.aimNeed = 0;
					r.aimCool = 3 + Math.random() * 0.4;
					if (spot && playerGun) r.peekHold = 0.7;
				}
			} else if (!r.holdAim) r.aim = 0;
			if ((r.aimCool ?? 0) > 0) r.aimCool -= dt;
			if ((r.react ?? 0) > 0) r.react -= dt;
			const mouth = raiderMouth(r.pos.x, r.pos.z);
			if (mouth && (r.alert ?? 0) < 2) {
				tx = mouth.x; tz = mouth.z;
				const md = Math.hypot(tx - r.pos.x, tz - r.pos.z);
				want = md > 1.15 ? Math.max(want, SPD_WALK) : 0;
				if (md < 1.3) want = 0;
			}
			if (dist > 48 || (player.inCar && dist > 12 && !gun)) {
				beginSearch(r);
				r.aim = 0;
				r.holdAim = false;
				want = 0;
			}
		}
		const upper = r.anim.ones && r.anim.ones.find((o) => o.active && o.upper);
		const upperName = upper ? (upper.a.getClip().name || '') : '';
		const upperShot = /Shoot/i.test(upperName);
		const upperAxe = /Axe/i.test(upperName);
		if (r.anim.busy() && !upper && !healing) {
			const clip = r.anim.one?.getClip()?.name || "";
			if (/Death|Attack/i.test(clip)) want = 0;
		}
		const looking = r.alert === 1 && !sees && !r.back && r.lookT != null;
		const sideBy = beside(r, tx, tz);
		if (sideBy.close && !looking && !r.routeHold) {
			tx = sideBy.x; tz = sideBy.z;
			if (want < SPD_WALK) want = SPD_WALK;
		}
		if (want > 0.4 && !looking && !r.routeHold) {
			const sep = separate(r, tx, tz);
			tx = sep.x; tz = sep.z;
		}
		let skirting = false;
		if (want > 0.15) {
			const goalX = tx, goalZ = tz;
			const pressed = aheadBlocked(r.pos.x, r.pos.z, goalX, goalZ);
			const wayShut = !!blockingCol(r.pos.x, r.pos.z, goalX, goalZ) || (navMaskOn() && navLineBlocked("raider", r.pos.x, r.pos.z, goalX, goalZ));
			if (pressed) {
				const keep = r.skirtX != null && Math.hypot((r.skirtX as number) - r.pos.x, (r.skirtZ as number) - r.pos.z) > 0.75 && !blockingCol(r.pos.x, r.pos.z, r.skirtX, r.skirtZ);
				if (!keep) {
					const slip = slipOff(r.pos.x, r.pos.z, goalX, goalZ);
					if (slip) { r.skirtX = slip.x; r.skirtZ = slip.z; }
					else if (r.skirtX != null && blockingCol(r.pos.x, r.pos.z, r.skirtX, r.skirtZ)) r.skirtX = null;
				}
				if (r.skirtX != null) {
					tx = r.skirtX; tz = r.skirtZ; skirting = true;
					want = Math.min(want, SPD_WALK);
				}
			} else if (!wayShut) r.skirtX = null;
			else {
				const at = r.skirtX == null ? 99 : Math.hypot((r.skirtX as number) - r.pos.x, (r.skirtZ as number) - r.pos.z);
				const stale = r.skirtX == null || at < 1.15 || !!blockingCol(r.pos.x, r.pos.z, r.skirtX, r.skirtZ);
				if (stale) {
					const side = skirt(r.pos.x, r.pos.z, goalX, goalZ);
					if (side) { r.skirtX = side.x; r.skirtZ = side.z; }
				}
				if (r.skirtX != null) { tx = r.skirtX; tz = r.skirtZ; skirting = true; }
			}
		}
		const prevFace = r.face ?? r.heading;
		const ox = r.pos.x, oz = r.pos.z;
		if ((r.alert ?? 0) > 0 || sees) { r.routeLook = null; r.routeHold = false; }
		const goalD = Math.hypot(tx - r.pos.x, tz - r.pos.z);
		if (want > 0 && goalD < 1.45) want *= Math.max(0, (goalD - 0.2) / 1.25);
		const cruise = r.cruise || 0;
		const flinchLeft = r.flinch ?? 0;
		if (flinchLeft > 0) r.flinch = flinchLeft - dt;
		const rate = (flinchLeft > 0 ? 18 : (want > cruise ? 6.4 : want < 0.05 ? 14 : 8.2)) * dt;
		r.cruise = flinchLeft > 0 ? 0 : cruise + Math.max(-rate, Math.min(rate, want - cruise));
		if (r.cruise < 0.05) r.cruise = 0;
		const desired = goalD > 0.35 ? Math.atan2(tx - r.pos.x, tz - r.pos.z) : prevFace;
		const goalNearPlayer = Math.hypot(tx - player.pos.x, tz - player.pos.z) < 2.5;
		const follow = !skirting && sees && goalNearPlayer && r.cruise > 0.25 && navLineBlocked("raider", r.pos.x, r.pos.z, tx, tz);
		const steppedR = agentSteer.step(r, {
			kind: "raider", heading: desired, wishSpeed: r.cruise, dt, radius: .35, footOffset: 0,
			pressing: r.cruise > .2, followFlow: follow,
		});
		const travelR = agentSteer.commit(r, "raider", ox, oz, dt, r.cruise > .2, .35);
		pushOffTrunks(r.pos, 0.35);
		shoveAllies(r);
		const movedR = Math.hypot(r.pos.x - ox, r.pos.z - oz);
		if (!sees && r.alert === 1 && want > 0.35 && movedR < 0.012) {
			r.stall = (r.stall || 0) + dt;
			if (r.stall > 0.4) {
				r.stall = 0;
				r.stuckN = (r.stuckN || 0) + 1;
				const side = r.stuckN % 2 ? 1 : -1;
				const hx = tx - ox, hz = tz - oz;
				const n = Math.hypot(hx, hz) || 1;
				r.skirtX = r.pos.x + (-hz / n) * side * 2.6;
				r.skirtZ = r.pos.z + (hx / n) * side * 2.6;
				r.skirtT = 1.2;
				r.cruise = SPD_WALK;
				if (r.stuckN >= 4) {
					r.stuckN = 0;
					if (!r.back) { r.back = true; r.lookT = null; r.scanYaw = null; }
					else calmYellow(r);
				}
			}
		} else if (r.cruise > 0.2 && movedR < 0.012) {
			r.stall = (r.stall || 0) + dt;
			if (r.stall > 0.22) {
				r.stall = 0;
				r.slipFlip = -(r.slipFlip || 1);
				const hx = tx - r.pos.x, hz = tz - r.pos.z;
				const n = Math.hypot(hx, hz) || 1;
				const sx = (-hz / n) * r.slipFlip, sz = (hx / n) * r.slipFlip;
				const px = r.pos.x + sx * 2.6, pz = r.pos.z + sz * 2.6;
				if (!blockingCol(r.pos.x, r.pos.z, px, pz) && (!navMaskOn() || navSpawnRank('raider', px, pz) !== 0)) {
					r.skirtX = px; r.skirtZ = pz;
				} else {
					r.skirtX = r.pos.x - (hx / n) * 1.6;
					r.skirtZ = r.pos.z - (hz / n) * 1.6;
				}
				r.cruise = SPD_WALK;
			}
		} else r.stall = 0;
		const stuckR = navRedStuck(r, "raider", r.pos.x, r.pos.z, dt, movedR, follow && r.cruise > 1);
		if (stuckR === "giveup") {
			r.navCool = 6;
			r.state = "patrol";
			r.timer = 4;
			r.aim = 0;
		}
		settleAgentY(r.pos, dt, 0, 0, false);
		if (r.holdAim) r.aimPose = 0.24;
		else r.aimPose = Math.max(0, (r.aimPose || 0) - dt);
		const aiming = gun && !healing && (r.holdAim || (sees && r.aimPose > 0));
		if (r.routeLook != null && !sees && (r.alert ?? 0) < 1) r.face = yawStep(prevFace, r.routeLook, dt, 0.62);
		else if (r.routeHold && !sees && (r.alert ?? 0) < 1) r.face = prevFace;
		else if (r.scanYaw != null && !sees) r.face = yawStep(prevFace, r.scanYaw, dt, 2.4);
		else if (gun && (r.alert ?? 0) >= 2 && (aiming || (r.shotPose ?? 0) > 0) && r.aimAt) {
			const aimYaw = Math.atan2(r.aimAt.x - r.pos.x, r.aimAt.z - r.pos.z);
			r.aimYaw = aimYaw;
			const step = dt > 1e-4 ? movedR / dt : 0;
			if (step >= 0.08 && movedR > 1e-4) {
				const mx = (r.pos.x - ox) / movedR, mz = (r.pos.z - oz) / movedR;
				const ax = Math.sin(aimYaw), az = Math.cos(aimYaw);
				const forwardDot = mx * ax + mz * az;
				r.aimBack = forwardDot < -0.15;
				const want = r.aimBack ? Math.atan2(-mx, -mz) : Math.atan2(mx, mz);
				const off = THREE.MathUtils.clamp(angleDiff(aimYaw, want), -AIM_LEG_LIM, AIM_LEG_LIM);
				r.face += angleDiff(r.face, aimYaw + off) * (1 - Math.exp(-dt * 8));
			} else {
				r.aimBack = false;
				r.face += angleDiff(r.face, aimYaw) * (1 - Math.exp(-dt * 8));
			}
		}
		else if (movedR > 0.07) r.face = yawStep(prevFace, Math.atan2(r.pos.x - ox, r.pos.z - oz), dt, 8);
		else if (r.cruise > 0.4 && movedR < 0.02) r.face = prevFace;
		else if (want < 0.15) r.face = yawStep(prevFace, desired, dt, 1.6);
		else r.face = yawStep(prevFace, desired, dt, 4);
		const aimLook = gun && (r.alert ?? 0) >= 2 && (aiming || (r.shotPose ?? 0) > 0) && r.aimYaw != null;
		r.heading = aimLook ? r.aimYaw : r.face;
		r.headYaw = r.heading;
		const yawVel = angleDiff(prevFace, r.face) / Math.max(dt, 0.001);
		const bankTo = aiming ? 0 : Math.max(-0.09, Math.min(0.09, -yawVel * 0.008));
		r.bank += (bankTo - (r.bank || 0)) * Math.min(1, dt * 4);
		if (r.obj.rotation.order !== 'YXZ') r.obj.rotation.order = 'YXZ';
		r.obj.rotation.y = r.face;
		r.obj.rotation.z = r.bank || 0;
		const movedSpd = dt > 1e-4 ? movedR / dt : 0;
		r.animSpd = (r.animSpd || 0) + (movedSpd - (r.animSpd || 0)) * (1 - Math.exp(-dt * 5));
		r.speed += (r.animSpd - r.speed) * Math.min(1, dt * 4);
		const shooting = gun && !healing && (r.shotPose ?? 0) > 0;
		let pose = "Idle", skipFit = false;
		if (r.anim.busy() && !upper && !shooting) {
			dropAimUpper(r.anim);
			const shot = r.anim.one?.getClip()?.name || "";
			if (/Shoot/i.test(shot)) pose = "Shoot";
			else if (/Axe/i.test(shot)) pose = "Axe";
			else if (/Attack/i.test(shot)) pose = "Attack";
			else if (/Hit/i.test(shot) || /Death/i.test(shot)) skipFit = true;
		} else if (healing) {
			pose = raiderMove(r.anim, r, 0);
		} else if (aiming || shooting) {
			const legSpd = gun && (r.alert ?? 0) >= 2 ? movedSpd : r.animSpd;
			if (r.anim.acts.Aim) pose = raiderAim(r.anim, r, legSpd, shooting);
			else pose = raiderMove(r.anim, r, r.animSpd);
			if (shooting) pose = "Shoot";
			else if (r.aimMove || (r.animSpd ?? 0) >= 0.35) pose = "AimWalk";
			else pose = "Aim";
		} else {
			pose = raiderMove(r.anim, r, r.animSpd);
		}
		if (upperShot) pose = "Shoot";
		r.anim.update(dt);
		if (r.weaponObj && (r.weapon === "rifle" || r.weapon === "axe") && !skipFit) {
			const names = r.weapon === "rifle" ? ENEMY_RIFLE_ANIMS : ENEMY_AXE_ANIMS;
			if (!upperAxe && pose !== "Attack" && !(names as readonly string[]).includes(pose)) pose = dominantClip(r.anim, names, "Idle");
			const savedShot = pose === "Shoot";
			const liveClip = pose === "Attack" || (pose === "Axe" && !upperAxe);
			applyFit(r.obj, r.weaponObj, "enemy", r.weapon, upperAxe ? "Axe" : pose, dt, liveClip, savedShot, upperAxe);
		}
		const omni = gun && (r.alert ?? 0) >= 2 && (aiming || shooting) && movedSpd >= 0.08;
		if (r.weapon === "rifle" || Math.abs(r.torsoYaw || 0) > 1e-4) aimTorso(r, dt, omni);
		if (storm && offCamera(r) && dist > 14) {
			r.stormHide = true;
			r.obj.visible = false;
			hideLaser(r);
		} else if (aiming || upperShot || shooting) paintLaser(r, player, pose);
		else hideLaser(r);
		r.stepD += movedR;
		if (r.stepD > .75 && movedR > 0.01) {
			r.stepD = 0;
			stamp(r.pos.x, r.pos.z, .3, .9);
			if (travelR.actual > 2.2 && snowThick(r.pos.x, r.pos.z) > .14) tossClumps(r.pos.x, r.pos.z, r.heading, 1, .7, Math.random() < .5 ? 1 : -1);
			G.tracks.add(r.pos.x, r.pos.z, r.heading, 0, .3, .42, .5);
		}
		if (R() < dt * .3) breath(r.pos.x + Math.sin(r.heading) * .25, r.pos.y + 1.65, r.pos.z + Math.cos(r.heading) * .25, r.heading);
	}
	if (hadEyes && !sawNow) sayLost();
	else if (sawNow) hadEyes = true;
	if (searchOver && !sawNow) resetVoices();
	voicesFar(player);
}


export type Weapon = 'rifle' | 'axe' | 'club' | 'none';
export type AType = 'rabbit' | 'deer' | 'boar' | 'wolf' | 'bear';
export type Raider = any;
export type Animal = any;
