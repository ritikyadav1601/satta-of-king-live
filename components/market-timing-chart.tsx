import Image from "next/image";
import { getSiteContent } from "@/lib/site-content";
import { getDefaultHomePageData } from "@/lib/default-data";

export default async function MarketTimingChart() {
  const phoneNumber = await getSiteContent()
    .then(content => content.contact.whatsappNumber)
    .catch(() => getDefaultHomePageData().contact.whatsappNumber);
  const digits = phoneNumber.replace(/\D/g, "");
  if (!digits) return null;

  return (
    <aside
      aria-label="Market timing chart"
      data-nosnippet
      className="mx-auto my-5 w-full max-w-[360px]"
    >
      <a
        href={`https://wa.me/${digits}`}
        target="_blank"
        rel="nofollow noopener noreferrer"
        aria-label="Get market charts on WhatsApp (opens in a new tab)"
        className="block overflow-hidden rounded-lg shadow-lg focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-green-800"
      >
        {/* Keep the direct asset URL so image optimization cannot bypass its crawl rules. */}
        <Image
          src="/shri-ganesh-market-timing-chart.webp"
          alt="Shri Ganesh Market Timing Chart – Sadar Bazar, Gwalior, Delhi Bazar, Delhi Matka, Shri Ganesh, Agra, Faridabad, Alwar, Ghaziabad, Dwarka, Gali and Disawar"
          width={1199}
          height={1312}
          unoptimized
          className="h-auto w-full"
        />
      </a>
    </aside>
  );
}
