import type { Metadata } from "next";
import GamesView from "@/components/games/GamesView";

export const metadata: Metadata = {
  title: "Games",
  description: "Book Your Slot, Improve Your Game. Simulator Room #1 $45 / per hour, Room #2 $65 / per hour, Room #3 $85 / per hour.",
};

export default function GamesPage() {
  return <GamesView />;
}
