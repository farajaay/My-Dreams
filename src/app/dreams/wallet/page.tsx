import type { Metadata } from "next";
import { WalletTool } from "@/components/tools/WalletTool";

export const metadata: Metadata = { title: "صندوق دلعي" };
export default function Page() {
  return <WalletTool />;
}
