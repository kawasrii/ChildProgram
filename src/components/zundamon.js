// zundamon.js — Zundamon character navigator UI + voice

import { speak, getText } from '../engine/voice.js';

let speechBubbleEl = null;
let zundamonImgEl = null;
let currentAnimInterval = null;

/**
 * Create the Zundamon bottom bar section
 */
export function createZundamonBar(container) {
    const bar = document.createElement('div');
    bar.className = 'bottom-bar';
    bar.innerHTML = `
    <div class="zundamon-area">
      <img src="images/zundamon.png" alt="ずんだもん" class="zundamon-img" id="zundamon-img">
      <div class="speech-bubble" id="speech-bubble">
        よろしくなのだ！
      </div>
    </div>
    <div class="control-buttons" id="control-buttons">
      <button class="btn btn-run" id="btn-run">▶ じっこう</button>
      <button class="btn btn-reset" id="btn-reset">🔄 リセット</button>
    </div>
  `;
    container.appendChild(bar);

    speechBubbleEl = bar.querySelector('#speech-bubble');
    zundamonImgEl = bar.querySelector('#zundamon-img');

    return bar;
}

/**
 * Say a voice line (text + audio)
 */
export function say(lineId) {
    const text = speak(lineId);
    if (speechBubbleEl && text) {
        // Animate text typing effect
        animateText(text);
        // Bounce zundamon
        bounceZundamon();
    }
    return text;
}

/**
 * Set speech bubble text directly
 */
export function setText(text) {
    if (speechBubbleEl) {
        speechBubbleEl.textContent = text;
        bounceZundamon();
    }
}

/**
 * Animate text appearing character by character
 */
function animateText(text) {
    if (!speechBubbleEl) return;
    // Clear any previous animation
    if (currentAnimInterval) {
        clearInterval(currentAnimInterval);
        currentAnimInterval = null;
    }
    speechBubbleEl.textContent = '';
    let i = 0;
    currentAnimInterval = setInterval(() => {
        if (i < text.length) {
            speechBubbleEl.textContent += text[i];
            i++;
        } else {
            clearInterval(currentAnimInterval);
            currentAnimInterval = null;
        }
    }, 50);
}

/**
 * Bounce animation for zundamon
 */
function bounceZundamon() {
    if (!zundamonImgEl) return;
    zundamonImgEl.style.animation = 'none';
    void zundamonImgEl.offsetHeight; // force reflow
    zundamonImgEl.style.animation = 'zundaBounce 0.5s ease-out 3';
    setTimeout(() => {
        zundamonImgEl.style.animation = 'zundaBounce 2s ease-in-out infinite';
    }, 1500);
}

/**
 * Get the run button
 */
export function getRunButton(container) {
    return container.querySelector('#btn-run');
}

/**
 * Get the reset button
 */
export function getResetButton(container) {
    return container.querySelector('#btn-reset');
}
