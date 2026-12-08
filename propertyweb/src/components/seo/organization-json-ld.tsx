import { JsonLd, absoluteUrl, siteOrigin } from "@/components/seo/json-ld";
import { getSiteSettings, safeUrl } from "@/lib/site-settings";

/**
 * Organization + RealEstateAgent structured data for the whole public site. Contact details,
 * RERA number and social links come from Admin → Settings (/api/public/cms/settings);
 * anything the admin has left empty is omitted rather than invented.
 */
export async function OrganizationJsonLd() {
  const s = await getSiteSettings();
  const origin = siteOrigin();
  const name = s.siteName || "RohanReality";
  const waDigits = s.whatsapp.replace(/\D/g, "");
  const wa = waDigits ? `https://wa.me/${waDigits.startsWith("91") ? waDigits : `91${waDigits}`}` : null;
  const sameAs = [safeUrl(s.facebookUrl), safeUrl(s.instagramUrl), safeUrl(s.linkedinUrl), wa].filter(
    (x): x is string => !!x,
  );
  const telephone = s.supportPhone || undefined;
  const contactPoint =
    telephone || s.supportEmail
      ? [
          {
            "@type": "ContactPoint",
            contactType: "customer service",
            areaServed: "IN",
            availableLanguage: ["en", "kn"],
            ...(telephone ? { telephone } : {}),
            ...(s.supportEmail ? { email: s.supportEmail } : {}),
          },
        ]
      : undefined;

  const data: Record<string, unknown> = {
    "@context": "https://schema.org",
    "@type": ["Organization", "RealEstateAgent"],
    "@id": `${origin}/#organization`,
    name,
    url: origin,
    logo: absoluteUrl("/icon.png"),
    image: absoluteUrl("/icon.png"),
    ...(s.siteTagline ? { description: s.siteTagline } : {}),
    ...(s.companyName && s.companyName !== name ? { legalName: s.companyName } : {}),
    address: {
      "@type": "PostalAddress",
      ...(s.address && !/^mangalore,?\s*karnataka/i.test(s.address) ? { streetAddress: s.address } : {}),
      addressLocality: "Mangalore",
      addressRegion: "Karnataka",
      addressCountry: "IN",
    },
    areaServed: { "@type": "City", name: "Mangalore" },
    ...(telephone ? { telephone } : {}),
    ...(s.supportEmail ? { email: s.supportEmail } : {}),
    ...(contactPoint ? { contactPoint } : {}),
    ...(sameAs.length ? { sameAs } : {}),
    ...(s.reraNumber
      ? { identifier: { "@type": "PropertyValue", propertyID: "Karnataka RERA", value: s.reraNumber } }
      : {}),
  };

  return <JsonLd data={data} />;
}
