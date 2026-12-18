import type { Metadata } from "next";
import { WizardTool } from "@/components/learn/WizardTool";

export const metadata: Metadata = { title: "أي أداة تناسب حلمي؟" };
export default function Page() {
  return <WizardTool />;
}
