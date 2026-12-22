import json, struct, numpy as np, os, sys
D = os.environ.get('MH_DATA', 'makehuman/makehuman/data/')  # MakeHuman repo data folder
OUT = sys.argv[1]

# --- load base mesh (all verts, faces per group) ---
V = []; faces = []; grp = None
for line in open(D + '3dobjs/base.obj'):
    if line.startswith('v '):
        V.append([float(x) for x in line.split()[1:4]])
    elif line.startswith('g '):
        grp = line.split()[1]
    elif line.startswith('f '):
        idx = [int(p.split('/')[0]) - 1 for p in line.split()[1:]]
        faces.append((grp, idx))
V = np.array(V)

# --- apply macro targets: young male, lean and athletic ---
def tgt(name, w):
    for line in open(D + 'targets/macrodetails/' + name + '.target'):
        if line[0] in '#\n': continue
        p = line.split(); i = int(p[0])
        V[i] += w * np.array([float(p[1]), float(p[2]), float(p[3])])
CFG = json.loads(os.environ.get('CFG','{}'))
mix = CFG.get('mix', {'averagemuscle-minweight': .12, 'averagemuscle-averageweight': .43,'maxmuscle-minweight': .13, 'maxmuscle-averageweight': .32})
for k, w in mix.items():
    tgt('universal-male-young-' + k, w)
for r in ('african', 'asian', 'caucasian'):
    w = CFG.get('race', 0)
    if w: tgt(r + '-male-young', w / 3)
for k, w in CFG.get('height', {'male-young-averagemuscle-averageweight-maxheight': .25}).items():
    for line in open(D + 'targets/macrodetails/height/' + k + '.target'):
        if line[0] in '#\n': continue
        p = line.split(); V[int(p[0])] += w * np.array(list(map(float, p[1:4])))
for k, w in CFG.get('prop', {}).items():
    for line in open(D + 'targets/macrodetails/proportions/' + k + '.target'):
        if line[0] in '#\n': continue
        p = line.split(); V[int(p[0])] += w * np.array(list(map(float, p[1:4])))

for k, w in CFG.get('extra', {}).items():
    for line in open(D + 'targets/' + k + '.target'):
        if line[0] in '#\n': continue
        p = line.split(); V[int(p[0])] += w * np.array(list(map(float, p[1:4])))

# --- skeleton: reduce 163 bones to 18 ---
S = json.load(open(D + 'rigs/default.mhskel'))
J = {k: V[v].mean(0) for k, v in S['joints'].items()}
bones = S['bones']
KEEP = {  # new bone: (source bone whose head defines the joint, parent)
 'hips': ('root', None), 'spine': ('spine04', 'hips'), 'chest': ('spine02', 'spine'),
 'neck': ('neck01', 'chest'), 'head': ('head', 'neck'),
}
for s in 'LR':
    KEEP.update({
     'upperarm' + s: ('upperarm01.' + s, 'chest'), 'forearm' + s: ('lowerarm01.' + s, 'upperarm' + s),
     'hand' + s: ('wrist.' + s, 'forearm' + s), 'thigh' + s: ('upperleg01.' + s, 'hips'),
     'shin' + s: ('lowerleg01.' + s, 'thigh' + s), 'foot' + s: ('foot.' + s, 'shin' + s)})
    KEEP['toes' + s] = ('toe3-1.' + s, 'foot' + s)
    for f in range(1, 6):
        for j in range(1, 4):
            KEEP['f%d%d%s' % (f, j, s)] = ('finger%d-%d.%s' % (f, j, s), 'hand' + s if j == 1 else 'f%d%d%s' % (f, j - 1, s))
src2new = {v[0]: k for k, v in KEEP.items()}
for s in 'LR':
    for t in range(1, 6): src2new['toe%d-1.%s' % (t, s)] = 'toes' + s
src2new['spine05'] = 'hips'; src2new['spine01'] = 'chest'
for s in 'LR':
    src2new['clavicle.' + s] = 'chest'; src2new['shoulder01.' + s] = 'upperarm' + s
def mapb(b):
    while b not in src2new:
        b = bones[b]['parent']
    return src2new[b]
order = list(KEEP.keys())
bi = {n: i for i, n in enumerate(order)}

# --- weights ---
Wt = json.load(open(D + 'rigs/default_weights.mhw'))['weights']
acc = {}
for b, lst in Wt.items():
    nb = bi[mapb(b)]
    for vi, w in lst:
        d = acc.setdefault(vi, {}); d[nb] = d.get(nb, 0) + w

# --- shoulder girdle: the collarbone's skin is part of 'chest' and the shoulder's part of 'upperarm' above. Keep the
# shares, so that rig.js can hand them to bones that lift with the arm (a welded shoulder dents when the arm is raised).
girdle = {}
for k, name in enumerate(('clavicle.', 'shoulder01.')):
    for s in 'LR':
        for vi, w in Wt[name + s]:
            if (V[vi][0] >= 0) == (s == 'L'): girdle.setdefault(vi, [0, 0])[k] += w
def share(o, b, k): return round(255 * min(1.0, girdle[o][k] / acc0[o][b])) if o in girdle and acc0.get(o, {}).get(b) else 0
acc0 = {vi: dict(d) for vi, d in acc.items()}

# --- thumb skin: the 163-bone rig weights the thumb's metacarpal skin about half to its own bone and half to
# metacarpal bones that fold into our hand bone, so when the thumb base turns its skin stays half behind and
# stretches. Hand-bone weight on thumb skin moves to the thumb base bone, ramping in along the thumb from just
# before its base joint, in proportion to how much the vertex already belongs to the thumb.
def smooth(a, b, x):
    t = min(1.0, max(0.0, (x - a) / (b - a))); return t * t * (3 - 2 * t)
for s in 'LR':
    b11, b12, bh = bi['f11' + s], bi['f12' + s], bi['hand' + s]
    c = J['finger1-1.' + s + '____head']; m = J['finger1-2.' + s + '____head']; ax = m - c; L = np.linalg.norm(ax); ax = ax / L
    for vi, d in acc.items():
        tw = d.get(b11, 0) + d.get(b12, 0); wh = d.get(bh, 0); tot = sum(d.values())
        if tw <= 0 or wh <= 0: continue
        t = float((V[vi] - c) @ ax) / L
        move = wh * smooth(-0.25, 0.45, t) * min(1.0, (tw / tot) / 0.3)
        d[bh] = wh - move; d[b11] = d.get(b11, 0) + move

# The ramp alone leaves neighbouring points with very different weights, which tears the skin when the thumb base
# turns. Average the weights over mesh neighbours on the thumb ball and web until they change gradually.
nbr = {}
for g, f in faces:
    if g != 'body': continue
    for i in range(len(f)):
        nbr.setdefault(f[i], set()).update((f[i - 1], f[(i + 1) % len(f)]))
SMOOTH_IT = int(os.environ.get('THUMB_SMOOTH', '14'))
for s in 'LR':
    c = J['finger1-1.' + s + '____head']; m = J['finger1-2.' + s + '____head']; ax = m - c; L = np.linalg.norm(ax)
    ids = [vi for vi in nbr if np.linalg.norm(V[vi] - (c + m) / 2) < 1.25 * L]
    fade = {vi: 1 - smooth(0.8, 1.25, np.linalg.norm(V[vi] - (c + m) / 2) / L) for vi in ids}
    for it in range(SMOOTH_IT):
        new = {}
        for vi in ids:
            avg = {}; ns = nbr[vi]
            for j in ns:
                t = sum(acc[j].values())
                for b, w in acc[j].items(): avg[b] = avg.get(b, 0) + w / t / len(ns)
            t = sum(acc[vi].values()); k = 0.6 * fade[vi]; d = {b: (1 - k) * w / t for b, w in acc[vi].items()}
            for b, w in avg.items(): d[b] = d.get(b, 0) + k * w
            new[vi] = d
        acc.update(new)

# --- keep body + eyes ---
keepg = {'body', 'helper-l-eye', 'helper-r-eye'}
tri = []; used = set()
eye = []
for g, f in faces:
    if g not in keepg: continue
    for i in range(1, len(f) - 1):
        tri.append((f[0], f[i], f[i + 1]))
    used.update(f)
used = sorted(used); remap = {o: n for n, o in enumerate(used)}
eyeset = set()
for g, f in faces:
    if g in ('helper-l-eye', 'helper-r-eye'): eyeset.update(remap[x] for x in f)
headi = bi['head']
P = V[used] * 0.1  # decimeters -> meters
P[:, 1] -= P[:, 1].min()
off = V[:, 1].min() * 0.1
idx = np.array([[remap[a] for a in t] for t in tri], dtype=np.uint16 if len(used) < 65536 else np.uint32)
SI = np.zeros((len(used), 4), np.uint8); SW = np.zeros((len(used), 4), np.float32)
for n, o in enumerate(used):
    d = acc.get(o) or {headi: 1.0}
    if n in eyeset: d = {headi: 1.0}
    top = sorted(d.items(), key=lambda x: -x[1])[:4]
    t = sum(w for _, w in top)
    for k, (b, w) in enumerate(top):
        SI[n, k] = b; SW[n, k] = w / t
SWq = np.round(SW * 255).astype(np.uint8)
SWq[:, 0] += (255 - SWq.sum(1)).astype(np.uint8)
GW = np.array([[share(o, bi['chest'], 0), share(o, bi['upperarm' + ('L' if V[o][0] >= 0 else 'R')], 1)] for o in used], np.uint8)
flag = np.zeros(len(used), np.uint8); flag[list(eyeset)] = 1

# The mesh is shifted by its own lowest point (P above), so the joints must use the same offset. (Until v2 they
# used the lowest point of ALL geometry, including the joint helper below the feet: every joint sat 25.8 mm high.)
boff = V[used][:, 1].min() * 0.1
heads = [((J[KEEP[n][0] + '____head']) * 0.1 - [0, boff, 0]).round(5).tolist() for n in order]
tails = [((J[KEEP[n][0] + '____tail']) * 0.1 - [0, boff, 0]).round(5).tolist() for n in order]
meta = {'tails': tails, 'license': 'Body, skeleton and skin weights from MakeHuman (CC0 1.0).', 'version': 3, 'collar': [((J['clavicle.' + s + '____head']) * 0.1 - [0, boff, 0]).round(5).tolist() for s in 'LR'],
        'bones': order, 'parents': [bi[KEEP[n][1]] if KEEP[n][1] else -1 for n in order], 'heads': heads,
        'nv': len(used), 'ni': int(idx.size), 'i32': idx.dtype == np.uint32}
import io
fh=io.BytesIO()
if 1:
    fh.write(P.astype(np.float32).tobytes()); fh.write(SI.tobytes()); fh.write(SWq.tobytes()); fh.write(flag.tobytes())
    fh.write(idx.tobytes()); fh.write(GW.tobytes())
import base64
open(OUT,'w').write('export const META='+json.dumps(meta)+';\nexport const BODY="'+base64.b64encode(fh.getvalue()).decode()+'";\n')
print(OUT, P[:,1].max())
