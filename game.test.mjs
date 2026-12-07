import test from "node:test";
import assert from "node:assert/strict";
import {
  createInitialAgents,
  generateContract,
  hasLineOfSight,
  stepAgentAI
} from "./engine.js";

test("line of sight is blocked by city buildings and clear down open avenues", () => {
  assert.equal(hasLineOfSight(45, 190, 45, 350), true);
  assert.equal(hasLineOfSight(50, 110, 240, 110), false);
});

test("patrol AI transitions to chase when courier enters unobstructed vision", () => {
  const agent = createInitialAgents()[0];
  agent.x = 250;
  agent.y = 190;
  const res = stepAgentAI(agent, { x: 320, y: 190, r: 10 }, 0.016, 170);
  assert.equal(res.agent.state, "chase");
  assert.ok(res.event && res.event.includes("CHASE"));
});

test("contract director scales rewards with delivery count", () => {
  const c0 = generateContract(0);
  const c3 = generateContract(3);
  assert.ok(c3.reward > c0.reward);
});
