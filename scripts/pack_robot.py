"""Pack the home page's 3D robot: a grey GLB export of NEXBOT into one small file for dashboard/assets/nexbot.js.

NEXBOT is by aximoris (Spline Community, CC BY 4.0). Run by hand when the model changes:
    python -I scripts/pack_robot.py <export.glb> dashboard/assets/media/nexbot.bin
Left out: the logo, the lights and cameras, texture coordinates, and the lower legs, which the page never shows.
Equal corners are joined; positions become 16-bit and normals 8-bit numbers. The file is gzip: JSON size, JSON, numbers.
"""
import gzip
import json
import struct
import sys
from array import array

SKIP = {"logo", "shin", "Camera 2", "Point Light"}


def pack(source):
    data = open(source, "rb").read()
    size = struct.unpack_from("<I", data, 12)[0]
    gltf, blob = json.loads(data[20:20 + size]), data[28 + size:]

    def read(index):
        a = gltf["accessors"][index]
        v = gltf["bufferViews"][a["bufferView"]]
        code, per = {5126: "f", 5125: "I", 5123: "H", 5121: "B"}[a["componentType"]], {"SCALAR": 1, "VEC3": 3}[a["type"]]
        start = v.get("byteOffset", 0) + a.get("byteOffset", 0)
        out = array(code)
        out.frombytes(blob[start:start + a["count"] * per * out.itemsize])
        return out

    packed, done, meshes, nodes = bytearray(), {}, [], []

    def add(values):
        while len(packed) % 4:
            packed.append(0)
        at = len(packed)
        packed.extend(values.tobytes())
        return at

    def mesh(index):
        if index in done:
            return done[index]
        p = gltf["meshes"][index]["primitives"][0]
        pos, nor = read(p["attributes"]["POSITION"]), read(p["attributes"]["NORMAL"])
        order = read(p["indices"]) if "indices" in p else range(len(pos) // 3)
        low = [min(pos[k::3]) for k in range(3)]
        high = [max(pos[k::3]) for k in range(3)]
        mid, half = [(a + b) / 2 for a, b in zip(low, high)], max(b - a for a, b in zip(low, high)) / 2
        seen, new_pos, new_nor, corner = {}, array("h"), array("b"), []
        for i in range(len(pos) // 3):
            q = tuple(round((pos[3 * i + k] - mid[k]) / half * 32767) for k in range(3))
            n = tuple(max(-127, min(127, round(nor[3 * i + k] * 127))) for k in range(3))
            if (q, n) not in seen:
                seen[q, n] = len(seen)
                new_pos.extend((*q, 0))
                new_nor.extend((*n, 0))
            corner.append(seen[q, n])
        faces = array("H")
        for t in range(0, len(order), 3):
            a, b, c = (corner[order[t + k]] for k in range(3))
            if a != b and b != c and a != c:
                faces.extend((a, b, c))
        meshes.append({"p": add(new_pos), "n": add(new_nor), "i": add(faces), "v": len(seen), "f": len(faces), "mid": [round(x, 4) for x in mid], "half": round(half, 5)})
        done[index] = len(meshes) - 1
        return done[index]

    def walk(index, parent):
        n = gltf["nodes"][index]
        if n.get("name") in SKIP or ("mesh" not in n and "children" not in n):
            return
        out = {"name": n.get("name", ""), "up": parent}
        if "matrix" in n:
            out["m"] = [round(x, 5) for x in n["matrix"]]
        if "mesh" in n:
            out["mesh"] = mesh(n["mesh"])
        nodes.append(out)
        me = len(nodes) - 1
        for child in n.get("children", []):
            walk(child, me)

    for root in gltf["scenes"][0]["nodes"]:
        walk(root, -1)
    head = json.dumps({"credit": "NEXBOT by aximoris, CC BY 4.0, changed", "nodes": nodes, "meshes": meshes}, separators=(",", ":")).encode()
    head += b" " * (-(len(head) + 4) % 4)
    return struct.pack("<I", len(head)) + head + bytes(packed), sum(m["v"] for m in meshes), sum(m["f"] // 3 for m in meshes)


if __name__ == "__main__":
    raw, vertices, triangles = pack(sys.argv[1])
    small = gzip.compress(raw, 9, mtime=0)
    open(sys.argv[2], "wb").write(small)
    print(f"{vertices} corners, {triangles} triangles, {len(raw) // 1024} KB, {len(small) // 1024} KB compressed")
