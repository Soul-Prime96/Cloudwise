import { RATE_CARD, SYSTEM_CONFIG, instancesNeededForHour } from "../config";

export interface WorkloadInput {
  users: number;
  traffic: number[]; // 24 hourly req/s values
  storageGB: number;
  dataOutGB: number;
  needsOSControl: boolean;
  dataOnCampus: boolean;
}

export interface CostBreakdown {
  compute: number;
  storage: number;
  transfer: number;
  total: number;
  note?: string;
}

export type IaasSizeKey = keyof typeof RATE_CARD.iaas;

export interface MonthlyCostResult {
  onDemandIaas: CostBreakdown & { bestSize: IaasSizeKey };
  reservedIaas: CostBreakdown & { bestSize: IaasSizeKey };
  paas: CostBreakdown;
  saas: CostBreakdown;
  onPremise: CostBreakdown & { servers: number };
}

export interface ElasticityResult {
  bestSize: IaasSizeKey;
  neededPerHour: number[];
  servingPerHour: number[];
  fixedInstances: number;
  neededInstanceHours: number;
  fixedInstanceHours: number;
  wastePercent: number;
  moneySavedPerMonth: number;
  breachHours: number[];
}

/**
 * 1. Instances needed in an hour for a given RPS and per-instance capacity.
 * Formula: ceil(rps / (capacity * 0.70)), never below 1.
 */
export function instancesNeeded(rps: number, capacity: number): number {
  return instancesNeededForHour(rps, capacity);
}

/**
 * Picks the cheapest IaaS VM size (small, medium, large) for a given cost function.
 */
function pickBestIaasSize(
  costForSize: (size: IaasSizeKey) => number
): { bestSize: IaasSizeKey; compute: number } {
  const sizes: IaasSizeKey[] = ["small", "medium", "large"];
  let bestSize: IaasSizeKey = sizes[0];
  let bestCompute = costForSize(bestSize);

  for (const size of sizes.slice(1)) {
    const compute = costForSize(size);
    if (compute < bestCompute) {
      bestSize = size;
      bestCompute = compute;
    }
  }

  return { bestSize, compute: bestCompute };
}

/**
 * 2. Monthly cost (30-day month) for all 5 models.
 * Returns compute, storage, transfer, and total separately for each.
 * Assumption: SaaS includes storage and data transfer, so storage = 0 and transfer = 0.
 */
export function calculateMonthlyCosts(input: WorkloadInput): MonthlyCostResult {
  const storage = input.storageGB * RATE_CARD.storageInrPerGbMonth;
  const transfer = input.dataOutGB * RATE_CARD.dataTransferOutInrPerGb;
  const peakRps = Math.max(...input.traffic, 0);

  // On-demand IaaS: sum(hourly instances * price) * 30 days, best of Small/Medium/Large
  const onDemandBest = pickBestIaasSize((size) => {
    const vm = RATE_CARD.iaas[size];
    const dailyCompute = input.traffic.reduce(
      (sum, rps) => sum + instancesNeeded(rps, vm.capacityRps) * vm.hourlyInr,
      0
    );
    return dailyCompute * SYSTEM_CONFIG.daysPerMonth;
  });

  // Reserved IaaS: fleet sized for PEAK hour, 40% off (price * 0.6) for all 720 hours
  const reservedBest = pickBestIaasSize((size) => {
    const vm = RATE_CARD.iaas[size];
    const peakInstances = instancesNeeded(peakRps, vm.capacityRps);
    const discountedHourly = vm.hourlyInr * (1 - RATE_CARD.reservedIaas.discountRate);
    return peakInstances * discountedHourly * RATE_CARD.reservedIaas.hoursPerMonth;
  });

  // PaaS: sum(hourly instances * 6) * 30 days
  const paasDailyCompute = input.traffic.reduce(
    (sum, rps) =>
      sum +
      instancesNeeded(rps, RATE_CARD.paas.capacityRps) *
        RATE_CARD.paas.hourlyInrPerInstance,
    0
  );
  const paasCompute = paasDailyCompute * SYSTEM_CONFIG.daysPerMonth;

  // SaaS: users * 150 INR/month; storage and transfer are included (0)
  const saasCompute = input.users * RATE_CARD.saas.monthlyInrPerUser;

  // On-premise: servers = ceil(peak / (400 * 0.7)), min 1
  // Monthly = (240000 / 36) * servers + 3000 * servers
  const servers = instancesNeeded(peakRps, RATE_CARD.onPremise.capacityRps);
  const onPremCompute =
    (RATE_CARD.onPremise.oneTimeInr / RATE_CARD.onPremise.amortizationMonths) *
      servers +
    RATE_CARD.onPremise.monthlyPowerAndUpkeepInr * servers;

  return {
    onDemandIaas: {
      bestSize: onDemandBest.bestSize,
      compute: onDemandBest.compute,
      storage,
      transfer,
      total: onDemandBest.compute + storage + transfer,
    },
    reservedIaas: {
      bestSize: reservedBest.bestSize,
      compute: reservedBest.compute,
      storage,
      transfer,
      total: reservedBest.compute + storage + transfer,
    },
    paas: {
      compute: paasCompute,
      storage,
      transfer,
      total: paasCompute + storage + transfer,
    },
    saas: {
      compute: saasCompute,
      storage: 0,
      transfer: 0,
      total: saasCompute,
      note: "SaaS includes storage and data transfer (both 0).",
    },
    onPremise: {
      servers,
      compute: onPremCompute,
      storage,
      transfer,
      total: onPremCompute + storage + transfer,
    },
  };
}

/**
 * 3. Elasticity simulation using the cheapest on-demand IaaS size.
 * - fixed provisioning = peak instances for all 24 hours
 * - waste % = (fixed instance-hours - needed instance-hours) / fixed instance-hours * 100
 * - scale-up delay: serving[h] = needed[h-1] (with serving[0] = needed[0])
 * - SLA breach hour: serving[h] < needed[h]
 */
export function simulateElasticity(input: WorkloadInput): ElasticityResult {
  const { onDemandIaas } = calculateMonthlyCosts(input);
  const bestSize = onDemandIaas.bestSize;
  const vm = RATE_CARD.iaas[bestSize];

  const neededPerHour = input.traffic.map((rps) =>
    instancesNeeded(rps, vm.capacityRps)
  );
  const fixedInstances = Math.max(...neededPerHour);
  const neededInstanceHours = neededPerHour.reduce((sum, n) => sum + n, 0);
  const fixedInstanceHours = fixedInstances * 24;

  const wastePercent =
    fixedInstanceHours > 0
      ? ((fixedInstanceHours - neededInstanceHours) / fixedInstanceHours) * 100
      : 0;

  const moneySavedPerMonth =
    (fixedInstanceHours - neededInstanceHours) *
    vm.hourlyInr *
    SYSTEM_CONFIG.daysPerMonth;

  const servingPerHour = neededPerHour.map((n, h) =>
    h === 0 ? n : neededPerHour[h - 1]
  );

  const breachHours: number[] = [];
  for (let h = 0; h < servingPerHour.length; h++) {
    if (servingPerHour[h] < neededPerHour[h]) {
      breachHours.push(h);
    }
  }

  return {
    bestSize,
    neededPerHour,
    servingPerHour,
    fixedInstances,
    neededInstanceHours,
    fixedInstanceHours,
    wastePercent,
    moneySavedPerMonth,
    breachHours,
  };
}
