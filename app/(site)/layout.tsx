import SiteHeader from "@/components/site-header";
import SiteFooter from "@/components/site-footer";
import { serializeSchema, siteSchema } from "@/lib/seo";

// Public pages share navigation; admin and API routes stay outside this layout.
export const dynamic = "force-dynamic";

export default function SiteLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col bg-paper text-ink">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: serializeSchema(siteSchema) }} />
      <SiteHeader />
      <div className="min-w-0 flex-1">{children}</div>
      <SiteFooter />
    </div>
  );
}
