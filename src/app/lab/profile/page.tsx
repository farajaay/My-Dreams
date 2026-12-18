import type { Metadata } from "next";
import { ProfileLab } from "@/components/lab/ProfileLab";

export const metadata: Metadata = { title: "شخصيتي المالية" };
export default function Page() {
  return <ProfileLab />;
}
