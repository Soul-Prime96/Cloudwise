import Link from "next/link";
import { ComparePicker } from "@/components/ComparePicker";
import { getSql } from "@/lib/db";
import type { ElasticityResult, MonthlyCostResult, WorkloadInput } from "@/lib/engine";
import type { RecommendationResult } from "@/lib/recommend";

export const instant = false;

interface ScenarioRow {
  id: string;
  name: string;
  workload: WorkloadInput;
  result: {
    recommendation: RecommendationResult;
    costs: MonthlyCostResult;
    elasticity: ElasticityResult;
  };
}

const formatInr = (value: number) =>
  `₹${Math.round(value).toLocaleString("en-IN")}`;

function cheapestTotal(costs: MonthlyCostResult): number {
  return Math.min(
    costs.onDemandIaas.total,
    costs.reservedIaas.total,
    costs.paas.total,
    costs.saas.total,
    costs.onPremise.total
  );
}

export default async function ComparePage({
  searchParams,
}: {
  searchParams: Promise<{ a?: string; b?: string }>;
}) {
  const { a, b } = await searchParams;

  if (!a || !b) {
    let options: { id: string; name: string }[] = [];
    try {
      const sql = getSql();
      options = (await sql`
        SELECT id, name
        FROM scenarios
        ORDER BY created_at DESC
        LIMIT 50
      `) as { id: string; name: string }[];
    } catch {
      options = [];
    }

    return (
      <div className="space-y-4 rounded-lg border border-slate-200 bg-white p-6">
        <h1 className="text-xl font-bold text-slate-900">Compare Scenarios</h1>
        <p className="text-sm text-slate-600">
          Pick two saved scenarios below to compare them side by side.
        </p>
        <ComparePicker scenarios={options} />
      </div>
    );
  }

  let rows: ScenarioRow[] = [];
  let dbError: string | null = null;

  try {
    const sql = getSql();
    rows = (await sql`
      SELECT id, name, workload, result
      FROM scenarios
      WHERE id IN (${a}, ${b})
    `) as ScenarioRow[];
  } catch (err) {
    dbError = err instanceof Error ? err.message : "Database error";
  }

  if (dbError) {
    return (
      <div className="rounded-lg border border-red-200 bg-red-50 p-6 text-sm text-red-700">
        {dbError}
      </div>
    );
  }

  const scenA = rows.find((r) => r.id === a);
  const scenB = rows.find((r) => r.id === b);

  if (!scenA || !scenB) {
    return (
      <div className="space-y-4 rounded-lg border border-slate-200 bg-white p-6">
        <h1 className="text-xl font-bold text-slate-900">One or both scenarios not found</h1>
        <Link href="/scenarios" className="text-sm font-medium text-emerald-700 underline">
          Back to Scenarios
        </Link>
      </div>
    );
  }

  const metrics = [
    {
      label: "Service Model",
      a: scenA.result.recommendation.serviceModel,
      b: scenB.result.recommendation.serviceModel,
    },
    {
      label: "Deployment Model",
      a: scenA.result.recommendation.deploymentModel,
      b: scenB.result.recommendation.deploymentModel,
    },
    {
      label: "Cheapest Monthly Total",
      a: formatInr(cheapestTotal(scenA.result.costs)),
      b: formatInr(cheapestTotal(scenB.result.costs)),
    },
    {
      label: "On-Demand IaaS Total",
      a: formatInr(scenA.result.costs.onDemandIaas.total),
      b: formatInr(scenB.result.costs.onDemandIaas.total),
    },
    {
      label: "Fixed Provisioning Waste",
      a: `${scenA.result.elasticity.wastePercent.toFixed(1)}%`,
      b: `${scenB.result.elasticity.wastePercent.toFixed(1)}%`,
    },
    {
      label: "Money Saved / Month",
      a: formatInr(scenA.result.elasticity.moneySavedPerMonth),
      b: formatInr(scenB.result.elasticity.moneySavedPerMonth),
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-slate-900">Scenario Comparison</h1>
        <Link
          href="/scenarios"
          className="text-sm font-medium text-emerald-700 underline"
        >
          Back to Scenarios
        </Link>
      </div>

      <div className="overflow-x-auto rounded-lg border border-slate-200 bg-white">
        <table className="w-full text-left text-sm">
          <thead className="bg-slate-50 text-xs uppercase text-slate-500">
            <tr>
              <th className="px-4 py-3">Metric</th>
              <th className="px-4 py-3">{scenA.name}</th>
              <th className="px-4 py-3">{scenB.name}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200">
            {metrics.map((m) => {
              const isDiff = m.a !== m.b;
              return (
                <tr key={m.label} className={isDiff ? "bg-amber-50/70" : ""}>
                  <td className="px-4 py-3 font-medium text-slate-700">
                    {m.label}
                    {isDiff && (
                      <span className="ml-2 rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-semibold uppercase text-amber-800">
                        Diff
                      </span>
                    )}
                  </td>
                  <td className="px-4 py-3 text-slate-900">{m.a}</td>
                  <td className="px-4 py-3 text-slate-900">{m.b}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
