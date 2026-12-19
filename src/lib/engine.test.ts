import { describe, expect, it } from "vitest";
import {
  calculateMonthlyCosts,
  instancesNeeded,
  simulateElasticity,
  type WorkloadInput,
} from "./engine";

// Sample 24-hour curve: 20 quiet hours (50 req/s) + 4 peak hours (280 req/s)
const SAMPLE_TRAFFIC = [
  ...Array(20).fill(50),
  ...Array(4).fill(280),
];

const SAMPLE_INPUT: WorkloadInput = {
  users: 100,
  traffic: SAMPLE_TRAFFIC,
  storageGB: 50,
  dataOutGB: 20,
  needsOSControl: false,
  dataOnCampus: false,
};

describe("instancesNeeded", () => {
  it("applies ceil(rps / (capacity * 0.70)) and never drops below 1", () => {
    expect(instancesNeeded(0, 100)).toBe(1);
    expect(instancesNeeded(50, 100)).toBe(1); // ceil(50 / 70) = 1
    expect(instancesNeeded(71, 100)).toBe(2); // ceil(71 / 70) = 2
    expect(instancesNeeded(280, 100)).toBe(4); // ceil(280 / 70) = 4
    expect(instancesNeeded(280, 400)).toBe(1); // ceil(280 / 280) = 1
  });
});

describe("calculateMonthlyCosts", () => {
  it("computes hand-verified monthly costs for all 5 models", () => {
    const costs = calculateMonthlyCosts(SAMPLE_INPUT);

    // Storage = 50 * 2 = 100; Transfer = 20 * 5 = 100
    // On-demand IaaS: Small (4 INR/hr) = (20*1 + 4*4) * 4 * 30 = 4320
    expect(costs.onDemandIaas.bestSize).toBe("small");
    expect(costs.onDemandIaas.compute).toBe(4320);
    expect(costs.onDemandIaas.storage).toBe(100);
    expect(costs.onDemandIaas.transfer).toBe(100);
    expect(costs.onDemandIaas.total).toBe(4520);

    // Reserved IaaS: peak 280 -> 4 Small * (4 * 0.6) * 720 = 6912
    expect(costs.reservedIaas.compute).toBeCloseTo(6912, 2);
    expect(costs.reservedIaas.total).toBeCloseTo(7112, 2);

    // PaaS: 50 rps -> 1 inst, 280 rps -> 3 inst => (20*1 + 4*3) * 6 * 30 = 5760
    expect(costs.paas.compute).toBe(5760);
    expect(costs.paas.total).toBe(5960);

    // SaaS: 100 * 150 = 15000, storage & transfer included (0)
    expect(costs.saas.compute).toBe(15000);
    expect(costs.saas.storage).toBe(0);
    expect(costs.saas.transfer).toBe(0);
    expect(costs.saas.total).toBe(15000);

    // On-premise: peak 280 -> 1 server => 240000/36 + 3000 = 9666.67
    expect(costs.onPremise.servers).toBe(1);
    expect(costs.onPremise.compute).toBeCloseTo(240000 / 36 + 3000, 2);
    expect(costs.onPremise.total).toBeCloseTo(240000 / 36 + 3000 + 200, 2);
  });
});

describe("simulateElasticity", () => {
  it("computes waste %, money saved, and scale-up delay SLA breach hours", () => {
    const sim = simulateElasticity(SAMPLE_INPUT);

    expect(sim.bestSize).toBe("small");
    expect(sim.fixedInstances).toBe(4);
    expect(sim.neededInstanceHours).toBe(36);
    expect(sim.fixedInstanceHours).toBe(96);
    expect(sim.wastePercent).toBeCloseTo(62.5, 2); // (96 - 36) / 96 * 100
    expect(sim.moneySavedPerMonth).toBe(7200); // (96 - 36) * 4 * 30
    expect(sim.breachHours).toEqual([20]); // hour 20: serving 1 < needed 4
  });
});
