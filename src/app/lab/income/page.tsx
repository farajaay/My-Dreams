import type { Metadata } from "next";
import { IncomeLab } from "@/components/lab/IncomeLab";

export const metadata: Metadata = { title: "راتبي من استثماراتي" };
export default function Page() {
  return <IncomeLab />;
}
