import type { Metadata } from "next";
import { HoldingsTool } from "@/components/portfolio/HoldingsTool";

export const metadata: Metadata = { title: "محفظتي والأداء" };
export default function Page() {
  return <HoldingsTool />;
}
