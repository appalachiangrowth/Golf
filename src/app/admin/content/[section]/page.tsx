import { redirect } from "next/navigation";
import ContentEditor from "@/components/admin/ContentEditors";

/** Sections that used to have an editor here. Old links/bookmarks go to the Home Hero editor. */
const RETIRED = new Set(["about", "games"]);

export default async function ContentSectionPage({ params }: { params: Promise<{ section: string }> }) {
  const { section } = await params;
  if (RETIRED.has(section)) redirect("/admin/content/hero");
  return <ContentEditor section={section} />;
}
