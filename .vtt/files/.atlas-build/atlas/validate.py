import json, os, re, sys
V="__VAULT__/ttrpg-sync/ttrpg-sync"
try:
    import yaml
except ImportError: yaml=None
errs=[]; ok=0
TYPES={"token","map","note","statblock","character","scene","encounter","player"}
def E(m): errs.append(m)
def exists(p): return os.path.isfile(f"{V}/{p}")
from PIL import Image
headings={}
def has_heading(path):
    f,_,h=path.partition("#")
    if not exists(f): return False
    if not h: return True
    if f not in headings:
        headings[f]=[re.sub(r"^#+\s*","",l).strip() for l in open(f"{V}/{f}") if l.startswith("#")]
    return h in headings[f]
written=json.load(open("written.json"))
for rel in written:
    p=f"{V}/{rel}"
    if not os.path.isfile(p): E(f"missing {rel}"); continue
    if rel.endswith(".json") and "/collections/" in rel and any(f"/{t}/" in rel for t in ("tokens","maps","scenes","encounters","notes")):
        d=json.load(open(p)); r=d.get("atlasRecord")
        if not isinstance(r,dict): E(f"no atlasRecord {rel}"); continue
        chk=[isinstance(r.get("id"),str) and r["id"], r.get("type") in TYPES, isinstance(r.get("name"),str),
             isinstance(r.get("tags"),list) and all(isinstance(t,str) for t in r["tags"]), isinstance(r.get("createdAt"),int), isinstance(r.get("modifiedAt"),int)]
        if not all(chk): E(f"record fields {rel} {chk}")
        if os.path.basename(rel)!=r["id"]+".json": E(f"filename!=id {rel}")
        t=r["type"]
        if t=="token":
            if not exists(r["imagePath"]): E(f"token image {rel}")
            if "statblockPath" in r and not exists(r["statblockPath"]): E(f"token statblock {rel}")
        if t=="map" and not exists(r["mapFilePath"]): E(f"map image {rel}")
        if t=="note" and not exists(r["notePath"]): E(f"note path {rel} -> {r['notePath']}")
        if t=="encounter":
            if not isinstance(d.get("tokens"),list) or not d["tokens"]: E(f"encounter tokens {rel}")
            for tk in d["tokens"]:
                if not exists(tk["imagePath"]) or ("statblockPath" in tk and not exists(tk["statblockPath"])): E(f"enc ref {rel}")
        if t=="scene":
            if not exists(d["mapPath"]): E(f"scene mapPath {rel}")
        ok+=1
    elif rel.endswith(".atlasmap"):
        d=json.load(open(p)); st=d.get("state",{})
        if d.get("version",0)>5 or st.get("schema")!="atlas-vtt": E(f"atlasmap header {rel}")
        if st.get("mapPath")!=rel: E(f"atlasmap mapPath mismatch {rel}")
        if not exists(st["background"]): E(f"atlasmap bg {rel}")
        if st.get("dmNotePath") and not exists(st["dmNotePath"]): E(f"dmNotePath {rel}")
        W,H=Image.open(f"{V}/{st['background']}").size
        o=st["objects"]
        for g in ["tokens","fog","pins","texts","drawings","walls","lights","audios"]:
            if not isinstance(o.get(g),dict): E(f"group {g} {rel}")
        for k,t in o["tokens"].items():
            if k!=t["id"] or not (0<=t["x"]<=W and 0<=t["y"]<=H) or not exists(t["imagePath"]): E(f"token obj {rel} {t['name']}")
            if "statblockPath" in t and not exists(t["statblockPath"]): E(f"token sb {rel}")
        for k,w in o["walls"].items():
            if k!=w["id"] or not all(isinstance(w[q][a],(int,float)) for q in ("p1","p2") for a in "xy"): E(f"wall {rel} {k}")
        for k,pn in o["pins"].items():
            if not has_heading(pn["notePath"]): E(f"pin heading missing {rel}: {pn['notePath']}")
        print(f"{rel.split('/')[-1]}: {len(o['tokens'])} tokens, {len(o['walls'])} walls/doors, {len(o['pins'])} pins, {len(o['lights'])} lights, {len(o['fog'])} fog ops, {W}x{H}")
        ok+=1
    elif rel.endswith(".md") and "/statblocks/" in rel:
        s=open(p).read(); m=re.match(r"---\n(.*?)\n---\n",s,re.S)
        if not m: E(f"no frontmatter {rel}"); continue
        if yaml:
            fm=yaml.safe_load(m.group(1))
            need=["name","ac","hp","stats","cr"]
            if fm.get("statblock") is not True or not fm.get("atlas-template","").startswith("builtin:") or any(n not in fm for n in need) or len(fm["stats"])!=6: E(f"statblock fields {rel}")
            for sec in ["traits","actions"]:
                for e in fm.get(sec) or []:
                    if not (isinstance(e,dict) and e.get("name") and e.get("desc")): E(f"entry {rel}")
        ok+=1
    elif rel.endswith("collection.json"):
        c=json.load(open(p))
        for t in c["settings"].get("randomTables",[]):
            if not exists(t["path"]): E("table path")
        ok+=1
    else: ok+=1
print("yaml available:", bool(yaml)); print("checked", ok, "files;", len(errs), "errors")
for e in errs: print("ERR", e)
