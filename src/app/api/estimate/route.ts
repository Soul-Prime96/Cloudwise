import { NextResponse } from "next/server";
import { calculateMonthlyCosts, simulateElasticity } from "@/lib/engine";
import { recommendModels } from "@/lib/recommend";
import { validateWorkload } from "@/lib/validate";

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const { data, error } = validateWorkload(body);
  if (!data) {
    return NextResponse.json({ error }, { status: 400 });
  }

  const recommendation = recommendModels(data);
  const costs = calculateMonthlyCosts(data);
  const elasticity = simulateElasticity(data);

  return NextResponse.json({
    recommendation,
    costs,
    elasticity,
  });
}
