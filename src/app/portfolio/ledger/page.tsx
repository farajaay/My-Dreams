import type { Metadata } from "next";
import { LedgerTool } from "@/components/portfolio/LedgerTool";

export const metadata: Metadata = { title: "سجل عملياتي" };
export default function Page() {
  return <LedgerTool />;
}
