import type { Metadata } from "next";
import { StressLab } from "@/components/lab/StressLab";

export const metadata: Metadata = { title: "مختبر «ماذا لو؟»" };
export default function Page() {
  return <StressLab />;
}
