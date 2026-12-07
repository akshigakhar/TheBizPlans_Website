"""Pages that use the direct-contact navigation and footer actions."""

DIRECT_CONTACT_PAGES = {
    "about-business-plan.html",
    "about.html",
    "bank-loan-business-plans.html",
    "blog-learning-hub.html",
    "books.html",
    "business-loans-canada.html",
    "business-plan-cost-timeline-checklist.html",
    "business-plan-essentials.html",
    "business-plan-writing-services.html",
    "canada-small-business-financing-program.html",
    "canadian-business-plan-benchmarks-2026.html",
    "case-studies.html",
    "faqs.html",
    "financial-modeling.html",
    "how-banks-evaluate-business-plans.html",
    "index.html",
    "industry-business-plans.html",
    "partners.html",
    "pricing.html",
    "sample-business-plans.html",
    "small-business-financing-canada.html",
    "testimonials.html",
}


def uses_direct_contact(name: str) -> bool:
    return name in DIRECT_CONTACT_PAGES or name.startswith("blog-sample-")
