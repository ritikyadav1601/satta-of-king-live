import type { Faq } from "@/lib/types";

export const chartPageSeo = {
  path: "/chart",
  title: "Satta King Record Chart 2014–{{year}} | Monthly & Yearly Archive",
  description: "2014 se {{year}} tak ke sabhi purane Satta King record charts date-wise dekhein. Main aur regional markets ke monthly aur yearly archive ek hi jagah check karein.",
};

export function getChartPageFaqs({ firstYear, currentYear, monthLabel }: {
  firstYear: number;
  currentYear: number;
  monthLabel: string;
}): Faq[] {
  return [
    {
      question: "Is page par kitne saalon ka purana Satta King chart available hai?",
      answer: `Is archive page par aap ${firstYear} se lekar ${currentYear} tak ke ${currentYear - firstYear + 1} saalon ke available monthly aur yearly record charts date-wise check kar sakte hain.`,
    },
    {
      question: "Monthly Chart aur Yearly Chart mein kya farq hai?",
      answer: `Monthly Chart mein kisi ek mahine (jaise ${monthLabel}) ke kai markets ke results ek saath dikhte hain, jabki Yearly Chart mein kisi ek market (jaise Disawar ${currentYear - 1}) ke January se December tak ke poore 12 mahino ka record ek hi table mein milta hai.`,
    },
    {
      question: "Kya main Shri Ganesh, Sadar Bazar aur Delhi Bazar ke purane charts bhi dekh sakta hoon?",
      answer: "Haan, upar diye gaye Market / बाज़ार filter mein jakar aap Disawar, Gali, Faridabad, Ghaziabad ke alawa Shri Ganesh, Delhi Bazar, Sadar Bazar, Gwalior, Agra, Alwar, Dwarka, aur Delhi Matka ka record bhi nikal sakte hain.",
    },
    {
      question: "Purane record charts kis kaam aate hain?",
      answer: "Historical charts ka upyog sirf pichli tareekhon ke declared numbers aur market patterns ka record verify karne ke liye kiya jata hai. Purane numbers aane wale kisi bhi result ki guarantee nahi dete.",
    },
  ];
}
