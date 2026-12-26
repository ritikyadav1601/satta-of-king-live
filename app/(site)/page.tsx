import PageSchema from "@/components/page-schema";
import { createPageMetadata } from "@/lib/seo";
import HomePage from "@/components/home-page";
import { getHomePageData } from "@/lib/content";
import type { Metadata } from "next";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export async function generateMetadata(): Promise<Metadata> {
  const { seo } = await getHomePageData();
  const images = seo.image ? [seo.image] : [];
  return {
    ...createPageMetadata({ ...seo, path: "/" }),
    keywords: seo.keywords.split(",").map((keyword) => keyword.trim()).filter(Boolean),
    openGraph: { ...createPageMetadata(seo).openGraph, images },
    twitter: { card: images.length ? "summary_large_image" : "summary", title: seo.title, description: seo.description, images },
  };
}

export default async function Page() {
  const data = await getHomePageData();
  return <><PageSchema content={{ ...data.seo, path: "/" }} /><HomePage data={data} /></>;
}
