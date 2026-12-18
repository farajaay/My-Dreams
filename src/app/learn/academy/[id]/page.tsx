import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { LessonView } from "@/components/learn/LessonView";
import { LESSONS, lessonById } from "@/lib/learn/content";

export const dynamicParams = false;
export function generateStaticParams() {
  return LESSONS.map((l) => ({ id: l.id }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const l = lessonById((await params).id);
  return { title: l ? l.titleAr : "درس" };
}

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!lessonById(id)) notFound();
  return <LessonView id={id} />;
}
