import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { Readable } from 'stream';
import { finished } from 'stream/promises';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const VOICE_LINES = {
    home_greeting: 'あそびたいステージをえらぶのだ！',
    dice_intro: 'サイコロをなげるプログラムをつくるのだ！',
    dice_run: 'じっこうするのだ！',
    dice_result_1: '1がでたのだ！',
    dice_result_2: '2がでたのだ！',
    dice_result_3: '3がでたのだ！',
    dice_result_4: '4がでたのだ！',
    dice_result_5: '5がでたのだ！',
    dice_result_6: '6がでたのだ！すごいのだ！',
    dice_add_block: 'ブロックをおいてみるのだ！',
    robot_intro: 'ロボットをうごかしてえをかくのだ！',
    robot_run: 'ロボットがうごくのだ！',
    robot_clear: 'ぜんぶクリアしたのだ！すごいのだ！',
    robot_add_block: 'すすむほうこうをえらぶのだ！',
    ball_intro: 'ボールをころがしてゴールをめざすのだ！',
    ball_goal: 'ゴールしたのだ！やったのだ！',
    ball_try: 'パラメータをかえてためしてみるのだ！',
};

const SPEAKER_ID = 3; // ずんだもん（ノーマル）
const OUTPUT_DIR = path.resolve(__dirname, '../public/audio');

if (!fs.existsSync(OUTPUT_DIR)) {
    fs.mkdirSync(OUTPUT_DIR, { recursive: true });
}

async function sleep(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
}

async function checkAudioStatus(statusUrl) {
    while (true) {
        const res = await fetch(statusUrl);
        const status = await res.json();
        if (status.isAudioReady) return true;
        await sleep(2000);
    }
}

async function downloadFile(url, dest) {
    const res = await fetch(url);
    const fileStream = fs.createWriteStream(dest, { flags: 'wx' });
    await finished(Readable.fromWeb(res.body).pipe(fileStream));
}

async function generateVoice(id, text) {
    const destPath = path.join(OUTPUT_DIR, `${id}.mp3`);
    // Already exists constraint
    if (fs.existsSync(destPath) && fs.statSync(destPath).size > 1000) {
        console.log(`[${id}] Already exists, skipping.`);
        return true;
    }

    const encodedText = encodeURIComponent(text);
    const synthUrl = `https://api.tts.quest/v3/voicevox/synthesis?text=${encodedText}&speaker=${SPEAKER_ID}`;

    try {
        console.log(`[${id}] Requesting generation for: "${text}"`);
        const res = await fetch(synthUrl);
        const data = await res.json();

        if (data.success) {
            console.log(`[${id}] Waiting for audio API...`);
            await checkAudioStatus(data.audioStatusUrl);

            if (fs.existsSync(destPath)) fs.unlinkSync(destPath);

            console.log(`[${id}] Downloading MP3...`);
            await downloadFile(data.mp3StreamingUrl, destPath);
            console.log(`[${id}] Successfully saved to ${id}.mp3`);
            return true;
        } else {
            console.error(`[${id}] Failed to generate:`, data);
            if (data.errorMessage === 429) {
                console.log('Rate limited. Waiting 10 seconds...');
                await sleep(10000);
            }
            return false;
        }
    } catch (error) {
        console.error(`[${id}] API Error:`, error);
        return false;
    }
}

async function main() {
    for (const [id, text] of Object.entries(VOICE_LINES)) {
        let success = false;
        let attempts = 0;
        while (!success && attempts < 3) {
            success = await generateVoice(id, text);
            if (!success) {
                attempts++;
                await sleep(5000);
            }
        }
        await sleep(3000); // 3s delay to respect TTS rate limit
    }
    console.log('🎉 All voice generation completed!');
}

main();
