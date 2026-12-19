import { RECOMMENDATION_RULES } from "@/lib/recommend";

export default function HowWeDecidePage() {
  const serviceRules = RECOMMENDATION_RULES.filter((r) => r.category === "service");
  const deploymentRules = RECOMMENDATION_RULES.filter((r) => r.category === "deployment");

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">How We Decide</h1>
        <p className="mt-2 text-sm text-slate-600">
          These rules are rendered directly from{" "}
          <code className="rounded bg-slate-100 px-1.5 py-0.5 text-xs">
            src/lib/recommend.ts
          </code>{" "}
          so documentation never drifts from the recommendation engine.
        </p>
      </div>

      <section className="space-y-3">
        <h2 className="text-lg font-semibold text-slate-800">Service Model Rules</h2>
        <div className="overflow-hidden rounded-lg border border-slate-200 bg-white">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 text-xs uppercase text-slate-500">
              <tr>
                <th className="px-4 py-3">Condition</th>
                <th className="px-4 py-3">Model</th>
                <th className="px-4 py-3">Rationale</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {serviceRules.map((rule) => (
                <tr key={rule.id}>
                  <td className="px-4 py-3 font-mono text-xs text-slate-700">
                    {rule.condition}
                  </td>
                  <td className="px-4 py-3 font-semibold text-slate-900">
                    {rule.outcome}
                  </td>
                  <td className="px-4 py-3 text-slate-600">{rule.rationale}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="space-y-3">
        <h2 className="text-lg font-semibold text-slate-800">Deployment Model Rules</h2>
        <div className="overflow-hidden rounded-lg border border-slate-200 bg-white">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 text-xs uppercase text-slate-500">
              <tr>
                <th className="px-4 py-3">Condition</th>
                <th className="px-4 py-3">Model</th>
                <th className="px-4 py-3">Rationale</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {deploymentRules.map((rule) => (
                <tr key={rule.id}>
                  <td className="px-4 py-3 font-mono text-xs text-slate-700">
                    {rule.condition}
                  </td>
                  <td className="px-4 py-3 font-semibold capitalize text-slate-900">
                    {rule.outcome}
                  </td>
                  <td className="px-4 py-3 text-slate-600">{rule.rationale}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
