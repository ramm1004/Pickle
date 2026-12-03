import { Story } from "@/components/Story";
import { BRAND } from "@/lib/brand";
import { PRODUCTS } from "@/lib/products";
import { TESTIMONIALS } from "@/lib/testimonials";

/** Structured data so search engines understand the brand, products & reviews. */
function JsonLd() {
  const data = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Organization",
        name: BRAND.name,
        url: BRAND.domain,
        email: BRAND.email,
        telephone: BRAND.phone,
        foundingDate: String(BRAND.founded),
        description: BRAND.description,
      },
      ...PRODUCTS.map((p) => ({
        "@type": "Product",
        name: `${BRAND.name} ${p.name}`,
        description: p.description,
        brand: { "@type": "Brand", name: BRAND.name },
        aggregateRating: { "@type": "AggregateRating", ratingValue: p.rating, reviewCount: p.reviews },
        offers: p.variants.map((v) => ({
          "@type": "Offer",
          sku: v.id,
          name: v.label,
          price: v.price,
          priceCurrency: "INR",
          availability: "https://schema.org/InStock",
          url: `${BRAND.domain}/#shop`,
        })),
        review: TESTIMONIALS.filter((t) => t.product === p.name).map((t) => ({
          "@type": "Review",
          author: { "@type": "Person", name: t.name },
          reviewRating: { "@type": "Rating", ratingValue: t.rating, bestRating: 5 },
          name: t.title,
          reviewBody: t.quote,
        })),
      })),
    ],
  };
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(data) }} />;
}

export default function Home() {
  return (
    <>
      <JsonLd />
      <noscript>
        <div style={{ padding: 40, textAlign: "center" }}>
          {BRAND.name} is a cinematic 3D experience — please enable JavaScript. You can still reach us at {BRAND.email}.
        </div>
      </noscript>
      <Story />
    </>
  );
}
