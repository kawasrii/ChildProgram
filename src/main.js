// main.js — SPA Router & App Entry Point

import { createHomeScreen } from './components/home.js';
import { initDiceStage } from './stages/dice.js';
import { initRobotStage } from './stages/robot.js';
import { initBallStage } from './stages/ball.js';
import { initDicePuzzleStage } from './stages/dice-puzzle.js';
import { initAdminPage } from './components/admin.js';
import { stopAudio, preloadStage } from './engine/voice.js';
import { fetchStages, getStages } from './engine/data.js';

const app = document.getElementById('app');
let currentCleanup = null;

/**
 * Initialize the app
 */
async function init() {
    await fetchStages();

    createBackgroundOrbs();
    const homeScreen = createHomeScreen(app, navigateToStage);

    const hashFull = window.location.hash.slice(1);
    const [hash] = hashFull.split(':');
    if (['dice', 'robot', 'ball', 'dice-puzzle', 'admin'].includes(hash)) {
        navigateToStage(hashFull);
    }
}

/**
 * Create animated background glow orbs
 */
function createBackgroundOrbs() {
    const container = document.getElementById('bg-particles');
    if (!container) return;

    const orbs = [
        { color: 'rgba(162, 155, 254, 0.3)', size: 300, x: 10, y: 20, delay: 0 },
        { color: 'rgba(255, 107, 138, 0.2)', size: 250, x: 70, y: 60, delay: 3 },
        { color: 'rgba(72, 219, 251, 0.15)', size: 350, x: 40, y: 80, delay: 6 },
        { color: 'rgba(46, 213, 115, 0.15)', size: 200, x: 85, y: 15, delay: 9 },
    ];

    orbs.forEach(o => {
        const el = document.createElement('div');
        el.className = 'bg-orb';
        el.style.cssText = `
      width: ${o.size}px; height: ${o.size}px;
      left: ${o.x}%; top: ${o.y}%;
      background: ${o.color};
      animation-delay: ${o.delay}s;
      animation-duration: ${12 + Math.random() * 6}s;
    `;
        container.appendChild(el);
    });
}

/**
 * Navigate to a stage
 */
function navigateToStage(stageRoute) {
    if (currentCleanup) { currentCleanup(); currentCleanup = null; }
    stopAudio();

    const [stageName, stageIndexStr] = stageRoute.split(':');
    const stageIndex = stageIndexStr ? parseInt(stageIndexStr, 10) : 0;

    const homeScreen = document.getElementById('home-screen');
    if (homeScreen) homeScreen.classList.remove('active');

    const prevStage = document.getElementById('stage-screen');
    if (prevStage) prevStage.remove();

    const stageScreen = document.createElement('div');
    stageScreen.className = 'screen stage-screen active';
    stageScreen.id = 'stage-screen';
    app.appendChild(stageScreen);

    preloadStage(stageName);

    const stages = getStages() || {};
    // Load config from the specified index if it exists
    const config = stages[stageName] && stages[stageName].length > stageIndex ? stages[stageName][stageIndex] : null;

    switch (stageName) {
        case 'dice': currentCleanup = initDiceStage(stageScreen, config); break;
        case 'robot': currentCleanup = initRobotStage(stageScreen, config); break;
        case 'ball': currentCleanup = initBallStage(stageScreen, config); break;
        case 'dice-puzzle': currentCleanup = initDicePuzzleStage(stageScreen, config); break;
        case 'admin': currentCleanup = initAdminPage(stageScreen); break;
    }

    const backBtn = stageScreen.querySelector('#back-btn');
    if (backBtn) backBtn.addEventListener('click', navigateHome);

    window.location.hash = stageRoute;
}

/**
 * Navigate back to home
 */
function navigateHome() {
    if (currentCleanup) { currentCleanup(); currentCleanup = null; }
    stopAudio();

    const stageScreen = document.getElementById('stage-screen');
    if (stageScreen) stageScreen.remove();

    const homeScreen = document.getElementById('home-screen');
    if (homeScreen) homeScreen.classList.add('active');

    window.location.hash = '';
}

/**
 * Show confetti celebration effect
 */
export function showConfetti() {
    const container = document.createElement('div');
    container.className = 'confetti-container';
    document.body.appendChild(container);

    const colors = ['#FF6B8A', '#2ED573', '#48DBFB', '#FECA57', '#A29BFE', '#FF9F43', '#54A0FF', '#FD79A8'];

    for (let i = 0; i < 80; i++) {
        const piece = document.createElement('div');
        piece.className = 'confetti-piece';
        piece.style.left = Math.random() * 100 + '%';
        piece.style.backgroundColor = colors[Math.floor(Math.random() * colors.length)];
        piece.style.animationDelay = Math.random() * 0.6 + 's';
        piece.style.animationDuration = (2 + Math.random() * 1.5) + 's';
        if (Math.random() > 0.5) piece.style.borderRadius = '50%';
        piece.style.width = (6 + Math.random() * 8) + 'px';
        piece.style.height = (6 + Math.random() * 8) + 'px';
        container.appendChild(piece);
    }

    setTimeout(() => container.remove(), 3500);
}

window.addEventListener('hashchange', () => {
    const hashFull = window.location.hash.slice(1);
    const [hash] = hashFull.split(':');
    if (!hash) navigateHome();
    else if (['dice', 'robot', 'ball', 'dice-puzzle', 'admin'].includes(hash)) navigateToStage(hashFull);
});

init();
