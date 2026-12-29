import { createHomepageSchema, createPageMetadata, serializeSchema } from "@/lib/seo";
import HomePage from "@/components/home-page";
import { getHomePageData } from "@/lib/content";
import type { Metadata } from "next";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export async function generateMetadata(): Promise<Metadata> {
  const { seo } = await getHomePageData();
  const images = seo.image ? [seo.image] : [];
  const metadata = createPageMetadata({ ...seo, path: "/" });
  return {
    ...metadata,
    keywords: seo.keywords.split(",").map((keyword) => keyword.trim()).filter(Boolean),
    openGraph: { ...metadata.openGraph, images },
    twitter: { ...metadata.twitter, card: images.length ? "summary_large_image" : "summary", images },
  };
}

export default async function Page() {
  const data = await getHomePageData();
  const schema = createHomepageSchema(data.seo, data.faqs, new Date(data.renderedAt));
  return <><script type="application/ld+json" dangerouslySetInnerHTML={{ __html: serializeSchema(schema) }} /><HomePage data={data} /></>;
}
