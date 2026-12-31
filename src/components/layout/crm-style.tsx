"use client";

import { useLayoutEffect } from "react";
import { CRM_STYLE, SB_KEY } from "@/components/layout/first-paint";

/**
 * CRM look (restyle v5): « Clair et aéré » was chosen by Jérémy (Dec. 2026) among the versions compared on staging,
 * so it is now the only one and the style switcher is gone. Its rules in globals.css hang on
 * <html data-crm-style="clair">, set before the first paint by FIRST_PAINT_SCRIPT (CRM layout) and removed when
 * leaving the CRM, so it never touches the public site.
 */
export function CrmStyleScope() {
  // Arriving without a page load (after login, from the public site), the inline script does not run: same work here.
  useLayoutEffect(() => {
    try {
      if (localStorage.getItem(SB_KEY) === "compact") document.documentElement.dataset.sb = "compact";
    } catch {}
    document.documentElement.dataset.crmStyle = CRM_STYLE;
    return () => {
      delete document.documentElement.dataset.crmStyle;
    };
  }, []);
  return null;
}
