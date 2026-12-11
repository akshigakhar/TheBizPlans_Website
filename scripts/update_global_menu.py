#!/usr/bin/env python3
"""Keep the primary navigation identical across the static site."""

import argparse
from pathlib import Path
import re

ROOT = Path(__file__).resolve().parents[1]

MENU = """<div class="container-fluid sticky-top global-header">
  <div class="container">
    <nav class="navbar navbar-expand-xl navbar-dark p-0" aria-label="Primary navigation">
      <a href="/" class="navbar-brand d-flex align-items-center">
        <img src="img/the-biz-plans-business-plan-consulting-logo.webp" alt="The Biz Plans logo" width="90" height="90" class="me-2" loading="lazy" decoding="async">
      </a>
      <button class="navbar-toggler ms-auto me-0" type="button" data-bs-toggle="collapse" data-bs-target="#navbarCollapse" aria-controls="navbarCollapse" aria-expanded="false" aria-label="Toggle navigation">
        <span class="navbar-toggler-icon"></span>
      </button>
      <div class="collapse navbar-collapse" id="navbarCollapse">
        <ul class="navbar-nav list-unstyled ms-auto align-items-xl-center">
          <li class="nav-item dropdown">
            <a href="business-plan-writing-services.html" class="nav-link dropdown-toggle" data-bs-toggle="dropdown" aria-expanded="false">Services</a>
            <ul class="dropdown-menu bg-light mt-2">
              <li><a href="/business-plan-writing-services.html" class="dropdown-item">Business Plan Writers</a></li>
              <li><a href="bank-loan-business-plans.html" class="dropdown-item">Bank Loan Business Plans</a></li>
              <li><a href="canada-small-business-financing-program.html" class="dropdown-item">CSBFP Business Plans</a></li>
              <li><a href="investor-business-plan.html" class="dropdown-item">Investor Business Plans</a></li>
              <li><a href="immigration-business-plans.html" class="dropdown-item">Immigration Business Plans</a></li>
              <li><a href="us-business-plans.html" class="dropdown-item">U.S. Business Plans</a></li>
              <li><a href="financial-modeling.html" class="dropdown-item">Financial Modelling</a></li>
              <li><a href="business-plan-review.html" class="dropdown-item">Business Plan Review</a></li>
              <li><a href="business-plan-writers-near-me.html" class="dropdown-item">Writers by City</a></li>
              <li><a href="services.html" class="dropdown-item fw-bold">View All Services</a></li>
            </ul>
          </li>
          <li class="nav-item dropdown">
            <a href="sample-business-plans.html" class="nav-link dropdown-toggle" data-bs-toggle="dropdown" aria-expanded="false">Samples</a>
            <ul class="dropdown-menu bg-light mt-2">
              <li><a href="sample-business-plans.html" class="dropdown-item">Sample Library</a></li>
              <li><a href="business-plan-template.html" class="dropdown-item">Templates &amp; Worksheets</a></li>
              <li><a href="blog-sample-daycare-business-plan.html" class="dropdown-item">Daycare Sample</a></li>
              <li><a href="blog-sample-pharmacy-business-plan.html" class="dropdown-item">Pharmacy Sample</a></li>
              <li><a href="blog-sample-liquor-store-business-plan.html" class="dropdown-item">Liquor Store Sample</a></li>
              <li><a href="blog-sample-esthetician-business-plan.html" class="dropdown-item">Esthetician Sample</a></li>
              <li><a href="blog-sample-car-dealership-business-plan.html" class="dropdown-item">Car Dealership Sample</a></li>
              <li><a href="business-plan-writing-services.html" class="dropdown-item fw-bold">Get a Plan Written for You</a></li>
            </ul>
          </li>
          <li class="nav-item dropdown">
            <a href="business-plan-generator.html" class="nav-link dropdown-toggle" data-bs-toggle="dropdown" aria-expanded="false">Free Tools</a>
            <ul class="dropdown-menu bg-light mt-2">
              <li><a href="business-plan-generator.html" class="dropdown-item">Business Plan Generator</a></li>
              <li><a href="csbfp-loan-calculator.html" class="dropdown-item">CSBFP Loan Calculator</a></li>
              <li><a href="business-calculators.html" class="dropdown-item">All Calculators</a></li>
              <li><a href="free-business-plan-template.html" class="dropdown-item">Free Business Plan Template</a></li>
            </ul>
          </li>
          <li class="nav-item dropdown">
            <a href="small-business-financing-canada.html" class="nav-link dropdown-toggle" data-bs-toggle="dropdown" aria-expanded="false">Financing</a>
            <ul class="dropdown-menu bg-light mt-2">
              <li><a href="small-business-financing-canada.html" class="dropdown-item">Financing Resource Centre</a></li>
              <li><a href="canada-small-business-financing-program.html" class="dropdown-item">Canada Small Business Financing Program</a></li>
              <li><a href="business-loans-canada.html" class="dropdown-item">Business Loans in Canada</a></li>
              <li><a href="how-banks-evaluate-business-plans.html" class="dropdown-item">How Banks Evaluate Business Plans</a></li>
              <li><a href="business-development-bank-of-canada.html" class="dropdown-item">BDC</a></li>
              <li><a href="royal-bank-of-canada.html" class="dropdown-item">RBC</a></li>
              <li><a href="td-canada-trust.html" class="dropdown-item">TD</a></li>
              <li><a href="scotiabank.html" class="dropdown-item">Scotiabank</a></li>
              <li><a href="cibc.html" class="dropdown-item">CIBC</a></li>
              <li><a href="farm-credit-canada.html" class="dropdown-item">FCC</a></li>
            </ul>
          </li>
          <li class="nav-item dropdown">
            <a href="industry-business-plans.html" class="nav-link dropdown-toggle" data-bs-toggle="dropdown" aria-expanded="false">Industries</a>
            <ul class="dropdown-menu bg-light mt-2">
              <li><a href="marine-business-plans.html" class="dropdown-item">Marine</a></li>
              <li><a href="logistics-business-plans.html" class="dropdown-item">Logistics</a></li>
              <li><a href="medical-services-business-plans.html" class="dropdown-item">Medical Services</a></li>
              <li><a href="daycare-business-plans.html" class="dropdown-item">Daycare</a></li>
              <li><a href="food-franchise-business-plans.html" class="dropdown-item">Food &amp; Franchise</a></li>
              <li><a href="construction-business-plans.html" class="dropdown-item">Construction</a></li>
              <li><a href="industry-business-plans.html" class="dropdown-item fw-bold">View All Industries</a></li>
            </ul>
          </li>
          <li class="nav-item dropdown">
            <a href="blog-learning-hub.html" class="nav-link dropdown-toggle" data-bs-toggle="dropdown" aria-expanded="false">Learn</a>
            <ul class="dropdown-menu bg-light mt-2 dropdown-menu-end">
              <li><a href="blog-learning-hub.html" class="dropdown-item">Learning Centre</a></li>
              <li><a href="canadian-business-plan-benchmarks-2026.html" class="dropdown-item">Benchmarks 2026 Report</a></li>
              <li><a href="business-plan-cost-timeline-checklist.html" class="dropdown-item">Business Plan Cost & Timeline Guide</a></li>
              <li><a href="business-plan-essentials.html" class="dropdown-item">Business Plan Essentials</a></li>
              <li><a href="faqs.html" class="dropdown-item">FAQs</a></li>
            </ul>
          </li>
          <li class="nav-item dropdown">
            <a href="about.html" class="nav-link dropdown-toggle" data-bs-toggle="dropdown" aria-expanded="false">About</a>
            <ul class="dropdown-menu bg-light mt-2 dropdown-menu-end">
              <li><a href="about.html" class="dropdown-item">About &amp; Credentials</a></li>
              <li><a href="case-studies.html" class="dropdown-item">Case Studies</a></li>
              <li><a href="testimonials.html" class="dropdown-item">Testimonials</a></li>
              <li><a href="books.html" class="dropdown-item">Books</a></li>
              <li><a href="partners.html" class="dropdown-item">Referral Partners</a></li>
            </ul>
          </li>
          <li class="nav-item"><a href="pricing.html" class="nav-link">Pricing</a></li>
          <li class="nav-item"><a href="contact.html" class="nav-link">Contact</a></li>
          <li class="nav-item"><a href="mailto:info@thebizplans.com" class="btn btn-light rounded-pill ms-xl-2 nav-cta">Email Us</a></li>
        </ul>
      </div>
      <a class="navbar-phone" href="tel:+16478968362">
        <svg width="14" height="14" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true" focusable="false">
          <path d="M3.654 1.328a.678.678 0 0 0-1.015-.063L1.605 2.3c-.483.484-.661 1.169-.45 1.77a17.568 17.568 0 0 0 4.168 6.608 17.568 17.568 0 0 0 6.608 4.168c.601.211 1.286.033 1.77-.45l1.034-1.034a.678.678 0 0 0-.063-1.015l-2.307-1.794a.678.678 0 0 0-.58-.122l-2.19.547a1.745 1.745 0 0 1-1.657-.46L5.482 8.06a1.745 1.745 0 0 1-.46-1.657l.547-2.19a.678.678 0 0 0-.122-.58L3.654 1.328z"/>
        </svg>
        +1-647-896-8362
      </a>
    </nav>
  </div>
</div>"""


def site_pages():
    """Yield HTML pages from the root and published subdirectories."""
    directories = ("", "es", "fr", "industries", "locations", "resources", "swot-analysis-business-plan")
    for directory in directories:
        for page in (ROOT / directory).glob("**/*.html" if directory else "*.html"):
            yield page, page.read_bytes().decode("utf-8")


def is_redirect_stub(source: str) -> bool:
    return bool(re.search(r'<meta[^>]+http-equiv=["\']refresh', source, re.I))


def public_pages():
    for page, source in site_pages():
        if not is_redirect_stub(source):
            yield page, source


def site_links(markup: str, name: str) -> str:
    """Resolve shared site links from nested content pages."""
    if "/" in name or name == "404.html":
        return re.sub(r'((?:href|src)=")(?=[^/#":]+(?:"|/))', r'\1/', markup)
    return markup


def menu_for_page(name: str) -> str:
    return site_links(MENU, name)


NAV_PATTERN = re.compile(
    r'<div class="container-fluid sticky-top(?: global-header)?">\s*<div class="container">\s*'
    r'<nav class="navbar navbar-expand-(?:lg|xl) navbar-dark p-0"(?: aria-label="Primary navigation")?>.*?</nav>\s*</div>\s*</div>',
    re.DOTALL,
)
CLUSTER_NAV_PATTERN = re.compile(
    r'<header class="cluster-header"><div class="container-fluid sticky-top">.*?</header>',
    re.DOTALL,
)


def menu_drift() -> list[str]:
    """Return pages that do not contain exactly the canonical menu once."""
    drift = []
    for page, source in public_pages():
        matches = NAV_PATTERN.findall(source)
        if matches != [menu_for_page(page.relative_to(ROOT).as_posix())]:
            drift.append(page.name)
    return drift


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument(
        "--check",
        action="store_true",
        help="verify every HTML page uses the canonical menu without changing files",
    )
    args = parser.parse_args()

    if args.check:
        drift = menu_drift()
        if drift:
            raise RuntimeError(f"Non-canonical menu in: {', '.join(drift)}")
        print(f"Canonical menu verified in {sum(1 for _ in public_pages())} public pages")
        return

    updated = 0
    for page, source in public_pages():
        menu = menu_for_page(page.relative_to(ROOT).as_posix())
        result, count = NAV_PATTERN.subn(menu, source, count=1)
        if not count:
            result, count = CLUSTER_NAV_PATTERN.subn(menu, source, count=1)
        if count and "bootstrap.bundle.min.js" not in result:
            result = result.replace(
                "</body>",
                '<script src="https://cdn.jsdelivr.net/npm/bootstrap@5.0.0/dist/js/bootstrap.bundle.min.js" defer></script></body>',
                1,
            )
        if count and result != source:
            page.write_bytes(result.encode("utf-8"))
            updated += 1

    drift = menu_drift()
    if drift:
        raise RuntimeError(f"Non-canonical menu in: {', '.join(drift)}")
    print(f"Updated navigation in {updated} pages")


if __name__ == "__main__":
    main()
