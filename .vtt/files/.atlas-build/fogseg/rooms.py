import json, numpy as np, cv2
from scipy import ndimage as ndi
from PIL import Image
Image.MAX_IMAGE_PIXELS = None
D = "__VAULT__/.atlas-build/web/dyson/"
ROOMS = {  # name: [rects in grid cells (x0,y0,x1,y1)], listed in priority order
 "bas": ("basilica.jpg", 163, [
   ("Front steps (front door)", [(25.8, 0.3, 28.9, 2.2)]), ("Roof stair", [(5.0, 0.3, 8.0, 3.1)]),
   ("1 Front office", [(25.4, 2.3, 29.2, 6.0)]), ("Staff dormitory", [(20.4, 3.3, 25.0, 6.0)]),
   ("5 Ward control", [(20.4, 6.3, 29.8, 11.4)]), ("Porch (cart dock)", [(6.0, 14.4, 11.0, 19.4)]),
   ("2 Cold room", [(2.3, 3.2, 20.0, 14.0), (0.8, 6.0, 2.3, 11.1)]),
   ("3 Crematorium", [(9.9, 23.4, 12.7, 25.2)]), ("4 Laboratory", [(27.9, 22.9, 35.3, 28.2)]),
   ("Drawers (behind the secret door)", [(15.3, 22.15, 27.7, 30.8)]),
   ("Crypt passage", [(12.8, 20.9, 27.7, 30.8)])]),
 "oss": ("ossuary-untagged.jpg", 237, [
   ("Entrance hall (stairs up)", [(11.4, 34.6, 24.0, 39.2)]), ("Main hall (ossuary)", [(11.4, 19.6, 24.0, 34.4)]),
   ("North hall (memorial)", [(11.4, 10.7, 24.2, 19.1)]), ("Bone shrine (Teth)", [(24.8, 5.6, 31.2, 12.1)]),
   ("The squeeze", [(24.8, 12.6, 31.5, 22.0)]), ("Researcher's refuge", [(24.8, 22.6, 31.5, 39.0)])]),
 "sew": ("imperial-sewers.jpg", 130, [
   ("NE storeroom", [(20.9, 4.8, 24.2, 8.2)]), ("North hall", [(3.8, 2.9, 20.1, 7.1)]),
   ("NW warren", [(5.5, 7.4, 16.7, 19.2)]), ("Shaft up to the ossuary", [(21.8, 12.6, 25.4, 20.2)]),
   ("Junction and river", [(16.7, 7.2, 45.0, 12.4), (17.0, 12.4, 21.6, 20.5)]),
   ("East cells", [(25.6, 11.8, 36.5, 19.0)]), ("Far east", [(36.5, 11.8, 45.0, 35.0)]),
   ("West channel", [(2.5, 19.2, 8.0, 52.0)]), ("Hive court", [(20.5, 36.5, 30.5, 44.0)]),
   ("Manhole (street)", [(33.5, 43.0, 45.5, 48.6)]), ("Central maze", [(8.0, 19.2, 25.4, 37.5)]),
   ("Central-east maze", [(25.4, 19.0, 36.5, 37.5)]), ("South channel", [(8.0, 37.5, 33.5, 48.6)]),
   ("South room", [(17.0, 48.6, 26.0, 53.0)])]),
}
def regions(key, grid=75, scale=1/3):
    f, thr, rooms = ROOMS[key]
    im = np.array(Image.open(D + f).convert("L")); H, W = im.shape
    sm = cv2.resize(im, (int(W * scale), int(H * scale)), interpolation=cv2.INTER_AREA); g = grid * scale
    floor = cv2.morphologyEx((sm > thr).astype(np.uint8), cv2.MORPH_CLOSE, np.ones((3, 3), np.uint8))
    seeds = np.zeros(sm.shape, np.int32)
    for j, (name, rects) in enumerate(rooms, 1):
        for x0, y0, x1, y1 in rects:
            sl = (slice(int(y0 * g), int(y1 * g)), slice(int(x0 * g), int(x1 * g)))
            sub = seeds[sl]; sub[(sub == 0) & (floor[sl] > 0)] = j
    n, lab = cv2.connectedComponents(((floor > 0) & (seeds == 0)).astype(np.uint8), connectivity=4)
    ext = len(rooms) + 1
    areas = np.bincount(lab.ravel())
    for b in range(1, n):
        if areas[b] > 6 * g * g: seeds[lab == b] = ext
    _, (iy, ix) = ndi.distance_transform_edt(seeds == 0, return_indices=True)
    return dict(vor=seeds[iy, ix], names=[r[0] for r in rooms] + ["Outside"], scale=scale, W=W, H=H, f=f)
def preview(seg, out):
    vor = seg["vor"]; rng = np.random.default_rng(5); cols = rng.integers(40, 255, (len(seg["names"]) + 1, 3)).astype(np.uint8)
    im = np.array(Image.open(D + seg["f"]).convert("RGB").resize(vor.shape[::-1]))
    mix = (im * 0.55 + cols[vor] * 0.45).astype(np.uint8)
    e = (np.abs(np.diff(vor, axis=0, prepend=vor[:1])) + np.abs(np.diff(vor, axis=1, prepend=vor[:, :1]))) > 0
    mix[e] = (255, 0, 0)
    for j, nm in enumerate(seg["names"], 1):
        ys, xs = np.nonzero(vor == j)
        if len(xs): cv2.putText(mix, str(j), (int(np.median(xs)), int(np.median(ys))), cv2.FONT_HERSHEY_SIMPLEX, 0.7, (0, 0, 0), 2)
    Image.fromarray(mix).save(out, quality=85)
if __name__ == "__main__":
    for k in ROOMS:
        s = regions(k); preview(s, f"__VAULT__/.atlas-build/rooms_{k}.jpg")
        print(k, {i + 1: n for i, n in enumerate(s["names"])})
