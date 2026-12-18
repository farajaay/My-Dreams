import type { Metadata } from "next";
import { AffordTool } from "@/components/tools/AffordTool";

export const metadata: Metadata = { title: "هل أقدر أشتريها؟" };
export default function Page() {
  return <AffordTool />;
}
