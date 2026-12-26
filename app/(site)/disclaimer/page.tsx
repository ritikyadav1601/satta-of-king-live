import PageSchema from "@/components/page-schema";
import InformationPage from "@/components/information-page";
import { getInformationPage } from "@/lib/information-pages";
import { createPageMetadata } from "@/lib/seo";

export function generateMetadata() {
  return createPageMetadata({ ...getInformationPage("disclaimer"), path: "/disclaimer" });
}

export default function Page() {
  return <><PageSchema content={{ ...getInformationPage("disclaimer"), path: "/disclaimer" }} type="WebPage" /><InformationPage page={getInformationPage("disclaimer")} /></>;
}
