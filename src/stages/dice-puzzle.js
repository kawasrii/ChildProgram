// dice-puzzle.js — Isometric Dice Puzzle Stage

import { createBlockPanel, readProgram, clearProgram } from '../components/block-editor.js';
import { createZundamonBar, say, setText, getRunButton, getResetButton } from '../components/zundamon.js';
import { showConfetti } from '../main.js';

let canvas, ctx;
let isRunning = false;

const TILE_W = 60;
const TILE_H = 30;
const GRID_COLS = 6;
const GRID_ROWS = 6;
const DICE_SIZE = 50;

// The stage configuration (default fallback)
let mapData = [
    [1, 1, 0, 0, 0, 0],
    [0, 1, 1, 0, 0, 0],
    [0, 0, 1, 1, 0, 0],
    [0, 0, 0, 1, 1, 0],
    [0, 0, 0, 0, 1, 2], // 2 is the flag (goal)
    [0, 0, 0, 0, 0, 0],
];

let startCol = 0, startRow = 0;
// Face mapping: t=top, b=bottom, fl=front-left, fr=front-right, bl=back-left, br=back-right
let diceState = { col: 0, row: 0, t: 1, b: 6, fl: 2, fr: 3, bl: 5, br: 4, rollAngle: 0, rollAxis: 'none', z: 0 };
let originalState;

export function initDicePuzzleStage(container, config) {
    if (config) {
        if (config.mapData) mapData = config.mapData;
        if (config.startCol !== undefined) startCol = config.startCol;
        if (config.startRow !== undefined) startRow = config.startRow;
    }

    container.innerHTML = '';

    const header = document.createElement('div');
    header.className = 'stage-header';
    header.innerHTML = `
    <button class="back-btn" id="back-btn">← もどる</button>
    <span class="stage-title">🧊 サイコロ パズル</span>
  `;
    container.appendChild(header);

    const simArea = document.createElement('div');
    simArea.className = 'sim-area';
    simArea.style.position = 'relative'; // For modal
    canvas = document.createElement('canvas');
    canvas.id = 'dice-puzzle-canvas';
    simArea.appendChild(canvas);

    // Quiz Modal overlay
    const quizModal = document.createElement('div');
    quizModal.id = 'quiz-modal';
    quizModal.style.cssText = `
    position: absolute; top: 0; left: 0; right: 0; bottom: 0;
    background: rgba(15, 11, 46, 0.85); backdrop-filter: blur(8px);
    display: none; flex-direction: column; align-items: center; justify-content: center;
    border-radius: var(--r-lg); z-index: 100;
  `;
    quizModal.innerHTML = `
    <h2 style="font-size: 2rem; color: var(--c-yellow); margin-bottom: 20px; text-shadow: 0 0 10px rgba(254,202,87,0.5);">ゴール！上の面はなにかな？</h2>
    <div style="display: flex; gap: 10px;" id="quiz-buttons">
      ${[1, 2, 3, 4, 5, 6].map(n => `<button class="btn btn-answer" style="background: var(--c-glass); border: 2px solid var(--c-glass-border); width: 60px; height: 60px; font-size: 2rem;">${n}</button>`).join('')}
    </div>
    <div id="quiz-feedback" style="margin-top: 20px; font-size: 1.5rem; font-weight: bold; min-height: 30px;"></div>
  `;
    simArea.appendChild(quizModal);
    container.appendChild(simArea);

    createBlockPanel(container, ['dl', 'dr']);
    createZundamonBar(container);

    setupGrid();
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
        resetStage();
        clearProgram(container);
        document.getElementById('quiz-modal').style.display = 'none';
        document.getElementById('quiz-feedback').textContent = '';
    });

    return () => { isRunning = false; };
}

function setupGrid() {
    const size = Math.min(600, 500);
    canvas.width = size; canvas.height = size;
    ctx = canvas.getContext('2d');

    originalState = { col: startCol, row: startRow, t: 1, b: 6, fl: 2, fr: 3, bl: 5, br: 4 };
    diceState = { ...originalState, rollAngle: 0, rollAxis: 'none', z: 0 };

    drawScene();
}

function isoToScreen(col, row, z = 0) {
    const cx = canvas.width / 2;
    const cy = canvas.height / 5;
    const x = cx + (col - row) * (TILE_W / 2);
    const y = cy + (col + row) * (TILE_H / 2) - z;
    return { x, y };
}

function drawScene() {
    // Dark space background
    ctx.fillStyle = '#12103A';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Draw full 6x6 solid floor
    for (let row = 0; row < GRID_ROWS; row++) {
        for (let col = 0; col < GRID_COLS; col++) {
            const type = mapData[row][col];
            const { x, y } = isoToScreen(col, row, 0);
            drawTile(x, y, type);
        }
    }

    // Draw Arrows near the dice (only when not animating)
    if (diceState.rollAxis === 'none') {
        drawDirectionArrows(diceState.col, diceState.row);
    }

    // Draw Dice
    const dPos = isoToScreen(diceState.col, diceState.row, diceState.z);
    drawIsometricDice(dPos.x, dPos.y, DICE_SIZE, diceState);
}

function drawDirectionArrows(col, row) {
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    // Draw Blue Arrow (dl) -> Moves in +row direction (left-down on screen)
    const pBlueStart = isoToScreen(col - 0.1, row + 0.8, 0);
    const pBlueEnd = isoToScreen(col - 0.1, row + 1.5, 0);
    ctx.strokeStyle = '#48DBFB';
    drawArrowLine(pBlueStart.x, pBlueStart.y, pBlueEnd.x, pBlueEnd.y);

    // Draw Red Arrow (dr) -> Moves in +col direction (right-down on screen)
    const pRedStart = isoToScreen(col + 0.8, row - 0.1, 0);
    const pRedEnd = isoToScreen(col + 1.5, row - 0.1, 0);
    ctx.strokeStyle = '#FF6B8A';
    drawArrowLine(pRedStart.x, pRedStart.y, pRedEnd.x, pRedEnd.y);
}

function drawArrowLine(fromx, fromy, tox, toy) {
    const headlen = 10;
    const dx = tox - fromx;
    const dy = toy - fromy;
    const angle = Math.atan2(dy, dx);
    ctx.beginPath();
    ctx.moveTo(fromx, fromy);
    ctx.lineTo(tox, toy);
    ctx.lineTo(tox - headlen * Math.cos(angle - Math.PI / 6), toy - headlen * Math.sin(angle - Math.PI / 6));
    ctx.moveTo(tox, toy);
    ctx.lineTo(tox - headlen * Math.cos(angle + Math.PI / 6), toy - headlen * Math.sin(angle + Math.PI / 6));
    ctx.stroke();
}

function drawTile(x, y, type) {
    const hW = TILE_W / 2;
    const hH = TILE_H / 2;

    ctx.beginPath();
    ctx.moveTo(x, y - hH);
    ctx.lineTo(x + hW, y);
    ctx.lineTo(x, y + hH);
    ctx.lineTo(x - hW, y);
    ctx.closePath();

    if (type === 2) {
        ctx.fillStyle = 'rgba(72, 219, 251, 0.4)';
        ctx.strokeStyle = '#48DBFB';
    } else if (type === 1) {
        ctx.fillStyle = 'rgba(255, 107, 138, 0.3)';
        ctx.strokeStyle = 'rgba(255, 107, 138, 0.8)';
    } else {
        ctx.fillStyle = 'rgba(255, 255, 255, 0.05)';
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.1)';
    }

    ctx.fill();
    ctx.lineWidth = 1;
    ctx.stroke();

    if (type === 2) {
        ctx.font = "24px serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "bottom";
        ctx.fillText("🚩", x, y);
    }
}

// --- 3D Dice Rendering with real rotation ---

function drawIsometricDice(x, y, size, state) {
    y -= size * 0.5;
    const S = size * 0.7;

    // 8 vertices of a unit cube centered at origin
    let verts = [
        [-1, -1, -1], [1, -1, -1], [1, 1, -1], [-1, 1, -1], // Bottom 0-3
        [-1, -1, 1], [1, -1, 1], [1, 1, 1], [-1, 1, 1]   // Top 4-7
    ];

    // Apply roll rotation based on axis and angle
    const angle = state.rollAngle || 0;
    const axis = state.rollAxis || 'none';

    if (axis !== 'none' && angle !== 0) {
        const cos = Math.cos(angle);
        const sin = Math.sin(angle);
        verts = verts.map(([vx, vy, vz]) => {
            if (axis === 'dr') {
                // Rolling right-down: rotate around Y-axis (iso perspective)
                // In our iso mapping: +col is X direction, so rotate around Y
                const nx = vx * cos + vz * sin;
                const nz = -vx * sin + vz * cos;
                return [nx, vy, nz];
            } else {
                // Rolling left-down: rotate around X-axis
                const ny = vy * cos - vz * sin;
                const nz = vy * sin + vz * cos;
                return [vx, ny, nz];
            }
        });
    }

    // 6 faces with their vertex indices and the dice value they show
    const faces = [
        { pts: [7, 6, 5, 4], id: state.t, baseColor: '#E8E8E8' },   // Top (+Z)
        { pts: [0, 1, 2, 3], id: state.b, baseColor: '#909090' },   // Bottom (-Z)
        { pts: [0, 4, 5, 1], id: state.fl, baseColor: '#D0D0D0' },  // Front-Left (-Y)
        { pts: [1, 5, 6, 2], id: state.fr, baseColor: '#B8B8B8' },  // Front-Right (+X)
        { pts: [2, 6, 7, 3], id: state.bl, baseColor: '#C8C8C8' },  // Back-Left (+Y)
        { pts: [3, 7, 4, 0], id: state.br, baseColor: '#A0A0A0' }   // Back-Right (-X)
    ];

    // Project to isometric 2D
    const isoAngle = Math.PI / 6;
    const cosA = Math.cos(isoAngle);
    const sinA = Math.sin(isoAngle);

    const projected = verts.map(([vx, vy, vz]) => ({
        x: x + (vx - vy) * cosA * S,
        y: y + (vx + vy) * sinA * S - vz * S
    }));

    // Back-face culling & depth sorting
    faces.forEach(face => {
        const p = face.pts.map(i => projected[i]);
        // 2D cross product to determine winding (visible if clockwise in screen space)
        const cross = (p[1].x - p[0].x) * (p[2].y - p[0].y) - (p[1].y - p[0].y) * (p[2].x - p[0].x);
        face.visible = cross < 0;
        // Depth: average of 3D y+x-z for painter sort
        const v = face.pts.map(i => verts[i]);
        face.depth = v.reduce((s, [vx, vy, vz]) => s + vx + vy - vz, 0) / 4;
    });

    // Draw back-to-front, visible only
    faces.sort((a, b) => b.depth - a.depth);

    faces.filter(f => f.visible).forEach(face => {
        const p = face.pts.map(i => projected[i]);
        ctx.beginPath();
        ctx.moveTo(p[0].x, p[0].y);
        for (let i = 1; i < 4; i++) ctx.lineTo(p[i].x, p[i].y);
        ctx.closePath();

        ctx.fillStyle = face.baseColor;
        ctx.strokeStyle = 'rgba(255,255,255,0.7)';
        ctx.lineWidth = 2;
        ctx.lineJoin = 'round';
        ctx.fill();
        ctx.stroke();

        // Draw dots on the face using affine transform
        const cx = (p[0].x + p[1].x + p[2].x + p[3].x) / 4;
        const cy = (p[0].y + p[1].y + p[2].y + p[3].y) / 4;

        ctx.save();
        const ux = (p[1].x - p[0].x) / 2;
        const uy = (p[1].y - p[0].y) / 2;
        const vx = (p[3].x - p[0].x) / 2;
        const vy = (p[3].y - p[0].y) / 2;
        ctx.transform(ux / S, uy / S, vx / S, vy / S, cx, cy);
        drawFaceDots3D(ctx, face.id, S);
        ctx.restore();
    });
}

function drawFaceDots3D(ctx, value, size) {
    ctx.fillStyle = value === 1 ? '#FF4757' : '#2F3542';
    const o = size * 0.4;
    const r = size * 0.14;

    const map = {
        1: [[0, 0]],
        2: [[-o, -o], [o, o]],
        3: [[-o, -o], [0, 0], [o, o]],
        4: [[-o, -o], [o, -o], [-o, o], [o, o]],
        5: [[-o, -o], [o, -o], [0, 0], [-o, o], [o, o]],
        6: [[-o, -o], [o, -o], [-o, 0], [o, 0], [-o, o], [o, o]],
    };

    (map[value] || map[1]).forEach(([dx, dy]) => {
        ctx.beginPath();
        ctx.arc(dx, dy, r, 0, Math.PI * 2);
        ctx.fill();
    });
}

// --- Roll Logic ---
// Each roll function computes the NEW face mapping after a 90° roll

function applyRollRightDown(s) {
    // Rolling in +col direction: the front-right face becomes top
    return { col: s.col + 1, row: s.row, t: s.bl, b: s.fr, fl: s.fl, br: s.br, fr: s.t, bl: s.b };
}
function applyRollLeftDown(s) {
    // Rolling in +row direction: the back-right face becomes top
    return { col: s.col, row: s.row + 1, t: s.br, b: s.fl, fl: s.t, br: s.b, fr: s.fr, bl: s.bl };
}

// --- Animation ---

function animateRoll(nextState, direction, callback) {
    const ANIM_FRAMES = 45; // Slow enough to see the rotation
    let f = 0;
    const startCol = diceState.col;
    const startRow = diceState.row;

    // During animation, we show the OLD face values but rotate visually
    // At the END, we snap to new face values

    function update() {
        f++;
        const t = f / ANIM_FRAMES;
        // Ease in-out for natural feel
        const eased = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;

        // Set rolling angle (0 to PI/2)
        diceState.rollAngle = eased * (Math.PI / 2);
        diceState.rollAxis = direction;

        // Small Z hop for a nice arc
        diceState.z = Math.sin(t * Math.PI) * 15;

        // Interpolate position
        diceState.col = startCol + (nextState.col - startCol) * eased;
        diceState.row = startRow + (nextState.row - startRow) * eased;

        drawScene();

        if (f < ANIM_FRAMES) {
            requestAnimationFrame(update);
        } else {
            // SNAP: apply the new face values FIRST, then draw
            diceState = { ...nextState, rollAngle: 0, rollAxis: 'none', z: 0 };
            drawScene();
            // Small delay before callback so the final state is visible
            setTimeout(callback, 120);
        }
    }
    update();
}

function runDiceProgram(program, container) {
    isRunning = true;
    const runBtn = getRunButton(container);
    runBtn.classList.add('running');
    runBtn.textContent = '⏳ うごいているよ...';

    let step = 0;

    function executeStep() {
        if (step >= program.length) {
            finishRun(container);
            return;
        }

        const inst = program[step];
        let nextState;
        let direction;

        if (inst.type === 'dr') {
            nextState = applyRollRightDown(diceState);
            direction = 'dr';
        } else if (inst.type === 'dl') {
            nextState = applyRollLeftDown(diceState);
            direction = 'dl';
        } else {
            step++;
            return executeStep();
        }

        animateRoll(nextState, direction, () => {
            // Boundaries & Floor Check (use integer positions)
            const r = Math.round(diceState.row);
            const c = Math.round(diceState.col);

            if (r < 0 || r >= GRID_ROWS || c < 0 || c >= GRID_COLS) {
                setText('コースから はみ出ちゃったのだ！');
                runBtn.classList.remove('running'); runBtn.textContent = '▶ じっこう'; isRunning = false;
                return;
            }

            if (mapData[r][c] === 0) {
                setText('そこは だめなのだ！ピンクの道をとおるのだ！');
                runBtn.classList.remove('running'); runBtn.textContent = '▶ じっこう'; isRunning = false;
                return;
            }

            step++;
            executeStep();
        });
    }

    executeStep();
}

function finishRun(container) {
    const runBtn = getRunButton(container);
    runBtn.classList.remove('running');
    runBtn.textContent = '▶ じっこう';

    const r = Math.round(diceState.row);
    const c = Math.round(diceState.col);

    if (mapData[r] && mapData[r][c] === 2) {
        setTimeout(() => showQuizModal(), 500);
    } else {
        setText('旗まで いけなかったのだ... ざんねん！');
        isRunning = false;
    }
}

function showQuizModal() {
    const modal = document.getElementById('quiz-modal');
    const feedback = document.getElementById('quiz-feedback');
    const buttons = modal.querySelectorAll('.btn-answer');

    modal.style.display = 'flex';
    feedback.textContent = '';
    feedback.style.color = '';

    const correctFace = diceState.t;

    const clickHandler = (e) => {
        const val = parseInt(e.target.textContent);
        if (val === correctFace) {
            feedback.textContent = '✨ 大正解！！ ✨';
            feedback.style.color = 'var(--c-green)';
            showConfetti();
            say('ball_goal');
            buttons.forEach(b => b.removeEventListener('click', clickHandler));
            setTimeout(() => { modal.style.display = 'none'; isRunning = false; }, 3000);
        } else {
            feedback.textContent = 'はずれ！よくみてごらん？';
            feedback.style.color = 'var(--c-rose)';
        }
    };

    buttons.forEach(btn => {
        const clone = btn.cloneNode(true);
        btn.parentNode.replaceChild(clone, btn);
        clone.addEventListener('click', clickHandler);
    });
}

function resetStage() {
    diceState = { ...originalState, rollAngle: 0, rollAxis: 'none', z: 0 };
    drawScene();
    isRunning = false;
}
