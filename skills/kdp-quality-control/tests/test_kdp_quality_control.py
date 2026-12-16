import importlib.util
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent


def load(name):
    spec = importlib.util.spec_from_file_location(name, ROOT / "scripts" / f"{name}.py")
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    return mod


k = load("check_interior")


def pdf(pages=24, trim=(612, 792), embed=True, dpi=300, blank=(), extra=b""):
    """Build a small PDF: each page shows one 2 x 2 inch image and one word, unless it is blank."""
    px = int(dpi * 2)
    objs = [b"<</Type/Catalog/Pages 2 0 R>>",
            b"<</Type/Pages/Count %d/Kids[%s]>>" % (pages, b" ".join(b"%d 0 R" % (8 + i) for i in range(pages))),
            b"<</Type/XObject/Subtype/Image/Width %d/Height %d/Length 1>>\nstream\n0\nendstream" % (px, px),
            b"<</Type/Font/Subtype/TrueType/BaseFont/Demo/FontDescriptor 5 0 R>>",
            b"<</Type/FontDescriptor%s>>" % (b"/FontFile2 3 0 R" if embed else b""),
            b"<</Length 59>>\nstream\nq 144 0 0 144 72 72 cm /I Do Q BT /F 12 Tf (a \\) b) Tj ET  \n  \nendstream",
            b"<</Length 4>>\nstream\nq Q \nendstream"]
    for i in range(pages):
        objs.append(b"<</Type/Page/Parent 2 0 R/MediaBox[0 0 %d %d]/Contents %d 0 R/Resources<</XObject<</I 3 0 R>>/Font<</F 4 0 R>>>>>>"
                    % (*trim, 7 if i + 1 in blank else 6))
    body = b"".join(b"%d 0 obj\n%s\nendobj\n" % (n, o) for n, o in enumerate(objs, 1))
    return b"%PDF-1.4\n" + body + b"trailer<</Root 1 0 R" + extra + b">>"


def rules(data, level=None, **kw):
    return {f["rule"] for f in k.check(data, **kw)["findings"] if level in (None, f["level"])}


class Interior(unittest.TestCase):
    def test_good_book_passes(self):
        r = k.check(pdf(80))
        self.assertTrue(r["passed"])
        self.assertEqual((r["pages"], r["blank_pages"], r["findings"]), (80, 0, []))

    def test_each_failure_is_found(self):
        self.assertIn("page-count", rules(pdf(22), "fail"))
        self.assertIn("trim-size", rules(pdf(trim=(595, 842)), "fail"))
        self.assertIn("fonts", rules(pdf(embed=False), "fail"))

    def test_low_resolution_is_a_warning_with_size(self):
        r = k.check(pdf(80, dpi=150))
        self.assertTrue(r["passed"])
        self.assertIn("150 DPI at 2.0 x 2.0 in", r["findings"][0]["message"])

    def test_blank_run_limits(self):
        self.assertNotIn("blank-pages", rules(pdf(40, blank=range(5, 9))))
        self.assertIn("blank-pages", rules(pdf(40, blank=range(5, 10)), "fail"))
        self.assertNotIn("blank-pages", rules(pdf(40, blank=range(31, 41))))
        self.assertIn("blank-pages", rules(pdf(40, blank=range(30, 41)), "fail"))

    def test_custom_trim(self):
        self.assertNotIn("trim-size", rules(pdf(trim=(432, 648)), trim=(6.0, 9.0)))

    def test_unreadable_files_are_refused(self):
        for bad in (b"hello", b"%PDF-1.4\n", pdf(extra=b"/Encrypt 9 0 R")):
            with self.assertRaises(k.PdfError):
                k.check(bad)


if __name__ == "__main__":
    unittest.main()
