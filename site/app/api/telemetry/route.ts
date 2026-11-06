import { NextRequest, NextResponse } from "next/server";
import { AUTH_COOKIE_NAME, isValidPasscode } from "@/lib/auth";
import { 
  generateSensorTelemetry, 
  CALIBRATION_PROFILES, 
  INITIAL_AUDIT_BLOCKS, 
  KITCHEN_NODES 
} from "@/lib/sensorEngine";

export async function GET(req: NextRequest) {
  const cookie = req.cookies.get(AUTH_COOKIE_NAME);
  const authHeader = req.headers.get("authorization")?.replace("Bearer ", "");

  const isAuthed = 
    cookie?.value === "verified_session_token_2026" || 
    (authHeader && isValidPasscode(authHeader));

  if (!isAuthed) {
    return NextResponse.json(
      {
        error: "UNAUTHORIZED_ACCESS",
        message: "Proprietary multi-sensor telemetry is restricted to authenticated R&D, Investor, and Regulatory Auditor sessions.",
        obfuscationNotice: "Public clients access normalized AAHAR Freshness Index (AFI) via /portal.",
      },
      { status: 401 }
    );
  }

  const searchParams = req.nextUrl.searchParams;
  const dish = searchParams.get("dish") || "khichdi";

  const telemetry = generateSensorTelemetry(dish);

  return NextResponse.json({
    status: "AUTHENTICATED",
    dish,
    telemetry,
    calibrationProfiles: CALIBRATION_PROFILES,
    auditBlocks: INITIAL_AUDIT_BLOCKS,
    kitchenNodes: KITCHEN_NODES,
  });
}

