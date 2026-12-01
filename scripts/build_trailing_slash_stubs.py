#!/usr/bin/env python3
"""Stage existing-style redirect pages for the S3 keys used by HTML slash URLs."""

import argparse
from pathlib import Path
import re

from generate_seo import ROOT, redirect_targets


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("destination", type=Path)
    args = parser.parse_args()

    template = (ROOT / "industries/index.html").read_text(encoding="utf-8")
    template_target = "/sample-business-plans.html"
    redirects = redirect_targets()
    for page in sorted(ROOT.glob("*.html")):
        name = page.name
        if not re.fullmatch(r"[a-z0-9-]+\.html", name):
            raise ValueError(f"Invalid HTML filename for a slash redirect: {name}")

        # Point slash URLs for aliases directly at their final destinations.
        target = redirects.get(name, name)
        if not (ROOT / target).is_file() or (target != "index.html" and target in redirects):
            raise ValueError(f"Slash redirect for {name} must target a live page: {target}")
        path = "/" if target == "index.html" else f"/{target}"

        # S3 can hold both the file key and this index key. A checkout cannot
        # have a file and a directory of the same name, so stage separately.
        stub = args.destination / name / "index.html"
        stub.parent.mkdir(parents=True, exist_ok=True)
        stub.write_text(template.replace(template_target, path), encoding="utf-8")


if __name__ == "__main__":
    main()
