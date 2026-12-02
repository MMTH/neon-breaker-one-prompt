// ============================================================
// NEON BREAKER — game.ts
// TypeScript source of the game built for the make.fun
// bounty "The agent builds a game from one prompt".
//
// Relationship to index.html: index.html is the instantly
// playable standalone page; its inline <script> is this exact
// game with the TypeScript types stripped (same logic, same
// tuning). Edit here, strip types, paste there — or run this
// file with any TS-aware browser bundler / Node type stripping.
// The game itself needs a browser DOM (canvas); there are no
// imports and no dependencies.
// Prompt used: see PROMPT.txt (one sentence).
// ============================================================

'use strict';
// ============================================================
// NEON BREAKER — a neon arcade brick-breaker.
// Built by an AI programming agent from the one-sentence
// prompt in PROMPT.txt. Single file, no dependencies.
// Query flags (used for the demo video / screenshots):
//   ?demo=1     auto-play mode (paddle AI, auto start/restart)
//   ?shot=mid   render a mid-game snapshot
//   ?shot=over  render a game-over snapshot
// ============================================================
const LW = 960, LH = 540;
const canvas = document.getElementById('game') as HTMLCanvasElement;
const ctx = canvas.getContext('2d') as CanvasRenderingContext2D;

const params = new URLSearchParams(location.search);
const DEMO = params.get('demo') === '1';
const SHOT = params.get('shot') || '';

function fit() {
  const s = Math.min(window.innerWidth / LW, window.innerHeight / LH);
  canvas.style.width = (LW * s) + 'px';
  canvas.style.height = (LH * s) + 'px';
}
window.addEventListener('resize', fit); fit();

// ---------- game state ----------
const ROW_COLORS = ['#ff2d95', '#ff6ec7', '#ffa62b', '#f9f002', '#2bff88', '#00cfff'];
type GameState = 'title' | 'playing' | 'over';
let state: GameState = 'title';
let score: number = 0, lives: number = 3, level: number = 1, best: number = 0;
let banner: string = '', bannerT: number = 0; // transient centre message (LEVEL 2!, etc.)

interface Paddle { w: number; h: number; x: number; y: number; speed: number }
const paddle: Paddle = { w: 116, h: 14, x: LW / 2, y: LH - 34, speed: 0 };
interface Ball { r: number; x: number; y: number; vx: number; vy: number; stuck: boolean; base: number }
const ball: Ball = { r: 8, x: LW / 2, y: LH - 60, vx: 0, vy: 0, stuck: true, base: 330 };
interface Brick { x: number; y: number; w: number; h: number; hp: number; maxHp: number; color: string; alive: boolean }
let bricks: Brick[] = [];
interface Particle { x: number; y: number; vx: number; vy: number; life: number; decay: number; size: number; color: string }
let particles: Particle[] = [];
interface TrailDot { x: number; y: number; life: number }
let trail: TrailDot[] = [];
let keys: Record<string, boolean> = {};
let demoLaunchAt = 0;

function buildBricks() {
  bricks = [];
  const cols = 10, rows = 5 + Math.min(2, level - 1);
  const gap = 6, marginX = 48, top = 86;
  const bw = (LW - marginX * 2 - gap * (cols - 1)) / cols, bh = 22;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      // From level 2, some bricks take 2 hits (drawn brighter, with a core).
      const tough = level >= 2 && ((r * 7 + c * 3 + level) % 6 === 0);
      bricks.push({
        x: marginX + c * (bw + gap), y: top + r * (bh + gap),
        w: bw, h: bh, hp: tough ? 2 : 1, maxHp: tough ? 2 : 1,
        color: ROW_COLORS[r % ROW_COLORS.length], alive: true
      });
    }
  }
}

function resetBall() {
  ball.stuck = true; ball.vx = 0; ball.vy = 0;
  ball.x = paddle.x; ball.y = paddle.y - ball.r - 2;
  demoLaunchAt = performance.now() + 650;
}
function launch() {
  if (!ball.stuck || state !== 'playing') return;
  const speed = ball.base + (level - 1) * 45;
  const ang = (-90 + (Math.random() * 36 - 18)) * Math.PI / 180;
  ball.vx = Math.cos(ang) * speed; ball.vy = Math.sin(ang) * speed;
  ball.stuck = false;
}
function newGame() {
  score = 0; lives = 3; level = 1;
  buildBricks(); resetBall(); state = 'playing';
  banner = 'LEVEL 1'; bannerT = 90;
}
function nextLevel() {
  level++; buildBricks(); resetBall();
  banner = 'LEVEL ' + level; bannerT = 110;
}
function burst(x: number, y: number, color: string, n: number): void {
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2, sp = 40 + Math.random() * 190;
    particles.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 40,
                     life: 1, decay: 0.02 + Math.random() * 0.03,
                     size: 2 + Math.random() * 3, color });
  }
}

// ---------- input ----------
function pointerX(clientX: number): number {
  const rect = canvas.getBoundingClientRect();
  return (clientX - rect.left) / rect.width * LW;
}
canvas.addEventListener('mousemove', (e: MouseEvent) => { paddle.x = clamp(pointerX(e.clientX), paddle.w / 2, LW - paddle.w / 2); });
canvas.addEventListener('touchmove', (e: TouchEvent) => { e.preventDefault(); paddle.x = clamp(pointerX(e.touches[0].clientX), paddle.w / 2, LW - paddle.w / 2); }, { passive: false });
function press() {
  if (state === 'title') { newGame(); launch(); }
  else if (state === 'over') { newGame(); }
  else launch();
}
canvas.addEventListener('mousedown', press);
canvas.addEventListener('touchstart', (e: TouchEvent) => { e.preventDefault(); press(); }, { passive: false });
window.addEventListener('keydown', (e: KeyboardEvent) => {
  keys[e.key] = true;
  if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); press(); }
});
window.addEventListener('keyup', (e: KeyboardEvent) => { keys[e.key] = false; });

function clamp(v: number, a: number, b: number): number { return v < a ? a : (v > b ? b : v); }

// ---------- update ----------
function update(dt: number, now: number): void {
  // keyboard paddle
  const kSpeed = 620 * dt;
  if (keys['ArrowLeft'] || keys['a']) paddle.x -= kSpeed;
  if (keys['ArrowRight'] || keys['d']) paddle.x += kSpeed;
  // demo AI paddle: track the ball with a human-ish wobble
  if (DEMO && state === 'playing') {
    const target = ball.stuck ? LW / 2 + Math.sin(now / 700) * 120
                              : ball.x + Math.sin(now / 300) * 14;
    const dx = target - paddle.x, maxStep = 560 * dt;
    paddle.x += clamp(dx, -maxStep, maxStep);
    if (ball.stuck && now >= demoLaunchAt) launch();
  }
  paddle.x = clamp(paddle.x, paddle.w / 2, LW - paddle.w / 2);

  if (bannerT > 0) bannerT--;

  // particles always drift
  for (const p of particles) { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 300 * dt; p.life -= p.decay; }
  particles = particles.filter(p => p.life > 0);

  if (state !== 'playing') return;
  if (ball.stuck) { ball.x = paddle.x; ball.y = paddle.y - ball.r - 2; return; }

  ball.x += ball.vx * dt; ball.y += ball.vy * dt;
  trail.push({ x: ball.x, y: ball.y, life: 1 });
  if (trail.length > 14) trail.shift();
  for (const t of trail) t.life -= 0.09;

  // walls
  if (ball.x < ball.r) { ball.x = ball.r; ball.vx = Math.abs(ball.vx); }
  if (ball.x > LW - ball.r) { ball.x = LW - ball.r; ball.vx = -Math.abs(ball.vx); }
  if (ball.y < ball.r + 44) { ball.y = ball.r + 44; ball.vy = Math.abs(ball.vy); }

  // paddle bounce: angle depends on where the ball lands
  if (ball.vy > 0 && ball.y + ball.r >= paddle.y && ball.y + ball.r <= paddle.y + paddle.h + 10 &&
      ball.x >= paddle.x - paddle.w / 2 - ball.r && ball.x <= paddle.x + paddle.w / 2 + ball.r) {
    const off = clamp((ball.x - paddle.x) / (paddle.w / 2), -1, 1);
    const speed = Math.min(Math.hypot(ball.vx, ball.vy) * 1.012, 640);
    const ang = (-90 + off * 62) * Math.PI / 180;
    ball.vx = Math.cos(ang) * speed; ball.vy = Math.sin(ang) * speed;
    ball.y = paddle.y - ball.r - 1;
    burst(ball.x, paddle.y, '#00e5ff', 5);
  }

  // bricks
  for (const b of bricks) {
    if (!b.alive) continue;
    if (ball.x + ball.r > b.x && ball.x - ball.r < b.x + b.w &&
        ball.y + ball.r > b.y && ball.y - ball.r < b.y + b.h) {
      // bounce off the face we came from
      const prevX = ball.x - ball.vx * dt, prevY = ball.y - ball.vy * dt;
      if (prevX + ball.r <= b.x || prevX - ball.r >= b.x + b.w) ball.vx = -ball.vx; else ball.vy = -ball.vy;
      b.hp--;
      if (b.hp <= 0) {
        b.alive = false; score += 100;
        burst(b.x + b.w / 2, b.y + b.h / 2, b.color, 14);
      } else {
        score += 25; burst(b.x + b.w / 2, b.y + b.h / 2, b.color, 6);
      }
      break;
    }
  }

  if (bricks.every(b => !b.alive)) { score += 250; nextLevel(); return; }

  // lost ball
  if (ball.y - ball.r > LH) {
    lives--;
    burst(ball.x, LH - 10, '#ff2d95', 16);
    if (lives <= 0) {
      state = 'over'; best = Math.max(best, score);
      if (DEMO) setTimeout(newGame, 1600);
    } else {
      resetBall();
    }
  }
}

// ---------- render ----------
function rr(x: number, y: number, w: number, h: number, r: number): void {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
function glowText(text: string, x: number, y: number, size: number, color: string, align?: CanvasTextAlign): void {
  ctx.save();
  ctx.font = '700 ' + size + 'px "Segoe UI", system-ui, sans-serif';
  ctx.textAlign = align || 'center'; ctx.textBaseline = 'middle';
  ctx.shadowColor = color; ctx.shadowBlur = 22; ctx.fillStyle = color;
  ctx.fillText(text, x, y); ctx.fillText(text, x, y);
  ctx.restore();
}
function drawBackground(now: number): void {
  const g = ctx.createLinearGradient(0, 0, 0, LH);
  g.addColorStop(0, '#0a0225'); g.addColorStop(0.6, '#070218'); g.addColorStop(1, '#12032e');
  ctx.fillStyle = g; ctx.fillRect(0, 0, LW, LH);
  // faint perspective grid floor
  ctx.save(); ctx.strokeStyle = 'rgba(90,40,200,0.16)'; ctx.lineWidth = 1;
  for (let i = 0; i <= 12; i++) { const x = i * LW / 12; ctx.beginPath(); ctx.moveTo(x, LH * 0.72); ctx.lineTo(x, LH); ctx.stroke(); }
  for (let i = 0; i < 4; i++) { const y = LH * 0.72 + i * i * 9 + i * 14; ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(LW, y); ctx.stroke(); }
  ctx.restore();
  // drifting stars
  ctx.save(); ctx.fillStyle = 'rgba(255,255,255,0.5)';
  for (let i = 0; i < 40; i++) {
    const sx = (i * 173.3) % LW, sy = (i * 97.7 + now / (24 + i % 5)) % (LH * 0.7);
    ctx.globalAlpha = 0.15 + (i % 5) * 0.09; ctx.fillRect(sx, sy, 2, 2);
  }
  ctx.restore();
}
function drawHUD() {
  ctx.save();
  ctx.fillStyle = 'rgba(10,2,32,0.85)'; ctx.fillRect(0, 0, LW, 42);
  ctx.strokeStyle = 'rgba(0,229,255,0.35)'; ctx.beginPath(); ctx.moveTo(0, 42.5); ctx.lineTo(LW, 42.5); ctx.stroke();
  ctx.font = '700 19px "Segoe UI", system-ui, sans-serif'; ctx.textBaseline = 'middle';
  ctx.textAlign = 'left'; ctx.fillStyle = '#00e5ff';
  ctx.shadowColor = '#00e5ff'; ctx.shadowBlur = 10;
  ctx.fillText('SCORE ' + score, 18, 22);
  ctx.shadowBlur = 0; ctx.textAlign = 'center'; ctx.fillStyle = '#ff6ec7';
  ctx.fillText('LEVEL ' + level, LW / 2, 22);
  ctx.textAlign = 'right'; ctx.fillStyle = '#ff2d95';
  for (let i = 0; i < lives; i++) {
    ctx.beginPath(); ctx.arc(LW - 26 - i * 24, 21, 7, 0, Math.PI * 2);
    ctx.shadowColor = '#ff2d95'; ctx.shadowBlur = 12; ctx.fill();
  }
  ctx.restore();
}
function draw(now: number): void {
  drawBackground(now);
  // bricks
  for (const b of bricks) {
    if (!b.alive) continue;
    ctx.save();
    ctx.shadowColor = b.color; ctx.shadowBlur = 14;
    ctx.fillStyle = b.maxHp > 1 && b.hp === 1 ? shade(b.color) : b.color;
    rr(b.x, b.y, b.w, b.h, 6); ctx.fill();
    ctx.shadowBlur = 0; ctx.fillStyle = 'rgba(255,255,255,0.28)';
    rr(b.x + 4, b.y + 3, b.w - 8, 6, 3); ctx.fill();
    if (b.maxHp > 1 && b.hp === 2) { ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(b.x + b.w / 2, b.y + b.h / 2 + 2, 3, 0, Math.PI * 2); ctx.fill(); }
    ctx.restore();
  }
  // ball trail
  for (const t of trail) {
    ctx.save(); ctx.globalAlpha = Math.max(0, t.life) * 0.35;
    ctx.fillStyle = '#7df9ff'; ctx.beginPath(); ctx.arc(t.x, t.y, ball.r * 0.8, 0, Math.PI * 2); ctx.fill(); ctx.restore();
  }
  // paddle
  ctx.save();
  const pg = ctx.createLinearGradient(paddle.x - paddle.w / 2, 0, paddle.x + paddle.w / 2, 0);
  pg.addColorStop(0, '#00e5ff'); pg.addColorStop(0.5, '#7df9ff'); pg.addColorStop(1, '#b388ff');
  ctx.shadowColor = '#00e5ff'; ctx.shadowBlur = 20; ctx.fillStyle = pg;
  rr(paddle.x - paddle.w / 2, paddle.y, paddle.w, paddle.h, 7); ctx.fill();
  ctx.restore();
  // ball
  ctx.save();
  ctx.shadowColor = '#fff'; ctx.shadowBlur = 24; ctx.fillStyle = '#ffffff';
  ctx.beginPath(); ctx.arc(ball.x, ball.y, ball.r, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
  // particles
  for (const p of particles) {
    ctx.save(); ctx.globalAlpha = Math.max(0, p.life);
    ctx.fillStyle = p.color; ctx.shadowColor = p.color; ctx.shadowBlur = 10;
    ctx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size); ctx.restore();
  }
  drawHUD();
  if (bannerT > 0 && state === 'playing') glowText(banner, LW / 2, LH * 0.52, 44, '#f9f002');
  if (state === 'title') {
    ctx.fillStyle = 'rgba(3,0,16,0.55)'; ctx.fillRect(0, 0, LW, LH);
    glowText('NEON BREAKER', LW / 2, LH * 0.36, 64, '#ff2d95');
    glowText('one prompt in — a whole arcade game out', LW / 2, LH * 0.47, 21, '#00e5ff');
    glowText(DEMO ? '' : 'Click or press SPACE to play', LW / 2, LH * 0.58, 20, '#ffffff');
    glowText('Move: mouse / arrow keys · Break every brick · Don\'t drop the ball', LW / 2, LH * 0.66, 16, '#b388ff');
  }
  if (state === 'over') {
    ctx.fillStyle = 'rgba(3,0,16,0.62)'; ctx.fillRect(0, 0, LW, LH);
    glowText('GAME OVER', LW / 2, LH * 0.38, 56, '#ff2d95');
    glowText('SCORE ' + score + '   ·   BEST ' + Math.max(best, score), LW / 2, LH * 0.50, 24, '#f9f002');
    glowText(DEMO ? '' : 'Click or press SPACE to play again', LW / 2, LH * 0.60, 20, '#ffffff');
  }
}
function shade(hex: string): string { // darken a #rrggbb colour for damaged tough bricks
  const n = parseInt(hex.slice(1), 16);
  const r = (n >> 16) * 0.55 | 0, g = (n >> 8 & 255) * 0.55 | 0, b = (n & 255) * 0.55 | 0;
  return 'rgb(' + r + ',' + g + ',' + b + ')';
}

// ---------- screenshot scenarios / boot ----------
if (SHOT === 'mid') {
  newGame();
  score = 800; level = 1;
  let killed = 0;
  for (const b of bricks) { if ((b.x + b.y) % 3 === 0 && killed < 17) { b.alive = false; killed++; } }
  ball.stuck = false; ball.x = LW * 0.62; ball.y = LH * 0.52; ball.vx = 190; ball.vy = -300;
  paddle.x = LW * 0.38; bannerT = 0;
  burst(LW * 0.3, LH * 0.3, '#ffa62b', 12); burst(LW * 0.7, LH * 0.22, '#2bff88', 10);
} else if (SHOT === 'over') {
  newGame();
  score = 2450; level = 3; lives = 0; buildBricks();
  let killed = 0;
  for (const b of bricks) { if ((b.x * 3 + b.y) % 2 === 0 && killed < 26) { b.alive = false; killed++; } }
  state = 'over'; best = 3200; bannerT = 0;
} else if (DEMO) {
  newGame();
} else {
  buildBricks();
}

let last = performance.now();
function frame(now: number): void {
  const dt = Math.min(0.033, (now - last) / 1000); last = now;
  update(dt, now);
  draw(now);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
