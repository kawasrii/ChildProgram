// robot.js — Stage 2: Drawing Robot on Grid

import { createBlockPanel, readProgram, clearProgram } from '../components/block-editor.js';
import { createZundamonBar, say, setText, getRunButton, getResetButton } from '../components/zundamon.js';
import { showConfetti } from '../main.js';

let canvas, ctx;
let robot = { x: 0, y: 0 };
let trails = [];
let stars = [];
let collectedStars = 0;
let isRunning = false;

let GRID_SIZE = 10;
const DRAW_COLORS = ['#FF6B8A', '#2ED573', '#48DBFB', '#FECA57', '#A29BFE', '#FF9F43'];
let currentColorIndex = 0;

export function initRobotStage(container, config) {
    if (config) {
        if (config.gridSize !== undefined) GRID_SIZE = config.gridSize;
        if (config.stars) stars = config.stars.map(s => ({ ...s, collected: false }));
        // Could also handle startX/Y here
    }

    container.innerHTML = '';
    trails = []; collectedStars = 0; currentColorIndex = 0;

    const header = document.createElement('div');
    header.className = 'stage-header';
    header.innerHTML = `
    <button class="back-btn" id="back-btn">← もどる</button>
    <span class="stage-title">🤖 おえかき ロボ</span>
  `;
    container.appendChild(header);

    const simArea = document.createElement('div');
    simArea.className = 'sim-area';
    canvas = document.createElement('canvas');
    canvas.id = 'robot-canvas';
    simArea.appendChild(canvas);
    container.appendChild(simArea);

    createBlockPanel(container, ['right', 'left', 'up', 'down', 'loop', 'color']);
    createZundamonBar(container);
    setupGrid();
    say('robot_intro');

    const runBtn = getRunButton(container);
    const resetBtn = getResetButton(container);

    runBtn.addEventListener('click', () => {
        if (isRunning) return;
        const program = readProgram(container);
        if (program.length === 0) { say('robot_add_block'); return; }
        runRobotProgram(program, container);
    });

    resetBtn.addEventListener('click', () => {
        resetRobot(); clearProgram(container); say('robot_intro');
    });

    return () => { isRunning = false; };
}

function setupGrid() {
    const size = Math.min(560, 420);
    canvas.width = size; canvas.height = size;
    ctx = canvas.getContext('2d');
    robot = { x: 0, y: 0 }; trails = []; collectedStars = 0;

    // Only set default stars if not already loaded from config
    if (stars.length === 0) {
        stars = [
            { x: 3, y: 3 }, { x: 7, y: 2 }, { x: 5, y: 7 }, { x: 1, y: 8 }, { x: 9, y: 5 },
        ].map(s => ({ ...s, collected: false }));
    } else {
        // Just reset collected state
        stars.forEach(s => s.collected = false);
    }

    drawGrid();
}

function drawGrid() {
    const cellSize = canvas.width / GRID_SIZE;

    // Dark background
    ctx.fillStyle = '#12103A';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Grid lines — subtle glow
    ctx.strokeStyle = 'rgba(162, 155, 254, 0.12)';
    ctx.lineWidth = 1;
    for (let i = 0; i <= GRID_SIZE; i++) {
        ctx.beginPath(); ctx.moveTo(i * cellSize, 0); ctx.lineTo(i * cellSize, canvas.height); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(0, i * cellSize); ctx.lineTo(canvas.width, i * cellSize); ctx.stroke();
    }

    // Axis labels
    ctx.fillStyle = 'rgba(240, 237, 255, 0.3)';
    ctx.font = `bold ${cellSize * 0.28}px 'Zen Maru Gothic', sans-serif`;
    ctx.textAlign = 'center';
    for (let i = 0; i < GRID_SIZE; i++) {
        ctx.fillText(i, (i + 0.5) * cellSize, canvas.height - 4);
        ctx.fillText(GRID_SIZE - 1 - i, 12, (i + 0.6) * cellSize);
    }

    // Trails — glowing lines
    if (trails.length > 1) {
        for (let i = 1; i < trails.length; i++) {
            const from = trails[i - 1], to = trails[i];
            // Outer glow
            ctx.strokeStyle = to.color.replace(')', ', 0.3)').replace('rgb', 'rgba');
            ctx.lineWidth = 8; ctx.lineCap = 'round';
            ctx.beginPath();
            ctx.moveTo((from.x + 0.5) * cellSize, ((GRID_SIZE - 1 - from.y) + 0.5) * cellSize);
            ctx.lineTo((to.x + 0.5) * cellSize, ((GRID_SIZE - 1 - to.y) + 0.5) * cellSize);
            ctx.stroke();
            // Inner line
            ctx.strokeStyle = to.color;
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.moveTo((from.x + 0.5) * cellSize, ((GRID_SIZE - 1 - from.y) + 0.5) * cellSize);
            ctx.lineTo((to.x + 0.5) * cellSize, ((GRID_SIZE - 1 - to.y) + 0.5) * cellSize);
            ctx.stroke();
        }
    }

    // Stars
    stars.forEach(star => {
        if (star.collected) return;
        const sx = (star.x + 0.5) * cellSize, sy = ((GRID_SIZE - 1 - star.y) + 0.5) * cellSize;
        ctx.font = `${cellSize * 0.55}px serif`;
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText('⭐', sx, sy);
    });

    // Robot — glowing circle
    const rx = (robot.x + 0.5) * cellSize, ry = ((GRID_SIZE - 1 - robot.y) + 0.5) * cellSize;
    // Glow
    const glow = ctx.createRadialGradient(rx, ry, 0, rx, ry, cellSize * 0.5);
    glow.addColorStop(0, 'rgba(72, 219, 251, 0.3)');
    glow.addColorStop(1, 'transparent');
    ctx.fillStyle = glow;
    ctx.beginPath(); ctx.arc(rx, ry, cellSize * 0.5, 0, Math.PI * 2); ctx.fill();
    // Body
    ctx.fillStyle = '#48DBFB';
    ctx.beginPath(); ctx.arc(rx, ry, cellSize * 0.3, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.3)'; ctx.lineWidth = 2; ctx.stroke();
    // Face
    ctx.fillStyle = 'white'; ctx.font = `${cellSize * 0.35}px serif`;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('🤖', rx, ry);
}

function expandInstructions(program) {
    const expanded = [];
    let i = 0;
    while (i < program.length) {
        if (program[i].type === 'loop') {
            const loopCount = program[i].value;
            const loopBody = [];
            let j = i + 1;
            while (j < program.length && program[j].type !== 'loop') { loopBody.push(program[j]); j++; }
            if (loopBody.length === 0 && expanded.length > 0) {
                const lastBlock = expanded[expanded.length - 1];
                for (let k = 0; k < loopCount - 1; k++) expanded.push({ ...lastBlock });
            } else {
                for (let k = 0; k < loopCount; k++) loopBody.forEach(b => expanded.push({ ...b }));
            }
            i = j;
        } else { expanded.push(program[i]); i++; }
    }
    return expanded;
}

function runRobotProgram(program, container) {
    isRunning = true;
    const runBtn = getRunButton(container);
    runBtn.classList.add('running'); runBtn.textContent = '⏳ うごいてるよ...';
    say('robot_run');

    robot = { x: 0, y: 0 };
    trails = [{ x: 0, y: 0, color: DRAW_COLORS[currentColorIndex] }];
    stars.forEach(s => s.collected = false); collectedStars = 0;

    const instructions = expandInstructions(program);
    let step = 0;

    function executeStep() {
        if (step >= instructions.length) {
            runBtn.classList.remove('running'); runBtn.textContent = '▶ じっこう';
            isRunning = false;
            if (collectedStars === stars.length) { say('robot_clear'); showConfetti(); }
            return;
        }
        const inst = instructions[step];
        if (inst.type === 'color') {
            currentColorIndex = (currentColorIndex + 1) % DRAW_COLORS.length;
            step++; executeStep();
        } else {
            const dx = inst.type === 'right' ? 1 : inst.type === 'left' ? -1 : 0;
            const dy = inst.type === 'up' ? 1 : inst.type === 'down' ? -1 : 0;
            const steps = inst.value || 1;
            animateMultipleSteps(dx, dy, steps, () => { step++; executeStep(); });
        }
    }
    executeStep();
}

function animateMultipleSteps(dx, dy, count, callback) {
    let remaining = count;

    function doOne() {
        if (remaining <= 0) { setTimeout(callback, 80); return; }

        const newX = Math.max(0, Math.min(GRID_SIZE - 1, robot.x + dx));
        const newY = Math.max(0, Math.min(GRID_SIZE - 1, robot.y + dy));

        robot.x = newX;
        robot.y = newY;
        trails.push({ x: robot.x, y: robot.y, color: DRAW_COLORS[currentColorIndex] });

        stars.forEach(star => {
            if (!star.collected && star.x === robot.x && star.y === robot.y) { star.collected = true; collectedStars++; }
        });

        drawGrid();
        remaining--;

        if (remaining > 0) setTimeout(doOne, 200);
        else setTimeout(callback, 100);
    }
    doOne();
}

function resetRobot() {
    robot = { x: 0, y: 0 }; trails = []; currentColorIndex = 0;
    collectedStars = 0; isRunning = false;
    stars.forEach(s => s.collected = false);
    drawGrid();
}
