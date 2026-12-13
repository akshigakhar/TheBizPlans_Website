#!/usr/bin/env python3
"""Prepend branded covers to downloads/*.pdf.

Install with: python -m pip install 'pypdf==6.10.0' reportlab 'fonttools[woff]'
Run with: python scripts/build_pdf_covers.py
Verify against the original files with: python scripts/build_pdf_covers.py --verify-against DIR
DIR must contain the original PDFs with the same filenames.
"""

import argparse
from collections import defaultdict
from html.parser import HTMLParser
from io import BytesIO
from pathlib import Path
from tempfile import NamedTemporaryFile
from urllib.parse import unquote, urljoin, urlsplit

from fontTools.ttLib import TTFont as WebFont
from pypdf import PdfReader, PdfWriter
from pypdf.generic import NameObject, TextStringObject
from reportlab.lib.colors import HexColor, white
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.pdfgen.canvas import Canvas

ROOT = Path(__file__).resolve().parents[1]
SITE = "https://thebizplans.com/"
PRIORITY = (
    "daycare-business-plan-sample.pdf",
    "construction-business-plan-template.pdf",
    "daycare-business-plan-template.pdf",
    "car-dealership-business-plan-sample.pdf",
)
MARKER = NameObject("/TheBizPlansLeadCover")
PHONE = "tel:+16478968362"
EMAIL = "mailto:info@thebizplans.com"
HEADING = "Free sample from The Biz Plans — Business Plan Writers in Toronto"
OFFER = (
    "Want this plan written for YOUR business? "
    "A lender-ready plan, 40–45+ pages, delivered in 7 business days."
)
CTA = "Get the full plan / download more samples"
GOOGLE_REVIEWS = "5.0 from 11 Google reviews"

# Brand tokens from css/style.css and typefaces from css/fonts.css.
BLUE = HexColor("#1363C6")
LIGHT = HexColor("#F4F7FE")
NAVY = HexColor("#14183E")


class DownloadPage(HTMLParser):
    def __init__(self, path):
        super().__init__()
        self.canonical = None
        self.gated = False
        self.links = []
        self.feed(path.read_text(encoding="utf-8"))

    def handle_starttag(self, tag, attributes):
        attrs = dict(attributes)
        if tag == "link" and attrs.get("rel") == "canonical":
            self.canonical = attrs.get("href")
        if tag == "script" and urlsplit(attrs.get("src") or "").path.lstrip("/") == "js/download-gate.js":
            self.gated = True
        if tag == "a" and attrs.get("href"):
            self.links.append(attrs["href"])


def download_targets():
    hub = DownloadPage(ROOT / "sample-business-plans.html").canonical
    if not hub or not hub.startswith(SITE):
        raise ValueError("Missing canonical URL for the samples hub")

    matches = defaultdict(list)
    for path in sorted(ROOT.glob("*.html")):
        page = DownloadPage(path)
        if not (page.gated and page.canonical and page.canonical.startswith(SITE)):
            continue
        for href in page.links:
            url = urlsplit(urljoin(page.canonical, href))
            if url.netloc != "thebizplans.com" or not url.path.startswith("/downloads/"):
                continue
            filename = unquote(url.path).removeprefix("/downloads/")
            if "/" not in filename and filename.endswith(".pdf"):
                # Prefer a dedicated sample page over a shared template landing page.
                matches[filename].append((not path.name.startswith("blog-sample-"), page.canonical))
    return {name: min(pages)[1] for name, pages in matches.items()}, hub


def register_fonts():
    for name, filename in (("Ubuntu", "ubuntu-700.woff2"), ("Open Sans", "open-sans-400.woff2")):
        with WebFont(ROOT / "fonts" / filename) as font:
            font.flavor = None
            ttf = BytesIO()
            font.save(ttf)
        ttf.seek(0)
        pdfmetrics.registerFont(TTFont(name, ttf))


def cover_page(url):
    output = BytesIO()
    pdf = Canvas(output, pagesize=(612, 792), invariant=True)
    pdf.setFillColor(LIGHT)
    pdf.rect(0, 0, 612, 792, fill=1, stroke=0)
    pdf.setFillColor(NAVY)
    pdf.rect(0, 486, 612, 306, fill=1, stroke=0)
    pdf.setFillColor(BLUE)
    pdf.rect(56, 708, 52, 5, fill=1, stroke=0)

    pdf.setFillColor(white)
    pdf.setFont("Ubuntu", 34)
    heading = pdf.beginText(56, 650)
    heading.setLeading(43)
    for line in ("Free sample from", "The Biz Plans —", "Business Plan Writers in Toronto"):
        heading.textLine(line)
    pdf.drawText(heading)

    pdf.setFillColor(NAVY)
    pdf.setFont("Open Sans", 17)
    offer = pdf.beginText(56, 425)
    offer.setLeading(26)
    for line in (
        "Want this plan written for YOUR business?",
        "A lender-ready plan, 40–45+ pages, delivered",
        "in 7 business days.",
    ):
        offer.textLine(line)
    pdf.drawText(offer)

    pdf.setFillColor(BLUE)
    pdf.roundRect(56, 281, 350, 47, 23.5, fill=1, stroke=0)
    pdf.setFillColor(white)
    pdf.setFont("Ubuntu", 15)
    pdf.drawCentredString(231, 299, CTA)
    pdf.linkURL(url, (56, 281, 406, 328))

    pdf.setFillColor(BLUE)
    pdf.setFont("Open Sans", 15)
    for label, target, y in (
        ("Call +1-647-896-8362", PHONE, 234),
        ("Email info@thebizplans.com", EMAIL, 202),
    ):
        width = pdfmetrics.stringWidth(label, "Open Sans", 15)
        pdf.drawString(56, y, label)
        pdf.line(56, y - 3, 56 + width, y - 3)
        pdf.linkURL(target, (56, y - 5, 56 + width, y + 16))

    pdf.setFillColor(NAVY)
    pdf.drawString(56, 166, GOOGLE_REVIEWS)

    pdf.save()
    return PdfReader(output).pages[0]


def verify_cover(page, url):
    if page.get(MARKER) != "1":
        raise ValueError("Missing cover marker")
    copy = " ".join(page.extract_text().split())
    for expected in (HEADING, OFFER, CTA, "Call +1-647-896-8362", "Email info@thebizplans.com", GOOGLE_REVIEWS):
        if expected not in copy:
            raise ValueError(f"Missing cover text: {expected}")
    targets = []
    for ref in page.get("/Annots", []):
        annotation = ref.get_object()
        action = annotation["/A"]
        x1, y1, x2, y2 = annotation["/Rect"]
        if annotation["/Subtype"] != "/Link" or action["/S"] != "/URI" or not (x1 < x2 and y1 < y2):
            raise ValueError("Invalid cover link annotation")
        targets.append(action["/URI"])
    if sorted(targets) != sorted((PHONE, EMAIL, url)):
        raise ValueError(f"Unexpected cover links: {targets}")


def page_contents(page):
    contents = page.get_contents()
    return contents.get_data() if contents is not None else None


def object_location(reader, ref):
    return (
        reader.xref.get(ref.generation, {}).get(ref.idnum),
        reader.xref_objStm.get(ref.idnum),
    )


def verify(original, updated, url):
    if not updated.startswith(original):
        raise ValueError("Original PDF bytes are missing or changed")
    before = PdfReader(BytesIO(original))
    after = PdfReader(BytesIO(updated))
    if len(after.pages) != len(before.pages) + 1:
        raise ValueError("Expected exactly one additional page")
    verify_cover(after.pages[0], url)
    for number, (old, new) in enumerate(zip(before.pages, after.pages[1:]), start=1):
        old_ref, new_ref = old.indirect_reference, new.indirect_reference
        if new.get(MARKER) or (old_ref.idnum, old_ref.generation) != (new_ref.idnum, new_ref.generation):
            raise ValueError(f"Unexpected original page reference on page {number}")
        if object_location(before, old_ref) != object_location(after, new_ref):
            raise ValueError(f"Original page object was rewritten on page {number}")
        if page_contents(old) != page_contents(new) or old.extract_text() != new.extract_text():
            raise ValueError(f"Original content changed on page {number}")
    return len(before.pages), len(after.pages)


def prepend(path, url):
    original = path.read_bytes()
    reader = PdfReader(BytesIO(original))
    if reader.pages[0].get(MARKER):
        verify_cover(reader.pages[0], url)
        print(f"Skipped {path.name} (cover already present)")
        return

    # Incremental writing retains the original PDF verbatim and appends a new revision.
    writer = PdfWriter(reader, incremental=True)
    writer.insert_page(cover_page(url), 0)[MARKER] = TextStringObject("1")
    output = BytesIO()
    writer.write(output)
    updated = output.getvalue()
    before, after = verify(original, updated, url)
    with NamedTemporaryFile(dir=path.parent, delete=False) as temp:
        tmp_path = Path(temp.name)
        try:
            temp.write(updated)
            temp.close()
            tmp_path.chmod(path.stat().st_mode)
            tmp_path.replace(path)
        finally:
            tmp_path.unlink(missing_ok=True)
    print(f"Updated {path.name}: {before} -> {after} | {url}")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--verify-against", type=Path, metavar="DIR")
    args = parser.parse_args()
    targets, hub = download_targets()
    if args.verify_against is None:
        register_fonts()
    pdfs = {path.name: path for path in (ROOT / "downloads").glob("*.pdf")}
    for name in (*PRIORITY, *sorted(pdfs.keys() - set(PRIORITY))):
        path = pdfs[name]
        url = targets.get(name, hub)
        if args.verify_against is None:
            prepend(path, url)
        else:
            before, after = verify((args.verify_against / name).read_bytes(), path.read_bytes(), url)
            print(f"Verified {name}: {before} -> {after} | {url}")


if __name__ == "__main__":
    main()
