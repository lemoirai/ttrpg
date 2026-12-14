import json, sys, numpy as np, cv2
sys.path.insert(0, "__VAULT__/.atlas-build/fogseg")
from rooms import regions
REVEAL = {"bas": ["Front steps (front door)"], "oss": [], "sew": ["Manhole (street)"]}
OUT = {"bas": "1-mortuary", "oss": "2-ossuary", "sew": "3-sewers"}
for key in OUT:
    s = regions(key); vor = s["vor"]; W, H = s["W"], s["H"]
    full = cv2.resize(vor.astype(np.uint16), (W, H), interpolation=cv2.INTER_NEAREST)
    walls, fog, blocks = [], [{"type": "rectangle", "isErasing": False, "x": 0, "y": 0, "width": W, "height": H}], {}
    for j, name in enumerate(s["names"], 1):
        m = (full == j).astype(np.uint8)
        if not m.any(): continue
        cs, _ = cv2.findContours(m, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)
        big = [cv2.approxPolyDP(c, 3.0, True)[:, 0, :].tolist() for c in cs if cv2.contourArea(c) > 2000]
        blocks[name] = big
        if name == "Outside": continue
        for poly in big:
            for a, b in zip(poly, poly[1:] + poly[:1]):
                walls.append({"type": "solid", "p1": {"x": float(a[0]), "y": float(a[1])}, "p2": {"x": float(b[0]), "y": float(b[1])}, "chainId": f"fogblock_{key}_{j}"})
        if name in REVEAL[key]:
            for poly in big: fog.append({"type": "lasso", "isErasing": True, "points": [{"x": float(x), "y": float(y)} for x, y in poly]})
    json.dump({"fog": fog, "walls": walls, "blocks": {k: len(v) for k, v in blocks.items()}}, open(f"fog2_{OUT[key]}.json", "w"))
    print(OUT[key], len(blocks), "blocks", len(walls), "wall segments", len(fog), "fog ops")
