# Geometría 3D de cada molécula del banco (RDKit: ETKDG + MMFF94, conformación de menor energía).
# Lee /tmp/org-lista.json (node herramientas/gen-organica.js lista) y escribe /tmp/org-geo.json.
# Por molécula: [x, y, z de cada átomo pesado..., y por cada H: padre, x, y, z], en centésimas de Å.
import json, numpy as np
from rdkit import Chem, RDLogger
from rdkit.Chem import AllChem
RDLogger.DisableLog('rdApp.*')
Z = {'C': 6, 'O': 8, 'N': 7, 'F': 9, 'Cl': 17, 'Br': 35, 'I': 53}
BT = {1: Chem.BondType.SINGLE, 2: Chem.BondType.DOUBLE, 3: Chem.BondType.TRIPLE, 1.5: Chem.BondType.AROMATIC}
out = {}
for x in json.load(open('/tmp/org-lista.json')):
    rw = Chem.RWMol()
    for e, ar in x['a']:
        a = Chem.Atom(Z[e]); a.SetIsAromatic(bool(ar)); rw.AddAtom(a)
    for i, j, o in x['b']:
        rw.AddBond(i, j, BT[o])
    m = rw.GetMol(); Chem.SanitizeMol(m)
    n = m.GetNumAtoms()
    mh = Chem.AddHs(m)
    ids = list(AllChem.EmbedMultipleConfs(mh, 12, randomSeed=7))
    res = AllChem.MMFFOptimizeMoleculeConfs(mh, maxIters=2000)
    # la conformación más extendida entre las de menor energía: se ve mejor la cadena
    emin = min(r[1] for r in res)
    best, bext = ids[0], -1
    for k, cid in enumerate(ids):
        if res[k][1] > emin + 1.5: continue
        P = mh.GetConformer(cid).GetPositions()[:n]
        ext = float(np.linalg.norm(P - P.mean(axis=0), axis=1).sum())
        if ext > bext: best, bext = cid, ext
    P = mh.GetConformer(best).GetPositions()
    P = P - P[:n].mean(axis=0)
    if n > 2:
        u, s, vt = np.linalg.svd(P[:n])
        if np.linalg.det(vt) < 0: vt[2] *= -1
        P = P @ vt.T
    v = []
    for i in range(n): v += [int(round(c * 100)) for c in P[i]]
    for i in range(n, mh.GetNumAtoms()):
        par = mh.GetAtomWithIdx(i).GetNeighbors()[0].GetIdx()
        v += [par] + [int(round(c * 100)) for c in P[i]]
    out[x['n']] = v
json.dump(out, open('/tmp/org-geo.json', 'w'), separators=(',', ':'))
print(len(out), 'geometrías')
