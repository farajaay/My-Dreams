/** Typed access to the kit's learning content. */
import academy from "@/data/kit/academy-lessons.json";
import glossary from "@/data/kit/financial-glossary.json";
import guides from "@/data/kit/guides-and-safety.json";
import products from "@/data/kit/saudi-products.json";

export const CHAPTERS = academy.chapters;
export const LESSONS = [...academy.lessons].sort((a, b) => a.order - b.order);
export type Lesson = (typeof LESSONS)[number];
export const ACADEMY_NOTE = academy.noteAr;
export const lessonById = (id: string) => LESSONS.find((l) => l.id === id);

export const TERMS = glossary.terms;
export type Term = (typeof TERMS)[number];

export const GUIDES = guides;
export const WIZARD = products.wizardConfig;
export const STARTER_PATHS = products.starterPaths;
