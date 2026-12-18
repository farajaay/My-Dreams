import type { Metadata } from "next";
import { GoldTool } from "@/components/tools/GoldTool";

export const metadata: Metadata = { title: "ذهبي ومجوهراتي" };
export default function Page() {
  return <GoldTool />;
}
