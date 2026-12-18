import type { Metadata } from "next";
import { DcaTool } from "@/components/portfolio/DcaTool";

export const metadata: Metadata = { title: "متى وكم أشتري؟" };
export default function Page() {
  return <DcaTool />;
}
