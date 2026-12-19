import { describe, expect, it } from "vitest";
import {
  calculateMonthlyCosts,
  simulateElasticity,
  type WorkloadInput,
} from "./engine";
import { recommendModels } from "./recommend";
import { validateWorkload } from "./validate";

const makeInput = (overrides: Partial<WorkloadInput> = {}): WorkloadInput => ({
  users: 50,
  traffic: Array(24).fill(30),
  storageGB: 10,
  dataOutGB: 5,
  needsOSControl: false,
  dataOnCampus: false,
  ...overrides,
});

describe("edge cases in engine", () => {
  it("handles all-zero traffic with minimum 1 instance and 0% waste", () => {
    const input = makeInput({ traffic: Array(24).fill(0) });
    const costs = calculateMonthlyCosts(input);
    const sim = simulateElasticity(input);

    // 1 Small VM * 4 INR/hr * 24h * 30d = 2880
    expect(costs.onDemandIaas.bestSize).toBe("small");
    expect(costs.onDemandIaas.compute).toBe(2880);
    expect(sim.fixedInstances).toBe(1);
    expect(sim.wastePercent).toBe(0);
    expect(sim.breachHours).toEqual([]);
  });

  it("handles non-multiple peak (150 req/s) and reserved IaaS tie-breaking", () => {
    // Peak = 150 req/s:
    // Small (cap 100 * 0.7 = 70): ceil(150/70) = 3 * 2.4 * 720 = 5184
    // Medium (cap 200 * 0.7 = 140): ceil(150/140) = 2 * 4.8 * 720 = 6912
    // Large (cap 400 * 0.7 = 280): ceil(150/280) = 1 * 9.6 * 720 = 6912
    const input = makeInput({ traffic: Array(24).fill(150) });
    const costs = calculateMonthlyCosts(input);
    expect(costs.reservedIaas.bestSize).toBe("small");
    expect(costs.reservedIaas.compute).toBeCloseTo(5184, 2);

    // Tie-breaking at peak 280 req/s: Small (4*2.4*720=6912), Medium (2*4.8*720=6912), Large (1*9.6*720=6912)
    // First in order ("small") wins ties.
    const tieInput = makeInput({ traffic: Array(24).fill(280) });
    const tieCosts = calculateMonthlyCosts(tieInput);
    expect(tieCosts.reservedIaas.bestSize).toBe("small");
    expect(tieCosts.reservedIaas.compute).toBeCloseTo(6912, 2);
  });
});

describe("recommendModels", () => {
  it("recommends IaaS when needsOSControl is true", () => {
    const res = recommendModels(makeInput({ needsOSControl: true }));
    expect(res.serviceModel).toBe("IaaS");
    expect(res.deploymentModel).toBe("public");
  });

  it("recommends SaaS when no OS control and peak <= 50 req/s", () => {
    const res = recommendModels(makeInput({ traffic: Array(24).fill(40) }));
    expect(res.serviceModel).toBe("SaaS");
    expect(res.deploymentModel).toBe("public");
  });

  it("recommends PaaS when no OS control and peak > 50 req/s", () => {
    const res = recommendModels(makeInput({ traffic: Array(24).fill(100) }));
    expect(res.serviceModel).toBe("PaaS");
    expect(res.deploymentModel).toBe("public");
  });

  it("recommends private when dataOnCampus is true and peak < 200 req/s", () => {
    const res = recommendModels(
      makeInput({ dataOnCampus: true, traffic: Array(24).fill(100) })
    );
    expect(res.deploymentModel).toBe("private");
  });

  it("recommends hybrid when dataOnCampus is true and peak >= 200 req/s", () => {
    const res = recommendModels(
      makeInput({ dataOnCampus: true, traffic: Array(24).fill(250) })
    );
    expect(res.deploymentModel).toBe("hybrid");
  });
});

describe("validateWorkload", () => {
  it("rejects wrong traffic array length", () => {
    const res = validateWorkload({
      users: 10,
      traffic: [10, 20],
      storageGB: 5,
      dataOutGB: 5,
      needsOSControl: false,
      dataOnCampus: false,
    });
    expect(res.data).toBeUndefined();
    expect(res.error).toMatch(/24/);
  });

  it("rejects negative values", () => {
    const res = validateWorkload({
      users: -1,
      traffic: Array(24).fill(10),
      storageGB: 5,
      dataOutGB: 5,
      needsOSControl: false,
      dataOnCampus: false,
    });
    expect(res.data).toBeUndefined();
    expect(res.error).toMatch(/non-negative/);
  });
});
