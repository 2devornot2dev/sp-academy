// components/sheets/verb-sheet-renderer.tsx
"use client";

import React from "react";
import { useSheet } from "@/context/sheet-context";
import { VerbPage1Tables } from "./verbs/verb-page1-tables";
import { VerbPage2Drills } from "./verbs/verb-page2-drills";

export function VerbSheetRenderer() {
  const { activeTab } = useSheet();

  if (activeTab === "PAGE_1") {
    return <VerbPage1Tables />;
  }

  return <VerbPage2Drills />;
}