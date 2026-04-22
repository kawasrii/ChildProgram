// ball.js — Stage 3: Ball Physics Playground

import { createPhysicsWorld, startWorld, destroyWorld, createBounds, createBall, Bodies, Body, Composite, Events } from '../engine/physics.js';
import { createZundamonBar, say, setText, getRunButton, getResetButton } from '../components/zundamon.js';
import { showConfetti } from '../main.js';

let world = null;
let ball = null;
let goalSensor = null;
let obstacles = [];
let trails = [];
let isDropped = false;

let params = { gravity: 1.0, restitution: 0.5, friction: 0.3 };
let configObstacles = null;
let stageSize = { w: 600, h: 420 };
let goalInfo = { x: 520, y: 390, w: 80, h: 30 };
let dropPoint = { x: 100, y: 50 };

export function initBallStage(container, config) {
    if (config) {
        if (config.params) params = { ...params, ...config.params };
        if (config.obstacles) configObstacles = config.obstacles;
        if (config.width && config.height) stageSize = { w: config.width, h: config.height };
        if (config.goalInfo) goalInfo = config.goalInfo;
        if (config.dropPoint) dropPoint = config.dropPoint;
    }

    container.innerHTML = '';
    trails = []; isDropped = false; obstacles = [];

    const header = document.createElement('div');
    header.className = 'stage-header';
    header.innerHTML = `
    <button class="back-btn" id="back-btn">← もどる</button>
    <span class="stage-title">⚽ ボールで あそぼう</span>
  `;
    container.appendChild(header);

    const contentArea = document.createElement('div');
    contentArea.style.cssText = 'display: grid; grid-template-columns: 1fr 280px; flex: 1; min-height: 0;';

    const simArea = document.createElement('div');
    simArea.className = 'sim-area';
    const canvas = document.createElement('canvas');
    canvas.id = 'ball-canvas';
    simArea.appendChild(canvas);
    contentArea.appendChild(simArea);

    const controlPanel = document.createElement('div');
    controlPanel.className = 'block-panel';
    controlPanel.innerHTML = `
    <div style="padding: 10px 14px; font-weight: 700; font-size: 1rem; border-bottom: 1px solid rgba(255,255,255,0.08); color: rgba(240,237,255,0.7);">
      ⚙ パラメータ
    </div>
    <div class="slider-group">
      <label>🌍 じゅうりょく <span class="slider-value" id="gravity-val">${params.gravity.toFixed(1)}</span></label>
      <input type="range" id="slider-gravity" min="0" max="3" step="0.1" value="${params.gravity}">
    </div>
    <div class="slider-group">
      <label>🏀 はねかえり <span class="slider-value" id="restitution-val">${params.restitution.toFixed(1)}</span></label>
      <input type="range" id="slider-restitution" min="0" max="1" step="0.1" value="${params.restitution}">
    </div>
    <div class="slider-group">
      <label>🧊 まさつ <span class="slider-value" id="friction-val">${params.friction.toFixed(1)}</span></label>
      <input type="range" id="slider-friction" min="0" max="1" step="0.1" value="${params.friction}">
    </div>
    <div style="padding: 10px 14px; border-top: 1px solid rgba(255,255,255,0.08);">
      <div style="font-weight: 700; margin-bottom: 8px; color: rgba(240,237,255,0.7);">🧱 パーツをおく</div>
      <div style="display: flex; flex-wrap: wrap; gap: 6px;">
        <button class="btn" id="add-ramp" style="background: linear-gradient(135deg, #F6D365, #FDA085); font-size: 0.8rem; padding: 5px 10px;">📐 さかみち</button>
        <button class="btn" id="add-wall-piece" style="background: linear-gradient(135deg, #636E72, #2D3436); font-size: 0.8rem; padding: 5px 10px;">🧱 かべ</button>
        <button class="btn" id="add-bumper" style="background: linear-gradient(135deg, #FF6B8A, #FD79A8); font-size: 0.8rem; padding: 5px 10px;">🔴 バンパー</button>
      </div>
    </div>
  `;
    contentArea.appendChild(controlPanel);
    container.appendChild(contentArea);

    createZundamonBar(container);
    setupBallPhysics(canvas);
    say('ball_intro');
    setupSliders(controlPanel);
    setupPartPlacement(controlPanel);

    const runBtn = getRunButton(container);
    const resetBtn = getResetButton(container);
    runBtn.textContent = '🏀 ボールをおとす';

    runBtn.addEventListener('click', () => { if (!isDropped) { dropBall(); say('ball_try'); } });
    resetBtn.addEventListener('click', () => { resetBallStage(); say('ball_intro'); });

    return () => { destroyWorld(world); world = null; isDropped = false; };
}

function setupBallPhysics(canvas) {
    world = createPhysicsWorld(canvas, {
        width: stageSize.w, height: stageSize.h,
        gravity: params.gravity,
        background: '#12103A'
    });

    const bounds = createBounds(stageSize.w, stageSize.h);
    Composite.add(world.engine.world, bounds);
    addDefaultObstacles();

    goalSensor = Bodies.rectangle(goalInfo.x, goalInfo.y, goalInfo.w, goalInfo.h, {
        isStatic: true, isSensor: true,
        render: { fillStyle: 'rgba(46, 213, 115, 0.15)', strokeStyle: '#2ED573', lineWidth: 2 }
    });
    Composite.add(world.engine.world, goalSensor);

    Events.on(world.render, 'afterRender', () => {
        const ctx = world.render.context;
        ctx.fillStyle = '#2ED573'; ctx.font = "bold 13px 'Zen Maru Gothic', sans-serif";
        ctx.textAlign = 'center'; ctx.fillText('⭐ ゴール', goalInfo.x, goalInfo.y + 5);
        if (!isDropped) {
            ctx.fillStyle = 'rgba(72, 219, 251, 0.6)'; ctx.font = "bold 11px 'Zen Maru Gothic', sans-serif";
            ctx.fillText('↓ ここからおちるよ', dropPoint.x, dropPoint.y - 20);

            // Draw ghost ball
            ctx.beginPath();
            ctx.arc(dropPoint.x, dropPoint.y, 16, 0, Math.PI * 2);
            ctx.strokeStyle = 'rgba(255, 107, 138, 0.8)';
            ctx.setLineDash([4, 4]);
            ctx.stroke();
            ctx.setLineDash([]);
        }
        if (ball && trails.length > 1) {
            ctx.strokeStyle = 'rgba(255, 107, 138, 0.25)'; ctx.lineWidth = 2;
            ctx.beginPath(); ctx.moveTo(trails[0].x, trails[0].y);
            for (let i = 1; i < trails.length; i++) ctx.lineTo(trails[i].x, trails[i].y);
            ctx.stroke();
        }
    });

    Events.on(world.engine, 'collisionStart', (event) => {
        event.pairs.forEach(pair => {
            if ((pair.bodyA === goalSensor && pair.bodyB === ball) || (pair.bodyB === goalSensor && pair.bodyA === ball)) {
                say('ball_goal'); showConfetti();
            }
        });
    });

    Events.on(world.engine, 'afterUpdate', () => {
        if (ball && isDropped) {
            trails.push({ x: ball.position.x, y: ball.position.y });
            if (trails.length > 500) trails.shift();
        }
    });

    startWorld(world);
}

function addDefaultObstacles() {
    if (configObstacles && configObstacles.length > 0) {
        obstacles = configObstacles.map(ob => {
            const opts = { isStatic: true, angle: ob.angle || 0, render: ob.render };
            if (ob.restitution) opts.restitution = ob.restitution;
            if (ob.chamfer) opts.chamfer = ob.chamfer;

            if (ob.type === 'circle') return Bodies.circle(ob.x, ob.y, ob.r, opts);
            return Bodies.rectangle(ob.x, ob.y, ob.w, ob.h, opts);
        });
    } else {
        const ramp1 = Bodies.rectangle(200, 150, 200, 12, {
            isStatic: true, angle: Math.PI * 0.15, chamfer: { radius: 4 },
            render: { fillStyle: 'rgba(246, 211, 101, 0.6)', strokeStyle: 'rgba(253, 160, 133, 0.6)', lineWidth: 2 }
        });
        const ramp2 = Bodies.rectangle(400, 270, 180, 12, {
            isStatic: true, angle: -Math.PI * 0.12, chamfer: { radius: 4 },
            render: { fillStyle: 'rgba(246, 211, 101, 0.6)', strokeStyle: 'rgba(253, 160, 133, 0.6)', lineWidth: 2 }
        });
        const platform = Bodies.rectangle(250, 360, 120, 12, {
            isStatic: true, chamfer: { radius: 4 },
            render: { fillStyle: 'rgba(255,255,255,0.12)', strokeStyle: 'rgba(255,255,255,0.2)', lineWidth: 2 }
        });
        obstacles = [ramp1, ramp2, platform];
    }

    Composite.add(world.engine.world, obstacles);
}

function setupSliders(panel) {
    panel.querySelector('#slider-gravity').addEventListener('input', (e) => {
        params.gravity = parseFloat(e.target.value);
        panel.querySelector('#gravity-val').textContent = params.gravity.toFixed(1);
        if (world) world.engine.gravity.y = params.gravity;
    });
    panel.querySelector('#slider-restitution').addEventListener('input', (e) => {
        params.restitution = parseFloat(e.target.value);
        panel.querySelector('#restitution-val').textContent = params.restitution.toFixed(1);
        if (ball) ball.restitution = params.restitution;
    });
    panel.querySelector('#slider-friction').addEventListener('input', (e) => {
        params.friction = parseFloat(e.target.value);
        panel.querySelector('#friction-val').textContent = params.friction.toFixed(1);
        if (ball) ball.friction = params.friction;
    });
}

function setupPartPlacement(panel) {
    panel.querySelector('#add-ramp').addEventListener('click', () => {
        const ramp = Bodies.rectangle(200 + Math.random() * 200, 150 + Math.random() * 200, 140, 12, {
            isStatic: true, angle: (Math.random() - 0.5) * Math.PI * 0.4, chamfer: { radius: 4 },
            render: { fillStyle: 'rgba(246, 211, 101, 0.6)', strokeStyle: 'rgba(253, 160, 133, 0.6)', lineWidth: 2 }
        });
        obstacles.push(ramp); Composite.add(world.engine.world, ramp);
        setText('さかみちをおいたのだ！');
    });
    panel.querySelector('#add-wall-piece').addEventListener('click', () => {
        const wall = Bodies.rectangle(150 + Math.random() * 300, 100 + Math.random() * 250, 12, 80, {
            isStatic: true, chamfer: { radius: 4 },
            render: { fillStyle: 'rgba(255,255,255,0.12)', strokeStyle: 'rgba(255,255,255,0.2)', lineWidth: 2 }
        });
        obstacles.push(wall); Composite.add(world.engine.world, wall);
        setText('かべをおいたのだ！');
    });
    panel.querySelector('#add-bumper').addEventListener('click', () => {
        const bumper = Bodies.circle(150 + Math.random() * 300, 100 + Math.random() * 250, 18, {
            isStatic: true, restitution: 1.5,
            render: { fillStyle: 'rgba(255, 107, 138, 0.5)', strokeStyle: '#FF6B8A', lineWidth: 2 }
        });
        obstacles.push(bumper); Composite.add(world.engine.world, bumper);
        setText('バンパーをおいたのだ！');
    });
}

function dropBall() {
    if (ball) Composite.remove(world.engine.world, ball);
    trails = []; isDropped = true;
    ball = createBall(dropPoint.x, dropPoint.y, 16, {
        restitution: params.restitution, friction: params.friction,
        density: 0.001, color: '#FF6B8A', strokeColor: '#FD79A8',
    });
    Composite.add(world.engine.world, ball);
}

function resetBallStage() {
    if (ball) { Composite.remove(world.engine.world, ball); ball = null; }
    obstacles.forEach(ob => Composite.remove(world.engine.world, ob));
    obstacles = []; trails = []; isDropped = false;
    addDefaultObstacles();
}
