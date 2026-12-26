import type { Metadata } from "next";
import { resolveLiveCopy } from "./site-copy";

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
    { "@type": "Organization", "@id": `${SITE_URL}/#organization`, name: SITE_NAME, url: `${SITE_URL}/` },
    { "@type": "WebSite", "@id": `${SITE_URL}/#website`, name: SITE_NAME, url: `${SITE_URL}/`, publisher: { "@id": `${SITE_URL}/#organization` } },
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

export function serializeSchema(data: object) {
  return JSON.stringify(data).replace(/</g, "\\u003c");
}
