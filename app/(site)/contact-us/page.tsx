import PageSchema from "@/components/page-schema";
import InformationPage from "@/components/information-page";
import { getInformationPage } from "@/lib/information-pages";
import { createPageMetadata } from "@/lib/seo";

export function generateMetadata() {
  return createPageMetadata({ ...getInformationPage("contact-us"), path: "/contact-us" });
}

export default function Page() {
  return <><PageSchema content={{ ...getInformationPage("contact-us"), path: "/contact-us" }} type="ContactPage" /><InformationPage page={getInformationPage("contact-us")} /></>;
}
