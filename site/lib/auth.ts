/* The console only shows simulated data, so this key is a demo, not security. */
export const AUDITOR_DEFAULT_PASSCODE = process.env.AUDITOR_ACCESS_KEY || "aahar-audit-2026";
export const AUTH_COOKIE_NAME = "aahar_auditor_session";

export interface AuthSession {
  isAuthenticated: boolean;
  role: "auditor" | "investor" | "guest";
  userName: string;
  authenticatedAt?: string;
}

export function isValidPasscode(passcode: string): boolean {
  if (!passcode) return false;
  const clean = passcode.trim();
  return clean === AUDITOR_DEFAULT_PASSCODE;
}

