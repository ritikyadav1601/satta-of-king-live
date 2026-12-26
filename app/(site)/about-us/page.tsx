import PageSchema from "@/components/page-schema";
import InformationPage from "@/components/information-page";
import { getInformationPage } from "@/lib/information-pages";
import { createPageMetadata } from "@/lib/seo";

export function generateMetadata() {
  return createPageMetadata({ ...getInformationPage("about-us"), path: "/about-us" });
}

export default function Page() {
  return <><PageSchema content={{ ...getInformationPage("about-us"), path: "/about-us" }} type="AboutPage" /><InformationPage page={getInformationPage("about-us")} /></>;
}
