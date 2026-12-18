import type { Metadata } from "next";
import { AcademyIndex } from "@/components/learn/AcademyIndex";

export const metadata: Metadata = { title: "أكاديميتي المالية" };
export default function Page() {
  return <AcademyIndex />;
}
