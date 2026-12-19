"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

interface ScenarioOption {
  id: string;
  name: string;
}

export function ComparePicker({ scenarios }: { scenarios: ScenarioOption[] }) {
  const router = useRouter();
  const [a, setA] = useState(scenarios[0]?.id ?? "");
  const [b, setB] = useState(scenarios[1]?.id ?? scenarios[0]?.id ?? "");

  function handleCompare(e: React.FormEvent) {
    e.preventDefault();
    if (!a || !b) return;
    router.push(`/compare?a=${encodeURIComponent(a)}&b=${encodeURIComponent(b)}`);
  }

  if (scenarios.length === 0) {
    return (
      <p className="text-sm text-slate-600">
        No saved scenarios found. Create and save two estimates first.
      </p>
    );
  }

  return (
    <form onSubmit={handleCompare} className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block text-sm">
          <span className="font-medium text-slate-700">Scenario A</span>
          <select
            value={a}
            onChange={(e) => setA(e.target.value)}
            className="mt-1 w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900"
          >
            {scenarios.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>
        </label>

        <label className="block text-sm">
          <span className="font-medium text-slate-700">Scenario B</span>
          <select
            value={b}
            onChange={(e) => setB(e.target.value)}
            className="mt-1 w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900"
          >
            {scenarios.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>
        </label>
      </div>

      <button
        type="submit"
        disabled={!a || !b}
        className="rounded-md bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800 disabled:opacity-50"
      >
        Compare
      </button>
    </form>
  );
}
