#!/usr/bin/env python3
"""Install the shared, curated site footer on every static page."""

from pathlib import Path
import argparse
import re

from update_global_menu import is_redirect_stub, site_links, site_pages

ROOT = Path(__file__).resolve().parents[1]

def links(items: list[tuple[str, str]]) -> str:
    lines = []
    for label, href in items:
        lines.append(f'              <li><a href="{href}">{label}</a></li>')
    return "\n".join(lines)


def group(title: str, items: list[tuple[str, str]]) -> str:
    return f'''      <nav class="site-footer__group" aria-label="{title}">
        <h2>{title}</h2>
        <ul class="site-footer__links">
{links(items)}
        </ul>
      </nav>'''


SERVICES = [("Business Plan Writers", "/business-plan-writing-services.html"), ("Bank Loan Plans", "bank-loan-business-plans.html"), ("CSBFP Plans", "canada-small-business-financing-program.html"), ("Investor Plans", "investor-business-plan.html"), ("Immigration Plans", "immigration-business-plans.html"), ("Financial Modelling", "financial-modeling.html"), ("Plan Review", "business-plan-review.html"), ("View All Services", "services.html")]
RESOURCE_GROUPS = [
    ("Financing", [("CSBFP", "canada-small-business-financing-program.html"), ("BDC", "business-development-bank-of-canada.html"), ("RBC", "royal-bank-of-canada.html"), ("TD", "td-canada-trust.html"), ("Scotiabank", "scotiabank.html"), ("CIBC", "cibc.html"), ("FCC", "farm-credit-canada.html"), ("How Banks Evaluate Plans", "how-banks-evaluate-business-plans.html")]),
    ("Samples &amp; Free Tools", [("Sample Library", "sample-business-plans.html"), ("Plan Generator", "business-plan-generator.html"), ("Calculators", "business-calculators.html"), ("Free Template", "free-business-plan-template.html"), ("Benchmarks 2026", "canadian-business-plan-benchmarks-2026.html"), ("Daycare Sample", "blog-sample-daycare-business-plan.html"), ("Pharmacy Sample", "blog-sample-pharmacy-business-plan.html"), ("Liquor Store Sample", "blog-sample-liquor-store-business-plan.html")]),
    ("Industries", [("Marine", "marine-business-plans.html"), ("Logistics", "logistics-business-plans.html"), ("Medical Services", "medical-services-business-plans.html"), ("Daycare", "daycare-business-plans.html"), ("Food &amp; Franchise", "food-franchise-business-plans.html"), ("Construction", "construction-business-plans.html"), ("View All Industries", "industry-business-plans.html")]),
]
COMPANY = [("About &amp; Credentials", "/about.html"), ("Case Studies", "case-studies.html"), ("Testimonials", "testimonials.html"), ("Books", "books.html"), ("Referral Partners", "partners.html"), ("Pricing", "pricing.html"), ("Contact", "contact.html")]

# Business Plan Writers by City: Toronto first, then the other Greater
# Toronto Area cities, then the rest. Every city writer page on the site.
CITIES = [
    ("Toronto", [("Toronto", "toronto-business-plan-writers.html")]),
    ("Greater Toronto Area", [("Ajax", "ajax-business-plan-writers.html"), ("Brampton", "brampton-business-plan-writers.html"), ("Burlington", "burlington-business-plan-writers.html"), ("Hamilton", "hamilton-business-plan-writers.html"), ("Markham", "markham-business-plan-writers.html"), ("Milton", "milton-business-plan-writers.html"), ("Mississauga", "mississauga-business-plan-writers.html"), ("Newmarket", "newmarket-business-plan-writers.html"), ("Oakville", "oakville-business-plan-writers.html"), ("Oshawa", "oshawa-business-plan-writers.html"), ("Pickering", "pickering-business-plan-writers.html"), ("Richmond Hill", "richmond-hill-business-plan-writers.html"), ("Vaughan", "vaughan-business-plan-writers.html"), ("Whitby", "whitby-business-plan-writers.html")]),
    ("Other cities", [("Abbotsford", "abbotsford-business-plan-writers.html"), ("Airdrie", "airdrie-business-plan-writers.html"), ("Barrie", "barrie-business-plan-writers.html"), ("Belleville", "belleville-business-plan-writers.html"), ("Brantford", "brantford-business-plan-writers.html"), ("Burnaby", "burnaby-business-plan-writers.html"), ("Calgary", "calgary-business-plan-writers.html"), ("Cambridge", "cambridge-business-plan-writers.html"), ("Chatham-Kent", "chatham-kent-business-plan-writers.html"), ("Chicago", "chicago-business-plan-writers.html"), ("Coquitlam", "coquitlam-business-plan-writers.html"), ("Dallas", "dallas-business-plan-writers.html"), ("Edmonton", "edmonton-business-plan-writers.html"), ("Fredericton", "fredericton-business-plan-writers.html"), ("Gatineau", "gatineau-business-plan-writers.html"), ("Guelph", "guelph-business-plan-writers.html"), ("Halifax", "halifax-business-plan-writers.html"), ("Houston", "houston-business-plan-writers.html"), ("Kelowna", "kelowna-business-plan-writers.html"), ("Kingston", "kingston-business-plan-writers.html"), ("Kitchener-Waterloo", "kitchener-waterloo-business-plan-writers.html"), ("Langley", "langley-business-plan-writers.html"), ("Laval", "laval-business-plan-writers.html"), ("Lethbridge", "lethbridge-business-plan-writers.html"), ("London", "london-business-plan-writers.html"), ("Longueuil", "longueuil-business-plan-writers.html"), ("Los Angeles", "los-angeles-business-plan-writers.html"), ("Medicine Hat", "medicine-hat-business-plan-writers.html"), ("Moncton", "moncton-business-plan-writers.html"), ("Montreal", "montreal-business-plan-writers.html"), ("Nanaimo", "nanaimo-business-plan-writers.html"), ("New York City", "new-york-city-business-plan-writers.html"), ("Niagara Falls", "niagara-falls-business-plan-writers.html"), ("North Bay", "north-bay-business-plan-writers.html"), ("Ottawa", "ottawa-business-plan-writers.html"), ("Peterborough", "peterborough-business-plan-writers.html"), ("Philadelphia", "philadelphia-business-plan-writers.html"), ("Phoenix", "phoenix-business-plan-writers.html"), ("Quebec City", "quebec-city-business-plan-writers.html"), ("Red Deer", "red-deer-business-plan-writers.html"), ("Regina", "regina-business-plan-writers.html"), ("Richmond", "richmond-business-plan-writers.html"), ("Saint John", "saint-john-business-plan-writers.html"), ("San Antonio", "san-antonio-business-plan-writers.html"), ("San Diego", "san-diego-business-plan-writers.html"), ("San Jose", "san-jose-business-plan-writers.html"), ("Sarnia", "sarnia-business-plan-writers.html"), ("Saskatoon", "saskatoon-business-plan-writers.html"), ("Sault Ste. Marie", "sault-ste-marie-business-plan-writers.html"), ("Sherbrooke", "sherbrooke-business-plan-writers.html"), ("St. Catharines", "st-catharines-business-plan-writers.html"), ("St. John's", "st-johns-business-plan-writers.html"), ("Sudbury", "sudbury-business-plan-writers.html"), ("Surrey", "surrey-business-plan-writers.html"), ("Thunder Bay", "thunder-bay-business-plan-writers.html"), ("Vancouver", "vancouver-business-plan-writers.html"), ("Victoria", "victoria-business-plan-writers.html"), ("Windsor", "windsor-business-plan-writers.html"), ("Winnipeg", "winnipeg-business-plan-writers.html")]),
]
CITIES_HTML = "\n".join(links(cities) for _label, cities in CITIES)
EMAIL_ACTION = (
    '        <a class="btn btn-primary site-footer__email" '
    'href="mailto:info@thebizplans.com">Email Us</a>'
)

FOOTER = f'''<footer id="footer" class="site-footer">
  <div class="site-footer__cta">
    <div class="container site-footer__cta-inner">
      <h2>Ready to start?</h2>
      <a class="btn site-footer__call" href="tel:+16478968362" aria-label="Call +1-647-896-8362">+1-647-896-8362</a>
    </div>
  </div>
  <div class="container site-footer__body">
    <div class="site-footer__grid">
      <section class="site-footer__brand" aria-labelledby="footer-brand-heading">
        <h2 id="footer-brand-heading">
          <img src="img/the-biz-plans-business-plan-consulting-logo.webp" alt="The Biz Plans" width="48" height="48" loading="lazy" decoding="async">
          The Biz Plans
        </h2>
        <p class="site-footer__brand-copy">CPA-led business plans for bank loans, investors and immigration.</p>
        <a class="site-footer__review" href="https://g.page/r/CeNRUswraY2hEAI/review" target="_blank" rel="noopener">5.0 from 11 Google reviews</a>
      </section>
{group("Services", SERVICES)}
{group("Company", COMPANY)}
      <section aria-labelledby="footer-contact-heading">
        <h2 id="footer-contact-heading">Contact</h2>
        <ul class="site-footer__contact">
          <li><address>51 Burnhamill Pl,<br>Toronto, ON M9C 3S3</address></li>
          <li><a href="tel:+16478968362">+1-647-896-8362</a></li>
        </ul>
        <p class="site-footer__hours">Mon–Fri 9:00 AM – 7:00 PM</p>
{EMAIL_ACTION}
      </section>
    </div>
    <details class="site-footer__resources">
      <summary>Financing, industries, samples &amp; tools</summary>
      <div class="site-footer__resource-grid">
{chr(10).join(group(*group_data) for group_data in RESOURCE_GROUPS)}
      </div>
    </details>
    <section id="locations-footer" class="site-footer__cities" aria-labelledby="footer-cities-heading">
      <h2 id="footer-cities-heading">Business Plan Writers by City</h2>
      <ul class="site-footer__city-links">
{CITIES_HTML}
      </ul>
    </section>
    <div class="site-footer__bottom">
      <p>© The Biz Plans</p>
      <ul class="site-footer__legal">
        <li><a href="privacy-policy.html">Privacy Policy</a></li>
        <li><a href="terms.html">Terms</a></li>
      </ul>
    </div>
  </div>
</footer>'''

FOOTER_PATTERN = re.compile(r'<footer\b[^>]*>.*?</footer>', re.DOTALL)


def footer_for_page(name: str) -> str:
    return site_links(FOOTER, name)


def footer_pages():
    for page, source in site_pages():
        if not is_redirect_stub(source) or FOOTER_PATTERN.search(source):
            yield page, source


def footer_drift() -> list[str]:
    """Return pages that do not contain exactly the canonical footer once."""
    drift = []
    for page, source in footer_pages():
        matches = FOOTER_PATTERN.findall(source)
        if matches != [footer_for_page(page.relative_to(ROOT).as_posix())]:
            drift.append(page.name)
    return drift


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument(
        "--check",
        action="store_true",
        help="verify every HTML page uses the canonical footer without changing files",
    )
    parser.add_argument('--contact-only', action='store_true',
                        help='add only WhatsApp to existing footers, preserving page-specific details')
    args = parser.parse_args()
    if args.contact_only:
        count = 0
        item = '<li><a href="/whatsapp.html">Chat on WhatsApp</a></li>'
        whatsapp_link = re.compile(
            r'(<li><a href="(?:/whatsapp\.html|https://wa\.me/16478968362)">)'
            r'(Chat with us on WhatsApp|Chat on WhatsApp)(</a></li>)'
        )
        for page in ROOT.glob("*.html"):
            source = page.read_bytes().decode("utf-8")
            match = FOOTER_PATTERN.search(source)
            if not match:
                continue  # Redirect pages do not have a shared footer.
            footer = match.group()
            links = list(whatsapp_link.finditer(footer))
            if args.check:
                assert len(links) == 1 and links[0][2] == 'Chat on WhatsApp', f"WhatsApp footer drift: {page.name}"
            else:
                updated = whatsapp_link.sub(lambda m: m[1] + 'Chat on WhatsApp' + m[3], footer)
                if not links:
                    updated, added = re.subn(r'(<ul class="site-footer__contact">.*?)(\s*</ul>)',
                                             lambda m: m[1] + '\n          ' + item + m[2], footer, count=1, flags=re.S)
                    assert added == 1, f"Missing contact list: {page.name}"
                if updated != footer:
                    page.write_bytes((source[:match.start()] + updated + source[match.end():]).encode("utf-8"))
            count += 1
        print(f"WhatsApp contact link verified in {count} existing footers")
        return


    if args.check:
        drift = footer_drift()
        if drift:
            raise RuntimeError(f"Non-canonical footer in: {', '.join(drift)}")
        print(f"Canonical footer verified in {sum(1 for _ in footer_pages())} pages")
        return

    updated = 0
    installed = 0
    for page, source in footer_pages():
        footer = footer_for_page(page.relative_to(ROOT).as_posix())
        result, count = FOOTER_PATTERN.subn(footer, source, count=1)
        if not count and "</body>" in source:
            result = source.replace("</body>", f"{footer}\n</body>", 1)
            count = 1
            installed += 1
        if count and result != source:
            page.write_bytes(result.encode("utf-8"))
            updated += 1

    drift = footer_drift()
    if drift:
        raise RuntimeError(f"Non-canonical footer in: {', '.join(drift)}")
    print(f"Updated footer in {updated} pages ({installed} newly installed)")


if __name__ == "__main__":
    main()
