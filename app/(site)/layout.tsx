import SiteHeader from "@/components/site-header";
import SiteFooter from "@/components/site-footer";
import FloatingWhatsApp from "@/components/floating-whatsapp";
import { getSiteContent } from "@/lib/site-content";
import { getDefaultHomePageData } from "@/lib/default-data";
import { serializeSchema, siteSchema } from "@/lib/seo";

// Public pages share navigation; admin and API routes stay outside this layout.
export const dynamic = "force-dynamic";

export default async function SiteLayout({ children }: { children: React.ReactNode }) {
  const whatsappNumber = await getSiteContent()
    .then(content => content.contact.whatsappNumber)
    .catch(() => getDefaultHomePageData().contact.whatsappNumber);
  return (
    <div className="flex min-h-screen flex-col bg-paper pb-[calc(92px+env(safe-area-inset-bottom))] text-ink">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: serializeSchema(siteSchema) }} />
      <SiteHeader />
      <div className="min-w-0 flex-1">{children}</div>
      <SiteFooter />
      <FloatingWhatsApp phoneNumber={whatsappNumber} />
    </div>
  );
}
