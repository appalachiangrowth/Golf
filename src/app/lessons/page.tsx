import type { Metadata } from "next";
import LessonsView from "@/components/lessons/LessonsView";

export const metadata: Metadata = {
  title: "Lessons",
  description: "Lucky Shot Game Analysis: a PGA Professional will break down your game from tee to green to help diagnose areas that need improvement.",
};

export default function LessonsPage() {
  return <LessonsView />;
}
