import ContentEditor from "@/components/admin/ContentEditors";

export default async function ContentSectionPage({ params }: { params: Promise<{ section: string }> }) {
  const { section } = await params;
  return <ContentEditor section={section} />;
}
