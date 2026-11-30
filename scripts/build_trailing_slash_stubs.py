#!/usr/bin/env python3
"""Stage existing-style redirect pages for the S3 keys used by HTML slash URLs."""

import argparse
from pathlib import Path
import re

from generate_seo import ORIGIN, ROOT


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("destination", type=Path)
    args = parser.parse_args()

    template = (ROOT / "industries/index.html").read_text(encoding="utf-8")
    template_target = "/sample-business-plans.html"
    manifest = Path(__file__).with_name("trailing-slash-pages.txt")
    for name in manifest.read_text(encoding="utf-8").splitlines():
        if not re.fullmatch(r"[a-z0-9-]+\.html", name):
            raise ValueError(f"Invalid HTML filename in {manifest.name}: {name}")

        # Use the existing canonical destination to avoid sending a slash URL
        # through one of the site's legacy redirect pages.
        page = (ROOT / name).read_text(encoding="utf-8")
        canonical = re.search(r'<link rel="canonical" href="([^"]+)">', page)
        if not canonical:
            raise ValueError(f"Missing canonical in {name}")
        path = canonical[1].removeprefix(ORIGIN)
        if path == "/":
            target = ROOT / "index.html"
        elif re.fullmatch(r"/[a-z0-9-]+\.html", path):
            target = ROOT / path[1:]
        else:
            raise ValueError(f"Invalid canonical in {name}: {canonical[1]}")
        if not target.is_file():
            raise ValueError(f"Canonical target for {name} is missing: {path}")

        # S3 can hold both the file key and this index key. A checkout cannot
        # have a file and a directory of the same name, so stage separately.
        stub = args.destination / name / "index.html"
        stub.parent.mkdir(parents=True, exist_ok=True)
        stub.write_text(template.replace(template_target, path), encoding="utf-8")


if __name__ == "__main__":
    main()
