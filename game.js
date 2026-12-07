import {
  BUILDINGS,
  WORLD_H,
  WORLD_W,
  circleIntersectsRect,
  createInitialAgents,
  generateContract,
  stepAgentAI
} from "./engine.js";

const canvas = document.getElementById("game-canvas");
const ctx = canvas.getContext("2d");
const hudScore = document.getElementById("hud-score");
const hudDeliveries = document.getElementById("hud-deliveries");
const hudAlert = document.getElementById("hud-alert");
const hudShield = document.getElementById("hud-shield");
const contractTitle = document.getElementById("contract-title");
const contractBrief = document.getElementById("contract-brief");
const aiLog = document.getElementById("ai-log");
const overlay = document.getElementById("overlay");
const overlayTitle = document.getElementById("overlay-title");
const overlayMsg = document.getElementById("overlay-msg");

const keys = new Set();
let player, agents, contract, score, deliveries, shield, gameOver, logs, lastTs;

function pushLog(text) {
  logs = [text, ...logs].slice(0, 12);
  aiLog.innerHTML = logs.map((l) => `<li>${l}</li>`).join("");
}

function resetGame() {
  player = { x: 45, y: 190, r: 10 };
  agents = createInitialAgents();
  score = 0;
  deliveries = 0;
  shield = 100;
  gameOver = false;
  logs = ["AI Director online: 3 autonomous patrol units active."];
  contract = generateContract(0);
  overlay.hidden = true;
  updateHud();
  pushLog(`Contract assigned: ${contract.title}`);
}

function updateHud() {
  hudScore.textContent = String(score);
  hudDeliveries.textContent = String(deliveries);
  hudShield.textContent = `${Math.max(0, Math.round(shield))}%`;
  const chasing = agents.some((a) => a.state === "chase");
  const searching = agents.some((a) => a.state === "search");
  hudAlert.textContent = chasing ? "PURSUIT" : searching ? "SEARCH" : "CALM";
  contractTitle.textContent = contract.title;
  contractBrief.textContent = contract.brief;
}

window.addEventListener("keydown", (e) => {
  keys.add(e.key.toLowerCase());
  if (e.key.toLowerCase() === "r") resetGame();
});
window.addEventListener("keyup", (e) => keys.delete(e.key.toLowerCase()));
document.getElementById("btn-restart").onclick = resetGame;

function update(dt) {
  if (gameOver) return;
  const speed = keys.has(" ") ? 220 : 155;
  let vx = 0;
  let vy = 0;
  if (keys.has("w") || keys.has("arrowup")) vy -= 1;
  if (keys.has("s") || keys.has("arrowdown")) vy += 1;
  if (keys.has("a") || keys.has("arrowleft")) vx -= 1;
  if (keys.has("d") || keys.has("arrowright")) vx += 1;

  if (vx !== 0 || vy !== 0) {
    const len = Math.hypot(vx, vy);
    const nx = Math.max(player.r, Math.min(WORLD_W - player.r, player.x + (vx / len) * speed * dt));
    const ny = Math.max(player.r, Math.min(WORLD_H - player.r, player.y + (vy / len) * speed * dt));
    if (!BUILDINGS.some((b) => circleIntersectsRect(nx, player.y, player.r, b))) player.x = nx;
    if (!BUILDINGS.some((b) => circleIntersectsRect(player.x, ny, player.r, b))) player.y = ny;
  }

  // Delivery check
  const dTarget = Math.hypot(player.x - contract.target.x, player.y - contract.target.y);
  if (dTarget < player.r + 16) {
    score += contract.reward;
    deliveries += 1;
    shield = Math.min(100, shield + 15);
    pushLog(`Delivery #${deliveries} complete (+${contract.reward} pts).`);
    contract = generateContract(deliveries);
    pushLog(`Next contract: ${contract.title}`);
  }

  const vision = Math.min(230, 165 + deliveries * 10);
  for (const ag of agents) {
    const res = stepAgentAI(ag, player, dt, vision);
    if (res.event) pushLog(res.event);
    if (res.caught) {
      shield -= 48 * dt;
      if (shield <= 0) {
        gameOver = true;
        overlayTitle.textContent = "Intercepted by Patrol AI";
        overlayMsg.textContent = `Final Score: ${score} · Deliveries Completed: ${deliveries}`;
        overlay.hidden = false;
      }
    }
  }
  updateHud();
}

function draw() {
  ctx.fillStyle = "#11161f";
  ctx.fillRect(0, 0, WORLD_W, WORLD_H);

  // Subtle road grid
  ctx.strokeStyle = "#1d2534";
  ctx.lineWidth = 1;
  for (let x = 0; x < WORLD_W; x += 40) {
    ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, WORLD_H); ctx.stroke();
  }
  for (let y = 0; y < WORLD_H; y += 40) {
    ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(WORLD_W, y); ctx.stroke();
  }

  // City blocks
  for (const b of BUILDINGS) {
    ctx.fillStyle = "#1f2937";
    ctx.fillRect(b.x, b.y, b.w, b.h);
    ctx.strokeStyle = "#334155";
    ctx.strokeRect(b.x, b.y, b.w, b.h);
  }

  // Drop-off beacon
  ctx.fillStyle = "rgba(34, 197, 94, 0.22)";
  ctx.beginPath();
  ctx.arc(contract.target.x, contract.target.y, 18, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#22c55e";
  ctx.beginPath();
  ctx.arc(contract.target.x, contract.target.y, 7, 0, Math.PI * 2);
  ctx.fill();

  // AI Agents + sensor radius
  for (const ag of agents) {
    ctx.strokeStyle =
      ag.state === "chase"
        ? "rgba(239,68,68,0.35)"
        : ag.state === "search"
          ? "rgba(245,158,11,0.35)"
          : "rgba(245,158,11,0.16)";
    ctx.beginPath();
    ctx.arc(ag.x, ag.y, 165, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = ag.state === "chase" ? "#ef4444" : "#f59e0b";
    ctx.beginPath();
    ctx.arc(ag.x, ag.y, ag.r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Player courier
  ctx.fillStyle = "#38bdf8";
  ctx.beginPath();
  ctx.arc(player.x, player.y, player.r, 0, Math.PI * 2);
  ctx.fill();
}

function loop(ts) {
  const dt = lastTs ? Math.min(0.05, (ts - lastTs) / 1000) : 0.016;
  lastTs = ts;
  update(dt);
  draw();
  requestAnimationFrame(loop);
}

resetGame();
requestAnimationFrame(loop);
