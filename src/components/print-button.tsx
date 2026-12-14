"use client";

import { ghostButtonClass } from "@/components/ui";

export function PrintButton() {
  return (
    <button type="button" onClick={() => window.print()} className={`${ghostButtonClass} no-print`}>
      Print receipt
    </button>
  );
}
