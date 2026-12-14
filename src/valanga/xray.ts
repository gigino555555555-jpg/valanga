import * as THREE from 'three';

// Occluded silhouette. Drawn in the opaque queue after the world (so the depth
// buffer is the trees, rocks, ground and walls) and before the real mesh, which
// then covers every pixel that is actually visible. GreaterDepth keeps only the
// fragments a solid object is already hiding. No raycasts, no see-through trees.
export type XrayKind = 'player' | 'loot' | 'vehicle';

const PRE = {
  player: { color: 0xd7f6ff, opacity: 0.38 },
  loot: { color: 0xe7edf3, opacity: 0.32 },
  vehicle: { color: 0xa9dceb, opacity: 0.25 },
} as const;

const mats: Partial<Record<XrayKind, THREE.MeshBasicMaterial>> = {};

function material(kind: XrayKind) {
  const hit = mats[kind];
  if (hit) return hit;
  const spec = PRE[kind];
  const m = new THREE.MeshBasicMaterial({
    color: spec.color,
    opacity: spec.opacity,
    transparent: false,
    fog: false,
    toneMapped: false,
    depthTest: true,
    depthWrite: false,
    depthFunc: THREE.GreaterDepth,
    blending: THREE.CustomBlending,
    blendSrc: THREE.SrcAlphaFactor,
    blendDst: THREE.OneMinusSrcAlphaFactor,
    blendEquation: THREE.AddEquation,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  });
  m.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <opaque_fragment>',
      'gl_FragColor = vec4(outgoingLight, opacity);',
    );
  };
  m.customProgramCacheKey = () => 'xraySil';
  mats[kind] = m;
  return m;
}

function solid(mesh: THREE.Mesh) {
  const list = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
  return list.some((m) => m && !m.transparent && m.depthWrite !== false && !(m as THREE.ShaderMaterial).isShaderMaterial);
}

function twin(mesh: THREE.Mesh, mat: THREE.Material) {
  let ghost: THREE.Mesh;
  if ((mesh as THREE.SkinnedMesh).isSkinnedMesh) {
    const skin = mesh as THREE.SkinnedMesh;
    const sk = new THREE.SkinnedMesh(skin.geometry, mat);
    sk.bind(skin.skeleton, skin.bindMatrix);
    sk.bindMode = skin.bindMode;
    if (skin.morphTargetInfluences) {
      sk.morphTargetInfluences = skin.morphTargetInfluences;
      sk.morphTargetDictionary = skin.morphTargetDictionary;
    }
    ghost = sk;
    ghost.frustumCulled = false;
  } else {
    ghost = new THREE.Mesh(mesh.geometry, mat);
    ghost.frustumCulled = mesh.frustumCulled;
  }
  ghost.name = 'xray';
  ghost.userData.xray = true;
  ghost.castShadow = false;
  ghost.receiveShadow = false;
  ghost.renderOrder = 3;
  ghost.raycast = () => {};
  ghost.position.set(0, 0, 0);
  ghost.quaternion.identity();
  ghost.scale.set(1, 1, 1);
  if (mesh.renderOrder < 4) mesh.renderOrder = 4;
  mesh.userData.xrayHost = true;
  mesh.add(ghost);
}

/** one silhouette twin per solid mesh, sharing the skeleton when the mesh is skinned */
export function attachXray(root: THREE.Object3D | null | undefined, kind: XrayKind) {
  if (!root) return;
  const mat = material(kind);
  const found: THREE.Mesh[] = [];
  root.traverse((o) => {
    const mesh = o as THREE.Mesh;
    if (!mesh.isMesh || (mesh as THREE.InstancedMesh).isInstancedMesh) return;
    if (mesh.userData.xray || mesh.userData.xrayHost) return;
    if (!solid(mesh)) return;
    found.push(mesh);
  });
  for (const mesh of found) twin(mesh, mat);
}
