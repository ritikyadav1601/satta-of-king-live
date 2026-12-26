import PageSchema from "@/components/page-schema";
import InformationPage from "@/components/information-page";
import { getInformationPage } from "@/lib/information-pages";
import { createPageMetadata } from "@/lib/seo";

export function generateMetadata() {
  return createPageMetadata({ ...getInformationPage("privacy-policy"), path: "/privacy-policy" });
}

export default function Page() {
  return <><PageSchema content={{ ...getInformationPage("privacy-policy"), path: "/privacy-policy" }} type="WebPage" /><InformationPage page={getInformationPage("privacy-policy")} /></>;
}
