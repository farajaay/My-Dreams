import type { Metadata } from "next";
import { GuidesView } from "@/components/learn/GuidesView";

export const metadata: Metadata = { title: "أدلتي خطوة بخطوة" };
export default function Page() {
  return <GuidesView />;
}
