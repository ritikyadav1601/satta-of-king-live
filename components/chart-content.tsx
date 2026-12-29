import Link from "next/link";
import ContentSection from "./content-section";
import { popularMarketCharts } from "@/content/market-charts";
import { marketChartHref } from "@/lib/main-game-pages";
import { getChartPageFaqs } from "@/content/chart-page";

const linkClass = "font-bold text-brand-700 underline underline-offset-4 hover:text-brand-950";

export function ChartReadingGuide({ firstYear, currentYear }: { firstYear: number; currentYear: number }) {
  return (
    <div className="my-8 sm:my-10">
      <ContentSection id="guide-title" title="How to Filter & Read Old Satta King Record Charts">
        <p>Is archive tool ko purane results dhoondhne ke liye bahut aasan banaya gaya hai:</p>
        <ol className="list-decimal space-y-3 pl-5 marker:font-bold marker:text-brand-700">
          <li><strong>Step 1 – Year & Month Chunein:</strong> Upar diye gaye dropdown se <strong>{firstYear} se {currentYear}</strong> ke beech koi bhi saal aur mahina select karein.</li>
          <li><strong>Step 2 – Single Market Ya All Markets:</strong> Agar aap sirf ek game (jaise <em>Disawar, Gali, Shri Ganesh,</em> ya <em>Delhi Bazar</em>) ka data dekhna chahte hain, toh use select karein, ya <strong>Main Markets / All Markets</strong> chunein.</li>
          <li><strong>Step 3 – Table Structure Samjhein:</strong> Har row ek calendar date (01 se 31) dikhati hai aur har column us market ka published two-digit result dikhata hai. Kisi box mein <strong>--</strong> likhe hone ka matlab hai ki us tareekh ka data available nahi hai.</li>
        </ol>
      </ContentSection>
    </div>
  );
}

export function ChartArchiveDetails({ firstYear, currentYear, monthLabel }: {
  firstYear: number;
  currentYear: number;
  monthLabel: string;
}) {
  const faqs = getChartPageFaqs({ firstYear, currentYear, monthLabel });
  return (
    <div className="mt-8 space-y-8 sm:mt-10 sm:space-y-10">
      <ContentSection id="chart-quick-links" title="Popular Market Charts & Quick Navigation">
        <p>Purane historical records ke saath-saath aap hamare doosre mukhya pages aur market-specific charts par bhi seedhe ja sakte hain:</p>
        <ul className="list-disc space-y-3 pl-5 marker:text-brand-700">
          <li><strong>Today&apos;s Main Dashboard:</strong> <Link href="/" className={linkClass}>Satta King Result Today – 12 Main Markets & Timings</Link></li>
          <li><strong>Live All-Market Board:</strong> <Link href="/live-results" className={linkClass}>Satta King Live Results – All 120+ Games Fast Update</Link></li>
          <li>
            <strong>Dedicated Market Archives:</strong>
            <nav aria-label="Popular market archives" className="mt-2 flex flex-wrap gap-x-4 gap-y-1">
              {popularMarketCharts.map(market => (
                <Link key={market.key} href={marketChartHref(market.key)} className={linkClass}>{market.name} Record Chart</Link>
              ))}
            </nav>
          </li>
        </ul>
      </ContentSection>

      <ContentSection id="chart-faq" title="Satta King Record Chart FAQs">
        <div className="space-y-6">
          {faqs.map((faq, index) => <div key={faq.question}>
            <h3 className="font-bold text-slate-900">{index + 1}. {faq.question}</h3>
            <p>{faq.answer}</p>
          </div>)}
        </div>
      </ContentSection>
    </div>
  );
}
