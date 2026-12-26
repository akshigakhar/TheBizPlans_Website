#!/usr/bin/env python3
"""Generate canonical tags, sitemap.xml, and robots.txt from the site's HTML files."""
from __future__ import annotations

import argparse
import json
from html import escape
from html.parser import HTMLParser
from pathlib import Path
import re
import subprocess
import sys
from urllib.parse import unquote, urlsplit


ROOT = Path(__file__).resolve().parents[1]
ORIGIN = "https://thebizplans.com"


def root_html_pages():
    # Startup Ranking requires a byte-exact plain-text token at this HTML path.
    return (page for page in ROOT.glob("*.html") if page.name != "startupranking1372374822183310.html")


class PageParser(HTMLParser):
    def __init__(self) -> None:
        super().__init__()
        self.robots: list[str] = []
        self.links: list[str] = []

    def handle_starttag(self, tag: str, attrs_list: list[tuple[str, str | None]]) -> None:
        attrs = {key.lower(): value or "" for key, value in attrs_list}
        if tag == "meta" and attrs.get("name", "").lower() == "robots":
            self.robots.extend(value.strip().lower() for value in attrs.get("content", "").split(","))
        if tag == "a" and attrs.get("href"):
            self.links.append(attrs["href"])


def redirect_targets() -> dict[str, str]:
    """Read Apache rules and the root HTML redirect stubs deployed to S3."""
    config = (ROOT / ".htaccess").read_text(encoding="utf-8")
    redirects = {}
    for old, new in re.findall(
        r"^RewriteRule +\^([a-z0-9-]+\\\.html)\$ +(\S+) +\[[^\n]*R=30[12]",
        config, re.M,
    ):
        redirects[old.replace(r"\.", ".")] = "index.html" if new == ORIGIN + "/" else new.lstrip("/")
    for old, new in re.findall(r'^Redirect +30[12] +"(/[^"]+)" +(\S+)', config, re.M):
        redirects[old.lstrip("/")] = new.lstrip("/")
    for page in ROOT.glob("*.html"):
        match = re.search(
            r'<meta http-equiv="refresh" content="0; url=(?:' + re.escape(ORIGIN)
            + r')?(/(?:[a-z0-9-]+\.html)?)">',
            page.read_text(encoding="utf-8"), re.I,
        )
        if match:
            target = match[1].lstrip("/") or "index.html"
            if redirects.get(page.name, target) != target:
                raise ValueError(f"{page.name}: Apache rule and HTML redirect disagree")
            redirects[page.name] = target
    return redirects


def canonical_url(page: Path) -> str:
    return f"{ORIGIN}/" if page.name == "index.html" else f"{ORIGIN}/{page.relative_to(ROOT)}"


def set_canonical(source: str, url: str, page: Path) -> str:
    tag = f'<link rel="canonical" href="{url}">'
    pattern = re.compile(r'<link\b(?=[^>]*\brel=["\'][^"\']*\bcanonical\b[^"\']*["\'])[^>]*>', re.I)
    matches = list(pattern.finditer(source))
    if matches:
        start, end = matches[0].span()
        source = source[:start] + tag + source[end:]
        for duplicate in reversed(list(pattern.finditer(source))[1:]):
            source = source[:duplicate.start()] + source[duplicate.end():]
        return source
    head = re.search(r"<head(?:\s[^>]*)?>", source, re.I)
    if not head:
        raise ValueError(f"{page.name}: cannot add a canonical because <head> is missing")
    return source[:head.end()] + "\n    " + tag + source[head.end():]


def local_html_target(raw: str) -> str | None:
    if not raw or raw.startswith(("#", "mailto:", "tel:", "javascript:", "data:", "//")):
        return None
    parsed = urlsplit(raw)
    if parsed.scheme in {"http", "https"} and parsed.netloc not in {"thebizplans.com", "www.thebizplans.com"}:
        return None
    path = unquote(parsed.path).lstrip("/")
    if not path:
        return "index.html"
    return path if path.endswith(".html") else None


def last_modified(page: Path) -> str:
    """Use editorial dates for blog posts and case Articles, Git dates elsewhere."""
    case = page.parent == ROOT / "case-laws"
    if case or (page.name.startswith("blog-") and page.name != "blog-learning-hub.html"):
        source = page.read_text(encoding="utf-8")
        def article_dates(value):
            if isinstance(value, dict):
                types = value.get("@type", [])
                types = [types] if isinstance(types, str) else types
                # Legacy case BlogPostings retain their Git-based lastmod.
                if "Article" in types or (not case and "BlogPosting" in types):
                    date = value.get("dateModified") or value.get("datePublished")
                    if date:
                        yield date
                for child in value.values():
                    yield from article_dates(child)
            elif isinstance(value, list):
                for child in value:
                    yield from article_dates(child)
        dates = []
        for block in re.findall(r'<script\b[^>]*type=["\']application/ld\+json["\'][^>]*>(.*?)</script>', source, re.S | re.I):
            dates.extend(article_dates(json.loads(block)))
        if dates:
            if len(set(dates)) != 1 or not re.fullmatch(r"\d{4}-\d{2}-\d{2}", dates[0]):
                raise ValueError(f"{page.name}: inconsistent editorial modification dates")
            return dates[0]
    # Git still prints commit headers for ignored changes. A numstat row
    # identifies commits that changed more than shared footer navigation.
    footer_links = (
        r'^[[:space:]]*<li><a href="(services|/business-plan-writing-services)\.html">'
        r'Business Plan Writing Services</a></li>[[:space:]]*$'
        r'|^[[:space:]]*<li><a href="partners\.html">Referral Partners</a></li>[[:space:]]*$'
    )
    result = subprocess.run(
        ["git", "log", "--format=%cs", "--numstat", "-I", footer_links, "--", str(page.relative_to(ROOT))],
        cwd=ROOT,
        check=True,
        capture_output=True,
        text=True,
    )
    date = ""
    for line in result.stdout.splitlines():
        if re.fullmatch(r"\d{4}-\d{2}-\d{2}", line):
            date = line
        elif date and "\t" in line:
            return date
    raise ValueError(f"{page.name}: no modification date in Git history")


def generated_sitemap(pages: list[Path]) -> str:
    entries = "\n".join(
        "  <url>\n"
        f"    <loc>{escape(canonical_url(page))}</loc>\n"
        f"    <lastmod>{last_modified(page)}</lastmod>\n"
        "  </url>"
        for page in pages
    )
    return (
        '<?xml version="1.0" encoding="UTF-8"?>\n'
        '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'
        f"{entries}\n"
        "</urlset>\n"
    )


def generated_robots() -> str:
    crawlers = (
        "*",
        "GPTBot",
        "OAI-SearchBot",
        "ChatGPT-User",
        "ClaudeBot",
        "Claude-User",
        "Claude-SearchBot",
        "PerplexityBot",
        "Perplexity-User",
        "Google-Extended",
        "Applebot-Extended",
        "CCBot",
        "Meta-ExternalAgent",
        "MistralAI-User",
        "DuckAssistBot",
        "YouBot",
        "cohere-ai",
    )
    rules = """Allow: /
Disallow: /*?*
Disallow: /.git/
Disallow: /.github/
Disallow: /docs/
Disallow: /scripts/
Disallow: /scss/
Disallow: /search"""
    groups = "\n\n".join(f"User-agent: {crawler}\n{rules}" for crawler in crawlers)
    return (
        "# Generated by scripts/generate_seo.py. Do not edit by hand.\n"
        f"{groups}\n\n"
        f"Sitemap: {ORIGIN}/sitemap.xml\n"
    )


def update(path: Path, content: str, check: bool, stale: list[str]) -> None:
    existing = path.read_text(encoding="utf-8") if path.exists() else ""
    if existing == content:
        return
    stale.append(path.relative_to(ROOT).as_posix())
    if not check:
        path.write_text(content, encoding="utf-8")


def main() -> int:
    arg_parser = argparse.ArgumentParser()
    arg_parser.add_argument("--check", action="store_true", help="fail instead of updating stale generated files")
    arg_parser.add_argument("--pages", nargs="+", help="update only these pages and their sitemap entries, preserving unrelated metadata")
    args = arg_parser.parse_args()

    pages = sorted([*root_html_pages(), *ROOT.glob("case-laws/*.html")], key=lambda page: (page.name != "index.html", page))
    page_names = {str(page.relative_to(ROOT)) for page in pages}
    if args.pages:
        unknown = set(args.pages) - page_names
        if unknown:
            arg_parser.error("Unknown pages: " + ", ".join(sorted(unknown)))
        pages = [page for page in pages if str(page.relative_to(ROOT)) in args.pages]
    redirect_sources = redirect_targets().keys() - {"index.html"}
    indexable = []
    stale: list[str] = []
    broken: list[str] = []

    for page in pages:
        if page.name in redirect_sources:
            continue
        source = page.read_text(encoding="utf-8")
        parser = PageParser()
        parser.feed(source)
        for raw in parser.links:
            target = local_html_target(raw)
            if target and page.parent != ROOT and not urlsplit(raw).path.startswith("/") and not urlsplit(raw).netloc:
                target = str((page.parent / target).resolve().relative_to(ROOT))
            if target and target not in page_names:
                broken.append(f"{page.name}: {raw}")
        if "noindex" not in parser.robots:
            indexable.append(page)
        update(page, set_canonical(source, canonical_url(page), page), args.check, stale)

    sitemap = generated_sitemap(indexable)
    if args.pages:
        # Add or refresh selected pages while preserving unrelated entries.
        existing = (ROOT / "sitemap.xml").read_text(encoding="utf-8")
        entries = {re.search(r"<loc>(.*?)</loc>", block).group(1): block
                   for block in re.findall(r"  <url>.*?</url>", existing, re.S)}
        for page in pages:
            entries.pop(canonical_url(page), None)
        for block in re.findall(r"  <url>.*?</url>", sitemap, re.S):
            url = re.search(r"<loc>(.*?)</loc>", block).group(1)
            entries[url] = block
        sitemap = ('<?xml version="1.0" encoding="UTF-8"?>\n'
                   '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'
                   + "\n".join(entries[url] for url in sorted(entries)) + "\n</urlset>\n")
    update(ROOT / "sitemap.xml", sitemap, args.check, stale)
    update(ROOT / "robots.txt", generated_robots(), args.check, stale)

    if broken:
        print("Broken internal page links:\n" + "\n".join(f"  {item}" for item in broken), file=sys.stderr)
        return 1
    if args.check and stale:
        print("Generated SEO files are stale: " + ", ".join(stale), file=sys.stderr)
        print("Run: python3 scripts/generate_seo.py", file=sys.stderr)
        return 1
    action = "Checked" if args.check else "Generated"
    print(f"{action} canonicals and sitemap metadata for {len(indexable)} indexable pages.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
