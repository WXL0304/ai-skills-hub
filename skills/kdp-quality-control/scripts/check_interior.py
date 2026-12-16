"""Pre-upload checks for a paperback interior PDF (Python standard library only, read-only).

Usage: python check_interior.py interior.pdf [--trim 8.5x11] [--min-dpi 300] [--json]
Exit code: 0 no failures, 1 at least one failure, 2 the file could not be read.

Limits come from KDP help pages read on 2026-12-15 (see SKILL.md). Check them again before upload.
"""
import argparse
import base64
import json
import re
import sys
import zlib

PAGES = (24, 828)       # widest paperback range; ink, paper and trim can narrow it
BLANK_INSIDE, BLANK_END = 4, 10
SPINE_TEXT_MIN = 80  # KDP pages say 79 or 80; the stricter value is used
WS = b"\x00\t\n\x0c\r "
DELIM = b"()<>[]{}/%"


class PdfError(Exception):
    pass


class Ref(int):
    pass


class Name(str):
    pass


class Lexer:
    def __init__(self, data, pos=0):
        self.d, self.p = data, pos

    def skip(self):
        d = self.d
        while self.p < len(d):
            if d[self.p] in WS:
                self.p += 1
            elif d[self.p] == 37:  # comment
                while self.p < len(d) and d[self.p] not in b"\r\n":
                    self.p += 1
            else:
                return

    def next(self):
        """Return a Python value, or bytes for an operator/keyword; None at the end."""
        self.skip()
        d, p = self.d, self.p
        if p >= len(d):
            return None
        two = d[p:p + 2]
        if two == b"<<":
            self.p += 2
            out = {}
            while True:
                k = self.next()
                if k == b">>" or k is None:
                    return out
                out[k] = self.value()
        if two == b">>":
            self.p += 2
            return b">>"
        c = d[p:p + 1]
        if c == b"[":
            self.p += 1
            out = []
            while True:
                v = self.value()
                if v == b"]" or v is None:
                    return out
                out.append(v)
        if c in (b"]", b"{", b"}"):
            self.p += 1
            return c
        if c == b"(":
            return self.string()
        if c == b"<":
            e = d.index(b">", p)
            self.p = e + 1
            return ("str", d[p + 1:e])
        if c == b"/":
            e = p + 1
            while e < len(d) and d[e] not in WS and d[e] not in DELIM:
                e += 1
            self.p = e
            return Name(d[p + 1:e].decode("latin-1"))
        e = p
        while e < len(d) and d[e] not in WS and d[e] not in DELIM:
            e += 1
        if e == p:
            self.p += 1
            return c
        tok = d[p:e]
        self.p = e
        if re.fullmatch(rb"[+-]?\d+", tok):
            return int(tok)
        if re.fullmatch(rb"[+-]?(\d+\.\d*|\.\d+)", tok):
            return float(tok)
        return tok

    def string(self):
        d, depth, i = self.d, 0, self.p
        while i < len(d):
            if d[i] == 92:
                i += 1
            elif d[i] == 40:
                depth += 1
            elif d[i] == 41:
                depth -= 1
                if depth == 0:
                    break
            i += 1
        s = d[self.p + 1:i]
        self.p = i + 1
        return ("str", s)

    def value(self):
        v = self.next()
        if type(v) is int:
            m = re.compile(rb"\s+\d+\s+R(?![A-Za-z])").match(self.d, self.p)
            if m:
                self.p = m.end()
                return Ref(v)
        return v


class Pdf:
    def __init__(self, data):
        if not data.startswith(b"%PDF"):
            raise PdfError("not a PDF file")
        self.objs, self.streams = {}, {}
        pos = 0
        rx = re.compile(rb"(\d+)\s+\d+\s+obj\b")
        pending = []
        while True:
            m = rx.search(data, pos)
            if not m:
                break
            num, lx = int(m.group(1)), Lexer(data, m.end())
            val = lx.value()
            lx.skip()
            pos = lx.p
            if isinstance(val, dict) and data[pos:pos + 6] == b"stream":
                start = pos + 6
                start += 2 if data[start:start + 2] == b"\r\n" else 1
                length = val.get("Length")
                end = start + length if type(length) is int else -1
                if end < 0 or data[end:end + 20].lstrip()[:9] != b"endstream":
                    end = data.find(b"endstream", start)
                    if end < 0:
                        raise PdfError("a stream has no end")
                self.streams[num] = data[start:end]
                pos = end
                if val.get("Type") == "ObjStm":
                    pending.append(num)
            self.objs[num] = val
        self.trailer = {}
        for m in re.finditer(rb"trailer", data):
            t = Lexer(data, m.end()).value()
            if isinstance(t, dict):
                self.trailer.update(t)
        for o in self.objs.values():
            if isinstance(o, dict) and o.get("Type") == "XRef":
                self.trailer.update({k: v for k, v in o.items() if k in ("Root", "Encrypt")})
        if "Encrypt" in self.trailer:
            raise PdfError("the file is encrypted")
        for num in pending:
            head, raw = self.objs[num], self.decode(num)
            nums = [int(x) for x in raw[:self.get(head["First"])].split()]
            for i in range(0, len(nums), 2):
                self.objs.setdefault(nums[i], Lexer(raw, self.get(head["First"]) + nums[i + 1]).value())

    def get(self, v):
        for _ in range(20):
            if not isinstance(v, Ref):
                return v
            v = self.objs.get(int(v))
        raise PdfError("circular reference")

    def decode(self, num):
        raw, filters = self.streams[num], self.get(self.objs[num].get("Filter")) or []
        for f in filters if isinstance(filters, list) else [filters]:
            f = self.get(f)
            if f in ("FlateDecode", "Fl"):
                raw = zlib.decompressobj().decompress(raw)
            elif f in ("ASCII85Decode", "A85"):
                raw = base64.a85decode(raw.strip().removesuffix(b"~>"))
            else:
                raise PdfError(f"unsupported filter {f}")
        return raw

    def pages(self):
        root = self.get(self.trailer.get("Root"))
        if not isinstance(root, dict):
            raise PdfError("no document catalog")
        out, seen = [], set()

        def walk(ref, inherited):
            if int(ref) in seen:
                raise PdfError("the page tree loops")
            seen.add(int(ref))
            node = self.get(ref)
            inherited = {**inherited, **{k: node[k] for k in ("MediaBox", "Resources") if k in node}}
            if node.get("Type") == "Pages" or "Kids" in node:
                for kid in self.get(node["Kids"]):
                    walk(kid, inherited)
            else:
                out.append({**inherited, **node})
        walk(root["Pages"], {})
        return out


def mul(a, b):
    return (a[0] * b[0] + a[1] * b[2], a[0] * b[1] + a[1] * b[3],
            a[2] * b[0] + a[3] * b[2], a[2] * b[1] + a[3] * b[3],
            a[4] * b[0] + a[5] * b[2] + b[4], a[4] * b[1] + a[5] * b[3] + b[5])


PAINT = {b"S", b"s", b"f", b"F", b"f*", b"B", b"B*", b"b", b"b*", b"Tj", b"TJ", b"'", b'"', b"sh", b"BI"}


def inspect(pdf, content, resources, ctm, fonts, images, depth=0):
    """Return True if anything is painted; collect fonts used and effective image resolution."""
    res = pdf.get(resources) or {}
    xobjects, fontmap = pdf.get(res.get("XObject")) or {}, pdf.get(res.get("Font")) or {}
    lx, stack, args, painted = Lexer(content), [], [], False
    while True:
        tok = lx.next()
        if tok is None:
            return painted
        if not isinstance(tok, bytes):
            args.append(tok)
            continue
        if tok == b"q":
            stack.append(ctm)
        elif tok == b"Q" and stack:
            ctm = stack.pop()
        elif tok == b"cm" and len(args) >= 6:
            ctm = mul(args[-6:], ctm)
        elif tok == b"Tf" and len(args) >= 2 and args[-2] in fontmap:
            fonts.append(fontmap[args[-2]])
        elif tok == b"Do" and args and args[-1] in xobjects:
            ref = xobjects[args[-1]]
            x = pdf.get(ref)
            if x.get("Subtype") == "Image":
                painted = True
                w = (ctm[0] ** 2 + ctm[1] ** 2) ** .5 / 72
                h = (ctm[2] ** 2 + ctm[3] ** 2) ** .5 / 72
                if w and h:
                    images.append((min(pdf.get(x["Width"]) / w, pdf.get(x["Height"]) / h), w, h))
            elif x.get("Subtype") == "Form" and depth < 8:
                m = mul(pdf.get(x.get("Matrix")) or (1, 0, 0, 1, 0, 0), ctm)
                painted |= inspect(pdf, pdf.decode(int(ref)), x.get("Resources", resources), m, fonts, images, depth + 1)
        elif tok in PAINT:
            painted = True
            if tok == b"BI":  # inline image data is not parsed further
                return True
        args = []


def embedded(pdf, ref):
    f = pdf.get(ref)
    if f.get("Subtype") == "Type3":
        return True
    if f.get("Subtype") == "Type0":
        f = pdf.get(pdf.get(f["DescendantFonts"])[0])
    d = pdf.get(f.get("FontDescriptor")) or {}
    return any(k in d for k in ("FontFile", "FontFile2", "FontFile3"))


def check(data, trim=(8.5, 11.0), min_dpi=300):
    pdf = Pdf(data)
    pages = pdf.pages()
    n = len(pages)
    out = []

    def add(level, rule, message, where=()):
        out.append({"level": level, "rule": rule, "message": message, "pages": list(where)[:20]})

    if not PAGES[0] <= n <= PAGES[1]:
        add("fail", "page-count", f"{n} pages; a paperback needs {PAGES[0]} to {PAGES[1]}")
    if n % 2:
        add("warn", "page-count", f"{n} pages is odd; the printer will add a blank page")
    wrong, blank, bad_fonts, low = [], [], set(), {}
    for i, p in enumerate(pages, 1):
        x0, y0, x1, y1 = [float(pdf.get(v)) for v in pdf.get(p["MediaBox"])]
        if abs((x1 - x0) / 72 - trim[0]) > .01 or abs((y1 - y0) / 72 - trim[1]) > .01:
            wrong.append(i)
        parts = pdf.get(p.get("Contents")) if isinstance(pdf.get(p.get("Contents")), list) else [p.get("Contents")]
        content = b"\n".join(pdf.decode(int(r)) for r in parts if isinstance(r, Ref))
        fonts, images = [], []
        if not inspect(pdf, content, p.get("Resources"), (1, 0, 0, 1, 0, 0), fonts, images):
            blank.append(i)
        for f in fonts:
            if not embedded(pdf, f):
                bad_fonts.add(str(pdf.get(f).get("BaseFont")))
        poor = [m for m in images if m[0] < min_dpi - .5]
        if poor:
            low[i] = poor
    if wrong:
        add("fail", "trim-size", f"{len(wrong)} page(s) are not {trim[0]} x {trim[1]} in", wrong)
    if bad_fonts:
        add("fail", "fonts", "fonts not embedded: " + ", ".join(sorted(bad_fonts)))
    if low:
        every = [m for v in low.values() for m in v]
        dpi, w, h = min(every)
        big = max(every, key=lambda m: m[1] * m[2])
        add("warn", "resolution", f"{len(every)} image(s) below {min_dpi} DPI on {len(low)} page(s); lowest {dpi:.0f} DPI at "
            f"{w:.1f} x {h:.1f} in, largest {big[1]:.1f} x {big[2]:.1f} in at {big[0]:.0f} DPI", low)
    runs, run = [], []
    for i in range(1, n + 2):
        if i in blank:
            run.append(i)
        elif run:
            runs.append(run)
            run = []
    for r in runs:
        limit = BLANK_END if r[-1] == n else BLANK_INSIDE
        if len(r) > limit:
            add("fail", "blank-pages", f"{len(r)} blank pages in a row; the limit here is {limit}", r)
    if n < SPINE_TEXT_MIN:
        add("note", "spine", f"{n} pages: leave the spine empty (spine text needs {SPINE_TEXT_MIN} or more)")
    return {"pages": n, "blank_pages": len(blank), "findings": out, "passed": not any(f["level"] == "fail" for f in out)}


def main(argv=None):
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("pdf")
    ap.add_argument("--trim", default="8.5x11")
    ap.add_argument("--min-dpi", type=int, default=300)
    ap.add_argument("--json", action="store_true")
    a = ap.parse_args(argv)
    try:
        trim = tuple(float(v) for v in a.trim.lower().split("x"))
        if len(trim) != 2:
            raise ValueError("trim must look like 8.5x11")
        with open(a.pdf, "rb") as f:
            r = check(f.read(), trim, a.min_dpi)
    except (OSError, PdfError, ValueError, KeyError, TypeError, AttributeError, IndexError, zlib.error) as e:
        print(f"Could not check the file: {e}", file=sys.stderr)
        return 2
    if a.json:
        print(json.dumps(r, indent=2))
    else:
        print(f"{r['pages']} pages, {r['blank_pages']} blank. {'No failures.' if r['passed'] else 'FAILED.'}")
        for f in r["findings"]:
            print(f"  {f['level'].upper():5} {f['rule']}: {f['message']}" + (f" (pages {', '.join(map(str, f['pages']))})" if f["pages"] else ""))
    return 0 if r["passed"] else 1


if __name__ == "__main__":
    sys.exit(main())
