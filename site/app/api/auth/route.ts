import { NextRequest, NextResponse } from "next/server";
import { isValidPasscode, AUTH_COOKIE_NAME } from "@/lib/auth";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { passcode, action } = body;

    if (action === "logout") {
      const res = NextResponse.json({ success: true, message: "Logged out" });
      res.cookies.set(AUTH_COOKIE_NAME, "", {
        path: "/",
        maxAge: 0,
        httpOnly: true,
        sameSite: "lax",
      });
      return res;
    }

    if (isValidPasscode(passcode)) {
      const res = NextResponse.json({
        success: true,
        role: "auditor",
        userName: "Verified Auditor / Investor",
        message: "Authentication successful",
      });

      // Secure session cookie
      res.cookies.set(AUTH_COOKIE_NAME, "verified_session_token_2026", {
        path: "/",
        httpOnly: false, // readable for client UI check
        sameSite: "lax",
        maxAge: 60 * 60 * 24 * 7, // 7 days
      });

      return res;
    }

    return NextResponse.json(
      { success: false, message: "Invalid authorization key. Use demo key: aahar-audit-2026" },
      { status: 401 }
    );
  } catch {
    return NextResponse.json({ success: false, message: "Server error" }, { status: 500 });
  }
}

export async function GET(req: NextRequest) {
  const cookie = req.cookies.get(AUTH_COOKIE_NAME);
  const isAuthenticated = cookie?.value === "verified_session_token_2026";

  return NextResponse.json({
    isAuthenticated,
    role: isAuthenticated ? "auditor" : "guest",
  });
}

