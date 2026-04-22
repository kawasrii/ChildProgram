// dice.js — Stage 1: Dice Rolling Physics Simulation

import { createPhysicsWorld, startWorld, destroyWorld, createBounds, Bodies, Body, Composite, Events } from '../engine/physics.js';
import { createBlockPanel, readProgram, clearProgram } from '../components/block-editor.js';
import { createZundamonBar, say, setText, getRunButton, getResetButton } from '../components/zundamon.js';
import { showConfetti } from '../main.js';

let world = null;
let diceBody = null;
let isRunning = false;

export function initDiceStage(container) {
    container.innerHTML = '';

    const header = document.createElement('div');
    header.className = 'stage-header';
    header.innerHTML = `
    <button class="back-btn" id="back-btn">← もどる</button>
    <span class="stage-title">🎲 サイコロ コロコロ</span>
  `;
    container.appendChild(header);

    const simArea = document.createElement('div');
    simArea.className = 'sim-area';
    const canvas = document.createElement('canvas');
    canvas.id = 'dice-canvas';
    simArea.appendChild(canvas);
    container.appendChild(simArea);

    createBlockPanel(container, ['throw', 'spin']);
    createZundamonBar(container);

    setupDicePhysics(canvas);
    say('dice_intro');

    const runBtn = getRunButton(container);
    const resetBtn = getResetButton(container);

    runBtn.addEventListener('click', () => {
        if (isRunning) return;
        const program = readProgram(container);
        if (program.length === 0) { say('dice_add_block'); return; }
        runDiceProgram(program, container);
    });

    resetBtn.addEventListener('click', () => {
        resetDice(canvas);
        clearProgram(container);
        say('dice_intro');
    });

    return () => { destroyWorld(world); world = null; isRunning = false; };
}

function setupDicePhysics(canvas) {
    world = createPhysicsWorld(canvas, {
        width: 600, height: 420,
        gravity: 1.5,
        background: '#12103A'
    });

    const bounds = createBounds(600, 420);
    Composite.add(world.engine.world, bounds);

    // Floor with subtle gradient
    const floor = Bodies.rectangle(300, 415, 560, 10, {
        isStatic: true, chamfer: { radius: 4 },
        render: { fillStyle: 'rgba(255,255,255,0.1)', strokeStyle: 'rgba(255,255,255,0.15)', lineWidth: 1 }
    });
    Composite.add(world.engine.world, floor);

    createDiceBody(300, 100);
    startWorld(world);
}

function createDiceBody(x, y) {
    if (diceBody) Composite.remove(world.engine.world, diceBody);

    diceBody = Bodies.rectangle(x, y, 64, 64, {
        restitution: 0.4, friction: 0.5, density: 0.002,
        chamfer: { radius: 10 },
        render: {
            fillStyle: 'rgba(255, 255, 255, 0.95)',
            strokeStyle: 'rgba(255,255,255,0.3)',
            lineWidth: 2,
        }
    });
    Composite.add(world.engine.world, diceBody);

    Events.on(world.render, 'afterRender', () => drawDiceFace(world.render.context, diceBody));
}

function drawDiceFace(ctx, body) {
    if (!body) return;
    const pos = body.position;
    const angle = body.angle;

    ctx.save();
    ctx.translate(pos.x, pos.y);
    ctx.rotate(angle);

    const normalizedAngle = ((angle % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
    let face;
    const speed = Math.sqrt(body.velocity.x ** 2 + body.velocity.y ** 2);

    if (body.isSleeping || speed < 0.1) {
        face = ((Math.round(normalizedAngle / (Math.PI / 3)) % 6) + 1);
        if (face < 1) face = 1; if (face > 6) face = 6;
    } else {
        if (normalizedAngle < Math.PI / 4 || normalizedAngle >= 7 * Math.PI / 4) face = 1;
        else if (normalizedAngle < 3 * Math.PI / 4) face = 2;
        else if (normalizedAngle < 5 * Math.PI / 4) face = 3;
        else face = 4;
    }

    body._currentFace = face;

    ctx.fillStyle = '#1A1545';
    const dotR = 4.5;
    const offset = 32 * 0.5;
    const positions = getDotPositions(face, offset);
    positions.forEach(([dx, dy]) => {
        ctx.beginPath();
        ctx.arc(dx, dy, dotR, 0, Math.PI * 2);
        ctx.fill();
    });
    ctx.restore();
}

function getDotPositions(face, o) {
    const map = {
        1: [[0, 0]],
        2: [[-o, -o], [o, o]],
        3: [[-o, -o], [0, 0], [o, o]],
        4: [[-o, -o], [o, -o], [-o, o], [o, o]],
        5: [[-o, -o], [o, -o], [0, 0], [-o, o], [o, o]],
        6: [[-o, -o], [o, -o], [-o, 0], [o, 0], [-o, o], [o, o]],
    };
    return map[face] || map[1];
}

function runDiceProgram(instructions, container) {
    isRunning = true;
    const runBtn = getRunButton(container);
    runBtn.classList.add('running');
    runBtn.textContent = '⏳ じっこうちゅう...';
    say('dice_run');

    Body.setPosition(diceBody, { x: 300, y: 100 });
    Body.setVelocity(diceBody, { x: 0, y: 0 });
    Body.setAngularVelocity(diceBody, 0);
    Body.setAngle(diceBody, 0);

    let totalForce = 0, totalSpin = 0;
    instructions.forEach(inst => {
        if (inst.type === 'throw') totalForce += inst.value;
        else if (inst.type === 'spin') totalSpin += inst.value;
    });

    const forceX = (Math.random() - 0.5) * totalForce * 0.004;
    const forceY = -totalForce * 0.003;
    Body.applyForce(diceBody, diceBody.position, { x: forceX, y: forceY });
    Body.setAngularVelocity(diceBody, (Math.random() - 0.5) * totalSpin * 0.3);

    let checkCount = 0;
    const checkInterval = setInterval(() => {
        const speed = Math.sqrt(diceBody.velocity.x ** 2 + diceBody.velocity.y ** 2);
        const angSpeed = Math.abs(diceBody.angularVelocity);
        checkCount++;

        if ((speed < 0.5 && angSpeed < 0.05) || checkCount > 300) {
            clearInterval(checkInterval);
            const face = diceBody._currentFace || 1;
            say(`dice_result_${face}`);
            if (face === 6) showConfetti();
            runBtn.classList.remove('running');
            runBtn.textContent = '▶ じっこう';
            isRunning = false;
        }
    }, 50);
}

function resetDice() {
    if (diceBody) {
        Body.setPosition(diceBody, { x: 300, y: 100 });
        Body.setVelocity(diceBody, { x: 0, y: 0 });
        Body.setAngularVelocity(diceBody, 0);
        Body.setAngle(diceBody, 0);
    }
    isRunning = false;
}
