import type { Metadata } from "next";
import { LiquidityTool } from "@/components/portfolio/LiquidityTool";

export const metadata: Metadata = { title: "متى أسحب فلوسي؟" };
export default function Page() {
  return <LiquidityTool />;
}
