import { NextResponse } from "next/server";
import { getSql } from "@/lib/db";
import { calculateMonthlyCosts, simulateElasticity } from "@/lib/engine";
import { recommendModels } from "@/lib/recommend";
import { validateWorkload } from "@/lib/validate";

export async function GET() {
  try {
    const sql = getSql();
    const rows = await sql`
      SELECT id, name, workload, result, created_at
      FROM scenarios
      ORDER BY created_at DESC
      LIMIT 50
    `;
    return NextResponse.json({ scenarios: rows });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Database error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const { name, workload } = (body ?? {}) as Record<string, unknown>;
  if (typeof name !== "string" || name.trim().length === 0) {
    return NextResponse.json({ error: "Scenario name is required." }, { status: 400 });
  }

  const { data: validWorkload, error } = validateWorkload(workload);
  if (!validWorkload) {
    return NextResponse.json({ error }, { status: 400 });
  }

  // Always compute result on the server; ignore any client-sent result.
  const result = {
    recommendation: recommendModels(validWorkload),
    costs: calculateMonthlyCosts(validWorkload),
    elasticity: simulateElasticity(validWorkload),
  };

  // Non-guessable, shareable UUID
  const id = crypto.randomUUID();

  try {
    const sql = getSql();
    await sql`
      INSERT INTO scenarios (id, name, workload, result)
      VALUES (${id}, ${name.trim()}, ${JSON.stringify(validWorkload)}::jsonb, ${JSON.stringify(result)}::jsonb)
    `;
    return NextResponse.json({ id }, { status: 201 });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Database error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
