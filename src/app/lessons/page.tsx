import type { Metadata } from "next";
import { fetchSiteData } from "@/services/content";
import LessonsView from "@/components/lessons/LessonsView";

export async function generateMetadata(): Promise<Metadata> {
  const { content } = await fetchSiteData();
  return { title: "Lessons", description: content.lessons.analysisP1.slice(0, 200) };
}

export default function LessonsPage() {
  return <LessonsView />;
}
