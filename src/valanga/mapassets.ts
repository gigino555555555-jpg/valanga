// Placeable models of the Map tab. The new ones come from "assets per editor".
// Pines, poplars and dead trees stay on their own buttons and keep their own collision.
export interface MapAsset {
  id: string;
  name: string;
  file: string;
  /** metres. 0 keeps the authored size (a model taller than 60 m is brought back to 1 m). */
  height: number;
  /** polygonal collision. The map's own pines and dead trees stay on the tree circle, not this list. */
  poly: boolean;
  preview: string;
  col: string;
}

const ed = (id: string, name: string, height = 0, poly = true): MapAsset => ({
  id, name, height, poly,
  file: `assets/models/editor/${id}.glb`,
  preview: `assets/models/editor/preview/${id}.png`,
  col: `assets/models/editor/col/${id}.bin`,
});

export const EDITOR_ASSETS: MapAsset[] = [
  ed('ed_frana', 'Frana di pietre'),
  ed('ed_morto', 'Albero morto spezzato'),
  ed('ed_ceppi', 'Ceppi e legna'),
  ed('ed_cemento', 'Pavimento di cemento'),
  ed('ed_detriti', 'Detriti'),
  ed('ed_rami', 'Gruppo di rami'),
  ed('ed_lampione', 'Lampione'),
  ed('ed_mensole', 'Mensole di metallo'),
  ed('ed_molo', 'Molo di legno'),
  ed('ed_muretto', 'Muretto di mattoni'),
  ed('ed_pali', 'Pali della corrente'),
  ed('ed_acciaio', 'Parete d\'acciaio'),
  ed('ed_mattoni', 'Parete di mattoni'),
  ed('ed_pianta', 'Pianta secca'),
  ed('ed_pioppo', 'Pioppo', 12),
  ed('ed_ramo', 'Ramo secco'),
  ed('ed_ramo2', 'Ramo secco 2'),
  ed('ed_relitto', 'Relitto industriale'),
  ed('ed_roccia', 'Roccia piatta'),
  ed('ed_tanica', 'Tanica di benzina'),
  ed('ed_tank', 'Serbatoio con gomme'),
  ed('ed_tenda', 'Tenda'),
  ed('ed_tronco', 'Tronco marcio'),
];

export interface MapPreview { id: string; name: string; src: string }
export const MAP_PREVIEWS: MapPreview[] = [
  { id: 'tree_pine', name: 'Abete', src: 'assets/models/editor/preview/prev_pine.png' },
  { id: 'tree_dead', name: 'Albero secco', src: 'assets/models/editor/preview/prev_dead.png' },
  { id: 'prev_axe', name: 'Ascia del giocatore', src: 'assets/models/editor/preview/prev_axe.png' },
  { id: 'lib_cassa', name: 'Cassa', src: 'assets/models/editor/preview/lib_cassa.png' },
  { id: 'lib_casse', name: 'Casse impilate', src: 'assets/models/editor/preview/lib_casse.png' },
  { id: 'lib_roccia', name: 'Roccia innevata', src: 'assets/models/editor/preview/lib_roccia.png' },
  { id: 'lib_roccia2', name: 'Roccia', src: 'assets/models/editor/preview/lib_roccia2.png' },
  { id: 'lib_sacco', name: 'Sacco a pelo', src: 'assets/models/editor/preview/lib_sacco.png' },
  { id: 'lib_staccionata', name: 'Staccionata', src: 'assets/models/editor/preview/lib_staccionata.png' },
  { id: 'prev_fire', name: 'Falò', src: 'assets/models/editor/preview/prev_fire.png' },
  ...EDITOR_ASSETS.map((a) => ({ id: a.id, name: a.name, src: a.preview })),
];

/** local-space triangles (xyz × 3) fitted the same way as the placed model */
const cols = new Map<string, Float32Array>();
const shots = new Map<string, string>();

export function collisionOf(id: string) { return cols.get(id) ?? null; }
export function previewOf(id: string) { return shots.get(id) ?? MAP_PREVIEWS.find((p) => p.id === id)?.src ?? ''; }

export async function preloadMapPreviews(onProgress?: (f: number) => void) {
  const jobs = new Map<string, { id: string; src: string; col?: string }>();
  for (const p of MAP_PREVIEWS) jobs.set(p.id, { id: p.id, src: p.src });
  for (const a of EDITOR_ASSETS) if (a.poly) {
    const j = jobs.get(a.id) ?? { id: a.id, src: a.preview };
    j.col = a.col;
    jobs.set(a.id, j);
  }
  for (const id of ['lib_cassa', 'lib_casse', 'lib_roccia', 'lib_roccia2', 'lib_sacco', 'lib_staccionata']) {
    const j = jobs.get(id) ?? { id, src: `assets/models/editor/preview/${id}.png` };
    j.col = `assets/models/editor/col/${id}.bin`;
    jobs.set(id, j);
  }
  const list = [...jobs.values()];
  let done = 0;
  const step = () => { done++; onProgress?.(done / list.length); };
  await Promise.all(list.map(async (j) => {
    try {
      if (!shots.has(j.id)) {
        await new Promise<void>((res) => {
          const img = new Image();
          img.onload = () => { shots.set(j.id, img.src); res(); };
          img.onerror = () => res();
          img.src = j.src;
        });
      }
      if (j.col && !cols.has(j.id)) {
        const r = await fetch(j.col);
        if (r.ok) {
          const buf = await r.arrayBuffer();
          if (buf.byteLength >= 36 && buf.byteLength % 4 === 0) cols.set(j.id, new Float32Array(buf));
        }
      }
    } catch { /* a missing preview must not stop the game */ }
    step();
  }));
}
