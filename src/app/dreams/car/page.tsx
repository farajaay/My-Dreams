import type { Metadata } from "next";
import { CarTool } from "@/components/tools/CarTool";

export const metadata: Metadata = { title: "سيارتي الفاخرة" };
export default function Page() {
  return <CarTool />;
}
