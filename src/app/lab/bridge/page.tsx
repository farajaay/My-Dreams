import type { Metadata } from "next";
import { BridgeLab } from "@/components/lab/BridgeLab";

export const metadata: Metadata = { title: "إكسل والنسخ الاحتياطي" };
export default function Page() {
  return <BridgeLab />;
}
