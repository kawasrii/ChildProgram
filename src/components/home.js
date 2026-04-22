// home.js — Home screen with stage selection cards

import { say } from '../components/zundamon.js';

/**
 * Create the home screen
 */
export function createHomeScreen(app, onStageSelect) {
  const screen = document.createElement('div');
  screen.className = 'screen home-screen active';
  screen.id = 'home-screen';

  screen.innerHTML = `
    <h1 class="home-title">🌈 プログラミングたいけん！</h1>
    <div class="stage-cards">
      <div class="stage-card" data-stage="dice" id="card-dice">
        <span class="emoji">🎲</span>
        <span class="card-title">サイコロ コロコロ</span>
        <span class="card-desc">サイコロをなげるプログラムをつくろう！</span>
      </div>
      <div class="stage-card" data-stage="robot" id="card-robot">
        <span class="emoji">🤖</span>
        <span class="card-title">おえかき ロボ</span>
        <span class="card-desc">ロボットをうごかして えをかこう！</span>
      </div>
      <div class="stage-card" data-stage="ball" id="card-ball">
        <span class="emoji">⚽</span>
        <span class="card-title">ボールで あそぼう</span>
        <span class="card-desc">ボールをころがして ゴールをめざそう！</span>
      </div>
      <div class="stage-card" data-stage="dice-puzzle" id="card-dice-puzzle">
        <span class="emoji">🧊</span>
        <span class="card-title">サイコロ パズル</span>
        <span class="card-desc">マスをすすんで 旗をめざし、出目をあてよう！</span>
      </div>
    </div>
    <div class="bottom-bar" style="position: absolute; bottom: 0; left: 0; right: 0;">
      <div class="zundamon-area">
        <img src="images/zundamon.png" alt="ずんだもん" class="zundamon-img" id="home-zundamon">
        <div class="speech-bubble" id="home-speech">
          あそびたい ステージを えらぶのだ！
        </div>
      </div>
    </div>
  `;

  // Card click handlers
  const cards = screen.querySelectorAll('.stage-card');
  cards.forEach(card => {
    card.addEventListener('click', () => {
      const stage = card.dataset.stage;
      // Click animation
      card.style.transform = 'scale(0.95)';
      setTimeout(() => {
        card.style.transform = '';
        onStageSelect(stage);
      }, 150);
    });
  });

  // Hover speech
  const homeSpeech = screen.querySelector('#home-speech');
  const stageDescriptions = {
    dice: 'サイコロをなげて あそぶのだ！',
    robot: 'ロボットと おえかき するのだ！',
    ball: 'ボールを ころがすのだ！',
  };

  cards.forEach(card => {
    card.addEventListener('mouseenter', () => {
      const stage = card.dataset.stage;
      homeSpeech.textContent = stageDescriptions[stage];
    });
    card.addEventListener('mouseleave', () => {
      homeSpeech.textContent = 'あそびたい ステージを えらぶのだ！';
    });
  });

  app.appendChild(screen);
  return screen;
}
