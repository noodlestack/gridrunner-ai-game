export const WORLD_W = 760;
export const WORLD_H = 520;

export const BUILDINGS = [
  { x: 90, y: 70, w: 120, h: 90 },
  { x: 280, y: 70, w: 160, h: 90 },
  { x: 520, y: 70, w: 150, h: 90 },
  { x: 90, y: 220, w: 120, h: 100 },
  { x: 300, y: 220, w: 130, h: 100 },
  { x: 520, y: 220, w: 150, h: 100 },
  { x: 90, y: 380, w: 160, h: 80 },
  { x: 330, y: 380, w: 140, h: 80 },
  { x: 540, y: 380, w: 130, h: 80 }
];

export const DROP_ZONES = [
  { x: 45, y: 45, name: "North Relay Pier" },
  { x: 715, y: 45, name: "Skyline Substation" },
  { x: 45, y: 485, name: "Harbor Vault Gate" },
  { x: 715, y: 485, name: "East Docks Terminal" },
  { x: 250, y: 190, name: "Central Plaza Kiosk" },
  { x: 480, y: 350, name: "Transit Hub Locker" }
];

export function circleIntersectsRect(cx, cy, r, rect) {
  const nearestX = Math.max(rect.x, Math.min(cx, rect.x + rect.w));
  const nearestY = Math.max(rect.y, Math.min(cy, rect.y + rect.h));
  return Math.hypot(cx - nearestX, cy - nearestY) < r;
}

export function hasLineOfSight(ax, ay, bx, by, buildings = BUILDINGS) {
  const steps = 16;
  for (let i = 1; i < steps; i++) {
    const t = i / steps;
    const px = ax + (bx - ax) * t;
    const py = ay + (by - ay) * t;
    for (const b of buildings) {
      if (px >= b.x && px <= b.x + b.w && py >= b.y && py <= b.y + b.h) {
        return false;
      }
    }
  }
  return true;
}

export function createInitialAgents() {
  return [
    {
      id: "Unit-Alpha",
      x: 710,
      y: 190,
      r: 11,
      state: "patrol",
      waypoints: [
        { x: 710, y: 190 },
        { x: 250, y: 190 },
        { x: 250, y: 350 },
        { x: 710, y: 350 }
      ],
      wpIndex: 0,
      lastKnown: null,
      searchTimer: 0
    },
    {
      id: "Unit-Bravo",
      x: 475,
      y: 40,
      r: 11,
      state: "patrol",
      waypoints: [
        { x: 475, y: 40 },
        { x: 475, y: 490 },
        { x: 255, y: 490 },
        { x: 255, y: 40 }
      ],
      wpIndex: 0,
      lastKnown: null,
      searchTimer: 0
    },
    {
      id: "Unit-Gamma",
      x: 45,
      y: 350,
      r: 11,
      state: "patrol",
      waypoints: [
        { x: 45, y: 350 },
        { x: 45, y: 190 },
        { x: 480, y: 190 },
        { x: 480, y: 350 }
      ],
      wpIndex: 0,
      lastKnown: null,
      searchTimer: 0
    }
  ];
}

export function stepAgentAI(agent, player, dt, visionRange = 170) {
  const distToPlayer = Math.hypot(player.x - agent.x, player.y - agent.y);
  const canSee =
    distToPlayer <= visionRange && hasLineOfSight(agent.x, agent.y, player.x, player.y);

  let event = null;
  if (canSee) {
    if (agent.state !== "chase") {
      event = `${agent.id}: Visual lock on courier -> CHASE`;
    }
    agent.state = "chase";
    agent.lastKnown = { x: player.x, y: player.y };
    agent.searchTimer = 4.0;
  } else if (agent.state === "chase") {
    agent.state = "search";
    event = `${agent.id}: Line of sight broken -> SEARCH last coordinates`;
  } else if (agent.state === "search") {
    agent.searchTimer -= dt;
    if (agent.searchTimer <= 0) {
      agent.state = "patrol";
      agent.lastKnown = null;
      event = `${agent.id}: Sector clear -> RESUME PATROL`;
    }
  }

  let target = agent.waypoints[agent.wpIndex];
  let speed = 82;
  if (agent.state === "chase" && agent.lastKnown) {
    target = agent.lastKnown;
    speed = 132;
  } else if (agent.state === "search" && agent.lastKnown) {
    target = agent.lastKnown;
    speed = 104;
  }

  const dx = target.x - agent.x;
  const dy = target.y - agent.y;
  const d = Math.hypot(dx, dy);
  if (d > 4) {
    const nx = agent.x + (dx / d) * speed * dt;
    const ny = agent.y + (dy / d) * speed * dt;
    if (!BUILDINGS.some((b) => circleIntersectsRect(nx, agent.y, agent.r, b))) agent.x = nx;
    if (!BUILDINGS.some((b) => circleIntersectsRect(agent.x, ny, agent.r, b))) agent.y = ny;
  } else if (agent.state === "patrol") {
    agent.wpIndex = (agent.wpIndex + 1) % agent.waypoints.length;
  }

  return { agent, event, caught: distToPlayer < agent.r + player.r };
}

export function generateContract(deliveryCount) {
  const zone = DROP_ZONES[deliveryCount % DROP_ZONES.length];
  const titles = [
    "Encrypted Relay Package",
    "Emergency Grid Capacitor",
    "Civic Sensor Firmware",
    "Priority Medical Drone Battery"
  ];
  return {
    title: `${titles[deliveryCount % titles.length]} -> ${zone.name}`,
    brief: `Deliver the packet to ${zone.name} while avoiding autonomous patrol line-of-sight cones. Higher streaks raise patrol sensor range.`,
    target: zone,
    reward: 250 + deliveryCount * 100
  };
}
