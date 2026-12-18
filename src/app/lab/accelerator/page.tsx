import type { Metadata } from "next";
import { AcceleratorLab } from "@/components/lab/AcceleratorLab";

export const metadata: Metadata = { title: "كيف أنمّي فلوسي؟" };
export default function Page() {
  return <AcceleratorLab />;
}
