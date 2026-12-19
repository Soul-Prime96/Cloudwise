import { NextResponse } from "next/server";
import {
  calculateMonthlyCosts,
  simulateElasticity,
  type WorkloadInput,
} from "@/lib/engine";
import { recommendModels } from "@/lib/recommend";

function isNonNegativeNumber(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value) && value >= 0;
}

function validateWorkload(body: unknown): { data?: WorkloadInput; error?: string } {
  if (!body || typeof body !== "object") {
    return { error: "Request body must be a JSON object." };
  }

  const b = body as Record<string, unknown>;

  if (!isNonNegativeNumber(b.users)) {
    return { error: "users must be a non-negative number." };
  }
  if (!Array.isArray(b.traffic) || b.traffic.length !== 24) {
    return { error: "traffic must be an array of exactly 24 numbers." };
  }
  if (!b.traffic.every(isNonNegativeNumber)) {
    return { error: "All 24 traffic values must be non-negative numbers." };
  }
  if (!isNonNegativeNumber(b.storageGB)) {
    return { error: "storageGB must be a non-negative number." };
  }
  if (!isNonNegativeNumber(b.dataOutGB)) {
    return { error: "dataOutGB must be a non-negative number." };
  }
  if (typeof b.needsOSControl !== "boolean") {
    return { error: "needsOSControl must be a boolean." };
  }
  if (typeof b.dataOnCampus !== "boolean") {
    return { error: "dataOnCampus must be a boolean." };
  }

  return {
    data: {
      users: b.users,
      traffic: b.traffic,
      storageGB: b.storageGB,
      dataOutGB: b.dataOutGB,
      needsOSControl: b.needsOSControl,
      dataOnCampus: b.dataOnCampus,
    },
  };
}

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
