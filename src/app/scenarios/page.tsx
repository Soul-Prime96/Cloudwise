"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

interface ScenarioListItem {
  id: string;
  name: string;
  created_at: string;
  result: {
    recommendation: {
      serviceModel: string;
      deploymentModel: string;
    };
  };
}

export default function ScenariosPage() {
  const [scenarios, setScenarios] = useState<ScenarioListItem[]>([]);
  const [selected, setSelected] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/scenarios")
      .then((res) => res.json().then((data) => ({ ok: res.ok, data })))
      .then(({ ok, data }) => {
        if (!ok) {
          setError(data.error ?? "Failed to load scenarios.");
        } else {
          setScenarios(data.scenarios ?? []);
        }
      })
      .catch(() => setError("Network error while loading scenarios."))
      .finally(() => setLoading(false));
  }, []);

  function toggleSelect(id: string) {
    setSelected((prev) => {
      if (prev.includes(id)) return prev.filter((item) => item !== id);
      if (prev.length >= 2) return [prev[1], id];
      return [...prev, id];
    });
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Saved Scenarios</h1>
          <p className="mt-1 text-sm text-slate-600">
            Select any two scenarios to compare side by side.
          </p>
        </div>
        {selected.length === 2 && (
          <Link
            href={`/compare?a=${selected[0]}&b=${selected[1]}`}
            className="rounded-md bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800"
          >
            Compare Selected (2)
          </Link>
        )}
      </div>

      {loading && <p className="text-sm text-slate-500">Loading scenarios...</p>}
      {error && (
        <div className="rounded-md border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          {error}
        </div>
      )}

      {!loading && !error && scenarios.length === 0 && (
        <div className="rounded-lg border border-slate-200 bg-white p-6 text-sm text-slate-600">
          No saved scenarios yet.{" "}
          <Link href="/estimate" className="font-medium text-emerald-700 underline">
            Create an estimate
          </Link>{" "}
          and save it.
        </div>
      )}

      {scenarios.length > 0 && (
        <div className="divide-y divide-slate-200 rounded-lg border border-slate-200 bg-white">
          {scenarios.map((s) => (
            <div
              key={s.id}
              className="flex flex-wrap items-center justify-between gap-4 px-4 py-3"
            >
              <label className="flex items-center gap-3">
                <input
                  type="checkbox"
                  checked={selected.includes(s.id)}
                  onChange={() => toggleSelect(s.id)}
                  className="h-4 w-4 rounded border-slate-300"
                />
                <div>
                  <Link
                    href={`/scenario/${s.id}`}
                    className="font-medium text-slate-900 hover:underline"
                  >
                    {s.name}
                  </Link>
                  <div className="text-xs text-slate-500">
                    {s.result?.recommendation?.serviceModel} &middot;{" "}
                    {s.result?.recommendation?.deploymentModel} &middot;{" "}
                    {new Date(s.created_at).toLocaleString()}
                  </div>
                </div>
              </label>
              <Link
                href={`/scenario/${s.id}`}
                className="text-sm font-medium text-emerald-700 hover:underline"
              >
                Open &rarr;
              </Link>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
