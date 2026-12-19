import { NextResponse } from "next/server";

// Health endpoint for deployment verification and viva checks.
export async function GET() {
  const rollNo = process.env.ROLL_NO ?? "";
  const commitSha = (process.env.VERCEL_GIT_COMMIT_SHA ?? "").slice(0, 7);

  return NextResponse.json({
    roll_no: rollNo,
    problem: 2,
    commit: commitSha,
  });
}
