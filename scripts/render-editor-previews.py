"""Fast hover thumbnails for the map buttons. Reads the dumps from prep-editor-assets.mjs."""
import json, os, struct
from PIL import Image, ImageDraw
import numpy as np

W, H = 280, 200
manifest = json.load(open('/tmp/editor-src/manifest.json'))
out = '/workspace/public/assets/models/editor/preview'
os.makedirs(out, exist_ok=True)

def load(item):
    data = open(item['dump'], 'rb').read()
    verts, nidx = struct.unpack_from('<II', data, 0)
    o = 8
    pos = np.frombuffer(data, dtype='<f4', count=verts * 3, offset=o).reshape(verts, 3).copy()
    o += verts * 3 * 4
    uv = np.frombuffer(data, dtype='<f4', count=verts * 2, offset=o).reshape(verts, 2).copy()
    o += verts * 2 * 4
    idx = np.frombuffer(data, dtype='<u4', count=nidx, offset=o).copy()
    return pos, uv, idx

def render(pos, uv, idx, tex, white=False):
    eye = np.array([0.85, 0.55, 1.05], np.float32)
    eye /= np.linalg.norm(eye)
    center = pos.mean(axis=0)
    ext = max(float(np.max(np.linalg.norm(pos - center, axis=1))), 0.05)
    right = np.cross(eye, np.array([0, 1, 0], np.float32))
    right /= np.linalg.norm(right) or 1
    up = np.cross(right, eye)
    cam = (pos - center) / (ext * 2.2)
    sx = cam @ right
    sy = cam @ up
    sz = cam @ eye
    px = (sx * 0.5 + 0.5) * (W - 8) + 4
    py = (0.5 - sy * 0.5) * (H - 8) + 4
    light = np.array([0.35, 0.88, 0.28], np.float32)
    light /= np.linalg.norm(light)
    tex_im = None
    if tex and os.path.exists(tex):
        try:
            tex_im = np.asarray(Image.open(tex).convert('RGB').resize((128, 128)))
        except Exception:
            tex_im = None
    im = Image.new('RGB', (W, H), (18, 28, 38))
    dr = ImageDraw.Draw(im)
    tris = idx.reshape(-1, 3)
    depth = sz[tris].mean(axis=1)
    order = np.argsort(depth)
    clay = np.array([176, 190, 204], np.float32)
    for i in order:
        a, b, c = tris[i]
        n = np.cross(pos[b] - pos[a], pos[c] - pos[a])
        ln = float(np.linalg.norm(n))
        shade = 0.42
        if ln > 1e-6:
            shade = 0.32 + 0.78 * max(0.0, float(np.dot(n / ln, light)))
        if tex_im is not None:
            u = (uv[a, 0] + uv[b, 0] + uv[c, 0]) / 3
            v = (uv[a, 1] + uv[b, 1] + uv[c, 1]) / 3
            tx = int(np.clip(u % 1, 0, 0.999) * (tex_im.shape[1] - 1))
            ty = int(np.clip(1 - (v % 1), 0, 0.999) * (tex_im.shape[0] - 1))
            base = tex_im[ty, tx].astype(np.float32)
        else:
            base = clay
        if white and base[1] > base[0] * 1.05 and base[1] > 30:
            base = np.array([236, 242, 248], np.float32)
        col = tuple(int(max(0, min(255, x * shade))) for x in base)
        dr.polygon([(float(px[a]), float(py[a])), (float(px[b]), float(py[b])), (float(px[c]), float(py[c]))], fill=col)
    return im

for item in manifest:
    pos, uv, idx = load(item)
    if len(idx) < 3:
        print('empty', item['id'])
        continue
    im = render(pos, uv, idx, item.get('tex') or '', white=item['id'] == 'prev_pine')
    dest = os.path.join(out, item['id'] + '.png')
    im.save(dest, 'PNG')
    print(item['id'], im.size, 'tris', len(idx) // 3)
print('PNG_OK', len(manifest))
