import type { Metadata } from "next";
import { resolveLiveCopy } from "./site-copy";
import type { Faq } from "./types";

export const SITE_URL = "https://www.sattaofking.com";
export const SITE_NAME = "Satta Of King";
export type PageSeo = { title: string; description: string; path?: string };

export function createPageMetadata(
  content: PageSeo,
  now = new Date(),
): Metadata {
  const title = resolveLiveCopy(content.title, now);
  const description = resolveLiveCopy(content.description, now);
  return {
    title,
    description,
    alternates: { canonical: new URL(content.path ?? "/", SITE_URL).href },
    openGraph: { title, description, url: new URL(content.path ?? "/", SITE_URL).href, siteName: SITE_NAME, type: "website" },
    twitter: { card: "summary", title, description },
  };
}

export const siteSchema = {
  "@context": "https://schema.org",
  "@graph": [
    { "@type": "Organization", "@id": `${SITE_URL}/#organization`, name: "SattaOfKing", alternateName: SITE_NAME, url: `${SITE_URL}/` },
    {
      "@type": "WebSite",
      "@id": `${SITE_URL}/#website`,
      name: "SattaOfKing",
      alternateName: SITE_NAME,
      url: `${SITE_URL}/`,
      description: "SattaOfKing.com par sabhi popular markets ke daily results, market timings aur old record charts check karein.",
      inLanguage: ["hi-Latn", "hi", "en"],
      publisher: { "@id": `${SITE_URL}/#organization` },
    },
  ],
};

export function createPageSchema(content: PageSeo, type = "WebPage", now = new Date()) {
  const url = new URL(content.path ?? "/", SITE_URL).href;
  return {
    "@context": "https://schema.org",
    "@type": type,
    "@id": `${url}#webpage`,
    url,
    name: resolveLiveCopy(content.title, now),
    description: resolveLiveCopy(content.description, now),
    isPartOf: { "@id": `${SITE_URL}/#website` },
    author: { "@id": `${SITE_URL}/#organization` },
    publisher: { "@id": `${SITE_URL}/#organization` },
  };
}

export function createHomepageSchema(content: PageSeo, faqs: readonly Faq[], now = new Date()) {
  const page = createPageSchema({ ...content, path: "/" }, "WebPage", now);
  const faqId = `${SITE_URL}/#faq`;
  return {
    "@context": "https://schema.org",
    "@graph": [
      { ...page, hasPart: { "@id": faqId } },
      {
        "@type": "FAQPage",
        "@id": faqId,
        url: `${SITE_URL}/#faq`,
        isPartOf: { "@id": page["@id"] },
        inLanguage: ["hi-Latn", "hi", "en"],
        mainEntity: faqs.map(faq => ({
          "@type": "Question",
          name: resolveLiveCopy(faq.question, now),
          acceptedAnswer: { "@type": "Answer", text: resolveLiveCopy(faq.answer, now) },
        })),
      },
    ],
  };
}

export function createChartSchema(content: PageSeo, faqs: readonly Faq[], now = new Date()) {
  const page = createPageSchema(content, "CollectionPage", now);
  const faqId = `${page.url}#chart-faq`;
  return {
    "@context": "https://schema.org",
    "@graph": [
      { ...page, inLanguage: ["hi-Latn", "en"], hasPart: { "@id": faqId } },
      {
        "@type": "FAQPage",
        "@id": faqId,
        url: faqId,
        isPartOf: { "@id": page["@id"] },
        inLanguage: ["hi-Latn", "en"],
        mainEntity: faqs.map(faq => ({
          "@type": "Question",
          name: resolveLiveCopy(faq.question, now),
          acceptedAnswer: { "@type": "Answer", text: resolveLiveCopy(faq.answer, now) },
        })),
      },
    ],
  };
}

export function serializeSchema(data: object) {
  return JSON.stringify(data).replace(/</g, "\\u003c");
}
