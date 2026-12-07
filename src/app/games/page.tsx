import type { Metadata } from "next";
import { fetchSiteData } from "@/services/content";
import GamesView from "@/components/games/GamesView";

export async function generateMetadata(): Promise<Metadata> {
  const { content, rooms } = await fetchSiteData();
  return {
    title: "Games",
    description: `${content.games.heroTitle} ${content.games.heroAccent}. ${rooms.map((r) => `${r.name} $${r.hourlyRate} / per hour`).join(", ")}.`,
  };
}

export default function GamesPage() {
  return <GamesView />;
}
