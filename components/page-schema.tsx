import { createPageSchema, serializeSchema, type PageSeo } from "@/lib/seo";

export default function PageSchema({ content, type }: { content: PageSeo; type?: string }) {
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: serializeSchema(createPageSchema(content, type)) }} />;
}
