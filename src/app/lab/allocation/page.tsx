import type { Metadata } from "next";
import { AllocationLab } from "@/components/lab/AllocationLab";

export const metadata: Metadata = { title: "كيف أوزع فلوسي؟" };
export default function Page() {
  return <AllocationLab />;
}
