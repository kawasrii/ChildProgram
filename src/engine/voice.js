// voice.js — Pre-generated VOICEVOX audio playback manager
// セリフID → MP3ファイルのマッピングと再生制御

const VOICE_LINES = {
  // ホーム
  home_greeting: { text: 'あそびたいステージをえらぶのだ！', file: 'audio/home_greeting.mp3' },

  // サイコロ
  dice_intro: { text: 'サイコロをなげるプログラムをつくるのだ！', file: 'audio/dice_intro.mp3' },
  dice_run: { text: 'じっこうするのだ！', file: 'audio/dice_run.mp3' },
  dice_result_1: { text: '1がでたのだ！', file: 'audio/dice_result_1.mp3' },
  dice_result_2: { text: '2がでたのだ！', file: 'audio/dice_result_2.mp3' },
  dice_result_3: { text: '3がでたのだ！', file: 'audio/dice_result_3.mp3' },
  dice_result_4: { text: '4がでたのだ！', file: 'audio/dice_result_4.mp3' },
  dice_result_5: { text: '5がでたのだ！', file: 'audio/dice_result_5.mp3' },
  dice_result_6: { text: '6がでたのだ！すごいのだ！', file: 'audio/dice_result_6.mp3' },
  dice_add_block: { text: 'ブロックをおいてみるのだ！', file: 'audio/dice_add_block.mp3' },

  // おえかきロボ
  robot_intro: { text: 'ロボットをうごかしてえをかくのだ！', file: 'audio/robot_intro.mp3' },
  robot_run: { text: 'ロボットがうごくのだ！', file: 'audio/robot_run.mp3' },
  robot_clear: { text: 'ぜんぶクリアしたのだ！すごいのだ！', file: 'audio/robot_clear.mp3' },
  robot_add_block: { text: 'すすむほうこうをえらぶのだ！', file: 'audio/robot_add_block.mp3' },

  // ボール
  ball_intro: { text: 'ボールをころがしてゴールをめざすのだ！', file: 'audio/ball_intro.mp3' },
  ball_goal: { text: 'ゴールしたのだ！やったのだ！', file: 'audio/ball_goal.mp3' },
  ball_try: { text: 'パラメータをかえてためしてみるのだ！', file: 'audio/ball_try.mp3' },
};

let currentAudio = null;

/**
 * Play a pre-generated voice line by ID
 * Falls back to text display only if audio file not found
 */
export function speak(lineId) {
  const line = VOICE_LINES[lineId];
  if (!line) return '';

  // Stop current audio
  if (currentAudio) {
    currentAudio.pause();
    currentAudio.currentTime = 0;
    currentAudio = null;
  }

  // Always create a fresh Audio instance to avoid browser caching/state issues
  try {
    const audio = new Audio(line.file);
    audio.volume = 1.0;
    currentAudio = audio;
    audio.play().catch(() => {
      console.log(`[Voice] Audio not found: ${line.file} — text only mode`);
    });
  } catch (e) {
    console.log(`[Voice] Audio error: ${e.message}`);
  }

  return line.text;
}

/**
 * Get text for a voice line without playing audio
 */
export function getText(lineId) {
  return VOICE_LINES[lineId]?.text || '';
}

/**
 * Stop any currently playing audio
 */
export function stopAudio() {
  if (currentAudio) {
    currentAudio.pause();
    currentAudio.currentTime = 0;
    currentAudio = null;
  }
}

/**
 * Preload audio files for a stage (pre-fetch for faster playback)
 */
export function preloadStage(stagePrefix) {
  Object.entries(VOICE_LINES).forEach(([id, line]) => {
    if (id.startsWith(stagePrefix)) {
      // Trigger a fetch to warm the browser cache
      fetch(line.file).catch(() => { });
    }
  });
}
