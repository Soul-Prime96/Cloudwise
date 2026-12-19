// Central configuration and rate card for CloudWise.
// All system parameters and pricing live here so they are easy to inspect and update.

export const SYSTEM_CONFIG = {
  targetUtilisation: 0.7,
  minInstances: 1,
  scaleUpDelayHours: 1,
  hoursPerMonth: 720,
  daysPerMonth: 30,
} as const;

export const RATE_CARD = {
  iaas: {
    small: {
      label: "VM Small",
      hourlyInr: 4,
      capacityRps: 100,
      vcpu: 2,
      ramGb: 4,
    },
    medium: {
      label: "VM Medium",
      hourlyInr: 8,
      capacityRps: 200,
      vcpu: 4,
      ramGb: 8,
    },
    large: {
      label: "VM Large",
      hourlyInr: 16,
      capacityRps: 400,
      vcpu: 8,
      ramGb: 16,
    },
  },
  reservedIaas: {
    discountRate: 0.4, // 40% off on-demand price, charged for all 720 hours
    hoursPerMonth: SYSTEM_CONFIG.hoursPerMonth,
  },
  paas: {
    hourlyInrPerInstance: 6,
    capacityRps: 150,
  },
  saas: {
    monthlyInrPerUser: 150,
    capacityRps: Infinity,
  },
  onPremise: {
    // One server matches VM Large (400 req/s)
    capacityRps: 400,
    oneTimeInr: 240_000,
    amortizationMonths: 36,
    monthlyPowerAndUpkeepInr: 3_000,
  },
  storageInrPerGbMonth: 2,
  dataTransferOutInrPerGb: 5,
} as const;

/**
 * Computes instances needed in an hour for a given RPS and per-instance capacity.
 * Never returns fewer than SYSTEM_CONFIG.minInstances (1).
 */
export function instancesNeededForHour(rps: number, capacityRps: number): number {
  if (!Number.isFinite(capacityRps) || capacityRps <= 0) {
    return SYSTEM_CONFIG.minInstances;
  }
  const needed = Math.ceil(rps / (capacityRps * SYSTEM_CONFIG.targetUtilisation));
  return Math.max(SYSTEM_CONFIG.minInstances, needed);
}
