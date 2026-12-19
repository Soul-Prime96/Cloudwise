import type { WorkloadInput } from "./engine";

export type ServiceModel = "IaaS" | "PaaS" | "SaaS";
export type DeploymentModel = "public" | "private" | "hybrid" | "community";

export interface RecommendationRule {
  id: string;
  category: "service" | "deployment";
  condition: string;
  outcome: ServiceModel | DeploymentModel;
  rationale: string;
}

export interface RecommendationResult {
  serviceModel: ServiceModel;
  deploymentModel: DeploymentModel;
  reason: string;
}

// Peak RPS threshold above which an on-campus workload bursts to hybrid cloud.
export const HYBRID_PEAK_RPS_THRESHOLD = 200;
// Peak RPS threshold for a simple, off-the-shelf SaaS-friendly workload.
export const SAAS_SIMPLE_PEAK_RPS_THRESHOLD = 50;

/**
 * Single source of truth for CloudWise recommendation rules.
 * Rendered directly on /how-we-decide so documentation never drifts from code.
 */
export const RECOMMENDATION_RULES: RecommendationRule[] = [
  {
    id: "svc-iaas",
    category: "service",
    condition: "needsOSControl is true",
    outcome: "IaaS",
    rationale: "Full OS, kernel, or custom runtime control requires virtual machines.",
  },
  {
    id: "svc-saas",
    category: "service",
    condition: `needsOSControl is false and peak traffic <= ${SAAS_SIMPLE_PEAK_RPS_THRESHOLD} req/s`,
    outcome: "SaaS",
    rationale: "Simple, low-traffic, off-the-shelf needs are fastest to run on SaaS.",
  },
  {
    id: "svc-paas",
    category: "service",
    condition: `needsOSControl is false and peak traffic > ${SAAS_SIMPLE_PEAK_RPS_THRESHOLD} req/s`,
    outcome: "PaaS",
    rationale: "Standard apps without OS control scale cleanly on managed PaaS.",
  },
  {
    id: "dep-hybrid",
    category: "deployment",
    condition: `dataOnCampus is true and peak traffic >= ${HYBRID_PEAK_RPS_THRESHOLD} req/s`,
    outcome: "hybrid",
    rationale: "Keep sensitive data on campus while bursting high traffic peaks to public cloud.",
  },
  {
    id: "dep-private",
    category: "deployment",
    condition: `dataOnCampus is true and peak traffic < ${HYBRID_PEAK_RPS_THRESHOLD} req/s`,
    outcome: "private",
    rationale: "Data must stay on campus and traffic peaks fit within private capacity.",
  },
  {
    id: "dep-public",
    category: "deployment",
    condition: "dataOnCampus is false",
    outcome: "public",
    rationale: "No on-campus data constraint, so public cloud gives the best elasticity.",
  },
];

/**
 * Recommends ONE service model and ONE deployment model with an input-derived reason.
 */
export function recommendModels(input: WorkloadInput): RecommendationResult {
  const peakRps = Math.max(...input.traffic, 0);

  let serviceModel: ServiceModel;
  let serviceReason: string;

  if (input.needsOSControl) {
    serviceModel = "IaaS";
    serviceReason = "needsOSControl is enabled, requiring full VM/OS access";
  } else if (peakRps <= SAAS_SIMPLE_PEAK_RPS_THRESHOLD) {
    serviceModel = "SaaS";
    serviceReason = `no OS control is needed and peak traffic (${peakRps} req/s) fits a simple off-the-shelf workload`;
  } else {
    serviceModel = "PaaS";
    serviceReason = `no OS control is needed and peak traffic (${peakRps} req/s) suits a managed standard app`;
  }

  let deploymentModel: DeploymentModel;
  let deploymentReason: string;

  if (input.dataOnCampus && peakRps >= HYBRID_PEAK_RPS_THRESHOLD) {
    deploymentModel = "hybrid";
    deploymentReason = `dataOnCampus is enabled with high peak traffic (${peakRps} req/s >= ${HYBRID_PEAK_RPS_THRESHOLD} req/s)`;
  } else if (input.dataOnCampus) {
    deploymentModel = "private";
    deploymentReason = `dataOnCampus is enabled and peak traffic (${peakRps} req/s) stays below ${HYBRID_PEAK_RPS_THRESHOLD} req/s`;
  } else {
    deploymentModel = "public";
    deploymentReason = "dataOnCampus is disabled, allowing public cloud elasticity";
  }

  return {
    serviceModel,
    deploymentModel,
    reason: `Recommended ${serviceModel} (${deploymentModel}) for ${input.users} users: ${serviceReason}; ${deploymentReason}.`,
  };
}
