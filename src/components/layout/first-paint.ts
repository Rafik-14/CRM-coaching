/**
 * Inline script of the CRM layout, run before the first paint (no jump, no flash): saved menu mode and CRM style.
 * Keep this file free of "use client": the layout is a server component, and anything it imports from a client file
 * is a reference, not the text itself — the script would then be broken.
 */

/** Saved menu mode: "compact" or "wide". */
export const SB_KEY = "jg-sidebar";
export const CRM_STYLE = "clair";
const OLD_KEY = "jg-crm-style"; // choice saved by the former switcher

export const FIRST_PAINT_SCRIPT =
  `try{if(localStorage.getItem("${SB_KEY}")==="compact")document.documentElement.dataset.sb="compact"}catch(e){}` +
  `document.documentElement.dataset.crmStyle="${CRM_STYLE}";try{localStorage.removeItem("${OLD_KEY}")}catch(e){}`;
