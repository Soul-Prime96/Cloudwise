"use client";

import { useState } from "react";
import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { ElasticityResult, MonthlyCostResult } from "@/lib/engine";
import type { RecommendationResult } from "@/lib/recommend";

interface EstimateResponse {
  recommendation: RecommendationResult;
  costs: MonthlyCostResult;
  elasticity: ElasticityResult;
}

// Realistic 24-hour curves (req/s for hours 0..23)
const COLLEGE_ERP_CURVE = [
  10, 8, 5, 5, 5, 8, 15, 40, 110, 220, 260, 250,
  210, 240, 255, 220, 170, 110, 60, 40, 30, 20, 15, 12,
];

const FOOD_DELIVERY_CURVE = [
  25, 15, 10, 8, 8, 10, 20, 45, 70, 90, 130, 240,
  340, 310, 190, 110, 95, 130, 220, 380, 420, 350, 210, 90,
];

const formatInr = (value: number) =>
  `₹${Math.round(value).toLocaleString("en-IN")}`;

export default function EstimatePage() {
  const [users, setUsers] = useState("200");
  const [storageGB, setStorageGB] = useState("100");
  const [dataOutGB, setDataOutGB] = useState("50");
  const [needsOSControl, setNeedsOSControl] = useState(false);
  const [dataOnCampus, setDataOnCampus] = useState(false);
  const [traffic, setTraffic] = useState<string[]>(
    COLLEGE_ERP_CURVE.map(String)
  );

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<EstimateResponse | null>(null);
  const [scenarioName, setScenarioName] = useState("My Workload");
  const [saving, setSaving] = useState(false);
  const [savedId, setSavedId] = useState<string | null>(null);

  function handleTrafficChange(hour: number, raw: string) {
    setTraffic((prev) => prev.map((v, i) => (i === hour ? raw : v)));
  }

  function parseNumericField(raw: string): number {
    return raw.trim() === "" ? 0 : Number(raw);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    const parsedUsers = parseNumericField(users);
    const parsedStorage = parseNumericField(storageGB);
    const parsedDataOut = parseNumericField(dataOutGB);
    const parsedTraffic = traffic.map(parseNumericField);

    if (
      parsedUsers < 0 ||
      Number.isNaN(parsedUsers) ||
      parsedStorage < 0 ||
      Number.isNaN(parsedStorage) ||
      parsedDataOut < 0 ||
      Number.isNaN(parsedDataOut) ||
      parsedTraffic.length !== 24 ||
      parsedTraffic.some((v) => v < 0 || Number.isNaN(v))
    ) {
      setError("All numeric inputs must be 0 or greater.");
      return;
    }

    setLoading(true);
    setSavedId(null);
    try {
      const res = await fetch("/api/estimate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          users: parsedUsers,
          traffic: parsedTraffic,
          storageGB: parsedStorage,
          dataOutGB: parsedDataOut,
          needsOSControl,
          dataOnCampus,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Failed to compute estimate.");
        return;
      }
      setResult(data as EstimateResponse);
    } catch {
      setError("Network error while calling /api/estimate.");
    } finally {
      setLoading(false);
    }
  }

  function handleResetEstimate() {
    setUsers("200");
    setStorageGB("100");
    setDataOutGB("50");
    setNeedsOSControl(false);
    setDataOnCampus(false);
    setTraffic(COLLEGE_ERP_CURVE.map(String));
    setResult(null);
    setSavedId(null);
    setScenarioName("My Workload");
    setError(null);
  }

  async function handleSaveScenario() {
    if (!result) return;
    setError(null);
    setSaving(true);
    try {
      const res = await fetch("/api/scenarios", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: scenarioName,
          workload: {
            users: parseNumericField(users),
            traffic: traffic.map(parseNumericField),
            storageGB: parseNumericField(storageGB),
            dataOutGB: parseNumericField(dataOutGB),
            needsOSControl,
            dataOnCampus,
          },
          result,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Failed to save scenario.");
        return;
      }
      setSavedId(data.id);
    } catch {
      setError("Network error while saving scenario.");
    } finally {
      setSaving(false);
    }
  }

  const costRows = result
    ? [
        {
          name: `On-Demand IaaS (${result.costs.onDemandIaas.bestSize})`,
          ...result.costs.onDemandIaas,
        },
        {
          name: `Reserved IaaS (${result.costs.reservedIaas.bestSize})`,
          ...result.costs.reservedIaas,
        },
        { name: "PaaS", ...result.costs.paas },
        { name: "SaaS", ...result.costs.saas },
        {
          name: `On-Premise (${result.costs.onPremise.servers} server${
            result.costs.onPremise.servers > 1 ? "s" : ""
          })`,
          ...result.costs.onPremise,
        },
      ]
    : [];

  const cheapestTotal =
    costRows.length > 0 ? Math.min(...costRows.map((r) => r.total)) : 0;

  const chartData = result
    ? result.elasticity.neededPerHour.map((needed, hour) => ({
        hour: `${hour}:00`,
        needed,
        fixed: result.elasticity.fixedInstances,
      }))
    : [];

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Cost & Model Estimator</h1>
        <p className="mt-1 text-sm text-slate-600">
          Enter your workload profile or pick a template to compare monthly costs and elasticity.
        </p>
      </div>

      <form
        onSubmit={handleSubmit}
        className="space-y-6 rounded-lg border border-slate-200 bg-white p-6"
      >
        <div className="grid gap-4 sm:grid-cols-3">
          <label className="block text-sm">
            <span className="font-medium text-slate-700">Users</span>
            <input
              type="number"
              min={0}
              value={users}
              onChange={(e) => setUsers(e.target.value)}
              className="mt-1 w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 placeholder:text-gray-400"
            />
          </label>
          <label className="block text-sm">
            <span className="font-medium text-slate-700">Storage (GB)</span>
            <input
              type="number"
              min={0}
              value={storageGB}
              onChange={(e) => setStorageGB(e.target.value)}
              className="mt-1 w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 placeholder:text-gray-400"
            />
          </label>
          <label className="block text-sm">
            <span className="font-medium text-slate-700">Data Transfer Out (GB)</span>
            <input
              type="number"
              min={0}
              value={dataOutGB}
              onChange={(e) => setDataOutGB(e.target.value)}
              className="mt-1 w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 placeholder:text-gray-400"
            />
          </label>
        </div>

        <div className="flex flex-wrap gap-6">
          <label className="flex items-center gap-2 text-sm font-medium text-slate-700">
            <input
              type="checkbox"
              checked={needsOSControl}
              onChange={(e) => setNeedsOSControl(e.target.checked)}
              className="h-4 w-4 rounded border-slate-300"
            />
            Needs OS-level control
          </label>
          <label className="flex items-center gap-2 text-sm font-medium text-slate-700">
            <input
              type="checkbox"
              checked={dataOnCampus}
              onChange={(e) => setDataOnCampus(e.target.checked)}
              className="h-4 w-4 rounded border-slate-300"
            />
            Data must stay on campus
          </label>
        </div>

        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-sm font-medium text-slate-700">
              24-Hour Traffic (req/s per hour)
            </span>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setTraffic(COLLEGE_ERP_CURVE.map(String))}
                className="rounded-md border border-slate-300 bg-slate-50 px-3 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100"
              >
                College ERP
              </button>
              <button
                type="button"
                onClick={() => setTraffic(FOOD_DELIVERY_CURVE.map(String))}
                className="rounded-md border border-slate-300 bg-slate-50 px-3 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100"
              >
                Food delivery
              </button>
            </div>
          </div>

          <div className="grid grid-cols-4 gap-2 sm:grid-cols-6 md:grid-cols-8 lg:grid-cols-12">
            {traffic.map((val, hour) => (
              <label key={hour} className="block text-xs text-slate-500">
                <span>{String(hour).padStart(2, "0")}:00</span>
                <input
                  type="number"
                  min={0}
                  value={val}
                  onChange={(e) => handleTrafficChange(hour, e.target.value)}
                  className="mt-0.5 w-full rounded border border-gray-300 bg-white px-2 py-1 text-xs text-gray-900 placeholder:text-gray-400"
                />
              </label>
            ))}
          </div>
        </div>

        {error && (
          <div className="rounded-md border border-red-200 bg-red-50 px-4 py-2 text-sm text-red-700">
            {error}
          </div>
        )}

        <button
          type="submit"
          disabled={loading}
          className="rounded-md bg-slate-900 px-5 py-2.5 text-sm font-medium text-white hover:bg-slate-800 disabled:opacity-50"
        >
          {loading ? "Calculating..." : "Estimate Cost & Model"}
        </button>
      </form>

      {result && (
        <div className="space-y-8">
          {/* Save Scenario */}
          <section className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-slate-200 bg-white p-4">
            <div className="flex flex-wrap items-center gap-2">
              <input
                type="text"
                value={scenarioName}
                onChange={(e) => setScenarioName(e.target.value)}
                placeholder="Scenario name"
                className="rounded-md border border-gray-300 bg-white px-3 py-1.5 text-sm text-gray-900 placeholder:text-gray-400"
              />
              <button
                type="button"
                onClick={handleSaveScenario}
                disabled={saving}
                className="rounded-md bg-emerald-600 px-4 py-1.5 text-sm font-medium text-white hover:bg-emerald-700 disabled:opacity-50"
              >
                {saving ? "Saving..." : "Save scenario"}
              </button>
            </div>
            {savedId && (
              <div className="flex flex-wrap items-center gap-3">
                <a
                  href={`/scenario/${savedId}`}
                  className="text-sm font-medium text-emerald-700 underline"
                >
                  View saved scenario &rarr;
                </a>
                <button
                  type="button"
                  onClick={handleResetEstimate}
                  className="rounded-md border border-slate-300 bg-white px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
                >
                  Start a new estimate
                </button>
              </div>
            )}
          </section>

          {/* Recommendation Card */}
          <section className="rounded-lg border border-emerald-200 bg-emerald-50 p-5">
            <div className="text-xs font-semibold uppercase tracking-wide text-emerald-700">
              Recommended Architecture
            </div>
            <div className="mt-1 text-xl font-bold text-slate-900">
              {result.recommendation.serviceModel} &middot;{" "}
              <span className="capitalize">{result.recommendation.deploymentModel}</span> Cloud
            </div>
            <p className="mt-2 text-sm text-slate-700">{result.recommendation.reason}</p>
          </section>

          {/* 5-Option Cost Comparison Table */}
          <section className="space-y-3">
            <h2 className="text-lg font-semibold text-slate-900">
              Monthly Cost Comparison (30 days)
            </h2>
            <div className="overflow-x-auto rounded-lg border border-slate-200 bg-white">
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
                  {costRows.map((row) => {
                    const isCheapest = row.total === cheapestTotal;
                    return (
                      <tr
                        key={row.name}
                        className={isCheapest ? "bg-emerald-50/70 font-semibold" : ""}
                      >
                        <td className="px-4 py-3 text-slate-900">
                          {row.name}
                          {isCheapest && (
                            <span className="ml-2 rounded bg-emerald-100 px-2 py-0.5 text-xs text-emerald-800">
                              Cheapest
                            </span>
                          )}
                        </td>
                        <td className="px-4 py-3">{formatInr(row.compute)}</td>
                        <td className="px-4 py-3">{formatInr(row.storage)}</td>
                        <td className="px-4 py-3">{formatInr(row.transfer)}</td>
                        <td className="px-4 py-3 text-slate-900">{formatInr(row.total)}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            <p className="text-xs text-slate-500">
              Note: SaaS includes storage and data transfer (shown as ₹0).
            </p>
          </section>

          {/* Elasticity Simulation */}
          <section className="space-y-4 rounded-lg border border-slate-200 bg-white p-6">
            <h2 className="text-lg font-semibold text-slate-900">
              Elasticity Simulation (On-Demand {result.elasticity.bestSize})
            </h2>

            <div className="grid gap-4 sm:grid-cols-3">
              <div className="rounded-md bg-slate-50 p-4">
                <div className="text-xs text-slate-500">Fixed Provisioning Waste</div>
                <div className="mt-1 text-xl font-bold text-slate-900">
                  {result.elasticity.wastePercent.toFixed(1)}%
                </div>
              </div>
              <div className="rounded-md bg-slate-50 p-4">
                <div className="text-xs text-slate-500">Money Saved / Month</div>
                <div className="mt-1 text-xl font-bold text-emerald-700">
                  {formatInr(result.elasticity.moneySavedPerMonth)}
                </div>
              </div>
              <div className="rounded-md bg-slate-50 p-4">
                <div className="text-xs text-slate-500">SLA Breach Hours (1h scale-up delay)</div>
                <div className="mt-1 text-sm font-semibold text-slate-900">
                  {result.elasticity.breachHours.length > 0
                    ? result.elasticity.breachHours.map((h) => `${h}:00`).join(", ")
                    : "None"}
                </div>
              </div>
            </div>

            <div className="h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="hour" tick={{ fontSize: 11 }} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Legend />
                  <Line
                    type="stepAfter"
                    dataKey="needed"
                    name="Elastic Needed"
                    stroke="#059669"
                    strokeWidth={2}
                    dot={false}
                  />
                  <Line
                    type="stepAfter"
                    dataKey="fixed"
                    name="Fixed Peak"
                    stroke="#dc2626"
                    strokeDasharray="5 5"
                    strokeWidth={2}
                    dot={false}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
