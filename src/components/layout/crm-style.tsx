"use client";

import { useEffect } from "react";

/**
 * CRM look (restyle v5): « Clair et aéré » was chosen by Jérémy (Dec. 2026) among the versions compared on staging,
 * so it is now the only one and the style switcher is gone. Its rules in globals.css hang on
 * <html data-crm-style="clair">, set before the first paint by CRM_STYLE_SCRIPT (CRM layout) and removed when
 * leaving the CRM, so it never touches the public site.
 */
export const CRM_STYLE = "clair";
const OLD_KEY = "jg-crm-style"; // choice saved by the former switcher

/** Inline script for the CRM layout: the style before the first paint. */
export const CRM_STYLE_SCRIPT = `document.documentElement.dataset.crmStyle="${CRM_STYLE}";try{localStorage.removeItem("${OLD_KEY}")}catch(e){}`;

export function CrmStyleScope() {
  useEffect(() => {
    document.documentElement.dataset.crmStyle = CRM_STYLE;
    return () => {
      delete document.documentElement.dataset.crmStyle;
    };
  }, []);
  return null;
}
