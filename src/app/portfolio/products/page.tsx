import type { Metadata } from "next";
import { ProductsRegistry } from "@/components/portfolio/ProductsRegistry";

export const metadata: Metadata = { title: "دليل الأدوات الموثّقة" };
export default function Page() {
  return <ProductsRegistry />;
}
