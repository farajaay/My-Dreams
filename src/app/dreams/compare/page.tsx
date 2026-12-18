import type { Metadata } from "next";
import { CompareTool } from "@/components/tools/CompareTool";

export const metadata: Metadata = { title: "مقارنة قراراتي" };
export default function Page() {
  return <CompareTool />;
}
