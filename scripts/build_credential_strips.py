#!/usr/bin/env python3
"""Refresh the shared under-H1 credential strip in commercial HTML pages."""
import argparse
from pathlib import Path
import re

ROOT = Path(__file__).resolve().parents[1]

IMMIGRATION_PAGES = set("""
aaip-entrepreneur-business-plan.html bcpnp-business-plan.html
e2-visa-business-plan.html e2-visa-business-plan-cost.html
eb2-niw-business-plan.html eb5-business-plan-service.html ict-business-plan.html
immigration-business-plans.html l1-visa-business-plan.html
lmia-owner-operator-business-plan.html mpnp-business-plan.html nbpnp-business-plan.html
nsnp-business-plan.html oinp-business-plan.html self-employed-business-plan.html
pnp-business-plans.html rcic-business-plan-writer.html
sinp-business-plan.html startup-visa-business-plan.html
""".split())

FINANCING_PAGES = set("""
business-development-bank-of-canada.html canada-small-business-financing-program.html canadian-agricultural-loans-act.html
farm-credit-canada.html futurpreneur.html black-entrepreneurship.html
indigenous-aboriginal-entrepreneurship.html women-entrepreneurship-loan-fund.html export-development-canada.html
royal-bank-of-canada.html td-canada-trust.html scotiabank.html
cibc.html national-bank-of-canada.html desjardins.html
vancity-business-plan.html private-lender-alternative-financing.html
""".split())

SERVICE_PAGES = set("""
about-business-plan.html bank-loan-business-plans.html best-business-plan-writers-canada.html
brampton-csbfp-business-plan.html brewery-business-plans.html business-plan-review.html business-plan-writing-services.html
cim-services.html dealership-business-plans.html dental-clinic-business-plan.html
e-commerce-business-plan.html feasibility-study-services.html
financial-modeling.html fintech-business-plans.html food-franchise-business-plans.html
fractional-cfo-services.html franchise-business-plans.html hamilton-csbfp-business-plan.html index.html
indigenous-business-plan.html innovation-business-plan.html investor-business-plan.html
marine-business-plans.html marketing-growth-strategy.html medical-services-business-plans.html
mobile-app-business-plans.html partner-buyout-business-plan.html partners.html pricing.html
recruiting-business-plans.html sba-business-plan.html services.html strategic-business-plan.html
telecom-business-plans.html toronto-csbfp-business-plan.html us-business-plans.html vaughan-csbfp-business-plan.html
""".split())

# Published package fees from pricing.html. The review service quotes after scope review.
PLAN_PRICE = "$4,000 CAD + tax for a complete business plan with financials"
MODEL_PRICE = "$2,500 CAD + tax for a standalone financial model"
PROOF_PRICES = {
    "index.html": f"{PLAN_PRICE}. {MODEL_PRICE}.",
    "business-plan-writing-services.html": f"{PLAN_PRICE}.",
    "services.html": f"{PLAN_PRICE}. {MODEL_PRICE}.",
    "financial-modeling.html": f"{MODEL_PRICE}.",
    "immigration-business-plans.html": f"{PLAN_PRICE}.",
    "bank-loan-business-plans.html": "Bank-loan business plan: $3,500 CAD.",
    "canada-small-business-financing-program.html": "CSBFP business plan: $3,500 CAD.",
    "investor-business-plan.html": f"{PLAN_PRICE}.",
    "franchise-business-plans.html": f"{PLAN_PRICE}.",
    "e2-visa-business-plan.html": f"{PLAN_PRICE}.",
    "eb5-business-plan-service.html": f"Standard package: {PLAN_PRICE}.",
    "startup-visa-business-plan.html": f"Standard package: {PLAN_PRICE}.",
    "feasibility-study-services.html": "Feasibility study: $2,000 CAD.",
    "fractional-cfo-services.html": f"Related service: {MODEL_PRICE}.",
    "business-plan-review.html": "Business plan review: quoted after scope review.",
}

AFTER_HEADING = re.compile(
    r"(</h1>)(?:\s*<p class=\"credential-strip\"[^>]*>.*?</p>)?",
    re.IGNORECASE | re.DOTALL,
)


def credential_strip(*, immigration=False, price=None):
    credentials = (
        "Led by Atul Jagga — CPA (Ontario) · RCIC-IRB · "
        "MBA Finance &amp; Strategy (UBC) · 20+ years in corporate finance"
    )
    if immigration:
        credentials += " · CICC licence R711106"
    if price:
        credentials += f'<br><span class="proof-price"><a href="/pricing.html#service-prices">{price}</a></span>'
    return f'<p class="credential-strip" style="font-size: .875em">{credentials}</p>'


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--check", action="store_true", help="Check without writing HTML")
    parser.add_argument("pages", nargs="*", help="Refresh only these managed HTML filenames")
    args = parser.parse_args()
    city_pages = {path.name for path in ROOT.glob("*-business-plan-writers.html")}
    city_pages.add("business-plan-writers-near-me.html")
    city_pages.discard("scarborough-business-plan-writers.html")  # Legacy redirect.
    pages = SERVICE_PAGES | IMMIGRATION_PAGES | FINANCING_PAGES | city_pages
    selected = set(args.pages)
    if unknown := selected - pages:
        parser.error("Unmanaged pages: " + ", ".join(sorted(unknown)))
    stale = []
    for name in sorted(selected or pages):
        path = ROOT / name
        with path.open(encoding="utf-8", newline="") as source:
            original = source.read()
        strip = credential_strip(immigration=name in IMMIGRATION_PAGES, price=PROOF_PRICES.get(name))
        updated, count = AFTER_HEADING.subn(lambda match: match[1] + strip, original)
        if count != 1:
            raise ValueError(f"Expected one H1 in {name}, found {count}")
        if original != updated:
            stale.append(name)
            if not args.check:
                with path.open("w", encoding="utf-8", newline="") as target:
                    target.write(updated)
    if args.check and stale:
        parser.exit(1, "Refresh credential strips in " + ", ".join(stale) + "\n")


if __name__ == "__main__":
    main()
