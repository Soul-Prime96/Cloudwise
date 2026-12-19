import Link from "next/link";
import { DeleteScenarioButton } from "@/components/DeleteScenarioButton";
import { getSql } from "@/lib/db";
import type { ElasticityResult, MonthlyCostResult, WorkloadInput } from "@/lib/engine";
import type { RecommendationResult } from "@/lib/recommend";

export const instant = false;

interface SavedScenarioRow {
  id: string;
  name: string;
  workload: WorkloadInput;
  result: {
    recommendation: RecommendationResult;
    costs: MonthlyCostResult;
    elasticity: ElasticityResult;
  };
  created_at: string;
}

const formatInr = (value: number) =>
  `₹${Math.round(value).toLocaleString("en-IN")}`;

export default async function ScenarioDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  let scenario: SavedScenarioRow | null = null;
  let dbError: string | null = null;

  try {
    const sql = getSql();
    const rows = (await sql`
      SELECT id, name, workload, result, created_at
      FROM scenarios
      WHERE id = ${id}
      LIMIT 1
    `) as SavedScenarioRow[];
    scenario = rows[0] ?? null;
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

  if (!scenario) {
    return (
      <div className="space-y-4 rounded-lg border border-slate-200 bg-white p-6">
        <h1 className="text-xl font-bold text-slate-900">Scenario not found</h1>
        <Link href="/scenarios" className="text-sm font-medium text-emerald-700 underline">
          Back to Scenarios
        </Link>
      </div>
    );
  }

  const { recommendation, costs, elasticity } = scenario.result;
  const costRows = [
    { name: `On-Demand IaaS (${costs.onDemandIaas.bestSize})`, ...costs.onDemandIaas },
    { name: `Reserved IaaS (${costs.reservedIaas.bestSize})`, ...costs.reservedIaas },
    { name: "PaaS", ...costs.paas },
    { name: "SaaS", ...costs.saas },
    { name: `On-Premise (${costs.onPremise.servers} servers)`, ...costs.onPremise },
  ];
  const cheapestTotal = Math.min(...costRows.map((r) => r.total));

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">{scenario.name}</h1>
          <p className="mt-1 text-xs text-slate-500">
            ID: {scenario.id} &middot; Saved {new Date(scenario.created_at).toLocaleString()}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Link
            href="/scenarios"
            className="rounded-md border border-slate-300 bg-white px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            All Scenarios
          </Link>
          <DeleteScenarioButton id={scenario.id} />
        </div>
      </div>

      <section className="rounded-lg border border-emerald-200 bg-emerald-50 p-5">
        <div className="text-xs font-semibold uppercase tracking-wide text-emerald-700">
          Recommended Architecture
        </div>
        <div className="mt-1 text-xl font-bold text-slate-900">
          {recommendation.serviceModel} &middot;{" "}
          <span className="capitalize">{recommendation.deploymentModel}</span> Cloud
        </div>
        <p className="mt-2 text-sm text-slate-700">{recommendation.reason}</p>
      </section>

      <section className="overflow-x-auto rounded-lg border border-slate-200 bg-white">
        <table className="w-full text-left text-sm">
          <thead className="bg-slate-50 text-xs uppercase text-slate-500">
            <tr>
              <th className="px-4 py-3">Model</th>
              <th className="px-4 py-3">Compute</th>
              <th className="px-4 py-3">Storage</th>
              <th className="px-4 py-3">Transfer</th>
              <th className="px-4 py-3">Total / mo</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200">
            {costRows.map((row) => (
              <tr
                key={row.name}
                className={row.total === cheapestTotal ? "bg-emerald-50/70 font-semibold" : ""}
              >
                <td className="px-4 py-3 text-slate-900">{row.name}</td>
                <td className="px-4 py-3">{formatInr(row.compute)}</td>
                <td className="px-4 py-3">{formatInr(row.storage)}</td>
                <td className="px-4 py-3">{formatInr(row.transfer)}</td>
                <td className="px-4 py-3 text-slate-900">{formatInr(row.total)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      <section className="grid gap-4 rounded-lg border border-slate-200 bg-white p-6 sm:grid-cols-3">
        <div>
          <div className="text-xs text-slate-500">Fixed Provisioning Waste</div>
          <div className="mt-1 text-xl font-bold text-slate-900">
            {elasticity.wastePercent.toFixed(1)}%
          </div>
        </div>
        <div>
          <div className="text-xs text-slate-500">Money Saved / Month</div>
          <div className="mt-1 text-xl font-bold text-emerald-700">
            {formatInr(elasticity.moneySavedPerMonth)}
          </div>
        </div>
        <div>
          <div className="text-xs text-slate-500">SLA Breach Hours</div>
          <div className="mt-1 text-sm font-semibold text-slate-900">
            {elasticity.breachHours.length > 0
              ? elasticity.breachHours.map((h) => `${h}:00`).join(", ")
              : "None"}
          </div>
        </div>
      </section>
    </div>
  );
}
