import type { LucideIcon } from "lucide-react";

export type SheetTab = "SCROLL" | "PAGE_1" | "PAGE_2" | "SUBMIT";

export type SheetQuestionItem = {
  id: string;
  pageNumber?: number;
  sectionTitle?: string;
  number: number;
  prompt: string;
  translation?: string;
  correctAnswer: string;
  hint?: string;
};

export type UploadedSheetFile = {
  name: string;
  previewUrl: string;
};

export type SidebarStep = {
  id: SheetTab;
  stepNum: number;
  title: string;
  subtitle: string;
  icon: LucideIcon;
  done: boolean;
};