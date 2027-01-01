// @ts-nocheck
import * as THREE from 'three';
import { G, notify, STAMINA_MAX } from './state';
import { heightAt, POI, mapEdge, snowDepth, onRiver, roadAt, waterDepth, waterSurface, liftAt, terrainFaceAt, terrainMesh } from './terrain';
import { level, defaultPackFit } from './leveldata';
import { nearAxe } from './worldaxe';
import { followGear, capturePlayerBases, bowFaceYaw } from './fitbridge';
import { spawnChar, clips, Anim, findBone, makeRifleMesh, makeAxeMesh, makePackMesh, makeBowMesh, makeArrowMesh } from './models';
import { resolve, query, moveCircle } from './collide';
import { ITEMS, RECIPES, carrySize } from './items';
import { felled, buildings, setCutaway, treeAssets } from './world';
import { pickups, removePickup, logs, spawnLog, containers, fires, spawnFire, shelters, spawnShelter, snares, spawnSnare, spawnPickup } from './entities';
import { animals, damageAnimal, ACFG, raiders, damageRaider, alertRaiders, markGunshot, breath, spawnWolfPack, rollZone, executeRaider } from './actors';
import { faunaSuspended, blizzardLocksWeather } from './blizzard';
import { bloodDrop } from './blood';
import { floorAt } from './terrain';
import { car, driveCar, carReady, setLights, carIdle, layoutLogs, distToCarEdge, distToBed, BED_REACH, isTestDrive, releaseBedCrate, pushOutOfCar } from './vehicle';
import { moveAxes, take, press, inp } from './input';
import { angleDiff, clamp, smooth } from './util';
import { sfx } from './audio';
import { launchLog, stampCrate } from './physics';
import { ripple, waveY, splash } from './water';
import { gameDelta, TIME_SCALE } from './time';
import { hookLog, unhookRope, rope, ropeKind } from './rope';
import { props, takeProp, removeProp, placeKey, takenPlaces } from './custom';
import { stampOval, trailAt, surfaceY, focusSnow, tossClumps } from './snowlayer';
import { snowThick } from './terrain';
import { shackPlacing, updateShackPlace, refreshShackOffer, shackLine, shackUseR, updateShackCutaway, shackHeatKeep } from './shack';
import { shelterKeepsFire } from './shelter';
import { bulletImpact, shotTracer, clipShot } from './cover';
import { ballisticHit } from './collide';
import { firePlacing, startFirePlacing, updateFirePlace } from './fireplace';
import { pushOutOfWalls, deckAt, pushOutOfFills } from './rockwall';
import { beginGateFrame, pushGateBody, holdGateBody } from './gate';
import { caveOpen, caveSettle } from './caves';
import { climbMode, offerFace, offerCrest, offerDown, climbStart, climbDrop, updateClimb, takeClimbFall, edgeDrop } from './climb';
import { rampZone, RAMP_WALK_NY } from './ramp';
import { clipBuildingMove, buildingWalkY } from './buildings';
import { cookBusy, cookFire, beginCook, pressCook, cookHint } from './cook';
import { wolfHuntPaused, takeWolfReturn } from './wolf';
import { stillFoliage } from './foliagewind';
import { playCustomLibrary, stopCustomLibrary, customRun } from './customanims';
import { attachXray } from './xray';
import { noteOpen, openNote, survivalPhase, completeObjectiveHighlight } from './objectives';
import { repairPrompt } from './repair';
let lipHold = 0;
const noop = new Proxy({}, { get: () => () => undefined });
export const tesana = { get gameplay() {
	return window.Tesana?.gameplay ?? noop;
} };
export const P: any = {
	obj: new THREE.Group(),
	model: null,
	anim: null,
	pos: new THREE.Vector3(),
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
	promptKey: "",
	aim: new THREE.Vector3(),
	wolfT: 70,
	ice: new THREE.Vector2(),
	// body feel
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
	craftPose: false,
	turnV: 0,
	inX: 0,
	inY: 0,
	stagW: 0,
	bleed: 0,
	dripT: 0,
	bleedCause: "",
	aiming: false,
	aimHold: 0,
	warmHands: false,
	aimYaw: Math.PI * .8,
	torsoYaw: 0,
	lungeT: 0,
	lungeX: 0,
	lungeZ: 0,
	wet: 0,
	wasWet: false
};
// nat = speed (m/s) the clip was made for, off = where the left foot leads (in cycles), cyc = gait cycles inside the clip
const GAIT = {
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
const _q = new THREE.Quaternion(), _pq = new THREE.Quaternion(), _ax = new THREE.Vector3(), _v = new THREE.Vector3();
const _spark = new THREE.Vector3();
const FIRE_ANIM = 'accensione fuoco';
const WARM_ANIM = 'scaldarsi le mani';
let fireSpot: THREE.Vector3 | null = null;
let fireSparkT = 0;
let warmStill = 0;
function fireRun() {
	const run = customRun(P);
	if (!run || run.clip.name.trim().toLowerCase() !== FIRE_ANIM) return null;
	return run;
}
function handsMid(out: THREE.Vector3) {
	const L = P.bones.LeftHand, R = P.bones.RightHand;
	if (!L || !R) return null;
	L.getWorldPosition(out);
	R.getWorldPosition(_spark);
	return out.add(_spark).multiplyScalar(0.5);
}
function emitSpark(hit: boolean) {
	const mid = handsMid(_v);
	const x = mid ? mid.x : fireSpot?.x ?? P.pos.x;
	const y = mid ? mid.y : fireSpot?.y ?? P.pos.y + 1;
	const z = mid ? mid.z : fireSpot?.z ?? P.pos.z;
	const n = hit ? 22 : 6;
	for (let i = 0; i < n; i++) G.add.emit({
		x, y, z,
		vx: (Math.random() - .5) * (hit ? 1.4 : .6),
		vy: .6 + Math.random() * (hit ? 1.8 : .8),
		vz: (Math.random() - .5) * (hit ? 1.4 : .6),
		grav: 5,
		max: .28 + Math.random() * .35,
		s0: hit ? .055 : .03,
		s1: .012,
		r: 1, g: .7, b: .3, a: 1, drag: 1.4
	});
	if (hit) G.smoke.emit({ x, y: y + .04, z, vy: .35, max: .7, s0: .06, s1: .22, r: .75, g: .75, b: .75, a: .28, drag: 1 });
}
function stepFireSpark(dt: number) {
	const run = fireRun();
	if (!run || run.phase === 'out') return;
	fireSparkT -= dt;
	if (fireSparkT > 0) return;
	fireSparkT = 0.07;
	if (!handsMid(_v)) return;
	G.add.emit({
		x: _v.x, y: _v.y, z: _v.z,
		vx: (Math.random() - .5) * .35,
		vy: .25 + Math.random() * .45,
		vz: (Math.random() - .5) * .35,
		grav: 1.8, max: .18 + Math.random() * .12,
		s0: .03, s1: .008,
		r: 1, g: .62, b: .22, a: .85, drag: 1.5
	});
}
function pinFireFacing() {
	const run = customRun(P);
	if (!run || run.phase === 'out' || run.clip.facingMode === 'keep' || !run.target) return;
	const t = run.target;
	let x: number, z: number;
	if (t instanceof THREE.Object3D) {
		t.getWorldPosition(_spark);
		x = _spark.x; z = _spark.z;
	} else {
		x = t.x; z = t.z;
	}
	const dx = x - P.pos.x, dz = z - P.pos.z;
	if (dx * dx + dz * dz < 0.04) return;
	let want = Math.atan2(dx, dz) + THREE.MathUtils.degToRad(run.clip.facingYawOffset || 0);
	if (run.clip.facingMode === 'backToTarget') want += Math.PI;
	P.heading = want;
}
function litFireNear() {
	let best: { pos: THREE.Vector3 } | null = null, bd = 1;
	for (const f of fires) {
		if (!f || !(f.fuel > 0) || !f.pos) continue;
		const d = Math.hypot(f.pos.x - P.pos.x, f.pos.z - P.pos.z);
		if (d <= 1 && d <= bd) { bd = d; best = f; }
	}
	return best;
}
function stepWarmHands(dt: number, mv: { x: number; y: number }) {
	const run = customRun(P);
	const warming = !!run && run.clip.name.trim().toLowerCase() === WARM_ANIM;
	const moved = Math.hypot(mv.x, mv.y) > 0.2 || P.speed > 0.55;
	const blocked = P.dead || P.inCar || climbMode() !== 'ground' || !!P.carrying || !!heldCrate || rope.on || P.craftPose || G.uiOpen !== '';
	P.warmHands = !!(warming && run);
	if (warming && run && run.phase !== 'out') {
		if (moved || blocked || !litFireNear()) stopCustomLibrary(P, 0.45);
		warmStill = 0;
		return;
	}
	if (warming || (!!run && !warming) || blocked || moved || !litFireNear()) { warmStill = 0; return; }
	if (dt > 0) warmStill += Math.min(0.05, dt);
	if (warmStill <= 1) return;
	const fire = litFireNear();
	warmStill = 0;
	if (!fire || !playCustomLibrary(P, WARM_ANIM, fire.pos)) return;
	const started = customRun(P);
	if (started) started.clip.fadeIn = 0.22;
	P.warmHands = true;
}
/** rotate a bone by a world-space axis/angle on top of the animated pose */
function rotBone(b, axis, ang) {
	if (!b || !b.parent || Math.abs(ang) < 1e-4) return;
	b.parent.getWorldQuaternion(_pq);
	_q.setFromAxisAngle(axis, ang);
	const inv = _pq.clone().invert();
	b.quaternion.premultiply(inv.multiply(_q).multiply(_pq));
}
/** locomotion blend space: idle -> walk -> jog -> sprint, gait clips share one phase */
function locomotion(s, fat) {
	const a = P.anim, st = G.stats;
	if (P.forceBase) {
		if (a.acts.Walk) a.acts.Walk.aimDrive = false;
		const up = a.uppers?.Aim;
		if (up) up.setEffectiveWeight(0);
		a.blend({ [P.forceBase]: 1 }, .35);
		a.phaseRate = 0;
		return;
	}
	const idle = G.torchLit ? "Torch" : fat > .55 || st.warmth < 20 ? "Tired" : "Idle";
	const armed = G.held === "rifle" || G.held === "axe" || G.held === "bow";
	const aimLegs = armed && P.aiming && P.speed >= .12 && a.acts.Walk && a.acts.Aim;
	if (!aimLegs && a.acts.Walk) a.acts.Walk.aimDrive = false;
	if (!aimLegs) {
		const up = a.uppers?.Aim;
		if (up) up.setEffectiveWeight(0);
	}
	if (armed && P.aiming && a.acts.Aim) {
		if (!aimLegs) {
			a.blend({ Aim: 1 }, .2);
			a.phaseRate = 0;
			return;
		}
		const dot = P.aimDot ?? 1;
		const walk = a.acts.Walk;
		walk.aimDrive = true;
		walk.clampWhenFinished = false;
		walk.setLoop(THREE.LoopRepeat, Infinity);
		walk.paused = false;
		walk.enabled = true;
		walk.timeScale = (dot < -0.15 ? -1 : 1) * (s / 1.35);
		a.phaseRate = 0;
		a.blend({ Walk: 1 }, .16);
		const up = a.upperAct("Aim");
		if (up) {
			up.setLoop(THREE.LoopRepeat, Infinity);
			up.clampWhenFinished = false;
			up.paused = false;
			up.timeScale = 1;
			up.enabled = true;
			up.play();
			up.setEffectiveWeight(0.985 / 0.015);
		}
		return;
	}
	const w = {};
	if (heldCrate || (P.carrying && !rope.on)) {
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
	// deep snow: the walk/jog become a slow, high-stepping trudge; exhaustion: an unsteady stagger
	const moving = Math.min(1, s / .5);
	const deepW = a.acts.DeepWalk ? Math.min(1, Math.max(0, ((G.snowEff ?? 0) - .42) / .14)) * moving : 0;
	const stagW = a.acts.Stagger ? Math.min(1, Math.max(0, (fat - .45) / .35)) * moving * (1 - deepW) : 0;
	P.stagW = stagW;
	const swimW = a.acts.DeepWalk && G.waterD > .7 ? Math.min(1, (G.waterD - .55) / .5) * Math.max(moving, s > .15 ? .65 : 0) : 0;
	// wading: even a slow push through a drift is the trudge, never the idle pose
	if (deepW > 0 && w[idle]) {
		const iw = w[idle] * deepW * Math.min(1, s / .35);
		w[idle] -= iw;
		w.DeepWalk = (w.DeepWalk ?? 0) + iw;
	}
	if (swimW > 0 && w[idle]) {
		const iw = w[idle] * Math.min(1, swimW);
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
		const sink = Math.min(1, (deepW + stagW) * kk + swimW);
		w[k] = wk * (1 - sink);
		if (deepW) w.DeepWalk = (w.DeepWalk ?? 0) + wk * deepW * kk;
		if (swimW) w.DeepWalk = (w.DeepWalk ?? 0) + wk * swimW;
		if (stagW) w.Stagger = (w.Stagger ?? 0) + wk * stagW * kk;
	}
	// shared cadence: each clip asks for its own cycle rate at this speed, weighted by its share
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
export function createPlayer() {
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
		"RightFoot",
		"LeftHand",
		"RightHand",
		"LeftLowerLeg",
		"RightLowerLeg",
		"LeftUpperLeg",
		"RightUpperLeg",
		"LeftUpperArm",
		"RightUpperArm"
	]) P.bones[b] = findBone(m, b);
	P.anim.guard([
		"Hips",
		"Spine",
		"Chest",
		"UpperChest",
		"Neck",
		"Head"
	].map((k) => P.bones[k]));
	const s = level.spawn;
	const x = s ? s.x : POI.start.x, z = s ? s.z : POI.start.z;
	if (s) P.heading = s.h;
	P.pos.set(x, heightAt(x, z), z);
	// held items
	const rh = findBone(m, "RightHand"), lh = findBone(m, "LeftHand");
	const inv = (b) => 1 / (b.getWorldScale(new THREE.Vector3()).x || 1);
	if (rh) {
		const axe = new THREE.Group();
		const axeModel = makeAxeMesh("held");
		if (axeModel) axe.add(axeModel);
		axe.scale.setScalar(inv(rh));
		axe.position.set(-0.004887 * inv(rh), 0.058027 * inv(rh), 0.024677 * inv(rh));
		axe.quaternion.set(0.143697, -0.079197, -0.710705, 0.684089);
		rh.add(axe);
		axe.visible = false;
		P.axe = axe;
		const rifle = new THREE.Group();
		const rifleModel = makeRifleMesh();
		if (rifleModel) rifle.add(rifleModel);
		rifle.scale.setScalar(inv(rh));
		rifle.quaternion.set(-0.079197, -0.143697, 0.684089, 0.710705);
		rifle.visible = false;
		rh.add(rifle);
		P.rifle = rifle;
		const bow = new THREE.Group();
		const bowModel = makeBowMesh();
		if (bowModel) bow.add(bowModel);
		bow.scale.setScalar(inv(rh));
		bow.visible = false;
		rh.add(bow);
		P.bow = bow;
		const arrow = new THREE.Group();
		const arrowModel = makeArrowMesh();
		if (arrowModel) arrow.add(arrowModel);
		arrow.scale.setScalar(inv(rh));
		arrow.visible = false;
		rh.add(arrow);
		P.arrow = arrow;
	}
	if (lh) {
		const t = new THREE.Group();
		const stick = new THREE.Mesh(new THREE.CylinderGeometry(.02, .025, .45, 6), new THREE.MeshStandardMaterial({ color: 5913120 }));
		stick.position.y = .1;
		t.add(stick);
		const rag = new THREE.Mesh(new THREE.CylinderGeometry(.04, .035, .1, 6), new THREE.MeshStandardMaterial({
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
	P.flame = G.lights.add(new THREE.Vector3(), 16751178, 6, 13, 1.3);
	P.flame.on = false;
	P.flame.casts = true;
	P.wakeT = 4.5;
	P.lock = 4.5;
	P.anim.oneShot("Wake", .01, .6);
	capturePlayerBases();
	ensurePack();
	syncPack();
	attachXray(P.obj, "player");
}
const tmpCols = [];
const fwd = new THREE.Vector3(), right = new THREE.Vector3(), _camF = new THREE.Vector3(), _up = new THREE.Vector3(0, 1, 0);
function camAxes() {
	const cam = G.camera;
	if (cam) cam.getWorldDirection(_camF);
	else _camF.set(-1, 0, -1);
	_camF.y = 0;
	if (_camF.lengthSq() < 1e-6) _camF.set(-1, 0, -1);
	fwd.copy(_camF).normalize();
	right.crossVectors(fwd, _up);
	if (right.lengthSq() < 1e-6) right.set(1, 0, -1);
	right.normalize();
}
export function hurt(d, cause) {
	if (P.dead || G.mode !== "play") return;
	const armor = G.worn.jacket?.id === "fur" ? .8 : 1;
	G.stats.hp -= d * armor;
	G.flash = .6;
	G.shake = .35;
	G.woundKick = 0.16;
	sfx.hurt(P);
	if (!P.inCar && P.lock <= .1) {
		P.anim.oneShot("Hit", .08, 1.4);
	}
	if (P.carrying) dropLog();
	if (G.stats.hp <= 0) die(cause);
}
/** damage from a drop, in metres. Short steps are safe. */
export function applyFallDamage(drop) {
	if (P.dead || P.inCar || !(drop > 3.2)) return;
	const dmg = Math.min(100, (drop - 3.2) * 6.5);
	hurt(dmg, "caduta");
	P.stumble = Math.min(1.3, 0.4 + drop * 0.04);
	G.shake = Math.min(1.1, 0.25 + drop * 0.05);
	if (G.stats.hp > 0) notify(dmg >= 40 ? "Caduta da troppo in alto." : "La caduta ti ha fatto male.", "bad");
}
/** a wound that bleeds (a bullet or an axe): the blow, then health running out until it is bandaged */
export function wound(d, bleed, cause, zone) {
	if (P.dead || G.mode !== "play") return;
	P.bleedCause = cause;
	G.afflict = true;
	hurt(zone === "head" ? d : d, cause);
	if (P.dead) return;
	if (bleed > 0) {
		const was = P.bleed;
		P.bleed = Math.min(4, P.bleed + bleed);
		if (was === 0) notify(P.bleed > .8 ? "Ferita grave: stai perdendo molto sangue! Usa subito una benda." : "Sei ferito e sanguini. Usa una benda.", "bad");
	}
	for (let k = 0; k < 3; k++) bloodDrop(P.pos.x + (Math.random() - .5) * .8, P.pos.z + (Math.random() - .5) * .8, .06 + Math.random() * .08);
}
export function die(cause) {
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
// ------------- inventory actions -------------
export function giveItem(id, n = 1, dur = undefined) {
	const left = G.inv.add(id, n, dur);
	if (left > 0) {
		spawnPickup(id, left, P.pos.x + .6, P.pos.z + .6, dur);
		notify("Zaino pieno: " + ITEMS[id].name + " a terra.", "bad");
	}
	if (n - left > 0) notify(`+${n - left} ${ITEMS[id].name}`, "good");
	if (id === "raw" && !G.flags.rawWarn) {
		G.flags.rawWarn = true;
		notify("L'odore della carne cruda attira i lupi. Cuocila presto.", "bad");
	}
}
export function useStack(s) {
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
export function wear(s) {
	const d = ITEMS[s.id];
	const slot = d.wear;
	const cur = G.worn[slot];
	G.inv.items.splice(G.inv.items.indexOf(s), 1);
	G.worn[slot] = s;
	if (slot === "bag" || slot === "backpack") applyCarry();
	syncPack();
	if (cur) giveItem(cur.id, cur.n || 1, cur.dur);
	notify(`Indossi: ${d.name}`, "good");
	sfx.pick();
	return true;
}
export function unwear(slot) {
	const s = G.worn[slot];
	if (!s) return;
	if (slot === "bag" || slot === "backpack") {
		G.worn[slot] = null;
		applyCarry();
		if (G.inv.add(s.id, 1, s.dur) !== 0) {
			G.worn[slot] = s;
			applyCarry();
			notify("Nessuno spazio nello zaino.", "bad");
		}
		syncPack();
		return;
	}
	if (G.inv.add(s.id, 1, s.dur) === 0) G.worn[slot] = null;
	else notify("Nessuno spazio nello zaino.", "bad");
	syncPack();
}
export function dropStack(s, from = G.inv) {
	from.items.splice(from.items.indexOf(s), 1);
	if (s.id === "axe" && G.held === "axe") setHeld("none");
	if (s.id === "rifle" && G.held === "rifle") setHeld(G.inv.count("axe") ? "axe" : "none");
	if (s.id === "bow" && G.held === "bow") setHeld(G.inv.count("rifle") ? "rifle" : G.inv.count("axe") ? "axe" : "none");
	if (s.id === "arrow" && G.held === "bow" && P.arrow) P.arrow.visible = G.inv.count("arrow") > 0;
	if (s.id === "torch" && G.torchLit && !G.inv.count("torch")) toggleTorch(false);
	const a = P.heading;
	spawnPickup(s.id, s.n, P.pos.x + Math.sin(a) * .9, P.pos.z + Math.cos(a) * .9, s.dur);
}
export function setHeld(h) {
	if (h === "rifle" && !G.inv.count("rifle")) {
		notify("Non hai un fucile.");
		return;
	}
	if (h === "axe" && !G.inv.count("axe")) {
		notify("Non hai l'ascia.");
		return;
	}
	if (h === "bow") {
		const it = G.inv.find("bow");
		if (!it || (it.dur ?? 100) <= 0) {
			notify("Non hai un arco.");
			return;
		}
	}
	G.held = h;
	if (P.axe) P.axe.visible = h === "axe";
	if (P.rifle) P.rifle.visible = h === "rifle";
	if (P.bow) P.bow.visible = h === "bow";
	if (P.arrow) P.arrow.visible = h === "bow" && G.inv.count("arrow") > 0;
}
export function toggleTorch(force = undefined) {
	const want = force ?? !G.torchLit;
	if (want) {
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
// ------------- crafting -------------
export function nearFireObj() {
	return fires.find((f) => f.fuel > 0 && f.pos.distanceTo(P.pos) < 3.2);
}
export function nearLogs(r = 7) {
	return logs.filter((l) => l.state === "ground" && l.pos.distanceTo(P.pos) < r);
}
export function canCraft(r) {
	for (const k in r.needs) if (G.inv.count(k) < r.needs[k]) return false;
	if (r.fire && !nearFireObj()) return false;
	for (const t of r.tools ?? []) if (!G.inv.count(t)) return false;
	if (r.outdoor && (G.insideB || P.inCar)) return false;
	if (r.logs && nearLogs().length < r.logs) return false;
	if (r.special === "sharpen" && (!G.inv.count("axe") || G.axeDur >= 100)) return false;
	if (r.special === "repairaxe" && !G.inv.count("axe")) return false;
	if (r.id === "cook" && cookBusy()) return false;
	if (r.place && (P.inCar || G.insideB)) return false;
	return true;
}
export function craft(r) {
	if (!canCraft(r)) return false;
	if (r.out && G.inv.freeSpot(r.out[0]) === null && !G.inv.items.some((i) => i.id === r.out[0] && i.n < ITEMS[i.id].stack)) {}
	if (r.special === "firegame") {
		for (const k in r.needs) if (G.inv.count(k) < r.needs[k]) {
			notify("Ti mancano i materiali.", "bad");
			return false;
		}
		return startFirePlacing(r.needs, (x, z) => {
			startFireGame(r.needs, x, z, () => {
				spawnFire(x, z);
				sfx.ignite();
				if (!G.flags.fire) {
					G.flags.fire = true;
					notify("Il falò arde. Avvicinati per scaldarti.", "good");
					tesana.gameplay.checkpoint({ levelId: "valle" });
				}
			});
		});
	}
	if (r.id === "cook") {
		const f = nearFireObj();
		if (!f || cookBusy() || !beginCook(f)) return false;
		for (const k in r.needs) G.inv.remove(k, r.needs[k]);
		P.wolfT = Math.min(P.wolfT, 25);
		notify("La carne è sul fuoco. Girala ogni 5 minuti.", "info");
		P.anim.oneShot("PickUp", .15, 1.2);
		P.lock = .9;
		sfx.sizzle();
		return true;
	}
	for (const k in r.needs) G.inv.remove(k, r.needs[k]);
	if (r.out) giveItem(r.out[0], r.out[1], r.out[0] === "torch" || r.out[0] === "bow" ? 100 : undefined);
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
	P.anim.oneShot(r.fire || r.place || r.id === "snow" ? "PickUp" : "Interact", .15, 1.2);
	P.lock = .9;
	sfx.craft();
	return true;
}
export { RECIPES };
export function startFireGame(cost, x, z, onSuccess) {
	for (const k in cost) if (G.inv.count(k) < cost[k]) {
		notify("Ti mancano i materiali.", "bad");
		return;
	}
	P.heading = Math.atan2(x - P.pos.x, z - P.pos.z);
	if (P.obj) P.obj.rotation.y = P.heading;
	P.speed = 0;
	fireSpot = new THREE.Vector3(x, heightAt(x, z) + .15, z);
	const posed = playCustomLibrary(P, FIRE_ANIM, fireSpot);
	P.forceBase = posed ? null : "Fix";
	window.dispatchEvent(new CustomEvent("fireGame", { detail: {
		windy: G.weather.wind,
		spark: (hit) => {
			emitSpark(!!hit);
			if (hit) sfx.chop();
			else sfx.click();
			if (!posed) P.anim.oneShot("Interact", .08, 2.2);
		},
		damp: () => {
			if (G.inv.remove("stick", 1)) notify("I rametti si inumidiscono: ne hai perso uno.", "bad");
			return G.inv.count("stick") >= (cost.stick ?? 0);
		},
		done: (ok) => {
			P.forceBase = null;
			if (posed) stopCustomLibrary(P);
			fireSpot = null;
			if (!ok) return;
			for (const k in cost) G.inv.remove(k, cost[k]);
			onSuccess();
		}
	} }));
}
function stealthVictim() {
	if (P.inCar || P.dead || climbMode() !== "ground" || !G.inv.count("axe")) return null;
	let best = null, bd = 2.1;
	for (const r of raiders) {
		if (!r || r.dead || (r.alert ?? 0) >= 2) continue;
		const d = Math.hypot(r.pos.x - P.pos.x, r.pos.z - P.pos.z);
		if (d <= bd) { bd = d; best = r; }
	}
	return best;
}
function stealthKill(r) {
	if (!r || r.dead) return;
	const prev = G.held;
	const ang = Math.atan2(r.pos.x - P.pos.x, r.pos.z - P.pos.z);
	P.heading = ang;
	if (P.obj) P.obj.rotation.y = ang;
	setHeld("axe");
	if (P.anim) P.anim.oneShot("Attack", .06, 1.35);
	P.lock = .38;
	executeRaider(r);
	if (prev && prev !== "axe") {
		P.stealthPrev = prev;
		P.stealthT = .42;
	}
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
	if (climbMode() === "climb" || climbMode() === "attach") return {
		label: "Molla la presa",
		d: -2,
		run: () => climbDrop(P)
	};
	if (climbMode() !== "ground") return null;
	// car — only within 3.2 m of the body, and nothing about it until the axe is in hand.
	// Cargo goes on or off the bed only when you are against the tail, and a crate only after the truck is repaired
	// (the editor's Prova counts too). E loads. Q unloads.
	const edge = distToCarEdge(p.x, p.z);
	const atBed = distToBed(p.x, p.z) <= BED_REACH;
	if (edge <= 3.2 && !noteOpen()) {
		const phase = survivalPhase();
		if ((G.flags.repaired || isTestDrive()) && atBed && heldCrate && car.crates.length < 6) best.push({
			label: `Carica la cassa sul cassone (${car.crates.length}/6)`,
			d: -3,
			run: loadCrate
		});
		if (phase !== "FIND_AXE") {
			if (!G.flags.noteRead && !G.flags.fire && !G.flags.repaired) best.push({
				label: "Ispeziona il mezzo",
				d: -1,
				run: () => openNote()
			});
			else {
				const kind = ropeKind();
				if (kind === "log" && atBed && car.logs.length < 6) best.push({
					label: `Carica il tronco sul cassone (${car.logs.length}/6)`,
					d: -3,
					run: loadLog
				});
				if (!kind && !P.carrying && !heldCrate) {
					if (!carReady()) best.push({
						label: repairPrompt(),
						d: edge,
						run: repairCar
					});
					else best.push({
						label: "Guida il fuoristrada",
						d: edge,
						run: enterCar
					});
				}
				if (!P.carrying && !kind) best.push({
					label: "Apri il bagagliaio",
					d: edge + .5,
					run: () => openContainer(carTrunk),
					key: "B"
				});
				if (G.flags.repaired && G.inv.count("fuel") && car.fuel < 80) best.push({
					label: "Rifornisci (tanica)",
					d: edge + .2,
					run: () => {
						G.inv.remove("fuel", 1);
						car.fuel = Math.min(100, car.fuel + 60);
						notify("Serbatoio rifornito.", "good");
					}
				});
				if (G.flags.repaired && G.inv.count("kit") && car.hp < 100) best.push({
					label: "Usa kit riparazione",
					d: edge + .2,
					run: () => {
						G.inv.remove("kit", 1);
						car.hp = Math.min(100, car.hp + 40);
						P.anim.oneShot("Fix", .2, 1);
						P.lock = 2;
					}
				});
			}
		}
	}
	if (rope.on && P.carrying) {
		best.push({
			label: "Sgancia la corda",
			d: .2,
			run: unhookRope
		});
	} else if (heldCrate) {
		best.push({
			label: "Posa la cassa",
			d: 5,
			run: dropCrate
		});
	} else if (P.carrying) {
		best.push({
			label: "Posa il tronco",
			d: 5,
			run: dropLog
		});
	} else {
		const sneak = stealthVictim();
		if (sneak) best.push({
			label: "Uccisione furtiva",
			d: -6,
			key: "F",
			run: () => stealthKill(sneak)
		});
		if (nearAxe(p.x, p.z) && level.axe) best.push({
			label: "Raccogli la tua ascia",
			d: score(level.axe.x, level.axe.z) - 1,
			run: () => {
				G.flags.gotAxe = true;
				giveItem("axe", 1);
				setHeld("axe");
				completeObjectiveHighlight("FIND_AXE");
			}
		});
		for (const pk of pickups) {
			const d = pk.pos.distanceTo(p);
			if (d < 2) best.push({
				label: `Raccogli ${ITEMS[pk.id].name}${pk.n > 1 ? " ×" + pk.n : ""}`,
				d: score(pk.pos.x, pk.pos.z),
				run: () => pickUp(pk)
			});
		}
		for (const l of logs) {
			if (l.state !== "ground") continue;
			const d = l.pos.distanceTo(p);
			if (d < 2.2) best.push({
				label: "Aggancia la corda al tronco",
				d: score(l.pos.x, l.pos.z) + .2,
				run: () => hookLog(l)
			});
		}
		const wallFace = !rope.on && !P.carrying && !heldCrate ? offerFace(p.x, p.y, p.z, P.heading) : null;
		const down = !rope.on && !P.carrying && !heldCrate ? offerDown(p.x, p.y, p.z) : null;
		const crest = !down && !rope.on && !P.carrying && !heldCrate ? offerCrest(p.x, p.y, p.z) : null;
		if (down) best.push({
			label: "Scendi",
			d: down.dist,
			run: () => climbStart(down, P)
		});
		else if (crest) best.push({
			label: "Arrampicati",
			d: crest.dist,
			run: () => climbStart(crest, P)
		});
		else if (wallFace) best.push({
			label: "Arrampica",
			d: wallFace.dist + .05,
			run: () => climbStart(wallFace, P)
		});
		for (const pr of props) {
			if (pr.taken || !pr.obj.parent) continue;
			const asItem = pr.place.pickup === true && !!pr.place.item && !!ITEMS[pr.place.item];
			const asModel = !asItem && pr.place.pickup !== false && !!pr.def.opts.pickable;
			if (!asItem && !asModel) continue;
			const d = pr.obj.position.distanceTo(p);
			if (d < 2.2) best.push({
				label: asItem ? `Raccogli ${ITEMS[pr.place.item].name}` : `Raccogli ${pr.def.name}`,
				d: score(pr.obj.position.x, pr.obj.position.z),
				run: () => asItem ? pickPlacedItem(pr) : pickProp(pr)
			});
		}
		for (const c of containers) {
			const d = c.pos.distanceTo(p);
			if (d < 2 && c.state === "ground") best.push({
				label: (c.looted ? "Apri " : "Fruga: ") + c.grid.name,
				d: score(c.pos.x, c.pos.z),
				run: () => c.looted ? openContainer(c) : startCrateOpen(c)
			});
		}
		for (const a of animals) {
			if (!a.dead || a.harvested) continue;
			const d = a.pos.distanceTo(p);
			if (d < 2.4) best.push({
				label: `Scuoia ${ACFG[a.type].name}`,
				d: score(a.pos.x, a.pos.z),
				run: () => harvest(a)
			});
		}
		for (const r of raiders) {
			if (!r.dead || r.looted) continue;
			const d = r.pos.distanceTo(p);
			if (d < 2.2) best.push({
				label: "Fruga il predone",
				d: score(r.pos.x, r.pos.z),
				run: () => lootRaider(r)
			});
		}
		for (const s of snares) {
			const d = s.pos.distanceTo(p);
			if (d < 1.8) best.push({
				label: s.caught ? "Prendi la preda dalla trappola" : "Recupera la trappola",
				d: score(s.pos.x, s.pos.z),
				run: () => takeSnare(s)
			});
		}
	}
	for (const f of fires) {
		const d = f.pos.distanceTo(p);
		if (d < 2.6 && !P.carrying) {
			if (G.inv.count("firewood") && f.fuel > 0 && !f.raider) best.push({
				label: "Alimenta Falò (+40 min)",
				d: score(f.pos.x, f.pos.z) + .3,
				run: () => {
					if (!G.inv.remove("firewood", 1)) return;
					f.fuel += 40 / 60;
					sfx.ignite();
					P.anim.oneShot("PickUp", .1, 1.6);
					P.lock = .6;
				}
			});
			if (f.fuel <= 0) best.push({
				label: "Riaccendi il fuoco (rametto + pietra)",
				d: score(f.pos.x, f.pos.z) + .3,
				run: () => {
					if (blizzardLocksWeather() && !shelterKeepsFire(f.pos.x, f.pos.y, f.pos.z)) {
						notify("Non puoi accendere il falò durante la Bufera", "bad");
						return;
					}
					if (!G.inv.count("stone") || !G.inv.count("stick")) {
						notify("Servono un rametto secco e una pietra.", "bad");
						return;
					}
					startFireGame({ stick: 1 }, f.pos.x, f.pos.z, () => {
						f.fuel = 30 / 60;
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
	}
	if (!best.length) return null;
	best.sort((a, b) => a.d - b.d);
	return best[0];
}
let carTrunk;
export function setCarTrunk() {
	carTrunk = {
		name: "car",
		grid: car.trunk,
		obj: car.obj,
		pos: car.pos,
		looted: true
	};
}
function pickPlacedItem(pr) {
	const id = pr.place.item;
	if (!id || !ITEMS[id]) return;
	giveItem(id, 1);
	pr.taken = true;
	takenPlaces.add(placeKey(pr.place));
	removeProp(pr);
	P.anim.oneShot("PickUp", .12, 1.8);
	P.lock = .55;
	sfx.pick();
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
	if (left > 0) pk.n = left;
	else removePickup(pk);
	P.anim.oneShot("PickUp", .12, 1.8);
	P.lock = .55;
	sfx.pick();
}
export function openContainer(c) {
	c.looted = true;
	window.dispatchEvent(new CustomEvent("openInv", { detail: c }));
	P.anim.oneShot("Interact", .15, 1.2);
}
const CRATE_DUR = 1.15;
let crateCh: { c: any; t: number } | null = null;
function startCrateOpen(c) {
	if (!c || c.state !== "ground") return;
	if (G.uiOpen) return;
	if (crateCh?.c === c) return;
	crateCh = { c, t: 0 };
}
function tickCrate(dt) {
	if (!crateCh) return;
	const c = crateCh.c;
	if (c.state !== "ground" || c.pos.distanceTo(P.pos) > 2.5 || G.uiOpen) { crateCh = null; return; }
	crateCh.t += dt;
	if (crateCh.t < CRATE_DUR) return;
	crateCh = null;
	openContainer(c);
}
export function worldChannel(): any {
	if (!crateCh) return null;
	const c = crateCh.c;
	return { x: c.pos.x, y: c.pos.y + 0.95, z: c.pos.z, t: Math.min(CRATE_DUR, crateCh.t), dur: CRATE_DUR, label: "APERTURA CASSA..." };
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
export function dropLog() {
	if (rope.on) {
		unhookRope();
		return;
	}
	const l = P.carrying;
	if (!l) return;
	P.carrying = null;
	l.state = "ground";
	// it slips off the shoulder in front of you and drops onto the snow (the physics lands it)
	const x = P.pos.x + Math.sin(P.heading) * .9, z = P.pos.z + Math.cos(P.heading) * .9;
	l.obj.position.set(x, Math.max(P.pos.y + 1.15, surfaceY(x, z) + .3), z);
	l.obj.rotation.set(0, P.heading + Math.PI / 2, 0, "YZX");
	launchLog(l, Math.sin(P.heading) * (.9 + P.speed * .4), .4, Math.cos(P.heading) * (.9 + P.speed * .4));
}
function loadLog() {
	const l = P.carrying;
	if (!l || car.logs.length >= 6) return;
	if (distToBed(P.pos.x, P.pos.z) > BED_REACH) return;
	unhookRope();
	l.state = "car";
	car.logs.push(l);
	layoutLogs();
	sfx.thump();
	notify(`Tronco caricato (${car.logs.length}/6)`, "good");
}
let heldCrate = null;
function carryCrate(c, msg) {
	if (!c || c.state !== "ground" || !c.loose || heldCrate || rope.on || P.carrying) return;
	heldCrate = c;
	c.state = "hands";
	if (c.col) c.col.active = false;
	sfx.thump();
	notify(msg || "Cassa in spalla.", "info");
}
function dropCrate() {
	const c = heldCrate;
	if (!c) return;
	heldCrate = null;
	c.state = "ground";
	const x = P.pos.x + Math.sin(P.heading) * 1.1, z = P.pos.z + Math.cos(P.heading) * 1.1;
	c.obj.position.set(x, surfaceY(x, z) + .02, z);
	c.obj.rotation.set(0, P.heading, 0);
	if (c.col) {
		c.col.active = true;
		moveCircle(c.col, x, z);
	}
	stampCrate(c, P.heading, .9);
}
function loadCrate() {
	const c = heldCrate;
	if (!c || car.crates.length >= 6) return;
	if (!G.flags.repaired && !isTestDrive()) return;
	if (distToBed(P.pos.x, P.pos.z) > BED_REACH) return;
	heldCrate = null;
	c.state = "bed";
	if (c.col) c.col.active = false;
	car.crates.push(c);
	layoutLogs();
	sfx.thump();
	notify(`Cassa sul cassone (${car.crates.length}/6)`, "good");
}
function unloadCrate() {
	if (distToBed(P.pos.x, P.pos.z) > BED_REACH) return;
	const c = car.crates.pop();
	if (!c) return;
	releaseBedCrate(c.obj);
	layoutLogs();
	if (heldCrate) dropCrate();
	c.state = "ground";
	c.loose = true;
	const x = P.pos.x + Math.sin(P.heading) * 1.2, z = P.pos.z + Math.cos(P.heading) * 1.2;
	c.obj.position.set(x, surfaceY(x, z) + .02, z);
	c.obj.rotation.set(0, P.heading, 0);
	carryCrate(c, `Cassa in braccio (${car.crates.length}/6)`);
}
function unloadLog() {
	if (distToBed(P.pos.x, P.pos.z) > BED_REACH) return;
	const l = car.logs.pop();
	if (!l) return;
	layoutLogs();
	const x = P.pos.x + Math.sin(P.heading) * 1.5, z = P.pos.z + Math.cos(P.heading) * 1.5;
	l.state = "ground";
	l.obj.position.set(x, surfaceY(x, z) + .2, z);
	l.obj.rotation.set(0, P.heading + Math.PI / 2, 0, "YZX");
	launchLog(l, 0, 0, 0);
	sfx.thump();
	notify(`Tronco a terra (${car.logs.length}/6)`, "good");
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
export function enterCar() {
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
export function exitCar() {
	P.inCar = false;
	car.running = false;
	car.speed = 0;
	const side = new THREE.Vector3(-1.7, 0, 0).applyAxisAngle(new THREE.Vector3(0, 1, 0), car.heading);
	const p = {
		x: car.pos.x + side.x,
		z: car.pos.z + side.z
	};
	resolve(p, .4);
	const out = pushOutOfCar(p.x, heightAt(p.x, p.z), p.z, .4);
	P.pos.set(out.x, heightAt(out.x, out.z), out.z);
	P.obj.visible = true;
}
const _aimRay = new THREE.Raycaster();
const _aimNdc = new THREE.Vector2();
const _sphere = new THREE.Sphere();
const _hitPt = new THREE.Vector3();
function pointerBlocked() {
	if (G.uiOpen) return true;
	const canvas = G.renderer?.domElement;
	if (!canvas || !inp.mouse.has) return true;
	const el = document.elementFromPoint(inp.mouse.x, inp.mouse.y);
	return !!el && el !== canvas && !canvas.contains(el);
}
function aimYawNow() {
	const dx = P.aim.x - P.pos.x, dz = P.aim.z - P.pos.z;
	if (dx * dx + dz * dz < .05) return P.heading;
	return Math.atan2(dx, dz);
}
function rayFighter() {
	const canvas = G.renderer?.domElement;
	if (!canvas || !G.camera || !inp.mouse.has) return null;
	const r = canvas.getBoundingClientRect();
	_aimNdc.set((inp.mouse.x - r.left) / r.width * 2 - 1, -((inp.mouse.y - r.top) / r.height) * 2 + 1);
	_aimRay.setFromCamera(_aimNdc, G.camera);
	let best = null, bd = 1e9;
	const test = (o, y, rad) => {
		if (!o || o.dead) return;
		_sphere.center.set(o.pos.x, (o.pos.y || P.pos.y) + y, o.pos.z);
		_sphere.radius = rad;
		const hit = _aimRay.ray.intersectSphere(_sphere, _hitPt);
		if (!hit) return;
		const d = hit.distanceTo(_aimRay.ray.origin);
		if (d < bd) {
			bd = d;
			best = o;
		}
	};
	for (const a of animals) if (!a.dead) test(a, .7, 1.05);
	for (const r of raiders) if (!r.dead) test(r, 1, 1.05);
	return best;
}
function shove(o, dist) {
	const dx = o.pos.x - P.pos.x, dz = o.pos.z - P.pos.z, l = Math.hypot(dx, dz) || 1;
	o.pos.x += dx / l * dist;
	o.pos.z += dz / l * dist;
}
function faceCursor() {
	if (pointerBlocked()) return;
	P.aimYaw = aimYawNow();
	P.heading = P.aimYaw;
	P.aimHold = .45;
}
let aimMouseX = 0, aimMouseY = 0, aimMouseOn = false;
/** steadiness 0..1 while the rifle or bow is held still. Chance starts at 8% and tops out after 0.70s. */
function stepAim(dt) {
	const armed = P.aiming && (G.held === "rifle" || G.held === "bow");
	const mdx = inp.mouse.x - aimMouseX, mdy = inp.mouse.y - aimMouseY;
	const mouseMoved = aimMouseOn && Math.hypot(mdx, mdy) > 7;
	aimMouseX = inp.mouse.x;
	aimMouseY = inp.mouse.y;
	aimMouseOn = inp.mouse.has;
	const cold = G.stats.warmth < 35;
	const cap = Math.max(0.08, (cold ? 0.24 : 0.30) + (G.skills.headshotCapBonus || 0));
	const walking = P.speed > 0.12;
	if (!armed || walking || mouseMoved) G.aim.steadiness = 0;
	else G.aim.steadiness = Math.min(1, G.aim.steadiness + dt * ((cold ? 0.65 : 1) / 0.70));
	G.aim.chance = Math.min(0.95, 0.08 + (cap - 0.08) * G.aim.steadiness + (G.skills.headshotStabilityBonus || 0));
	G.aim.blocked = armed && shotLineBlocked();
}
function kickShot(rifle) {
	G.shotKickAmp = rifle ? 0.035 : 0.020;
	G.shotKickDur = rifle ? 0.08 : 0.06;
	G.shotKick = G.shotKickDur;
}
const _carInv = new THREE.Matrix4();
const _carA = new THREE.Vector3();
const _carB = new THREE.Vector3();
function carSlab(ax, ay, az, bx, by, bz, minX, minY, minZ, maxX, maxY, maxZ) {
	const dx = bx - ax, dy = by - ay, dz = bz - az;
	let t0 = 0, t1 = 1;
	const slab = (p, d, min, max) => {
		if (Math.abs(d) < 1e-8) return p >= min && p <= max;
		let a = (min - p) / d, b = (max - p) / d;
		if (a > b) { const s = a; a = b; b = s; }
		if (a > t0) t0 = a;
		if (b < t1) t1 = b;
		return t0 <= t1;
	};
	if (!slab(ax, dx, minX, maxX) || !slab(ay, dy, minY, maxY) || !slab(az, dz, minZ, maxZ)) return null;
	const t = t0 >= 0 ? t0 : t1;
	return t >= 0 && t <= 1 ? t : null;
}
/** the off-road truck's body, in its own box. A round that meets the panels stops there. */
function vehicleAlong(ax, ay, az, bx, by, bz) {
	if (!car.obj) return null;
	car.obj.updateWorldMatrix(true, false);
	if (Math.abs(car.obj.matrixWorld.determinant()) < 1e-8) return null;
	_carInv.copy(car.obj.matrixWorld).invert();
	_carA.set(ax, ay, az).applyMatrix4(_carInv);
	_carB.set(bx, by, bz).applyMatrix4(_carInv);
	const t = carSlab(_carA.x, _carA.y, _carA.z, _carB.x, _carB.y, _carB.z, -1.12, 0.2, -2.32, 1.12, 1.85, 2.32);
	if (t == null || t < 0.04 || t > 0.98) return null;
	return { x: ax + (bx - ax) * t, y: ay + (by - ay) * t, z: az + (bz - az) * t, t };
}
/** nearest thing that actually stops a shot: a tall solid, or the truck. Logs and stones under 0.95 m do not. */
function aimStop(ax, ay, az, bx, by, bz, tMin, tMax) {
	const solid = ballisticHit(ax, ay, az, bx, by, bz, tMin, tMax, 0.95);
	const truck = vehicleAlong(ax, ay, az, bx, by, bz);
	if (truck && (!solid || truck.t < solid.t)) return truck;
	return solid;
}
/** true when a wall, standing tree, tall rock, building or the truck sits on the chest-high line. */
function shotLineBlocked() {
	const yaw = P.aimYaw || P.heading;
	const fx = Math.sin(yaw), fz = Math.cos(yaw);
	const ax = P.pos.x + fx * 0.7, ay = P.pos.y + 1.15, az = P.pos.z + fz * 0.7;
	const foe = rayFighter();
	let bx, by, bz, tmax;
	if (foe) {
		bx = foe.pos.x;
		by = (foe.pos.y || P.pos.y) + 1.15;
		bz = foe.pos.z;
		tmax = 0.9;
	} else {
		const dx = P.aim.x - ax, dz = P.aim.z - az;
		const len = Math.hypot(dx, dz);
		if (len < 1.4) return false;
		const reach = Math.min(36, len);
		bx = ax + (dx / len) * reach;
		bz = az + (dz / len) * reach;
		by = P.pos.y + 1.15;
		tmax = 0.97;
	}
	return !!aimStop(ax, ay, az, bx, by, bz, 0.15, tmax);
}
function markHit(head, rifle) {
	G.hitShake = 0.14;
	G.hitMag = head ? (rifle ? 0.42 : 0.26) : (rifle ? 0.22 : 0.12);
	G.aim.mark = head ? 0.24 : 0.18;
	sfx.hitTic(head);
	if (!head) return;
	G.aim.crit = 0.24;
	G.hitStop = 0.05;
	sfx.headshot();
}
/** same confirmation for raiders, wolves and every other animal. A short beast still rolls the aim chance: its head is not 1.35 m up. */
function landShot(target, rifle, high, scale) {
	const animal = "type" in target;
	const head = animal ? Math.random() < (G.aim.chance || 0.08) : !!high && Math.random() < (G.aim.chance || 0.08);
	const max = animal ? ACFG[target.type].hp : target.maxHp || 90;
	const power = typeof scale === "number" ? scale : 1;
	markHit(head, rifle);
	spillBlood(target, head);
	if (head) {
		if (animal) damageAnimal(target, max * power, P.pos, "head");
		else damageRaider(target, max * power, "head", true);
	} else {
		const k = rifle ? 0.55 : 0.42;
		if (animal) damageAnimal(target, max * k * power, P.pos, "body");
		else damageRaider(target, max * k * power, "body", true);
		shove(target, rifle ? 0.45 : 0.28);
	}
}
function spillBlood(o, head) {
	const y = (o.pos.y || P.pos.y) + (head ? 1.55 : 1.15);
	for (let i = 0; i < (head ? 10 : 6); i++) G.add.emit({
		x: o.pos.x, y, z: o.pos.z,
		vx: (Math.random() - .5) * (head ? 4 : 2.4),
		vy: 0.8 + Math.random() * (head ? 3 : 1.6),
		vz: (Math.random() - .5) * (head ? 4 : 2.4),
		max: head ? .28 : .18, s0: .35, s1: .05, r: .75, g: .05, b: .04, a: 1, drag: 2
	});
	for (let k = 0; k < (head ? 5 : 3); k++) bloodDrop(o.pos.x + (Math.random() - .5) * .7, o.pos.z + (Math.random() - .5) * .7, head ? .1 : .06);
}
// ------------- combat -------------
function attack() {
	if (climbMode() !== "ground") return;
	if (P.lock > 0 || heldCrate || (P.carrying && !rope.on)) return;
	const st = G.stats;
	faceCursor();
	if (G.held === "rifle") {
		shoot(rayFighter());
		return;
	}
	if (G.held === "bow") {
		looseArrow(rayFighter());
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
	const clicked = rayFighter();
	if (hasAxe && clicked) {
		const d = Math.hypot(clicked.pos.x - P.pos.x, clicked.pos.z - P.pos.z);
		if (d >= 2 && d <= 3.5) {
			const step = Math.min(d - 1.6, 1.3);
			P.lungeX = (clicked.pos.x - P.pos.x) / d * (step / .16);
			P.lungeZ = (clicked.pos.z - P.pos.z) / d * (step / .16);
			P.lungeT = .16;
		}
	}
	if (tree && hasAxe && !clicked) {
		const dur = playChop();
		P.lock = dur;
		const t = tree;
		P.pendingHit = () => chopHit(t);
		P.actT = chopHitIn;
		return;
	}
	if (hasAxe && !clicked) {
		const wood = nearestWood();
		if (wood) {
			const dur = playChop();
			P.lock = dur;
			P.pendingHit = () => wood.down ? chopDowned(wood.down) : chopLog(wood.log);
			P.actT = chopHitIn;
			return;
		}
	}
	const ka = 1 - .32 * P.fat;
	const dur = P.anim.oneShot("Attack", .12, 1.6 * ka);
	P.lock = Math.min(dur, .75 / ka);
	sfx.swing();
	const cos = Math.cos(THREE.MathUtils.degToRad(37.5));
	P.pendingHit = () => {
		const hx = Math.sin(P.heading), hz = Math.cos(P.heading);
		let hit = false;
		const smack = (o) => {
			if (!o || o.dead) return;
			const dx = o.pos.x - P.pos.x, dz = o.pos.z - P.pos.z, d = Math.hypot(dx, dz);
			if (d > 2.3 || d < .05 || (dx * hx + dz * hz) / d < cos) return;
			const dmg = hasAxe ? 22 * (.55 + .45 * G.axeDur / 100) : 6;
			if ("type" in o) damageAnimal(o, dmg, P.pos);
			else {
				damageRaider(o, dmg);
				if (hasAxe) o.bleed += .5;
			}
			shove(o, hasAxe ? .55 : .25);
			hit = true;
		};
		for (const a of animals) smack(a);
		for (const r of raiders) smack(r);
		if (!hit) return;
		if (hasAxe) G.axeDur = Math.max(0, G.axeDur - 1.2);
		sfx.hit();
		if (G.axeDur <= 0 && hasAxe) notify("L'ascia è smussata e rotta: riparala!", "bad");
	};
	P.actT = .3 / ka;
}
/** Taglio as saved on the axe in the editor. The first frames stay slow, then the swing speeds up. */
const CHOP_WIND = 0.14, CHOP_RAMP = 0.08, CHOP_SLOW = 0.75, CHOP_FAST = 2.7;
let chopElapsed = 0, chopHitIn = 0;
function chopSpeedAt(elapsed: number) {
	if (elapsed <= CHOP_WIND) return CHOP_SLOW;
	const u = Math.min(1, (elapsed - CHOP_WIND) / CHOP_RAMP);
	const e = u * u * (3 - 2 * u);
	return CHOP_SLOW + (CHOP_FAST - CHOP_SLOW) * e;
}
function chopRealFor(clip: number) {
	const windClip = CHOP_WIND * CHOP_SLOW;
	if (clip <= windClip) return clip / CHOP_SLOW;
	const d = CHOP_FAST - CHOP_SLOW;
	const rampClip = CHOP_SLOW * CHOP_RAMP + d * CHOP_RAMP * 0.5;
	let left = clip - windClip;
	if (left <= rampClip) {
		let lo = 0, hi = CHOP_RAMP;
		for (let i = 0; i < 14; i++) {
			const mid = (lo + hi) / 2, s = mid / CHOP_RAMP;
			const got = CHOP_SLOW * mid + d * CHOP_RAMP * (s * s * s - 0.5 * s * s * s * s);
			if (got < left) lo = mid; else hi = mid;
		}
		return CHOP_WIND + (lo + hi) / 2;
	}
	left -= rampClip;
	return CHOP_WIND + CHOP_RAMP + left / CHOP_FAST;
}
function stepChop(dt: number) {
	if (P.anim?.holdClip !== "Chop") return;
	const act = P.anim.acts.Chop;
	if (!act) return;
	chopElapsed += dt;
	act.timeScale = chopSpeedAt(chopElapsed);
}
function playChop() {
	const act = P.anim?.acts?.Chop;
	if (!act || !P.anim) return 0;
	const clip = act.getClip().duration;
	P.anim.crossFadeLocked("Chop", .08, false, CHOP_SLOW, true);
	act.time = 0;
	act.timeScale = CHOP_SLOW;
	chopElapsed = 0;
	chopHitIn = chopRealFor(clip * .42);
	return chopRealFor(clip);
}
function chopHit(t) {
	if (!t.alive) return;
	t.hp--;
	t.barT = G.t;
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
const falling = [];
const _fallRay = new THREE.Raycaster() as THREE.Raycaster & { firstHitOnly?: boolean };
_fallRay.firstHitOnly = true;
const _fallDown = new THREE.Vector3(0, -1, 0);
const _fallUp = new THREE.Vector3(0, 1, 0);
/** visible ground under a point of the falling trunk (terrain mesh, else the height field) */
function groundAt(x, z) {
	let y = heightAt(x, z);
	if (terrainMesh) {
		_fallRay.set(new THREE.Vector3(x, Math.max(y, 8) + 40, z), _fallDown);
		_fallRay.far = 120;
		const hit = _fallRay.intersectObject(terrainMesh, false)[0];
		if (hit) y = hit.point.y;
	}
	const slab = deckAt(x, z);
	if (slab != null && slab > y) y = slab;
	return y;
}
/** centre line of the bole: at least ground+0.38, and always above the snow blanket */
function trunkLieY(x, z, dir, len) {
	const fx = Math.sin(dir), fz = Math.cos(dir);
	let y = -1e9;
	for (let i = 0; i <= 7; i++) {
		const d = len * i / 7;
		const px = x + fx * d, pz = z + fz * d;
		const g = groundAt(px, pz);
		const snow = g + (surfaceY(px, pz) - heightAt(px, pz));
		y = Math.max(y, g + .38, snow + .16);
	}
	return y;
}
/** packed print the length of the tree — a rut, not a trench that swallows the log */
function stampFall(x, z, dir, len, s) {
	const fx = Math.sin(dir), fz = Math.cos(dir);
	const mx = x + fx * len * .5, mz = z + fz * len * .5;
	const th = snowThick(mx, mz);
	const pd = Math.max(th, .06) * .92;
	const amount = Math.min(.88, Math.max(.4, Math.min(.22, pd * .9) / pd));
	stampOval(mx, mz, dir, .34 + s * .4, len * .5, amount);
}
/** clods thrown off both sides of the bole the moment it hits the snow */
function sprayFall(x, z, dir, len) {
	const fx = Math.sin(dir), fz = Math.cos(dir);
	const n = 7;
	for (let i = 0; i <= n; i++) {
		const d = len * (i / n);
		const power = .8 + (i / n) * .5;
		tossClumps(x + fx * d, z + fz * d, dir, 2, power, 1);
		tossClumps(x + fx * d, z + fz * d, dir, 2, power * .85, -1);
	}
}
function makeCrown(geo, mat, s, axis) {
	const qFall = new THREE.Quaternion().setFromAxisAngle(axis, Math.PI / 2);
	const down = new THREE.Vector3(0, -1, 0).applyQuaternion(qFall.clone().invert()).normalize();
	const Q = new THREE.Quaternion().setFromUnitVectors(_fallUp, down);
	const outer = new THREE.Group();
	outer.name = "crown";
	outer.quaternion.copy(Q);
	outer.userData.base = s;
	outer.userData.down = down;
	const inner = new THREE.Mesh(geo, stillFoliage(mat));
	inner.quaternion.copy(Q).invert();
	inner.castShadow = true;
	inner.receiveShadow = true;
	outer.add(inner);
	return outer;
}
function settleCrown(outer, uu) {
	const s = outer.userData.base;
	const down = outer.userData.down;
	const k = 1 - .26 * uu;
	outer.scale.set(s, s * k, s);
	outer.position.set(down.x, down.y, down.z).multiplyScalar(.48 * s * uu);
}
function buildFelled(g, poplar, s, axis, uu) {
	const pine = treeAssets.pineTrunk ? { t: treeAssets.pineTrunk, tm: treeAssets.pineTrunkMat, l: treeAssets.pineLeaf, lm: treeAssets.pineLeafMat } : null;
	const parts = (poplar && treeAssets.popTrunk ? { t: treeAssets.popTrunk, tm: treeAssets.popTrunkMat, l: treeAssets.popLeaf, lm: treeAssets.popLeafMat } : null) || pine;
	if (!parts) {
		const f = new THREE.Mesh(treeAssets.foliage, stillFoliage(treeAssets.fMat));
		f.scale.setScalar(s);
		f.castShadow = true;
		g.add(f);
		return null;
	}
	const trunk = new THREE.Mesh(parts.t, stillFoliage(parts.tm));
	trunk.scale.setScalar(s);
	trunk.castShadow = true;
	trunk.receiveShadow = true;
	g.add(trunk);
	if (!parts.l) return null;
	const crown = makeCrown(parts.l, parts.lm, s, axis);
	settleCrown(crown, uu);
	g.add(crown);
	return crown;
}
function fallingTree(t) {
	const pr = t.prop;
	const dir = P.heading;
	const axis = new THREE.Vector3(Math.cos(dir), 0, -Math.sin(dir));
	const len = 9.6 * (t.s || 1);
	const y1 = trunkLieY(t.x, t.z, dir, len);
	if (pr) {
		falling.push({
			obj: pr.obj,
			t: 0,
			axis,
			tree: t,
			dir,
			q0: pr.obj.quaternion.clone(),
			prop: pr,
			y0: pr.obj.position.y,
			y1,
			crown: null
		});
		notify("Albero abbattuto!", "good");
		return;
	}
	const g = new THREE.Group();
	const s = t.s;
	const poplar = t.kind === "poplar";
	let crown = null;
	if (!t.dead) crown = buildFelled(g, poplar, s, axis, 0);
	else {
		const tr = new THREE.Mesh(treeAssets.dead || treeAssets.trunk, stillFoliage(treeAssets.dMat || treeAssets.bMat));
		tr.scale.setScalar(s);
		tr.castShadow = true;
		g.add(tr);
	}
	g.position.set(t.x, heightAt(t.x, t.z), t.z);
	G.scene.add(g);
	falling.push({
		obj: g,
		t: 0,
		axis,
		tree: t,
		dir,
		y0: g.position.y,
		y1,
		crown
	});
	notify("Albero abbattuto!", "good");
}
function updateFalling(dt) {
	for (let i = falling.length - 1; i >= 0; i--) {
		const f = falling[i];
		f.t += dt;
		const a = Math.min(Math.PI / 2, f.t * f.t * 1.6);
		const uu = a / (Math.PI / 2);
		const ease = uu * uu;
		f.obj.quaternion.setFromAxisAngle(f.axis, a);
		if (f.q0) f.obj.quaternion.multiply(f.q0);
		if (f.y1 != null) f.obj.position.y = f.y0 + (f.y1 - f.y0) * ease;
		if (f.crown) settleCrown(f.crown, ease);
		if (!f.stamped && uu >= .88) {
			f.stamped = true;
			const len = 9.6 * (f.tree.s || 1);
			stampFall(f.tree.x, f.tree.z, f.dir, len, f.tree.s || 1);
			if (!f.tree.dead && f.tree.kind !== "dead") sprayFall(f.tree.x, f.tree.z, f.dir, len);
		}
		if (a >= Math.PI / 2) {
			const tip = new THREE.Vector3(Math.sin(f.dir), 0, Math.cos(f.dir));
			const lay = f.y1 != null ? f.y1 : heightAt(f.tree.x, f.tree.z);
			for (let k = 0; k < 40; k++) {
				const d = Math.random() * 8 * f.tree.s;
				G.smoke.emit({
					x: f.tree.x + tip.x * d,
					y: lay + .35,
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
			falling.splice(i, 1);
			if (f.tree.dead) {
				if (f.prop) removeProp(f.prop);
				else G.scene.remove(f.obj);
			} else {
				if (f.prop) dropCols(f.prop);
				downed.push({
					obj: f.obj,
					prop: f.prop || null,
					x: f.tree.x,
					z: f.tree.z,
					dir: f.dir,
					s: f.tree.s,
					hp: 2,
					dead: false,
					poplar: f.tree.kind === "poplar"
				});
				notify(f.tree.kind === "poplar" ? "Pioppo a terra. Due colpi e esce 1 tronco." : f.tree.s >= 1.02 ? "Albero molto grande a terra. Due colpi e escono 3 tronchi." : f.tree.s >= 0.72 ? "Albero grande a terra. Due colpi e escono 2 tronchi." : "Albero a terra. Due colpi e esce 1 tronco.", "info");
			}
		}
	}
}
let rifleCd = 0;
function shoot(target) {
	if (rifleCd > 0) return;
	if (!G.inv.count("ammo")) {
		notify("Niente munizioni!", "bad");
		sfx.click();
		return;
	}
	G.inv.remove("ammo", 1);
	const dir = P.heading;
	P.shotPose = 0.55;
	rifleCd = .42;
	sfx.shot(0);
	kickShot(true);
	const fx = Math.sin(dir), fz = Math.cos(dir);
	const mx = P.pos.x + fx * .9, mz = P.pos.z + fz * .9, my = P.pos.y + 1.15;
	for (let i = 0; i < 4; i++) G.add.emit({
		x: mx, y: my, z: mz,
		vx: fx * 1.2 + (Math.random() - .5) * .5,
		vy: (Math.random() - .5) * .4,
		vz: fz * 1.2 + (Math.random() - .5) * .5,
		max: .08, s0: .28, s1: .05, r: 1, g: .82, b: .45, a: 1, drag: 6
	});
	for (let i = 0; i < 4; i++) G.smoke.emit({
		x: mx, y: my, z: mz,
		vx: fx * 1.1, vy: .35, vz: fz * 1.1,
		max: .7, s0: .14, s1: .55, r: .7, g: .7, b: .7, a: .32, drag: 2.4
	});
	let ex = mx + fx * 40, ey = my, ez = mz + fz * 40;
	if (target) {
		const tx = target.pos.x, ty = (target.pos.y || P.pos.y) + 1.15, tz = target.pos.z;
		const wall = aimStop(mx, my, mz, tx, ty, tz, 0.04, 0.92);
		if (wall) {
			bulletImpact(wall.x, wall.y, wall.z);
			ex = wall.x; ey = wall.y; ez = wall.z;
			target = null;
		} else { ex = tx; ey = ty; ez = tz; }
	} else {
		const wall = aimStop(mx, my, mz, mx + fx * 48, my, mz + fz * 48, 0.04, 1);
		if (wall) {
			bulletImpact(wall.x, wall.y, wall.z);
			ex = wall.x; ey = wall.y; ez = wall.z;
		}
	}
	shotTracer(mx, my, mz, ex, ey, ez);
	if (target) landShot(target, true, true);
	// everything nearby hears it
	for (const a of animals) if (!a.dead && a.pos.distanceTo(P.pos) < 60) {
		if (a.type === "rabbit" || a.type === "deer" || a.type === "wolf") {
			a.state = "flee";
			a.timer = 6;
		}
	}
	markGunshot(P.pos.x, P.pos.z);
}
const bolts: { obj: THREE.Object3D; v: THREE.Vector3; life: number; stuck: boolean; from: THREE.Vector3; goal: THREE.Vector3; flight: number; age: number; arc: number; power: number }[] = [];
const _boltX = new THREE.Vector3();
const _boltY = new THREE.Vector3();
const _boltZ = new THREE.Vector3();
function wearBow(n: number) {
	const it = G.inv.find("bow");
	if (!it) return;
	it.dur = Math.max(0, (it.dur ?? 100) - n);
	if (it.dur > 0) return;
	G.inv.remove("bow", 1);
	if (P.bow) P.bow.visible = false;
	if (P.arrow) P.arrow.visible = false;
	notify("L'arco si è spezzato. Non si ripara: bisogna farne un altro.", "bad");
	setHeld(G.inv.count("rifle") ? "rifle" : G.inv.count("axe") ? "axe" : "none");
}
function aimBolt(obj: THREE.Object3D, v: THREE.Vector3) {
	_boltX.copy(v);
	if (_boltX.lengthSq() < 1e-6) return;
	_boltX.normalize();
	_boltY.set(0, 1, 0);
	if (Math.abs(_boltX.y) > 0.92) _boltY.set(1, 0, 0);
	_boltZ.crossVectors(_boltX, _boltY).normalize();
	_boltY.crossVectors(_boltZ, _boltX).normalize();
	obj.matrix.makeBasis(_boltX, _boltY, _boltZ);
	obj.quaternion.setFromRotationMatrix(obj.matrix);
}
let bowDrawing = false;
/** 0.12 draw is 6 m and 35% damage. A full draw is 26 m, fast and flat, full damage. */
function bowProfile(charge) {
	const t = Math.max(0, Math.min(1, (charge - 0.12) / 0.88));
	return { range: 6 + 20 * t, speed: 16 + 32 * t, arc: 1.65 * (1 - t) + 0.1, power: 0.35 + 0.65 * t };
}
function stepBow(dt) {
	if (G.bowNock > 0) G.bowNock = Math.max(0, G.bowNock - dt);
	const live = G.held === "bow" && P.aiming && inp.mouse.right && !P.dead && !P.inCar && climbMode() === "ground" && G.inv.count("arrow") > 0 && !G.uiOpen;
	if (!live || G.bowNock > 0) {
		if (bowDrawing || G.bowCharge > 0) sfx.stopBowDraw();
		G.bowCharge = 0;
		G.bowFull = 0;
		G.bowShake = 0;
		bowDrawing = false;
		return;
	}
	if (!bowDrawing) {
		bowDrawing = true;
		sfx.startBowDraw();
	}
	if (G.bowCharge < 1) {
		G.bowCharge = Math.min(1, G.bowCharge + dt / 1.45);
		G.bowFull = 0;
		G.bowShake = 0;
		return;
	}
	G.bowFull += dt;
	if (G.bowFull > 3.2) {
		G.stats.stamina = Math.max(0, G.stats.stamina - 4 * dt);
		G.bowShake = Math.min(1.8, (G.bowFull - 3.2) * 0.85);
	}
}
function looseArrow(target) {
	if (rifleCd > 0) return;
	if (!inp.mouse.right || !P.aiming || G.bowCharge < 0.12) return;
	const bow = G.inv.find("bow");
	if (!bow || (bow.dur ?? 100) <= 0) {
		notify("L'arco è rotto.", "bad");
		sfx.click();
		return;
	}
	if (!G.inv.count("arrow")) {
		notify("Niente frecce.", "bad");
		sfx.click();
		if (P.arrow) P.arrow.visible = false;
		return;
	}
	const prof = bowProfile(G.bowCharge);
	const charge = G.bowCharge;
	G.inv.remove("arrow", 1);
	const from = new THREE.Vector3();
	if (P.arrow) {
		P.arrow.updateWorldMatrix(true, false);
		P.arrow.getWorldPosition(from);
	} else from.set(P.pos.x, P.pos.y + 1.35, P.pos.z);
	wearBow(6);
	if (P.arrow) P.arrow.visible = G.inv.count("arrow") > 0 && G.held === "bow";
	P.anim.oneShot("Shoot", .06, 1.15, false, true);
	rifleCd = 0.38;
	sfx.looseBow(charge);
	kickShot(false);
	P.noise = Math.max(P.noise, 3.5);
	G.bowCharge = 0;
	G.bowFull = 0;
	G.bowShake = 0;
	bowDrawing = false;
	G.bowNock = 0.38;
	const tx = target ? target.pos.x : P.aim.x;
	const ty = target ? (target.pos.y || P.pos.y) + 1.15 : P.aim.y;
	const tz = target ? target.pos.z : P.aim.z;
	const dx = tx - from.x, dy = ty - from.y, dz = tz - from.z;
	const flat = Math.hypot(dx, dz) || 0.001;
	const reach = Math.min(flat, prof.range);
	const along = reach / flat;
	let gx = from.x + dx * along, gz = from.z + dz * along;
	let gy = flat <= prof.range + 0.05 ? from.y + dy * along : heightAt(gx, gz) + 0.06;
	const wall = clipShot(from.x, from.y, from.z, gx, gy, gz, 0.05, 0.98, true, 1);
	if (wall) { gx = wall.x; gy = wall.y; gz = wall.z; }
	const goal = new THREE.Vector3(gx, gy, gz);
	const travel = Math.max(0.4, Math.hypot(goal.x - from.x, goal.z - from.z));
	const flight = Math.max(0.14, travel / prof.speed);
	const arc = flat <= prof.range + 0.05 ? prof.arc * Math.min(1, travel / prof.range) : prof.arc;
	const dir = new THREE.Vector3(goal.x - from.x, goal.y - from.y + arc, goal.z - from.z);
	if (dir.lengthSq() < 0.04) dir.set(Math.sin(P.heading), 0.05, Math.cos(P.heading));
	const obj = new THREE.Group();
	const mesh = makeArrowMesh();
	if (mesh) obj.add(mesh);
	obj.position.copy(from);
	aimBolt(obj, dir);
	G.scene.add(obj);
	bolts.push({ obj, v: dir, life: flight + 1.4, stuck: false, from, goal, flight, age: 0, arc, power: prof.power });
	for (const a of animals) if (!a.dead && a.pos.distanceTo(P.pos) < 28) {
		if (a.type === "rabbit" || a.type === "deer") { a.state = "flee"; a.timer = 3; }
	}
}
function stickBolt(b, x, y, z) {
	b.stuck = true;
	b.v.set(0, 0, 0);
	b.life = 1.15;
	b.obj.position.set(x, y, z);
}
function stepBolts(dt) {
	for (let i = bolts.length - 1; i >= 0; i--) {
		const b = bolts[i];
		b.life -= dt;
		if (b.stuck) {
			if (b.life <= 0) { G.scene.remove(b.obj); bolts.splice(i, 1); }
			continue;
		}
		b.age += dt;
		const u = Math.min(1, b.age / b.flight);
		const x0 = b.obj.position.x, y0 = b.obj.position.y, z0 = b.obj.position.z;
		const x1 = b.from.x + (b.goal.x - b.from.x) * u;
		const z1 = b.from.z + (b.goal.z - b.from.z) * u;
		const y1 = b.from.y + (b.goal.y - b.from.y) * u + Math.sin(u * Math.PI) * b.arc;
		let hit = null, hy = 1.2, hr = 0.7, hd = 1e9, ht = 1;
		const test = (o, y, rad) => {
			if (!o || o.dead) return;
			const cx = o.pos.x, cy = (o.pos.y || P.pos.y) + y, cz = o.pos.z;
			const abx = x1 - x0, aby = y1 - y0, abz = z1 - z0;
			const acx = cx - x0, acy = cy - y0, acz = cz - z0;
			const ab2 = abx * abx + aby * aby + abz * abz || 1e-6;
			let t = (acx * abx + acy * aby + acz * abz) / ab2;
			t = Math.max(0, Math.min(1, t));
			const dx = x0 + abx * t - cx, dy = y0 + aby * t - cy, dz = z0 + abz * t - cz;
			const d = Math.hypot(dx, dy, dz);
			if (d < rad && d < hd) { hd = d; hit = o; hy = y; hr = rad; ht = t; }
		};
		for (const a of animals) if (!a.dead) test(a, .75, .85);
		for (const r of raiders) if (!r.dead) test(r, 1, .9);
		const wall = aimStop(x0, y0, z0, x1, y1, z1, 0.02, 0.98);
		if (wall && (!hit || wall.t < ht)) {
			bulletImpact(wall.x, wall.y, wall.z);
			stickBolt(b, wall.x, wall.y, wall.z);
			continue;
		}
		if (hit) {
			const high = y1 > (hit.pos.y || P.pos.y) + 1.35;
			landShot(hit, false, high, b.power);
			stickBolt(b, x0 + (x1 - x0) * ht, y0 + (y1 - y0) * ht, z0 + (z1 - z0) * ht);
			continue;
		}
		const gy = heightAt(x1, z1);
		if (y1 < gy + 0.08) {
			stickBolt(b, x1, Math.max(y1, gy + 0.05), z1);
			continue;
		}
		if (u >= 1) {
			stickBolt(b, b.goal.x, b.goal.y, b.goal.z);
			continue;
		}
		b.obj.position.set(x1, y1, z1);
		b.v.set(x1 - x0, y1 - y0, z1 - z0);
		aimBolt(b.obj, b.v);
	}
}
let bowWearT = 0;
// ------------- per-frame update -------------
const _slopeN = new THREE.Vector3();
const _slopeP = new THREE.Vector3();
/** sculpted mountain flank: too steep to walk. A ramp road stays open up to 38°. Its banks never do. */
function sculptWall(x, z) {
	if (rampZone(x, z) === 'road') {
		if (!terrainFaceAt(x, z, _slopeN, _slopeP)) return false;
		return _slopeN.y < RAMP_WALK_NY;
	}
	if (rampZone(x, z) === 'bank') return true;
	if (liftAt(x, z) < 0.45) return false;
	if (!terrainFaceAt(x, z, _slopeN, _slopeP)) return false;
	return _slopeN.y < 0.82;
}
let wakeDug = false;
const WAKE_PARTS = [
	["Head", .2, .24],
	["Hips", .34, .42],
	["LeftHand", .12, .14],
	["RightHand", .12, .14],
	["LeftLowerLeg", .14, .24],
	["RightLowerLeg", .14, .24],
	["LeftFoot", .12, .22],
	["RightFoot", .12, .22],
	["LeftUpperArm", .11, .2],
	["RightUpperArm", .11, .2]
];
function boneXZ(name) {
	const b = P.bones[name];
	if (!b) return null;
	b.getWorldPosition(_v);
	return { x: _v.x, z: _v.z };
}
/** the body is already lying in a hollow, then the hands, hips and knees keep pushing snow as he gets up */
function wakeSnow() {
	P.obj.position.copy(P.pos);
	P.obj.rotation.y = P.heading;
	P.obj.updateMatrixWorld(true);
	if (!wakeDug) {
		wakeDug = true;
		focusSnow(P.pos.x, P.pos.z);
		let hx = P.pos.x, hz = P.pos.z, fx = 0, fz = 0, feet = 0, head = false;
		for (const [name, hw, hl] of WAKE_PARTS) {
			const p = boneXZ(name);
			if (!p) continue;
			stampOval(p.x, p.z, P.heading, hw, hl, 1, true, true);
			if (name === "Head") { hx = p.x; hz = p.z; head = true; }
			if (name === "LeftFoot" || name === "RightFoot") { fx += p.x; fz += p.z; feet++; }
		}
		if (feet) { fx /= feet; fz /= feet; }
		const span = head && feet ? Math.hypot(fx - hx, fz - hz) : 0;
		if (span > .4) stampOval((hx + fx) * .5, (hz + fz) * .5, Math.atan2(fx - hx, fz - hz), .36, Math.max(.75, span * .55), 1, true, true);
		else stampOval(P.pos.x, P.pos.z, P.heading, .4, .95, 1, true, true);
		tossClumps(P.pos.x, P.pos.z, P.heading, 4, .9, 1);
		tossClumps(P.pos.x, P.pos.z, P.heading, 4, .9, -1);
		return;
	}
	const push = [
		["LeftHand", .11, .13, .9],
		["RightHand", .11, .13, .9],
		["Hips", .24, .3, .72],
		["LeftLowerLeg", .12, .18, .8],
		["RightLowerLeg", .12, .18, .8]
	];
	for (const [name, hw, hl, amt] of push) {
		const p = boneXZ(name);
		if (p) stampOval(p.x, p.z, P.heading, hw, hl, amt, true);
	}
}
export function updatePlayer(dt) {
	if (!firePlacing()) take("rclick");
	tickCrate(dt);
	const st = G.stats;
	stepChop(dt);
	P.anim.update(dt);
	followGear(dt);
	stepFireSpark(dt);
	updateFalling(dt);
	if (P.dead) {
		stepBow(dt);
		P.obj.position.copy(P.pos);
		return;
	}
	beginGateFrame();
	P.lock = Math.max(0, P.lock - dt);
	if (P.anim?.holdClip === "Chop" && P.lock <= .02) P.anim.holdRelease = true;
	P.hitCool -= dt;
	rifleCd = Math.max(0, rifleCd - dt);
	stepBolts(dt);
	if (G.held === "bow" && climbMode() === "ground" && !P.inCar) {
		bowWearT += dt;
		if (bowWearT >= 0.5) { wearBow(bowWearT * 0.35); bowWearT = 0; }
	} else bowWearT = 0;
	P.noise = Math.max(0, P.noise - dt);
	if (P.pendingHit) {
		P.actT -= dt;
		if (P.actT <= 0) {
			const f = P.pendingHit;
			P.pendingHit = null;
			f();
		}
	}
	if (P.wakeT > 0) {
		const rise = P.anim?.acts?.Wake;
		const rising = !!(rise && rise.enabled && rise.getEffectiveWeight() > .15 && rise.time < rise.getClip().duration - .02);
		if (!wakeDug || rising) wakeSnow();
		P.wakeT -= dt;
	}
	camAxes();
	const mv = moveAxes(shackPlacing() ? { sideArrows: false } : undefined);
	const uiBlock = G.uiOpen !== "";
	stepWarmHands(dt, mv);
	// ---- driving ----
	if (P.inCar) {
		stepBow(dt);
		const dmg = driveCar(dt, uiBlock ? 0 : mv.y, uiBlock ? 0 : mv.x * Math.sign(car.speed >= -.3 ? 1 : -1));
		if (dmg > 0) notify(`Urto! Danni al veicolo (${Math.round(car.hp)}%)`, "bad");
		P.pos.copy(car.pos);
	} else if (updateClimb(dt, mv, P, st)) {
		stepBow(dt);
		P.speed = 0;
	} else {
		carIdle();
		// ---- on foot ----
		const deep = snowDepth(P.pos.x, P.pos.z);
		const ice = onRiver(P.pos.x, P.pos.z);
		const carryK = P.carrying || rope.on || heldCrate ? .62 : 1;
		// effective snow: following an already-carved trench is easier
		// measured just ahead of the body: the snow you are about to push through (your own trench is behind you)
		const ahx = P.pos.x + Math.sin(P.heading) * .5, ahz = P.pos.z + Math.cos(P.heading) * .5;
		const inCave = caveOpen(P.pos.x, P.pos.y, P.pos.z);
		const eff = inCave ? 0 : snowThick(ahx, ahz) * (1 - trailAt(ahx, ahz) * .85);
		G.snowEff = eff;
		// ankle-deep snow slows a little; a drift over the knees turns walking into wading
		const deepK = Math.max(.3, 1.1 - Math.min(eff, .38) * 1.35 - Math.max(0, eff - .38) * .9);
		// fatigue: low stamina (and cold) makes the body heavy and clumsy
		const fatT = Math.max(smooth(45, 4, st.stamina), smooth(25, 5, st.warmth) * .6);
		P.fat += (fatT - P.fat) * Math.min(1, dt * 1.5);
		const fat = P.fat;
		const tired = (1 - .28 * fat) * (st.stamina < 3 ? .8 : 1);
		// no sprinting while wading through a drift over the knees
		let sprint = mv.sprint && !P.carrying && !rope.on && !heldCrate && st.stamina > 2 && !uiBlock && eff < .42;
		// analog stick feel from keys: the wanted direction swings round smoothly instead of snapping
		{
			const kIn = 1 - Math.exp(-dt * (Math.hypot(mv.x, mv.y) > .1 ? 9 : 14));
			P.inX += (mv.x - P.inX) * kIn;
			P.inY += (mv.y - P.inY) * kIn;
		}
		const len = Math.min(1, Math.hypot(mv.x, mv.y) > .1 ? Math.max(.35, Math.hypot(P.inX, P.inY)) : Math.hypot(P.inX, P.inY) * .5);
		if (len < .1) sprint = false;
		// wading: knee-deep is slow, waist-deep is a trudge, over the chest you swim
		const wd = waterDepth(P.pos.x, P.pos.z);
		if (wd > .32) sprint = false;
		const wadeK = wd > 1.15 ? .26 : wd > .75 ? .4 : wd > .32 ? .62 : 1;
		let target = uiBlock || P.lock > .05 ? 0 : len * (sprint ? 5.4 : 2.9) * carryK * deepK * tired * wadeK;
		P.aimHold = Math.max(0, P.aimHold - dt);
		const aiming = !firePlacing() && !uiBlock && !P.inCar && !pointerBlocked() && (inp.mouse.right || P.aimHold > 0);
		P.aiming = aiming;
		stepAim(dt);
		stepBow(dt);
		if (!pointerBlocked()) P.aimYaw = aimYawNow();
		if (aiming && G.held === "axe") {
			let best = 2.6, snap = null;
			for (const r of raiders) {
				if (!r || r.dead) continue;
				const ex = r.pos.x - P.pos.x, ez = r.pos.z - P.pos.z, ed = Math.hypot(ex, ez);
				if (ed < best) { best = ed; snap = Math.atan2(ex, ez); }
			}
			if (snap != null) P.aimYaw = snap;
		}
		if (aiming) {
			sprint = false;
			target = Math.min(target, 1.35 * carryK * deepK * tired * wadeK);
		}
		const ix = Math.hypot(mv.x, mv.y) > .1 ? mv.x : P.inX, iy = Math.hypot(mv.x, mv.y) > .1 ? mv.y : P.inY;
		camAxes();
		const screenR = { x: right.x, z: right.z }, screenF = { x: fwd.x, z: fwd.z };
		const dx = screenR.x * ix + screenF.x * iy, dz = screenR.z * ix + screenF.z * iy;
		const prevH = P.heading;
		if (aiming) {
			let faceTo = P.aimYaw;
			const armed = G.held === "rifle" || G.held === "bow" || G.held === "axe";
			if (armed && Math.hypot(dx, dz) > .05 && P.lock <= .05 && !uiBlock) {
				const ml = Math.hypot(dx, dz);
				const mx = dx / ml, mz = dz / ml;
				const ax = Math.sin(P.aimYaw), az = Math.cos(P.aimYaw);
				const dot = mx * ax + mz * az;
				const want = dot < -0.15 ? Math.atan2(-mx, -mz) : Math.atan2(mx, mz);
				const off = THREE.MathUtils.clamp(angleDiff(P.aimYaw, want), -78 * Math.PI / 180, 78 * Math.PI / 180);
				faceTo = P.aimYaw + off;
			}
			const face = angleDiff(P.heading, faceTo);
			P.heading += face * (1 - Math.exp(-dt * 8));
			P.turnV *= Math.exp(-dt * 10);
		} else if (Math.hypot(mv.x, mv.y) > .1 && P.lock <= .05 && !uiBlock) {
			const diff = angleDiff(P.heading, Math.atan2(dx, dz));
			// the body swings round with momentum: turn speed builds up and eases into the new direction.
			// standing still it pivots quickly; at a run, tired or with a log it carves wide arcs
			const sp = Math.min(1, P.speed / 5.4);
			const wetT = wd > 0.28 ? 0.62 : 1;
			const maxTurn = (6.2 - sp * 3.6) * (1 - .35 * fat) * (P.carrying ? .6 : 1) * (1 - Math.min(.5, G.snowEff ?? 0) * .6) * wetT;
			const wantV = Math.max(-maxTurn, Math.min(maxTurn, diff * 7));
			const angAcc = (30 - sp * 14) * (1 - .3 * fat) * (wd > 0.28 ? 0.5 : 1);
			P.turnV += Math.max(-angAcc * dt, Math.min(angAcc * dt, wantV - P.turnV));
			if (Math.abs(diff) < Math.abs(P.turnV * dt)) P.turnV = diff / Math.max(dt, .001);
			P.heading += P.turnV * dt;
			// a sharp change of direction bleeds speed (plants the feet and pivots)
			target *= .5 + .5 * Math.max(0, Math.cos(diff));
		} else P.turnV *= Math.exp(-dt * (wd > 0.28 ? 3.2 : 12));
		if (P.stumble > 0) {
			P.stumble -= dt;
			target *= .35;
		} else if (fat > .78 && P.speed > 1 && Math.random() < dt * .22 * fat) {
			P.stumble = .55;
			sfx.step(1);
		}
		const inWade = wd > 0.28;
		const acc = (target > P.speed ? (inWade ? 1.65 : 4.2) : (inWade ? 1.05 : 7.5)) * (P.carrying ? .7 : 1) * (1 - .3 * fat) * (ice ? .3 : 1);
		P.speed = target > P.speed ? Math.min(target, P.speed + acc * dt) : Math.max(target, P.speed - acc * dt);
		P.angVel += (angleDiff(prevH, P.heading) / Math.max(dt, .001) - P.angVel) * Math.min(1, dt * 8);
		P.accel += ((P.speed - P.prevSpeed) / Math.max(dt, .001) - P.accel) * Math.min(1, dt * 6);
		P.prevSpeed = P.speed;
		if (sprint && P.speed > 3.5) {
			st.stamina = Math.max(0, st.stamina - dt * sprintStamina(eff));
			P.noise = 1;
		} else if (P.speed > .4 && eff > .12) st.stamina = Math.max(0, st.stamina - dt * Math.min(eff, .45) * (P.carrying ? 22 : 14));
		const aimMove = aiming && (G.held === "rifle" || G.held === "bow" || G.held === "axe");
		const moveL = Math.hypot(dx, dz);
		let vx, vz;
		if (aimMove) {
			if (moveL > .05 && P.lock <= .05 && !uiBlock) {
				P.aimMx = dx / moveL;
				P.aimMz = dz / moveL;
			}
			const mx = P.aimMx || 0, mz = P.aimMz || 0;
			vx = P.lock <= .05 && !uiBlock ? mx * P.speed : 0;
			vz = P.lock <= .05 && !uiBlock ? mz * P.speed : 0;
			const ax = Math.sin(P.aimYaw), az = Math.cos(P.aimYaw);
			const hasMove = Math.hypot(P.aimMx || 0, P.aimMz || 0) > .2;
			const fx = hasMove ? P.aimMx : ax, fz = hasMove ? P.aimMz : az;
			P.aimDot = fx * ax + fz * az;
			P.aimSide = ax * fz - az * fx;
		} else {
			vx = Math.sin(P.heading) * P.speed;
			vz = Math.cos(P.heading) * P.speed;
			P.aimMx = 0;
			P.aimMz = 0;
			P.aimDot = 1;
			P.aimSide = 0;
		}
		if (P.lungeT > 0) {
			P.lungeT = Math.max(0, P.lungeT - dt);
			vx += P.lungeX;
			vz += P.lungeZ;
			P.lungeX *= Math.exp(-dt * 6);
			P.lungeZ *= Math.exp(-dt * 6);
		}
		if (ice) {
			P.ice.x += (vx - P.ice.x) * Math.min(1, dt * 1.2);
			P.ice.y += (vz - P.ice.y) * Math.min(1, dt * 1.2);
			vx = P.ice.x;
			vz = P.ice.y;
		} else P.ice.set(vx, vz);
		const ox = P.pos.x, oz = P.pos.z;
		const step = clipBuildingMove(P.pos.x, P.pos.y, P.pos.z, vx * dt, vz * dt);
		P.pos.x += step.x;
		P.pos.z += step.z;
		const p = {
			x: P.pos.x,
			z: P.pos.z,
			y: P.pos.y
		};
		resolve(p, .35);
		const clear = pushOutOfCar(p.x, P.pos.y, p.z, .35);
		p.x = clear.x;
		p.z = clear.z;
		const rr = Math.hypot(p.x, p.z);
		const ring = mapEdge();
		if (rr > ring) {
			p.x *= ring / rr;
			p.z *= ring / rr;
			if (Math.random() < dt) notify("Le montagne sono invalicabili da questa parte.");
		}
		const stand = deckAt(p.x, p.z);
		let ledge = false;
		const stepLen = Math.hypot(p.x - ox, p.z - oz);
		if (stepLen > 0.004) {
			const deckHere = deckAt(ox, oz);
			const yHere = Math.max(heightAt(ox, oz), deckHere ?? -1e9);
			const yThere = Math.max(heightAt(p.x, p.z), stand ?? -1e9);
			const onDeck = deckHere !== null && P.pos.y - deckHere < 1.15 && deckHere - P.pos.y < 0.45;
			const leftDeck = onDeck && (stand === null || stand < deckHere - 2.2);
			const leftRock = !onDeck && P.pos.y - yThere > 2.2 && yHere - yThere > 2.2 && Math.abs(P.pos.y - yHere) < 1.35;
			const intoHole = caveOpen(p.x, P.pos.y, p.z);
			if ((leftDeck && deckHere - yThere > 2.2) || (leftRock && !intoHole)) {
				const dx = (p.x - ox) / stepLen, dz = (p.z - oz) / stepLen;
				lipHold += dt;
				if (lipHold >= 0.55) {
					P.pos.x = ox;
					P.pos.z = oz;
					P.obj.position.set(ox, P.pos.y, oz);
					P.obj.updateMatrixWorld(true);
					const spd = Math.max(0.35, Math.min(P.speed, 3.2));
					if (edgeDrop(P, dx * spd, dz * spd, dx, dz)) { ledge = true; lipHold = 0; }
					else { p.x = ox; p.z = oz; }
				} else {
					p.x = ox;
					p.z = oz;
				}
			} else lipHold = 0;
		} else lipHold = 0;
		if (!ledge && !caveOpen(p.x, P.pos.y, p.z) && rampZone(p.x, p.z) === 'bank') {
			p.x = ox;
			p.z = oz;
		} else if (!ledge && !caveOpen(p.x, P.pos.y, p.z) && !(stand !== null && stand > heightAt(p.x, p.z) + 0.25) && sculptWall(p.x, p.z) && !(rampZone(ox, oz) !== 'road' && sculptWall(ox, oz) && liftAt(p.x, p.z) < liftAt(ox, oz) - 0.02)) {
			p.x = ox;
			p.z = oz;
		}
		if (!ledge) {
			P.pos.x = p.x;
			P.pos.z = p.z;
			const shoved = pushOutOfWalls(P.pos.x, P.pos.z, P.pos.y);
			P.pos.x = shoved.x;
			P.pos.z = shoved.z;
			const filled = pushOutOfFills(P.pos.x, P.pos.z, P.pos.y);
			P.pos.x = filled.x;
			P.pos.z = filled.z;
			if (!P.inCar) {
				const here = [
					{ x: P.pos.x, y: P.pos.y + 0.15, z: P.pos.z },
					{ x: P.pos.x, y: P.pos.y + 0.85, z: P.pos.z },
					{ x: P.pos.x, y: P.pos.y + 1.45, z: P.pos.z },
				];
				const was = here.map((p) => ({ x: p.x - (P.pos.x - ox), y: p.y, z: p.z - (P.pos.z - oz) }));
				const held = holdGateBody(was, here, 0.28);
				P.pos.x += held.dx;
				P.pos.z += held.dz;
				const gate = pushGateBody(here.map((p) => ({ x: p.x + held.dx, y: p.y, z: p.z + held.dz })), 0.28);
				P.pos.x += gate.dx;
				P.pos.z += gate.dz;
			}
			const deck = buildingWalkY(P.pos.x, P.pos.y, P.pos.z);
			const slabRaw = deckAt(P.pos.x, P.pos.z);
			const slab = slabRaw !== null && slabRaw <= P.pos.y + 0.7 ? slabRaw : null;
			const dug = caveSettle(P.pos.x, P.pos.y, P.pos.z, 0.32);
			if (dug.inside) { P.pos.x = dug.x; P.pos.z = dug.z; }
			const ground = dug.inside ? dug.floor : heightAt(P.pos.x, P.pos.z);
			const floor = floorAt(P.pos.x, P.pos.z);
			const support = Math.max(ground, floor, deck ?? -1e9, slab ?? -1e9);
			const surf = waterSurface(P.pos.x, P.pos.z);
			const depth = surf > -1e8 ? Math.max(0, surf - ground) : 0;
			const onStructure = (deck != null && deck > ground + 0.25) || floor > ground + 0.25 || (slab != null && slab > ground + 0.25);
			let nextY = support;
			let swimming = false;
			if (!onStructure && depth > 1.15) {
				nextY = Math.max(ground, surf + waveY(P.pos.x, P.pos.z) - 1.05);
				swimming = nextY > ground + 0.2;
			}
			const drop = P.pos.y - nextY;
			if (swimming && drop > 0.45) {
				ripple(P.pos.x, P.pos.z, Math.min(0.26, 0.1 + drop * 0.03));
				splash(P.pos.x, surf, P.pos.z, 8, 1.1 + Math.min(2, drop * 0.12));
				if (drop > 1.2) applyFallDamage(drop * 0.35);
			} else applyFallDamage(drop);
			P.pos.y = nextY;
		}
		if (wd > .12 && P.speed > .25) {
			const lv = waterSurface(P.pos.x, P.pos.z);
			if (lv > -1e8 && (P.stepD > .55 || Math.random() < dt * 3)) {
				ripple(P.pos.x, P.pos.z, Math.min(0.22, 0.05 + P.speed * 0.045 + (wd > 1.1 ? 0.06 : 0)));
				splash(P.pos.x, lv + waveY(P.pos.x, P.pos.z), P.pos.z, 1, 0.45 + P.speed * 0.1);
			}
		}
		// footprints + crunch
		const moved = Math.hypot(P.pos.x - ox, P.pos.z - oz);
		P.stepD += moved;
		const ph = P.anim.phase, lp = P.lastPhase;
		P.lastPhase = ph;
		const crossL = ph < lp, crossR = lp < .5 && ph >= .5;
		const gaitOn = P.speed > .35 && P.anim.phaseRate > 0;
		if (gaitOn && (crossL || crossR) || P.stepD > 1.6) {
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
			// boot print: an oval along the walking direction, wider and longer the deeper the snow
			stampOval(fxp, fzp, P.heading, .075 + Math.min(eff, .6) * .14, .15 + Math.min(eff, .6) * .16, 1);
			if (eff > .1) tossClumps(fxp, fzp, P.heading, eff > .32 ? 2 : 1, .55 + Math.min(1, P.speed / 5), P.stepSide ? 1 : -1);
			if (roadAt(fxp, fzp)[0] < .45 && wd < .05) G.tracks.add(fxp, fzp, P.heading, 0, .36, .44, deep / 2);
			if (!G.insideB) sfx.step(deep / 2);
			// every step kicks snow: a dusting in thin snow, a spray when running, clods when wading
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
		// in deeper snow the shins plough a channel that opens continuously as the body moves through
		if (eff > .22 && P.speed > .2 && !G.insideB) {
			const e6 = Math.min(eff, .6);
			stampOval(P.pos.x, P.pos.z, P.heading, .14 + e6 * .42, .2 + e6 * .3, Math.min(1, (eff - .15) * 2.4) * Math.min(1, P.speed / .6));
			if (eff > .28 && P.speed > .35 && Math.random() < dt * 5) tossClumps(P.pos.x, P.pos.z, P.heading, 1, .65 + Math.min(.5, eff), Math.random() < .5 ? 1 : -1);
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
		pinFireFacing();
		P.obj.position.copy(P.pos);
		P.obj.rotation.x = 0;
		P.obj.rotation.z = 0;
		P.obj.rotation.y = P.heading;
		// log on the shoulder
		if (P.carrying && !rope.on) {
			const off = new THREE.Vector3(.22, 1.55, .05).applyAxisAngle(new THREE.Vector3(0, 1, 0), P.heading).add(P.pos);
			P.carrying.obj.position.copy(off);
			P.carrying.obj.rotation.set(0, P.heading + .25, .08);
		}
		if (heldCrate) {
			const off = new THREE.Vector3(.22, 1.35, .08).applyAxisAngle(new THREE.Vector3(0, 1, 0), P.heading).add(P.pos);
			heldCrate.obj.position.copy(off);
			heldCrate.obj.rotation.set(0, P.heading, 0);
		}
	}
	// ---- actions ----
	P.prompt3 = "";
	P.promptKey = "";
	if (P.stealthT > 0) {
		P.stealthT -= dt;
		if (P.stealthT <= 0 && P.stealthPrev) {
			const back = P.stealthPrev;
			P.stealthPrev = "";
			setHeld(back);
		}
	}
	if (shackPlacing()) {
		P.prompt = "";
		P.prompt2 = updateShackPlace(dt);
		take("torch");
		take("axe");
		take("rifle");
		take("build");
		take("attack");
	} else if (take("drop")) {
		const atBed = !P.inCar && !noteOpen() && distToBed(P.pos.x, P.pos.z) <= BED_REACH;
		const armsFree = !heldCrate && !rope.on && !P.carrying;
		if (atBed && car.crates.length && armsFree) unloadCrate();
		else if (atBed && car.logs.length) unloadLog();
		else {
			const turned = pressCook(P.pos.x, P.pos.z);
			if (turned === "take") {
				giveItem("cooked", 1);
				if (P.anim) P.anim.oneShot("PickUp", .12, 1.6);
				P.lock = .55;
				sfx.pick();
			}
		}
	}
	if (climbMode() === "ragdoll") {
		take("interact");
		take("attack");
		take("unhook");
		take("build");
	} else if (shackPlacing()) {
		if (take("unhook")) {
			if (heldCrate) dropCrate();
			else if (rope.on) unhookRope();
			else if (P.carrying && !rope.on) dropLog();
		}
	} else if (firePlacing()) {
		let click = null;
		if (uiBlock) {
			take("attack");
			take("rclick");
			take("interact");
		} else {
			const place = take("interact") || (!pointerBlocked() && take("attack"));
			const cancel = !pointerBlocked() && take("rclick");
			take("attack");
			take("rclick");
			if (place) click = "left";
			else if (cancel) click = "right";
		}
		const fp = updateFirePlace(click);
		if (!uiBlock) {
			P.prompt = fp.prompt;
			P.prompt2 = fp.prompt2;
		}
		take("torch");
		take("axe");
		take("rifle");
		take("build");
	} else if (!uiBlock) {
		refreshShackOffer();
		const act = findInteraction();
		P.prompt = act ? act.label : "";
		P.promptKey = act && act.key ? act.key : "";
		P.prompt2 = "";
		take("build");
		if (take("interact") && act && P.lock <= .05) act.run();
		const leftNow = (inp.mouse.buttons & 1) !== 0;
		if (leftNow && !P.leftWas && inp.mouse.right && !document.body.classList.contains("dbg-on")) press("attack");
		P.leftWas = leftNow;
		if (take("unhook")) {
			if (climbMode() === "climb" || climbMode() === "attach") climbDrop(P);
			else if (climbMode() === "mantle") { /* vault locks movement until the crest */ }
			else if (heldCrate) dropCrate();
			else if (rope.on) unhookRope();
			else if (!P.inCar && !P.carrying) attack();
			else if (P.carrying && !rope.on) dropLog();
		}
		if (take("rotate") && !P.inCar && !heldCrate && !rope.on) {
			if (!shackUseR() && !P.carrying) {
				let near = null, best = 2.4;
				for (const c of containers) {
					if (!c.loose || c.state !== "ground") continue;
					const d = c.pos.distanceTo(P.pos);
					if (d < best) { best = d; near = c; }
				}
				if (near) carryCrate(near);
			}
		}
		if (take("attack") && !P.inCar) {
			if (heldCrate) dropCrate();
			else if (P.carrying && !rope.on) dropLog();
			else attack();
		}
		if (take("torch")) toggleTorch();
		if (take("axe")) setHeld(G.held === "axe" ? "none" : "axe");
		if (take("rifle")) setHeld(G.held === "rifle" ? "axe" : "rifle");
		if (take("bow")) setHeld(G.held === "bow" ? "none" : "bow");
		const atBed = !P.inCar && !noteOpen() && distToBed(P.pos.x, P.pos.z) <= BED_REACH;
		const qHint = atBed && car.crates.length && !heldCrate && !rope.on && !P.carrying
			? `Q: Scarica cassa (${car.crates.length}/6)`
			: atBed && car.logs.length
				? `Q: Scarica tronco (${car.logs.length}/6)`
				: "";
		if (rope.on) P.prompt2 = qHint ? `Spazio: sgancia la corda · Shift: tira · ${qHint}` : "Spazio: sgancia la corda · Shift: tira";
		else if (heldCrate) P.prompt2 = qHint ? `Spazio: posa la cassa · ${qHint}` : "Spazio: posa la cassa";
		else if (qHint && !P.carrying) {
			let near = false;
			for (const c of containers) if (c.loose && c.state === "ground" && c.pos.distanceTo(P.pos) < 2.4) near = true;
			P.prompt2 = near ? `R: prendi la cassa in spalla · ${qHint}` : qHint;
		} else if (qHint) P.prompt2 = qHint;
		else if (!rope.on && !P.carrying) {
			let near = false;
			for (const c of containers) if (c.loose && c.state === "ground" && c.pos.distanceTo(P.pos) < 2.4) near = true;
			if (near) P.prompt2 = "R: prendi la cassa in spalla";
		}
		const ch = cookHint(P.pos.x, P.pos.z);
		if (ch) P.prompt2 = ch;
		const shLine = shackLine();
		if (shLine) P.prompt2 = shLine;
		if (!P.prompt2 && !P.inCar) {
			// contextual chop hint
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
	// ---- torch ----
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
	// ---- breath vapour ----
	P.breathT -= dt;
	if (P.breathT <= 0 && !P.inCar) {
		P.breathT = st.stamina < 50 ? 1.4 : 2.8;
		const hx = Math.sin(P.heading), hz = Math.cos(P.heading);
		breath(P.pos.x + hx * .25, P.pos.y + 1.62, P.pos.z + hz * .25, P.heading);
	}
	// ---- buildings cutaway ----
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
	updateShackCutaway();
	if (!G.flags.foundCar && car.pos.distanceTo(P.pos) < 14) {
		const phase = survivalPhase();
		if (phase !== "FIND_AXE" && phase !== "INSPECT_VEHICLE") {
			G.flags.foundCar = true;
			notify("Un fuoristrada abbandonato! Servono batteria, 2 pezzi di ricambio e benzina.", "good");
		}
	}
	// ---- survival ----
	applyFallDamage(takeClimbFall());
	survival(dt, mv.sprint);
	// ---- wolves: day and night, off camera. Day 0 and the blizzard stay quiet. ----
	P.wolfT -= dt;
	if (P.wolfT <= 0) {
		P.wolfT = 75 + Math.random() * 55;
		if (G.day >= 1 && !faunaSuspended() && !G.insideB && !P.inCar && !wolfHuntPaused()) {
			const near = animals.filter((a) => a.type === "wolf" && !a.dead && a.pos.distanceTo(P.pos) < 90);
			const back = takeWolfReturn();
			if (back) {
				if (Math.random() < 0.3 && near.length < 2) spawnWolfPack(P.pos.x, P.pos.z, back);
			} else if (near.length < 2) {
				const meat = G.inv.count("raw") > 0;
				const cooked = cookFire();
				const packOn = near.some((a) => a.pack != null);
				let chance = 0.4;
				let toward = null;
				if (meat) chance = 0.65;
				else if (cooked && !packOn) { chance = 0.65; toward = cooked; }
				if (Math.random() < chance) spawnWolfPack(P.pos.x, P.pos.z, toward);
			}
		}
	}
	// car lights
	const night = G.hour > 20 || G.hour < 6;
	setLights(P.inCar && car.running, night ? 1 : 0, G.weather.fog);
	if (!P.inCar && climbMode() === "ground") bodyLayer(dt);
}
/** percent of the stamina bar spent per second while sprinting. Walking on 0–4 cm stays at 0. */
function sprintStamina(eff: number) {
	if (eff <= 0.05) return 1;
	if (eff <= 0.24) return 2;
	if (eff <= 0.42) return 10;
	return 20;
}
let aimCursorNow = '';
function aimCursor() {
	const canvas = G.renderer?.domElement;
	if (!canvas) return;
	const next = P.aiming && (G.held === "rifle" || G.held === "bow") ? "none" : "";
	if (next === aimCursorNow) return;
	aimCursorNow = next;
	canvas.style.cursor = next;
}
/** procedural weight on top of the clips: lean into acceleration and turns, slump and sway when exhausted */
function bodyLayer(dt) {
	const b = P.bones, h = P.heading, s = P.speed, fat = P.fat;
	if (P.craftPose || P.warmHands || fireRun()) {
		if (P.model) P.model.rotation.y = 0;
		aimCursor();
		return;
	}
	if (P.anim?.holdClip === "Chop") {
		aimCursor();
		return;
	}
	const busy = P.anim.busy();
	const eff = Math.min(.55, G.snowEff ?? 0);
	const pitchT = (busy ? 0 : Math.max(-.1, Math.min(.16, P.accel * .035)) + Math.min(1, s / 5.4) * .1 + eff * .35 * Math.min(1, s)) + fat * (.1 + Math.min(1, s / 3) * .1) + (P.carrying ? .06 : 0);
	P.lean += (pitchT - P.lean) * Math.min(1, dt * 6);
	const rollT = busy ? 0 : Math.max(-.2, Math.min(.2, -P.angVel * Math.min(s, 5) * .022));
	P.roll += (rollT - P.roll) * Math.min(1, dt * 6);
	const ph = P.anim.phase * Math.PI * 2;
	const moving = Math.min(1, s / 1.2);
	// exhausted: heavy lateral sway with the steps and a little random wobble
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
	const armedAim = P.aiming && (G.held === "rifle" || G.held === "bow" || G.held === "axe");
	const LIM = 50 * Math.PI / 180;
	const torsoT = !armedAim && P.aiming ? THREE.MathUtils.clamp(angleDiff(h, P.aimYaw), -LIM, LIM) : 0;
	P.torsoYaw += (torsoT - P.torsoYaw) * Math.min(1, dt * 12);
	_ax.set(0, 1, 0);
	if (armedAim) {
		const delta = angleDiff(h, P.aimYaw);
		rotBone(b.Spine, _ax, delta * .35);
		rotBone(b.Chest, _ax, delta * .35);
		rotBone(b.UpperChest, _ax, delta * .30);
	} else {
		rotBone(b.Chest, _ax, P.torsoYaw * .45);
		rotBone(b.UpperChest, _ax, P.torsoYaw * .55);
	}
	if (P.model) {
		const face = G.held === "bow" && P.aiming ? (P.speed > .2 ? "AimWalk" : "Aim") : "";
		P.model.rotation.y = face ? bowFaceYaw(face) : 0;
	}
	aimCursor();
	// breathing heave when tired and standing
	if (fat > .2 && s < .5) {
		_ax.set(Math.cos(h), 0, -Math.sin(h));
		rotBone(b.UpperChest, _ax, Math.sin(G.t * (3 + fat * 3)) * .035 * fat);
	}
	const chill = Math.max(G.wet || 0, G.stats.warmth < 28 ? (28 - G.stats.warmth) / 28 : 0);
	if (chill > 0.08) {
		const sh = Math.sin(G.t * 21.5) * 0.028 * chill + Math.sin(G.t * 34) * 0.014 * chill;
		_ax.set(Math.sin(h), 0, Math.cos(h));
		rotBone(b.Chest, _ax, sh);
		rotBone(b.UpperChest, _ax, -sh * 1.15);
		rotBone(b.Head, _ax, sh * 0.7);
	}
}
function survival(dt, sprinting) {
	const st = G.stats;
	const insul = Math.min(.75, (G.worn.jacket ? ITEMS[G.worn.jacket.id].insul ?? 0 : 0) + (G.worn.suit ? ITEMS[G.worn.suit.id].insul ?? 0 : 0));
	// fire heat
	let heat = 0;
	for (const f of fires) {
		if (f.fuel <= 0) continue;
		const d = f.pos.distanceTo(P.pos);
		heat += 1.7 * smooth(7, 1.4, d) * Math.min(1, .4 + f.fuel / 40);
	}
	G.nearFire = heat;
	G.nearShelter = shelters.some((s) => s.pos.distanceTo(P.pos) < 3.4);
	let shelter = G.insideB ? G.insideB.shelter : G.nearShelter ? .75 : 0;
	if (P.inCar) shelter = .8;
	const windChill = G.weather.wind * 9 * (1 - shelter);
	let feel = G.outsideT - windChill + shelter * 7;
	if (P.inCar && car.running) feel += 18;
	const loss = .0042 * Math.max(0, 16 - feel) * (1 - insul) * shackHeatKeep();
	let gain = heat * (1 + shelter * .6) + (G.torchLit ? .035 : 0) + (sprinting && P.speed > 3 ? .02 : 0);
	if (st.warmth > 99 && gain > loss) gain = loss;
	const gdt = gameDelta(dt);
	const wd = P.inCar || P.dead ? 0 : waterDepth(P.pos.x, P.pos.z);
	const inWater = wd > 0.22;
	// 15 in-game minutes soaked after you climb out, unless a fire dries you
	if (inWater) P.wet = 900;
	else if (P.wet > 0) P.wet = Math.max(0, P.wet - gdt * (G.nearFire > 0.35 ? 6 : 1));
	const wet = inWater || P.wet > 0;
	G.inWater = inWater;
	G.waterD = wd;
	G.wet = inWater ? 1 : Math.min(1, P.wet / 900);
	if (inWater && !P.wasWet) notify("L'acqua gelida ti bagna. Esci e scaldati al fuoco, o congeli.", "bad");
	P.wasWet = inWater;
	const wetMul = inWater ? 4.2 + Math.min(1.3, wd) * 0.6 : wet ? 4.5 : 1;
	if (wet) gain *= inWater ? 0.22 : (G.nearFire > 0.35 ? 1.35 : 0.7);
	const step = wet ? gdt / TIME_SCALE : dt;
	st.warmth = clamp(st.warmth + (gain - loss * wetMul) * step, 0, 100);
	st.food = Math.max(0, st.food - dt * .072);
	st.water = Math.max(0, st.water - dt * .088);
	const moving = P.speed > .4 && !P.inCar;
	const climbing = climbMode() === "climb" || climbMode() === "attach" || climbMode() === "mantle" || climbMode() === "ragdoll";
	if (!climbing && !(P.speed > 3.5) && !(moving && (G.snowEff ?? 0) > .12)) st.stamina = Math.min(STAMINA_MAX, st.stamina + dt * (st.warmth < 20 ? 6 : 12) * (st.food > 10 ? 1 : .5) * (moving ? .7 : 1.2));
	if (P.bleed > 0) {
		// an open wound: health runs out and drops mark the snow; a light one slowly closes by itself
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


export const downed: any[] = [];
function facing(x, z) {
	const dx = x - P.pos.x, dz = z - P.pos.z, d = Math.hypot(dx, dz) || 1;
	return { d, dot: (dx * Math.sin(P.heading) + dz * Math.cos(P.heading)) / d };
}
function nearestWood() {
	let best = null, bd = 2.6;
	for (const d of downed) {
		const len = 5.2 * d.s;
		const x = d.x + Math.sin(d.dir) * len * .4, z = d.z + Math.cos(d.dir) * len * .4;
		const f = facing(x, z);
		if (f.d < bd && f.dot > .15) { bd = f.d; best = { down: d }; }
	}
	for (const l of logs) {
		if (l.state !== "ground") continue;
		const f = facing(l.pos.x, l.pos.z);
		if (f.d < bd && f.dot > .15) { bd = f.d; best = { log: l }; }
	}
	return best;
}
function chips(x, y, z) {
	for (let i = 0; i < 8; i++) G.smoke.emit({
		x, y, z,
		vx: (Math.random() - .5) * 3, vy: Math.random() * 2.2, vz: (Math.random() - .5) * 3,
		grav: 8, max: .6, s0: .07, s1: .04, r: .75, g: .6, b: .4, a: 1, drag: .5
	});
}
function chopDowned(d) {
	if (!downed.includes(d)) return;
	d.hp--;
	d.barT = G.t;
	G.axeDur = Math.max(0, G.axeDur - 1.6);
	sfx.chop();
	const len = 5.2 * d.s;
	chips(d.x + Math.sin(d.dir) * len * .4, (d.obj ? d.obj.position.y : heightAt(d.x, d.z)) + .25, d.z + Math.cos(d.dir) * len * .4);
	if (d.hp > 0) return;
	const i = downed.indexOf(d);
	if (i >= 0) downed.splice(i, 1);
	if (d.prop) removeProp(d.prop);
	else if (d.obj) G.scene.remove(d.obj);
	if (d.dead) {
		giveItem("stick", 3);
		notify("Rametti.", "good");
		return;
	}
	const n = d.poplar ? 1 : d.s >= 1.02 ? 3 : d.s >= 0.72 ? 2 : 1;
	const fx = Math.sin(d.dir), fz = Math.cos(d.dir);
	for (let k = 0; k < n; k++) {
		const lg = spawnLog(d.x + fx * (1.5 + k * 2.5), d.z + fz * (1.5 + k * 2.5), d.dir + Math.PI / 2);
		lg.cuts = 0;
	}
	notify(n === 1 ? "Un tronco. Altri due colpi e diventa legna da ardere." : `${n} tronchi. Due colpi su un tronco e diventa legna da ardere.`, "good");
}
function chopLog(l) {
	if (!l || l.state !== "ground" || !logs.includes(l)) return;
	if (rope.on && P.carrying === l) unhookRope();
	l.cuts = (l.cuts || 0) + 1;
	l.barT = G.t;
	G.axeDur = Math.max(0, G.axeDur - 1.2);
	sfx.chop();
	chips(l.pos.x, l.pos.y + .4, l.pos.z);
	if (l.cuts < 2) return;
	const i = logs.indexOf(l);
	if (i >= 0) logs.splice(i, 1);
	const x = l.pos.x, z = l.pos.z;
	G.scene.remove(l.obj);
	spawnPickup("firewood", 4, x, z);
	notify("Legna da ardere a terra. Raccoglila.", "good");
}
export function placeDowned(x, z, dir, s, dead, hp, poplar = false) {
	const g = new THREE.Group();
	const axis = new THREE.Vector3(Math.cos(dir), 0, -Math.sin(dir));
	const len = 9.6 * s;
	if (!dead) buildFelled(g, !!poplar, s, axis, 1);
	else {
		const tr = new THREE.Mesh(treeAssets.dead || treeAssets.trunk, stillFoliage(treeAssets.dMat || treeAssets.bMat));
		tr.scale.setScalar(s);
		tr.castShadow = true;
		g.add(tr);
	}
	const y = dead ? heightAt(x, z) : trunkLieY(x, z, dir, len);
	if (!dead) stampFall(x, z, dir, len, s);
	g.position.set(x, y, z);
	g.quaternion.setFromAxisAngle(axis, Math.PI / 2);
	g.traverse((o) => { o.castShadow = true; });
	G.scene.add(g);
	downed.push({ obj: g, prop: null, x, z, dir, s, hp, dead: !!dead, poplar: !!poplar });
}
/** bare 4×3, bag 5×4, backpack 6×4, both 8×4. Items that no longer fit drop at the feet. */
export function applyCarry() {
	const { w, h } = carrySize(!!G.worn.backpack, !!G.worn.bag);
	if (G.inv.w === w && G.inv.h === h) return;
	const overflow = [];
	if (w < G.inv.w || h < G.inv.h) {
		for (const s of [...G.inv.items]) {
			const z = G.inv.size(s);
			if (s.x + z.w > w || s.y + z.h > h) {
				G.inv.items.splice(G.inv.items.indexOf(s), 1);
				overflow.push(s);
			}
		}
	}
	G.inv.resize(w, h);
	for (const s of overflow) {
		const left = G.inv.add(s.id, s.n, s.dur);
		if (left > 0 && P.pos) spawnPickup(s.id, left, P.pos.x + .6, P.pos.z + .6, s.dur);
	}
}
let packEdit = false, packPreview = false;
function ensurePack() {
	if (P.pack || !P.model) return P.pack;
	const mesh = makePackMesh();
	if (!mesh) return null;
	const g = new THREE.Group();
	g.name = "backpack";
	g.add(mesh);
	P.pack = g;
	const fit = level.pack ?? defaultPackFit();
	const bone = findBone(P.model, fit.bone) || findBone(P.model, "UpperChest");
	if (bone) bone.add(g);
	g.position.set(fit.p[0], fit.p[1], fit.p[2]);
	g.quaternion.set(fit.q[0], fit.q[1], fit.q[2], fit.q[3]);
	g.scale.set(fit.s[0], fit.s[1], fit.s[2]);
	g.visible = false;
	attachXray(g, "player");
	return g;
}
export function applyPackFit(fit) {
	const pack = ensurePack();
	if (!pack || !P.model || !fit) return;
	const bone = findBone(P.model, fit.bone) || findBone(P.model, "UpperChest");
	if (bone && pack.parent !== bone) bone.add(pack);
	pack.position.set(fit.p[0], fit.p[1], fit.p[2]);
	pack.quaternion.set(fit.q[0], fit.q[1], fit.q[2], fit.q[3]);
	pack.scale.set(fit.s[0], fit.s[1], fit.s[2]);
	syncPack();
}
export function movePackBone(name) {
	const pack = P.pack;
	if (!pack || !P.model) return;
	const bone = findBone(P.model, name);
	if (!bone || pack.parent === bone) return;
	pack.updateWorldMatrix(true, false);
	const wm = pack.matrixWorld.clone();
	bone.add(pack);
	bone.updateWorldMatrix(true, false);
	const inv = bone.matrixWorld.clone().invert();
	wm.premultiply(inv);
	pack.position.setFromMatrixPosition(wm);
	pack.quaternion.setFromRotationMatrix(wm);
	pack.scale.setFromMatrixScale(wm);
}
export function commitPackFit(_keep = false) {
	if (!P.pack) return false;
	const p = P.pack.position, q = P.pack.quaternion, s = P.pack.scale;
	level.pack = {
		bone: P.pack.parent?.name || "UpperChest",
		p: [p.x, p.y, p.z],
		q: [q.x, q.y, q.z, q.w],
		s: [s.x, s.y, s.z]
	};
	return true;
}
export function syncPack() {
	if (!P.pack) ensurePack();
	if (!P.pack) return;
	P.pack.visible = !!(packEdit || packPreview || G.worn.backpack);
}
export function setPackEditing(on) {
	packEdit = !!on;
	if (on) ensurePack();
	syncPack();
}
export function setPackPreview(on) {
	packPreview = !!on;
	if (on) ensurePack();
	syncPack();
}
export function poseIdleForPack() {
	if (P.anim) P.anim.play("Idle");
}
export function touchPack() {}
export { seatForVehicleTest, setRifleEditing, setRiflePreview, showRifleClip, stepRifleEditor, rememberRifleGrip, commitRifleGrips, readRifleGrip, moveRifleBone, resetRifleGrip, rifleEditorClip, setRiflePaused, rememberArmBone, clearArmPose, setArmFreeze, setBoneFreeze, boneFreezeState, rifleArmsFrozen, armFreezeState, releaseEditorWeapon, riflePreviewOn, poseYawDeg, setPoseYaw } from './fitbridge';
