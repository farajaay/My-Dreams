import type { Metadata } from "next";
import { RoadmapView } from "@/components/learn/RoadmapView";

export const metadata: Metadata = { title: "خارطة طريقي" };
export default function Page() {
  return <RoadmapView />;
}
