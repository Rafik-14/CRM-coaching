/**
 * Feature switch for the Révélateur: everything stays hidden (404) until REVELATEUR_ENABLED=true.
 * On today's setup it is set on staging and locally only — never on the live site before launch.
 */
export const revelateurEnabled = () => process.env.REVELATEUR_ENABLED === "true";

/**
 * Switch for the V4 report (12 rubriques, Annexe 05 V4). Off by default: the current report stays the one
 * sent. Turning it off again (unset or any value other than "true") is the rollback — nothing else to undo,
 * since reports are never stored and are rebuilt from the saved answers and results at each (re)send.
 */
export const reportV4Enabled = () => process.env.REVELATEUR_REPORT_V4 === "true";
