import type { Metadata } from "next";
import { GlossaryView } from "@/components/learn/GlossaryView";

export const metadata: Metadata = { title: "قاموسي المالي" };
export default function Page() {
  return <GlossaryView />;
}
