import type { Metadata } from "next";
import { PhotoTool } from "@/components/tools/PhotoTool";

export const metadata: Metadata = { title: "استثماري في التصوير" };
export default function Page() {
  return <PhotoTool />;
}
