import Link from "next/link";

export default function HomePage() {
  return (
    <div className="space-y-10 py-6">
      <section className="space-y-4">
        <h1 className="text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
          CloudWise
        </h1>
        <p className="max-w-2xl text-base text-slate-600">
          A cloud service-model and cost advisor for startups—pick the right model,
          compare 30-day costs, and simulate 24-hour elasticity.
        </p>
        <div className="pt-2">
          <Link
            href="/estimate"
            className="inline-block rounded-md bg-slate-900 px-5 py-2.5 text-sm font-medium text-white hover:bg-slate-800"
          >
            Try an estimate
          </Link>
        </div>
      </section>

      <section className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-lg border border-slate-200 bg-white p-5">
          <h2 className="font-semibold text-slate-900">Model Recommendation</h2>
          <p className="mt-1.5 text-sm text-slate-600">
            Recommends IaaS, PaaS, or SaaS and public, private, or hybrid deployment
            from your workload rules.
          </p>
        </div>

        <div className="rounded-lg border border-slate-200 bg-white p-5">
          <h2 className="font-semibold text-slate-900">Monthly Cost Comparison</h2>
          <p className="mt-1.5 text-sm text-slate-600">
            Compares On-Demand IaaS, Reserved IaaS, PaaS, SaaS, and On-Premise
            with compute, storage, and transfer broken out.
          </p>
        </div>

        <div className="rounded-lg border border-slate-200 bg-white p-5">
          <h2 className="font-semibold text-slate-900">Elasticity Simulator</h2>
          <p className="mt-1.5 text-sm text-slate-600">
            Visualizes hourly instances needed vs. fixed peak provisioning, waste
            percentage, monthly savings, and scale-up delay SLA breaches.
          </p>
        </div>
      </section>

      <p className="text-xs text-slate-500">
        Note: All prices come from the fictional ABES Cloud rate card in{" "}
        <code className="rounded bg-slate-100 px-1 py-0.5">src/config.ts</code>.
      </p>
    </div>
  );
}
