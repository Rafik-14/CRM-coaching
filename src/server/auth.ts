import "server-only";
import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { nextCookies } from "better-auth/next-js";
import { twoFactor } from "better-auth/plugins";
import { db } from "./db";
import * as schema from "./db/schema";

export const auth = betterAuth({
  database: drizzleAdapter(db, {
    provider: "pg",
    schema: {
      user: schema.user,
      session: schema.session,
      account: schema.account,
      verification: schema.verification,
      twoFactor: schema.twoFactor,
      rateLimit: schema.rateLimit,
    },
  }),
  emailAndPassword: {
    enabled: true,
    // Accounts are created by the coach / seed script, never by public sign-up.
    disableSignUp: true,
    minPasswordLength: 10,
  },
  // Password sign-in goes through the login form only (actions/auth.ts), which counts the failed tries per account.
  // Left open, /api/auth/sign-in/email would allow guessing around that limit.
  disabledPaths: ["/sign-in/email"],
  user: {
    additionalFields: {
      role: { type: "string", required: false, defaultValue: "client", input: false },
    },
  },
  session: {
    expiresIn: 60 * 60 * 24 * 7, // 7 days
    updateAge: 60 * 60 * 24, // refresh daily
    // Keep the verified session in a signed cookie for 5 min: page loads skip a DB lookup.
    // Trade-off: a revoked session stays valid for up to 5 minutes.
    cookieCache: { enabled: true, maxAge: 5 * 60 },
  },
  // Stored in the database (table rate_limit): in memory, each Vercel instance would count on its own.
  rateLimit: { enabled: true, window: 60, max: 30, storage: "database" },
  plugins: [
    // Two-step login (optional, switched on in Mon compte): code from an authenticator app, or a backup code.
    // « Trust this device » lasts 30 days; 10 wrong codes in a row lock the account's second step for 15 minutes.
    twoFactor({
      issuer: "Jérémy Galéa CRM",
      backupCodeOptions: { amount: 10, length: 10 },
    }),
    // Must stay last: lets server actions set auth cookies.
    nextCookies(),
  ],
});

export type Session = typeof auth.$Infer.Session;
