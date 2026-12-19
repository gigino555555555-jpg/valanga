// @ts-nocheck
import * as THREE from 'three';
import { G, notify } from './state';
import { heightAt, POI, PLAY, MAPK, normalAt, snowThick, waterDepth } from './terrain';
import { navMaskOn, navSpawnRank, navOffCamera, navLineBlocked, navFlowAt, navChase, navMayChase, navShoreDir, navRedStuck, navForbiddenAt, NAV_FAR } from './nav';
import { agentSteer, settleAgentY, getWalkableSurfaceY, matchIdleClip, pinIdleFrame } from './steer';
import { applyFit, dominantClip, ENEMY_AXE_ANIMS, ENEMY_RIFLE_ANIMS, hasGrip } from './gear';
import { spawnChar, gltfs, clips, Anim, findBone, makeRifleMesh, makeAxeMesh } from './models';
import { blocked, query, moveCircle } from './collide';
import { bloodDrop, bloodPool } from './blood';
import { angleDiff, clamp, mulberry32 } from './util';
import { sfx } from './audio';
import { fires } from './entities';
import { spots } from './world';
import { stamp, tossClumps } from './snowlayer';
import { buildWolf, armWolf, stepWolf, directPack, noteWolfDeath, noteWolfHit, dropWolf } from './wolf';
import { faunaSuspended } from './blizzard';
import { trunkBlocks, inVision, nearestSpot, refreshSpot, treePeek, spotBand, raidMouths, nearestHide, pushOffTrunks, applyCoverPose } from './cover';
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
export const animals: any[] = [];
export function spawnAnimal(type, x, z) {
	const c = ACFG[type];
	let obj = null;
	let wanim = null;
	if (type === "wolf") {
		const built = buildWolf();
		if (built) {
			obj = built.obj;
			wanim = built.wanim;
			obj.scale.setScalar(0.92);
		}
	}
	if (!obj) {
		obj = spawnChar(type);
		obj.scale.setScalar(c.scale);
	}
	G.scene.add(obj);
	let anim = null;
	const g = gltfs[type];
	if (!wanim && g && g.animations.length) {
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
	a.hitFlash = .2;
	bloodPuff(a.pos.x, a.pos.y + .5 * ACFG[a.type].scale * .5, a.pos.z);
	if (a.hp <= 0) {
		a.dead = true;
		a.state = "dead";
		a.timer = 0;
		if (zoneOrBleed(a)) bloodPool(a.pos.x, a.pos.z, .4 + ACFG[a.type].scale * .25);
		if (a.anim) a.anim.mixer.timeScale = 0;
		if (a.type === "wolf") sfx.wolfDie();
		if (a.wanim) noteWolfDeath(a);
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
	sfx.howl(1.5);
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
/** shared AI for animals; player is passed as target */
export function updateAnimals(dt, player) {
	frameFrustum();
	directPack(dt, animals, { pos: player.pos, heading: player.heading, torch: !!player.torch, inCar: !!player.inCar });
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
		if (a.anim) a.anim.update(dt * (a.dead ? 0 : 1));
		if (a.dead) {
			a.timer += dt;
			if (a.wanim) a.wanim.update(dt);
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
		a.hitFlash -= dt;
		if (a.wanim) {
			if (storm) { a.stormRun = true; a.state = "flee"; a.timer = 1e6; a.atk = undefined; }
			stepWolf(a, dt, {
				pos: player.pos,
				inCar: !!player.inCar,
				torch: !!player.torch,
				heading: player.heading,
				hurt: player.hurt,
				dmg: c.dmg
			}, dist, dx, dz, !!(player.torch || fireNear(player.pos.x, player.pos.z, 8)), animals);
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
				if (a.state !== "flee" && sees && !player.inCar) {
					a.state = "flee";
					a.timer = 5 + R() * 3;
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
							sfx.wolfAttack();
						}
						if (a.timer <= 0) a.timer = 1 + R() * 2;
					}
				}
				// howl now and then
				if (a.state !== "lunge" && a.state !== "flee" && R() < dt * .01) sfx.wolfCircle();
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
		healT: 0,
		alert: 0,
		seeker: Math.random() < .15,
		mad: (weapon === 'axe') && Math.random() < .2,
		coverPose: null as string | null,
		spotCool: 0,
		spotKind: '',
		spotTree: -1,
		spotZone: null,
		peekOut: false,
		peekT: 1,
		peekSide: 1,
		aimNeed: 0,
		seekPt: null as { x: number; z: number } | null
	};
	raiders.push(r);
	return r;
}
export function removeRaider(r) {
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
export function damageRaider(r, dmg, zone) {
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
	r.healT = 0;
	r.barT = G.t;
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
export function alertRaiders(x, z, rad) {
	for (const rd of raiders) if (!rd.dead && Math.hypot(rd.pos.x - x, rd.pos.z - z) < rad) {
		rd.hostile = true;
		rd.state = "chase";
		rd.timer = 20;
	}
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
function fireAt(r, player, dist) {
	r.ammo--;
	const fx = Math.sin(r.heading), fz = Math.cos(r.heading);
	const mx = r.pos.x + fx * .9, mz = r.pos.z + fz * .9, my = r.pos.y + 1.4;
	sfx.shot();
	if (dist < 25) G.shake = Math.max(G.shake, .25);
	r.anim.oneShot("Shoot", .05, 1);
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
	const p = THREE.MathUtils.clamp(.92 - dist * .013 - moving * .3 - (night ? .18 : 0) - G.weather.fog * .15, .12, .92);
	alertRaiders(r.pos.x, r.pos.z, 40);
	if (player.inCar) return;
	if (Math.random() > p) {
		// the round cracks past and kicks up snow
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
	if (trunkBlocks(r.pos.x, r.pos.z, player.pos.x, player.pos.z)) return;
	if (player.wound) player.wound(zone === "head" ? 95 : zone === "body" ? 42 : 16, zone === "head" ? 3 : zone === "body" ? 1.1 : .35, "Colpito da un fucile", zone);
	else player.hurt(zone === "head" ? 95 : 40, "Colpito da un fucile");
}
function meleeSwing(r, player) {
	if (r.cool > 0 || player.inCar) return;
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
function gunClock(r, player, dist, dt, lo, hi) {
	if (r.anim.busy()) return;
	if (r.aim < 0) { r.aim += dt; return; }
	r.aim += dt;
	if (!r.aimNeed) r.aimNeed = lo + R() * (hi - lo);
	if (r.aim > r.aimNeed) {
		fireAt(r, player, dist);
		r.aim = -.63;
		r.aimNeed = lo + R() * (hi - lo);
	}
}
function holdSpot(r, player) {
	if (r.spotTree >= 0) {
		const live = refreshSpot('tree', r.spotTree, null, player.pos.x, player.pos.z);
		if (!live) { r.spotKind = ''; r.spotTree = -1; r.spotZone = null; }
	}
	if ((r.spotCool ?? 0) > 0 && r.spotKind) { r.spotCool -= 0; return; }
	const skip = R() < .35 ? r.spotTree : -1;
	const s = nearestSpot(r.pos.x, r.pos.z, player.pos.x, player.pos.z, skip);
	r.spotCool = .35;
	if (!s) { r.spotKind = ''; return; }
	r.spotKind = s.kind;
	r.spotTree = s.tree ?? -1;
	r.spotZone = s.zone ?? null;
}
function spotNow(r, player) {
	if (!r.spotKind) return null;
	return refreshSpot(r.spotKind, r.spotTree, r.spotZone, player.pos.x, player.pos.z);
}
/** where this raider should go this frame. null keeps the old chase. */
function directRaider(r, player, dist, dx, dz, dt) {
	const danger = G.held === 'rifle' || G.held === 'bow';
	if (faunaSuspended()) {
		const h = nearestHide(r.pos.x, r.pos.z);
		const d = Math.hypot(h.x - r.pos.x, h.z - r.pos.z);
		return { tx: h.x, tz: h.z, want: d < 1.5 ? 0 : 4.2, pose: null };
	}
	if (navForbiddenAt('raider', player.pos.x, player.pos.z)) {
		const mouths = raidMouths(player.pos.x, player.pos.z, G.t);
		const m = mouths.length ? mouths[Math.abs(Math.floor(r.home.x * 3 + r.home.z)) % mouths.length] : { x: r.home.x, z: r.home.z };
		const d = Math.hypot(m.x - r.pos.x, m.z - r.pos.z);
		const los = !trunkBlocks(r.pos.x, r.pos.z, player.pos.x, player.pos.z) && lineClear(r.pos.x, r.pos.z, player.pos.x, player.pos.z);
		if (r.weapon === 'rifle' && r.ammo > 0 && d < 1.6 && los && dist < 28) gunClock(r, player, dist, dt, .45, .75);
		return { tx: m.x, tz: m.z, want: d > 1.15 ? 3.3 : 0, pose: null };
	}
	if (r.state !== 'chase') {
		if (r.seeker && r.state === 'patrol') {
			if (!r.seekPt || Math.hypot(r.seekPt.x - r.pos.x, r.seekPt.z - r.pos.z) < 1.3) {
				const a = R() * 6.28, rad = 10 + R() * 12;
				let x = r.home.x + Math.cos(a) * rad, z = r.home.z + Math.sin(a) * rad;
				if (navForbiddenAt('raider', x, z)) { x = r.home.x; z = r.home.z; }
				r.seekPt = { x, z };
			}
			return { tx: r.seekPt.x, tz: r.seekPt.z, want: 1.35, pose: null };
		}
		return null;
	}
	const wounded = r.hp < r.maxHp * .92;
	const hidden = trunkBlocks(r.pos.x, r.pos.z, player.pos.x, player.pos.z) || !lineClear(r.pos.x, r.pos.z, player.pos.x, player.pos.z);
	if (r.heals > 0 && wounded && hidden && dist > 3) {
		if (r.healT <= 0) r.healT = 2.5;
		r.healT -= dt;
		if (r.healT <= 0) {
			r.hp = Math.min(r.maxHp, r.hp + r.maxHp * .35);
			r.heals--;
			r.healT = 0;
		}
		return { tx: r.pos.x, tz: r.pos.z, want: 0, pose: r.spotKind === 'zone' ? 'crouch' : null };
	}
	r.healT = 0;
	if (r.heals <= 0 && r.hp < r.maxHp * .3) {
		return { tx: r.pos.x - dx, tz: r.pos.z - dz, want: 4.4, pose: null };
	}
	const useCover = (r.weapon === 'axe' && danger && !r.mad) || (r.weapon === 'rifle' && r.ammo > 0 && danger);
	if (r.weapon === 'axe' && danger && r.mad) {
		const side = Math.sin(G.t * 1.3 + r.home.x) > 0 ? 1 : -1;
		const tx = dist <= 2.2 ? player.pos.x + (-dz / (dist || 1)) * side * 1.3 : player.pos.x;
		const tz = dist <= 2.2 ? player.pos.z + (dx / (dist || 1)) * side * 1.3 : player.pos.z;
		if (dist <= 2.2) meleeSwing(r, player);
		return { tx, tz, want: dist > 2.2 ? 4.6 : 1.25, pose: null };
	}
	if (r.weapon === 'rifle' && r.ammo > 0 && !danger) {
		let tx = player.pos.x, tz = player.pos.z, want = 0;
		if (dist < 9) { want = 3.4; tx = r.pos.x - dx; tz = r.pos.z - dz; }
		else if (dist > 16) want = 3.1;
		else {
			r.heading += angleDiff(r.heading, Math.atan2(dx, dz)) * Math.min(1, dt * 7);
			const los = dist < 6 || (lineClear(r.pos.x, r.pos.z, player.pos.x, player.pos.z) && !trunkBlocks(r.pos.x, r.pos.z, player.pos.x, player.pos.z));
			if (los) gunClock(r, player, dist, dt, .45, .75);
		}
		return { tx, tz, want, pose: null };
	}
	if (!useCover) return null;
	r.spotCool = Math.max(0, (r.spotCool ?? 0) - dt);
	if (r.spotCool <= 0 || !r.spotKind) holdSpot(r, player);
	const spot = spotNow(r, player);
	if (!spot) { r.spotKind = ''; return null; }
	if (dist < 5 && r.weapon === 'rifle') {
		return { tx: r.pos.x - dx, tz: r.pos.z - dz, want: 4.2, pose: null };
	}
	if (spot.kind === 'tree') {
		r.peekT -= dt;
		if (r.peekT <= 0) { r.peekOut = !r.peekOut; r.peekT = r.peekOut ? 1.15 : 1.5; r.peekSide = -r.peekSide || 1; }
		const peek = r.peekOut ? treePeek(spot.tree, player.pos.x, player.pos.z, r.peekSide || 1) : null;
		const dest = peek || spot;
		const d = Math.hypot(dest.x - r.pos.x, dest.z - r.pos.z);
		const los = lineClear(r.pos.x, r.pos.z, player.pos.x, player.pos.z) && !trunkBlocks(r.pos.x, r.pos.z, player.pos.x, player.pos.z);
		if (r.weapon === 'rifle' && r.peekOut && d < .55 && los) gunClock(r, player, dist, dt, .35, .55);
		if (r.weapon === 'axe' && dist <= 2.2) meleeSwing(r, player);
		return { tx: dest.x, tz: dest.z, want: d > .45 ? (r.peekOut ? 1.35 : 4.2) : 0, pose: null };
	}
	const bands = [];
	if (spot.zone?.leanL !== false) bands.push('L');
	if (spot.zone?.leanR !== false) bands.push('R');
	if (spot.zone?.rise !== false) bands.push('C');
	if (!bands.length) bands.push('C');
	const band = bands[Math.abs(Math.floor(G.t / 3.2 + r.home.x)) % bands.length];
	const at = spotBand(spot, band);
	const d = Math.hypot(at.x - r.pos.x, at.z - r.pos.z);
	const settled = d < .5;
	const los = lineClear(r.pos.x, r.pos.z, player.pos.x, player.pos.z) && !trunkBlocks(r.pos.x, r.pos.z, player.pos.x, player.pos.z);
	if (r.weapon === 'rifle' && settled && los) gunClock(r, player, dist, dt, .4, .65);
	if (r.weapon === 'axe' && dist <= 2.2) meleeSwing(r, player);
	const pose = !settled ? 'crouch' : band === 'L' ? 'leanL' : band === 'R' ? 'leanR' : null;
	return { tx: at.x, tz: at.z, want: settled ? 0 : 3.6, pose };
}
export function updateRaiders(dt, player) {
	for (const r of raiders) {
		const dx = player.pos.x - r.pos.x, dz = player.pos.z - r.pos.z, dist = Math.hypot(dx, dz);
		if (dist > 150 && !r.bleed) continue;
		r.anim.update(dt);
		if (r.dead) {
			r.deadT += dt;
			if (r.weaponObj && (r.weapon === "rifle" || r.weapon === "axe")) applyFit(r.obj, r.weaponObj, "enemy", r.weapon, "Idle", dt);
			continue;
		}
		r.cool -= dt;
		r.timer -= dt;
		// bleeding: drops on the snow, strength draining away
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
		if ((r.navCool ?? 0) > 0) r.navCool = Math.max(0, r.navCool - dt);
		const shotBlocked = trunkBlocks(r.pos.x, r.pos.z, player.pos.x, player.pos.z);
		const los = dist < 6 || (lineClear(r.pos.x, r.pos.z, player.pos.x, player.pos.z) && !shotBlocked);
		const cone = inVision(r.pos.x, r.pos.z, r.heading, player.pos.x, player.pos.z);
		if (r.state !== "chase") {
			if (r.hostile && cone && los && !(player.inCar && !gun)) {
				r.state = "chase";
				r.timer = 15;
				r.aim = -.2;
				r.alert = 2;
				sfx.shout();
				notify(gun ? "Un predone col fucile ti ha visto!" : "Predoni! Ti hanno visto.", "bad");
			} else r.alert = cone ? 1 : 0;
		} else r.alert = 2;
		const seesRaw = r.state === "chase" && r.hostile && dist < sight && los;
		const river = navLineBlocked("raider", r.pos.x, r.pos.z, player.pos.x, player.pos.z);
		const flowR = river ? navFlowAt("raider", r.pos.x, r.pos.z) : null;
		const impossible = !!river && (!flowR || flowR.dist >= NAV_FAR || (flowR.x === 0 && flowR.z === 0));
		const sees = seesRaw && !impossible && (r.navCool ?? 0) <= 0;
		let want = 0, tx = r.home.x, tz = r.home.z, navPress = false;
		if (r.state === "idle") {
			if (r.timer <= 0) {
				r.state = "patrol";
				r.timer = 4 + R() * 4;
			}
		} else if (r.state === "patrol") {
			const a = (G.t * .15 + r.home.x) % 6.28;
			tx = r.home.x + Math.cos(a) * r.roam;
			tz = r.home.z + Math.sin(a) * r.roam;
			want = 1.3;
			if (r.timer <= 0) {
				r.state = "idle";
				r.timer = 3 + R() * 3;
			}
		} else if (r.state === "chase") {
			if (impossible) {
				r.navCool = 6;
				r.state = "patrol";
				r.timer = 4 + R() * 3;
				r.aim = 0;
				r.alert = 0;
			} else if (sees) r.timer = 12;
			if (dist > 45 || player.inCar && dist > 10 && !gun || r.timer <= -30) {
				r.state = "idle";
				r.aim = 0;
				r.alert = 0;
			}
		}
		const plan = directRaider(r, player, dist, dx, dz, dt);
		if (plan) {
			tx = plan.tx; tz = plan.tz; want = plan.want; r.coverPose = plan.pose;
			if (r.state === "chase") r.timer = Math.max(r.timer, 8);
		} else {
			r.coverPose = null;
			if (r.state === "chase" && !impossible) {
				tx = player.pos.x;
				tz = player.pos.z;
				if (gun) {
					const clear = los;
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
						if (r.aim > 1.1 + R() * .8 && !r.anim.busy()) {
							fireAt(r, player, dist);
							r.aim = -1.6;
						}
					}
				} else {
					want = dist > 2 ? r.weapon === "axe" ? 4.6 : 4.3 : 0;
					if (dist < 1.9) meleeSwing(r, player);
				}
				if (river && flowR && want > 0.5 && !(gun && dist < 7)) {
					tx = r.pos.x + flowR.x * 4;
					tz = r.pos.z + flowR.z * 4;
					navPress = true;
				}
			}
		}
		if (r.anim.busy()) want = 0;
		const ddx = tx - r.pos.x, ddz = tz - r.pos.z;
		if (Math.hypot(ddx, ddz) > .4 && want > 0) r.heading += angleDiff(r.heading, Math.atan2(ddx, ddz)) * Math.min(1, dt * 6);
		else if (Math.hypot(ddx, ddz) <= .4) want = 0;
		if (r.state === "chase" && dist < 2.2) r.heading += angleDiff(r.heading, Math.atan2(dx, dz)) * Math.min(1, dt * 8);
		else if (r.alert === 1) r.heading += angleDiff(r.heading, Math.atan2(dx, dz)) * Math.min(1, dt * 1.4);
		if (!(r.heals <= 0 && r.hp < r.maxHp * .3) && r.hp < r.maxHp * .35) want *= .6;
		r.speed += (want - r.speed) * Math.min(1, dt * 5);
		const px = r.pos.x, pz = r.pos.z;
		const steppedR = agentSteer.step(r, {
			kind: "raider", heading: r.heading, wishSpeed: r.speed, dt, radius: .35, footOffset: 0,
			pressing: want > .2, followFlow: navPress,
		});
		r.heading = steppedR.heading;
		const travelR = agentSteer.commit(r, "raider", px, pz, dt, want > .2, .35);
		const movedR = Math.hypot(r.pos.x - px, r.pos.z - pz);
		const stuckR = navRedStuck(r, "raider", r.pos.x, r.pos.z, dt, movedR, navPress && r.speed > 1);
		if (stuckR === "giveup") {
			r.navCool = 6;
			r.state = "patrol";
			r.timer = 4;
			r.aim = 0;
		} else if (stuckR === "slide") {
			const shore = navShoreDir("raider", r.pos.x, r.pos.z);
			if (shore && shore.dist < NAV_FAR && (shore.x || shore.z)) {
				const nx = r.pos.x + shore.x * 0.35, nz = r.pos.z + shore.z * 0.35;
				if (!navLineBlocked("raider", r.pos.x, r.pos.z, nx, nz)) {
					r.pos.x = nx;
					r.pos.z = nz;
				}
			}
		}
		settleAgentY(r.pos, dt, 0, 0, false);
		pushOffTrunks(r.pos);
		r.obj.rotation.y = r.heading;
		const aiming = gun && r.state === "chase" && travelR.actual < .3 && r.aim > -1.2;
		const axeReady = r.weapon === "axe" && r.state === "chase" && dist < 2.6 && travelR.actual < .4;
		let pose = "Idle";
		if (r.anim.busy()) {
			const shot = r.anim.one?.getClip()?.name || "";
			if (/Shoot/i.test(shot)) pose = "Shoot";
			else if (/Axe/i.test(shot)) pose = "Axe";
			else if (/Attack/i.test(shot)) pose = r.weapon === "axe" && hasGrip("enemy", "axe", "Shoot") && !hasGrip("enemy", "axe", "Attack") ? "Shoot" : "Attack";
		} else if ((aiming || axeReady) && r.anim.acts.Aim) {
			r.anim.play("Aim", .2, 1);
			r.anim.acts.Aim.timeScale = 1;
			pose = "Aim";
		} else if (travelR.idle) {
			const fromGltf = matchIdleClip(gltfs.raider?.animations?.map((c) => c.name));
			const idle = fromGltf && r.anim.acts[fromGltf] ? fromGltf : matchIdleClip(Object.keys(r.anim.acts));
			if (idle && r.anim.acts[idle]) {
				r.anim.play(idle, .2, 1);
				r.anim.acts[idle].timeScale = 1;
				pose = idle === "Idle" || hasGrip("enemy", r.weapon, idle) ? idle : "Idle";
			} else pinIdleFrame(r.anim.acts[r.anim.base] || r.anim.acts.Walk || r.anim.acts.Jog);
		} else {
			const gait = travelR.actual > 2.5 ? "Jog" : "Walk";
			const speed = gait === "Jog" ? travelR.actual / 3.6 : Math.max(.7, travelR.actual / 1.4);
			r.anim.play(gait, .2, speed);
			const act = r.anim.acts[gait];
			if (act) act.timeScale = speed;
			pose = gait;
		}
		if (r.weaponObj && (r.weapon === "rifle" || r.weapon === "axe")) {
			const names = r.weapon === "rifle" ? ENEMY_RIFLE_ANIMS : ENEMY_AXE_ANIMS;
			if (!(names as readonly string[]).includes(pose)) pose = dominantClip(r.anim, names, "Idle");
			applyFit(r.obj, r.weaponObj, "enemy", r.weapon, pose, dt);
		}
		if (r.coverPose) applyCoverPose(r.obj, "raider", r.coverPose, 1, travelR.actual > .4);
		r.stepD += movedR;
		if (r.stepD > .75) {
			r.stepD = 0;
			stamp(r.pos.x, r.pos.z, .3, .9);
			if (travelR.actual > 2.2 && snowThick(r.pos.x, r.pos.z) > .14) tossClumps(r.pos.x, r.pos.z, r.heading, 1, .7, Math.random() < .5 ? 1 : -1);
			G.tracks.add(r.pos.x, r.pos.z, r.heading, 0, .3, .42, .5);
		}
		if (R() < dt * .3) breath(r.pos.x + Math.sin(r.heading) * .25, r.pos.y + 1.65, r.pos.z + Math.cos(r.heading) * .25, r.heading);
	}
}


export type Weapon = 'rifle' | 'axe' | 'club' | 'none';
export type AType = 'rabbit' | 'deer' | 'boar' | 'wolf' | 'bear';
export type Raider = any;
export type Animal = any;
