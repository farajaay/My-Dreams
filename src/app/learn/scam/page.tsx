import type { Metadata } from "next";
import { ScamShield } from "@/components/learn/ScamShield";

export const metadata: Metadata = { title: "درع الاحتيال" };
export default function Page() {
  return <ScamShield />;
}
