// admin.js - Stage Editor Admin Dashboard

import { getStages, saveStages } from '../engine/data.js';

let containerElement;
let currentMode = 'dice-puzzle';
let currentStageIndex = 0;
let localData = null;

export function initAdminPage(container) {
  containerElement = container;
  container.innerHTML = '';

  // Clone data for editing safely
  localData = JSON.parse(JSON.stringify(getStages() || {}));

  // Ensure default structure
  if (!localData['dice-puzzle']) localData['dice-puzzle'] = [];

  renderUI();

  return () => {
    // cleanup
  };
}

function renderUI() {
  containerElement.innerHTML = `
    <div class="stage-header" style="background: rgba(46, 213, 115, 0.2); border-bottom: 1px solid #2ED573;">
      <button class="back-btn" id="back-btn">← もどる</button>
      <span class="stage-title">🛠 管理者モード：ステージエディタ</span>
      <button id="save-btn" style="margin-left: auto; background: var(--c-green); padding: 8px 16px; border-radius: var(--r-md); border:none; font-weight: bold; cursor: pointer;">💾 全データ保存</button>
    </div>
    
    <div style="display: flex; height: calc(100% - 60px);">
      <!-- Sidebar -->
      <div style="width: 250px; background: rgba(0,0,0,0.3); border-right: 1px solid var(--c-glass-border); display: flex; flex-direction: column;">
        
        <div style="padding: 15px; border-bottom: 1px solid var(--c-glass-border);">
          <h3 style="color: var(--c-blue); margin-bottom: 10px; font-size: 1.1rem;">ゲームモード</h3>
          <select id="mode-select" style="width: 100%; padding: 8px; background: var(--c-glass); border: 1px solid var(--c-glass-border); color: white; border-radius: var(--r-sm);">
            <option value="dice-puzzle" ${currentMode === 'dice-puzzle' ? 'selected' : ''}>サイコロ パズル</option>
            <option value="robot" ${currentMode === 'robot' ? 'selected' : ''}>おえかきロボ</option>
            <option value="ball" ${currentMode === 'ball' ? 'selected' : ''}>物理ボール</option>
          </select>
        </div>

        <div style="padding: 15px; flex: 1; overflow-y: auto;">
          <h3 style="color: var(--c-rose); margin-bottom: 10px; font-size: 1.1rem;">ステージ一覧</h3>
          <div id="stage-list" style="display: flex; flex-direction: column; gap: 8px;"></div>
          <button id="add-stage-btn" style="margin-top: 15px; padding: 8px; width: 100%; cursor: pointer; background: var(--c-glass); border: 1px solid var(--c-glass-border); color: white; border-radius: var(--r-sm);">+ 新規ステージ</button>
        </div>

      </div>

      <!-- Editor Area -->
      <div id="editor-area" style="flex: 1; padding: 20px; overflow-y: auto; display: flex; flex-direction: column; align-items: center;">
         <!-- dynamic editor injected here -->
      </div>
    </div>
  `;

  document.getElementById('save-btn').addEventListener('click', async () => {
    const btn = document.getElementById('save-btn');
    btn.textContent = '保存しています...';
    const success = await saveStages(localData);
    if (success) {
      btn.textContent = '✅ 保存完了！';
      setTimeout(() => { btn.textContent = '💾 全データ保存'; }, 2000);
    } else {
      btn.textContent = '❌ エラー';
    }
  });

  document.getElementById('mode-select').addEventListener('change', (e) => {
    currentMode = e.target.value;
    currentStageIndex = 0;
    renderUI();
  });

  document.getElementById('add-stage-btn').addEventListener('click', () => {
    if (!localData[currentMode]) localData[currentMode] = [];
    localData[currentMode].push({
      id: `${currentMode}_${Date.now()}`,
      name: `新しいステージ ${localData[currentMode].length + 1}`,
      mapData: Array(6).fill().map(() => Array(6).fill(0)),
      startCol: 0, startRow: 0
    });
    currentStageIndex = localData[currentMode].length - 1;
    renderUI();
  });

  renderStageList();
  renderEditor();
}

function renderStageList() {
  const listEl = document.getElementById('stage-list');
  listEl.innerHTML = '';

  const stages = localData[currentMode] || [];
  stages.forEach((stage, idx) => {
    const btn = document.createElement('div');
    btn.textContent = stage.name || stage.id;
    btn.style.cssText = `
      padding: 10px; border-radius: var(--r-sm); cursor: pointer;
      background: ${idx === currentStageIndex ? 'rgba(72, 219, 251, 0.2)' : 'var(--c-glass)'};
      border: 1px solid ${idx === currentStageIndex ? 'var(--c-blue)' : 'var(--c-glass-border)'};
      transition: all 0.2s;
    `;
    btn.addEventListener('click', () => {
      currentStageIndex = idx;
      renderStageList();
      renderEditor();
    });
    listEl.appendChild(btn);
  });
}

function renderEditor() {
  const area = document.getElementById('editor-area');
  const stages = localData[currentMode] || [];
  const stage = stages[currentStageIndex];

  if (!stage) {
    area.innerHTML = '<p style="color: #888;">ステージを作成してください</p>';
    return;
  }

  if (currentMode === 'dice-puzzle') {
    renderDicePuzzleEditor(area, stage);
  } else if (currentMode === 'robot') {
    renderRobotEditor(area, stage);
  } else if (currentMode === 'ball') {
    renderBallEditor(area, stage);
  } else {
    area.innerHTML = '<p>このモードのエディタは準備中です🚧</p>';
  }
}

function renderDicePuzzleEditor(area, stage) {
  // Sync missing defaults just in case
  if (!stage.mapData) stage.mapData = Array(6).fill().map(() => Array(6).fill(0));
  if (stage.startCol === undefined) stage.startCol = 0;
  if (stage.startRow === undefined) stage.startRow = 0;

  area.innerHTML = `
    <div style="width: 100%; max-width: 600px;">
      <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 20px;">
        <h2>
          名前: <input type="text" id="stage-name-input" value="${stage.name}" style="background: transparent; color: white; border: 1px solid var(--c-glass-border); font-size: 1.5rem; padding: 5px;">
        </h2>
        <button id="preview-btn" style="background: var(--c-blue); padding: 8px 16px; border-radius: var(--r-md); border:none; font-weight: bold; cursor: pointer; color: white;">▶ このステージをテストプレイ</button>
      </div>
      
      <p style="margin-bottom: 15px; color: #ADB5BD;">
        マウスクリックで変更: ⬛ 床 (0) → 🟪 パス (1) → 🚩 旗 (2)<br>
        <span style="color:var(--c-yellow);">※ スタート位置（サイコロの初期位置）は「S」で表示されます。shift+クリックでSを移動できます。</span>
      </p>

      <div id="grid-container" style="display: grid; grid-template-columns: repeat(6, 1fr); gap: 2px; background: var(--c-glass-border); padding: 2px; aspect-ratio: 1/1;">
      </div>
    </div>
  `;

  document.getElementById('stage-name-input').addEventListener('change', (e) => {
    stage.name = e.target.value;
    renderStageList();
  });

  document.getElementById('preview-btn').addEventListener('click', async () => {
    await saveStages(localData);
    window.location.hash = `${currentMode}:${currentStageIndex}`;
  });

  const gridContainer = document.getElementById('grid-container');

  for (let r = 0; r < 6; r++) {
    for (let c = 0; c < 6; c++) {
      const cellVal = stage.mapData[r]?.[c] || 0;
      const isStart = (stage.startRow === r && stage.startCol === c);

      const cell = document.createElement('div');

      // Determine coloring based on Isometric drawing rules
      let bgColor = '#1E272E'; // Floor (0)
      if (cellVal === 1) bgColor = 'rgba(255, 107, 138, 0.4)'; // Route
      if (cellVal === 2) bgColor = 'rgba(72, 219, 251, 0.4)'; // Flag
      if (isStart) bgColor = 'rgba(254, 202, 87, 0.5)'; // Start overrides color loosely

      cell.style.cssText = `
        background: ${bgColor};
        display: flex; align-items: center; justify-content: center;
        font-size: 1.5rem; font-weight: bold; cursor: pointer; user-select: none;
      `;

      if (isStart) cell.innerHTML = 'S';
      else if (cellVal === 2) cell.innerHTML = '🚩';

      cell.addEventListener('click', (e) => {
        if (e.shiftKey) {
          // Set new start position
          stage.startRow = r;
          stage.startCol = c;
        } else {
          // Cycle 0 -> 1 -> 2 -> 0
          stage.mapData[r][c] = (stage.mapData[r][c] + 1) % 3;
        }
        renderEditor(); // re-render grid
      });

      gridContainer.appendChild(cell);
    }
  }
}

function renderRobotEditor(area, stage) {
  if (!stage.gridSize) stage.gridSize = 10;
  if (!stage.stars) stage.stars = [];
  if (stage.startCol === undefined) stage.startCol = 0;
  if (stage.startRow === undefined) stage.startRow = 0;

  area.innerHTML = `
    <div style="width: 100%; max-width: 600px;">
      <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 20px;">
        <h2>
          名前: <input type="text" id="stage-name-input" value="${stage.name}" style="background: transparent; color: white; border: 1px solid var(--c-glass-border); font-size: 1.5rem; padding: 5px;">
        </h2>
        <button id="preview-btn" style="background: var(--c-blue); padding: 8px 16px; border-radius: var(--r-md); border:none; font-weight: bold; cursor: pointer; color: white;">▶ このステージをテストプレイ</button>
      </div>
      
      <p style="margin-bottom: 15px; color: #ADB5BD;">
        マウスクリックで星（⭐）を配置・削除します。<br>
        グリッドサイズ: <input type="number" id="grid-size-input" value="${stage.gridSize}" min="4" max="20" style="width: 60px; background: transparent; color: white; border: 1px solid var(--c-glass-border);">
      </p>

      <div id="grid-container" style="display: grid; grid-template-columns: repeat(${stage.gridSize}, 1fr); gap: 1px; background: var(--c-glass-border); padding: 1px; aspect-ratio: 1/1;">
      </div>
    </div>
  `;

  document.getElementById('stage-name-input').addEventListener('change', (e) => {
    stage.name = e.target.value;
    renderStageList();
  });

  document.getElementById('grid-size-input').addEventListener('change', (e) => {
    stage.gridSize = parseInt(e.target.value) || 10;
    // Strip out stars out of bounds
    stage.stars = stage.stars.filter(s => s.x < stage.gridSize && s.y < stage.gridSize);
    renderEditor();
  });

  document.getElementById('preview-btn').addEventListener('click', async () => {
    await saveStages(localData);
    window.location.hash = `${currentMode}:${currentStageIndex}`;
  });

  const gridContainer = document.getElementById('grid-container');
  const gs = stage.gridSize;

  // Y is inverted in robot.js (0 is bottom). We draw from visual top row to bottom row:
  for (let visualRow = 0; visualRow < gs; visualRow++) {
    for (let col = 0; col < gs; col++) {
      const row = gs - 1 - visualRow; // logical row (0 is bottom)
      const hasStar = stage.stars.some(s => s.x === col && s.y === row);
      const isStart = (stage.startCol === col && stage.startRow === row);

      const cell = document.createElement('div');
      cell.style.cssText = `
                background: #12103A;
                display: flex; align-items: center; justify-content: center;
                font-size: 1.2rem; cursor: pointer; user-select: none;
            `;
      if (isStart) cell.innerHTML = '🤖';
      else if (hasStar) cell.innerHTML = '⭐';

      cell.addEventListener('click', () => {
        if (hasStar) {
          stage.stars = stage.stars.filter(s => !(s.x === col && s.y === row));
        } else {
          stage.stars.push({ x: col, y: row });
        }
        renderEditor();
      });

      gridContainer.appendChild(cell);
    }
  }
}

function renderBallEditor(area, stage) {
  if (!stage.params) stage.params = { gravity: 1.0, restitution: 0.5, friction: 0.3 };
  if (!stage.width) stage.width = 600;
  if (!stage.height) stage.height = 420;
  if (!stage.goalInfo) stage.goalInfo = { x: 520, y: 390, w: 80, h: 30 };
  if (!stage.dropPoint) stage.dropPoint = { x: 100, y: 50 };
  if (!stage.obstacles) stage.obstacles = [
    { id: 'obs1', type: 'rect', x: 200, y: 150, w: 200, h: 12, angle: Math.PI * 0.15, render: { fillStyle: 'rgba(246, 211, 101, 0.6)' } },
    { id: 'obs2', type: 'rect', x: 400, y: 270, w: 180, h: 12, angle: -Math.PI * 0.12, render: { fillStyle: 'rgba(246, 211, 101, 0.6)' } },
    { id: 'obs3', type: 'rect', x: 250, y: 360, w: 120, h: 12, angle: 0, render: { fillStyle: 'rgba(255,255,255,0.12)' } }
  ];

  area.innerHTML = `
    <div style="width: 100%; max-width: 800px;">
      <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 20px;">
        <h2>
          名前: <input type="text" id="stage-name-input" value="${stage.name}" style="background: transparent; color: white; border: 1px solid var(--c-glass-border); font-size: 1.5rem; padding: 5px;">
        </h2>
        <button id="preview-btn" style="background: var(--c-blue); padding: 8px 16px; border-radius: var(--r-md); border:none; font-weight: bold; cursor: pointer; color: white;">▶ このステージをテストプレイ</button>
      </div>
      
      <div style="display: flex; gap: 20px;">
        <!-- Canvas Area -->
        <div style="flex: 1;">
            <p style="color: #ADB5BD; font-size: 0.9rem; margin-bottom: 10px;">
                マウスでドラッグして移動。アイテムを選択すると右側に設定が出ます。
            </p>
            <canvas id="ball-editor-canvas" width="${stage.width}" height="${stage.height}" style="background: #12103A; border: 2px solid var(--c-glass-border); border-radius: var(--r-md); cursor: crosshair;"></canvas>
            
            <div style="margin-top: 15px; display: flex; gap: 10px;">
                <button id="add-wall-btn" style="padding: 6px 12px; border-radius: var(--r-sm); background: var(--c-glass); border: 1px solid var(--c-glass-border); color: white;">+ 壁の追加</button>
                <button id="add-bumper-btn" style="padding: 6px 12px; border-radius: var(--r-sm); background: var(--c-glass); border: 1px solid var(--c-glass-border); color: white;">+ バンパーの追加</button>
            </div>
        </div>

        <!-- Sidebar Config -->
        <div style="width: 280px; background: var(--c-glass); padding: 15px; border-radius: var(--r-md); border: 1px solid var(--c-glass-border); display: flex; flex-direction: column;">
            <h3 style="color: var(--c-rose); margin-bottom: 15px;">🌍 物理パラメータ</h3>
            <div style="margin-bottom: 10px;">
                <label>じゅうりょく</label>
                <input type="range" id="param-gravity" min="0" max="3" step="0.1" value="${stage.params.gravity}" style="width: 100%;">
                <div style="text-align: right; color: #aaa;" id="val-gravity">${stage.params.gravity}</div>
            </div>
            <div style="margin-bottom: 10px;">
                <label>はねかえり</label>
                <input type="range" id="param-restitution" min="0" max="1" step="0.1" value="${stage.params.restitution}" style="width: 100%;">
                <div style="text-align: right; color: #aaa;" id="val-restitution">${stage.params.restitution}</div>
            </div>
            <div style="margin-bottom: 15px;">
                <label>まさつ</label>
                <input type="range" id="param-friction" min="0" max="1" step="0.1" value="${stage.params.friction}" style="width: 100%;">
                <div style="text-align: right; color: #aaa;" id="val-friction">${stage.params.friction}</div>
            </div>

            <hr style="border: 0; border-top: 1px solid rgba(255,255,255,0.1); margin: 15px 0;">
            
            <h3 style="color: var(--c-yellow); margin-bottom: 15px;">🖱 選択中のアイテム</h3>
            <div id="selection-panel" style="color: #aaa; font-size: 0.9rem;">
                キャンバスの要素をクリックしてください。
            </div>
        </div>
      </div>
    </div>
  `;

  document.getElementById('stage-name-input').addEventListener('change', (e) => {
    stage.name = e.target.value;
    renderStageList();
  });

  ['gravity', 'restitution', 'friction'].forEach(param => {
    document.getElementById(`param-${param}`).addEventListener('input', (e) => {
      const val = parseFloat(e.target.value);
      stage.params[param] = val;
      document.getElementById(`val-${param}`).textContent = val.toFixed(1);
    });
  });

  document.getElementById('preview-btn').addEventListener('click', async () => {
    await saveStages(localData);
    window.location.hash = `${currentMode}:${currentStageIndex}`;
  });

  // --- HTML5 Canvas Interactive Editor Engine ---
  const canvas = document.getElementById('ball-editor-canvas');
  const ctx = canvas.getContext('2d');

  let selectedId = null; // 'goal', 'drop', or obstacle id
  let isDragging = false;
  let dragOffset = { x: 0, y: 0 };

  const selectPanel = document.getElementById('selection-panel');

  function updateSelectionPanel() {
    if (!selectedId) {
      selectPanel.innerHTML = 'キャンバスの要素をクリックしてください。';
      return;
    }

    if (selectedId === 'goal') {
      selectPanel.innerHTML = `
            <strong>🚩 ゴール</strong><br><br>
            幅: <input type="number" id="sel-w" value="${stage.goalInfo.w}" style="width: 60px;">
            高さ: <input type="number" id="sel-h" value="${stage.goalInfo.h}" style="width: 60px;">
          `;
      document.getElementById('sel-w').onchange = e => { stage.goalInfo.w = parseFloat(e.target.value); draw(); };
      document.getElementById('sel-h').onchange = e => { stage.goalInfo.h = parseFloat(e.target.value); draw(); };
    }
    else if (selectedId === 'drop') {
      selectPanel.innerHTML = `<strong>👇 初期落下位置</strong><br><br>ボールが落ちる起点です。`;
    }
    else {
      const obs = stage.obstacles.find(o => o.id === selectedId);
      if (!obs) return;

      let controls = `<strong>🧱 オブジェクト (${obs.type})</strong><br><br>`;
      controls += `角度: <input type="range" id="sel-angle" min="-180" max="180" value="${(obs.angle || 0) * 180 / Math.PI}" style="width:100%;"><br>`;
      if (obs.type === 'rect') {
        controls += `幅: <input type="number" id="sel-w" value="${obs.w}" style="width: 60px;"> `;
        controls += `高さ: <input type="number" id="sel-h" value="${obs.h}" style="width: 60px;"><br>`;
      } else {
        controls += `半径: <input type="number" id="sel-r" value="${obs.r}" style="width: 60px;"><br>`;
      }
      controls += `<br><button id="sel-delete" style="background: var(--c-rose); color: white; padding: 5px; border-radius: 4px; border:none; width: 100%; cursor: pointer;">🗑 削除</button>`;

      selectPanel.innerHTML = controls;

      document.getElementById('sel-angle').oninput = e => { obs.angle = parseFloat(e.target.value) * Math.PI / 180; draw(); };
      if (obs.type === 'rect') {
        document.getElementById('sel-w').onchange = e => { obs.w = parseFloat(e.target.value); draw(); };
        document.getElementById('sel-h').onchange = e => { obs.h = parseFloat(e.target.value); draw(); };
      } else {
        document.getElementById('sel-r').onchange = e => { obs.r = parseFloat(e.target.value); draw(); };
      }
      document.getElementById('sel-delete').onclick = () => {
        stage.obstacles = stage.obstacles.filter(o => o.id !== selectedId);
        selectedId = null;
        updateSelectionPanel();
        draw();
      };
    }
  }

  function draw() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // Draw obstacles
    stage.obstacles.forEach(o => {
      ctx.save();
      ctx.translate(o.x, o.y);
      ctx.rotate(o.angle || 0);

      ctx.fillStyle = o.render.fillStyle || 'white';
      ctx.strokeStyle = selectedId === o.id ? 'yellow' : (o.render.strokeStyle || 'transparent');
      ctx.lineWidth = selectedId === o.id ? 4 : 2;

      ctx.beginPath();
      if (o.type === 'rect') {
        ctx.rect(-o.w / 2, -o.h / 2, o.w, o.h);
      } else if (o.type === 'circle') {
        ctx.arc(0, 0, o.r, 0, Math.PI * 2);
      }
      ctx.fill();
      if (ctx.strokeStyle !== 'transparent') ctx.stroke();
      ctx.restore();
    });

    // Draw Goal
    ctx.save();
    const g = stage.goalInfo;
    ctx.fillStyle = 'rgba(46, 213, 115, 0.2)';
    ctx.strokeStyle = selectedId === 'goal' ? 'yellow' : '#2ED573';
    ctx.lineWidth = selectedId === 'goal' ? 4 : 2;
    ctx.translate(g.x, g.y);
    ctx.fillRect(-g.w / 2, -g.h / 2, g.w, g.h);
    ctx.strokeRect(-g.w / 2, -g.h / 2, g.w, g.h);
    ctx.fillStyle = '#2ED573'; ctx.font = "bold 13px 'Zen Maru Gothic'"; ctx.textAlign = 'center'; ctx.fillText('⭐ ゴール', 0, 5);
    ctx.restore();

    // Draw Drop Point
    ctx.save();
    const d = stage.dropPoint;
    ctx.fillStyle = 'rgba(72, 219, 251, 0.6)';
    ctx.strokeStyle = selectedId === 'drop' ? 'yellow' : 'rgba(255, 107, 138, 0.8)';
    ctx.lineWidth = selectedId === 'drop' ? 4 : 2;
    ctx.beginPath(); ctx.arc(d.x, d.y, 16, 0, Math.PI * 2);
    ctx.setLineDash([4, 4]); ctx.stroke(); ctx.setLineDash([]);
    ctx.font = "bold 11px 'Zen Maru Gothic'"; ctx.textAlign = 'center'; ctx.fillText('↓ ここから', d.x, d.y - 20);
    ctx.restore();
  }

  function getTargetUnderMouse(x, y) {
    const dist = (x1, y1, x2, y2) => Math.hypot(x2 - x1, y2 - y1);

    // 1. Check drop point
    if (dist(x, y, stage.dropPoint.x, stage.dropPoint.y) < 20) return 'drop';

    // 2. Check Goal
    const g = stage.goalInfo;
    if (Math.abs(x - g.x) < g.w / 2 && Math.abs(y - g.y) < g.h / 2) return 'goal';

    // 3. Check obstacles (reverse order for top-first)
    for (let i = stage.obstacles.length - 1; i >= 0; i--) {
      const o = stage.obstacles[i];
      // Simple rough bounding box for selection, ignoring rotation for simplicity 
      // (It's an admin tool, loose click boundaries are fine)
      if (o.type === 'rect') {
        const maxDim = Math.max(o.w, o.h);
        if (Math.abs(x - o.x) < maxDim / 2 + 5 && Math.abs(y - o.y) < maxDim / 2 + 5) return o.id;
      } else {
        if (dist(x, y, o.x, o.y) < o.r + 5) return o.id;
      }
    }
    return null;
  }

  canvas.addEventListener('mousedown', (e) => {
    const rect = canvas.getBoundingClientRect();
    const mx = e.clientX - rect.left;
    const my = e.clientY - rect.top;

    const target = getTargetUnderMouse(mx, my);
    selectedId = target;
    updateSelectionPanel();
    draw();

    if (target) {
      isDragging = true;
      if (target === 'drop') { dragOffset = { x: stage.dropPoint.x - mx, y: stage.dropPoint.y - my }; }
      else if (target === 'goal') { dragOffset = { x: stage.goalInfo.x - mx, y: stage.goalInfo.y - my }; }
      else {
        const o = stage.obstacles.find(ob => ob.id === target);
        dragOffset = { x: o.x - mx, y: o.y - my };
      }
    }
  });

  window.addEventListener('mousemove', (e) => {
    if (!isDragging) return;
    const rect = canvas.getBoundingClientRect();
    const mx = e.clientX - rect.left;
    const my = e.clientY - rect.top;

    if (selectedId === 'drop') {
      stage.dropPoint.x = mx + dragOffset.x;
      stage.dropPoint.y = my + dragOffset.y;
    } else if (selectedId === 'goal') {
      stage.goalInfo.x = mx + dragOffset.x;
      stage.goalInfo.y = my + dragOffset.y;
    } else {
      const o = stage.obstacles.find(ob => ob.id === selectedId);
      if (o) {
        o.x = mx + dragOffset.x;
        o.y = my + dragOffset.y;
      }
    }
    draw();
  });

  window.addEventListener('mouseup', () => { isDragging = false; });

  document.getElementById('add-wall-btn').onclick = () => {
    stage.obstacles.push({
      id: 'obs_' + Date.now(), type: 'rect',
      x: canvas.width / 2, y: canvas.height / 2, w: 150, h: 20, angle: 0,
      render: { fillStyle: 'rgba(255,255,255,0.2)' }
    });
    draw();
  };

  document.getElementById('add-bumper-btn').onclick = () => {
    stage.obstacles.push({
      id: 'obs_' + Date.now(), type: 'circle',
      x: canvas.width / 2, y: canvas.height / 2, r: 25, restitution: 1.5,
      render: { fillStyle: 'rgba(255, 107, 138, 0.5)', strokeStyle: '#FF6B8A' }
    });
    draw();
  };

  draw();
}
