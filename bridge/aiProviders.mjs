import { spawn } from 'node:child_process';
import { promises as fs } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import crypto from 'node:crypto';

const IS_WINDOWS = process.platform === 'win32';

const BEAN_RECOGNITION_PROMPT = `你是一位精品咖啡師。請仔細閱讀這張咖啡豆包裝照片上的所有文字資訊，並只回傳一個純 JSON 物件（不要加上 markdown 程式碼區塊、不要加任何前後說明文字）。
欄位格式如下，若包裝上沒有該資訊請省略該欄位：
{
  "name": "完整豆名（繁體中文優先，可保留英文原名）",
  "roaster": "烘焙商 / 咖啡廳名稱",
  "origin": "產國（例如：衣索比亞、哥倫比亞、肯亞、巴拿馬）",
  "region": "產區或莊園",
  "variety": "品種（例如：Geisha, Bourbon, SL28）",
  "process": "處理法，請盡量對應：水洗、日曬、蜜處理、厭氧發酵、特殊處理、濕刨法",
  "roastLevel": "烘焙度，請對應其中之一：極淺焙、淺焙、淺中焙、中焙、中深焙、深焙",
  "roastDate": "烘豆日期 YYYY-MM-DD（若有印日期）",
  "weightGrams": 227,
  "officialNotes": ["風味關鍵字1", "風味關鍵字2"]
}`;

function runCommand(cmd, args, options = {}) {
  return new Promise((resolve, reject) => {
    const child = spawn(cmd, args, {
      cwd: options.cwd || process.cwd(),
      env: { ...process.env, ...options.env },
      shell: IS_WINDOWS,
      windowsHide: true,
      stdio: ['ignore', 'pipe', 'pipe'],
    });

    let stdout = '';
    let stderr = '';
    let settled = false;

    const timeoutMs = options.timeoutMs ?? 90000;
    const timer = setTimeout(() => {
      if (!settled) {
        settled = true;
        child.kill();
        reject(new Error(`${cmd} 執行逾時 (${Math.round(timeoutMs / 1000)}s)`));
      }
    }, timeoutMs);

    child.stdout.on('data', (chunk) => {
      stdout += chunk.toString('utf8');
    });
    child.stderr.on('data', (chunk) => {
      stderr += chunk.toString('utf8');
    });

    child.on('error', (err) => {
      if (!settled) {
        settled = true;
        clearTimeout(timer);
        reject(err);
      }
    });

    child.on('close', (code) => {
      if (!settled) {
        settled = true;
        clearTimeout(timer);
        resolve({ code: code ?? 1, stdout, stderr });
      }
    });
  });
}

async function isBinaryAvailable(binary) {
  const probeCmd = IS_WINDOWS ? 'where' : 'which';
  try {
    const res = await runCommand(probeCmd, [binary], { timeoutMs: 4000 });
    return res.code === 0 && res.stdout.trim().length > 0;
  } catch {
    return false;
  }
}

export async function detectAvailableProviders() {
  const [claude, gemini, codex] = await Promise.all([
    isBinaryAvailable('claude'),
    isBinaryAvailable('gemini'),
    isBinaryAvailable('codex'),
  ]);

  const recommended = claude
    ? 'claude'
    : gemini
    ? 'gemini'
    : codex
    ? 'codex'
    : null;

  return { claude, gemini, codex, recommended };
}

function extractJsonObject(rawText) {
  const cleaned = rawText
    .replace(/```json\s*/gi, '')
    .replace(/```\s*/g, '')
    .trim();

  const firstBrace = cleaned.indexOf('{');
  const lastBrace = cleaned.lastIndexOf('}');
  if (firstBrace === -1 || lastBrace === -1 || lastBrace <= firstBrace) {
    throw new Error('AI 回傳內容不含有效 JSON');
  }

  const candidate = cleaned.slice(firstBrace, lastBrace + 1);
  return JSON.parse(candidate);
}

function extFromMime(mime) {
  if (mime.includes('png')) return 'png';
  if (mime.includes('webp')) return 'webp';
  return 'jpg';
}

export async function recognizeBeanViaCli({ imageDataUrl, provider = 'auto' }) {
  if (!imageDataUrl || typeof imageDataUrl !== 'string') {
    throw new Error('缺少圖片資料');
  }

  const match = imageDataUrl.match(/^data:(image\/[a-zA-Z0-9.+-]+);base64,(.+)$/);
  if (!match) {
    throw new Error('圖片資料格式不正確');
  }

  const available = await detectAvailableProviders();
  let chosen = provider === 'auto' ? available.recommended : provider;

  if (!chosen) {
    throw new Error(
      '本機未偵測到可用的 AI CLI（請先安裝並登入 claude、gemini 或 codex CLI）'
    );
  }
  if (!available[chosen]) {
    throw new Error(
      `本機找不到 ${chosen} 指令，請確認已安裝並加入系統 PATH`
    );
  }

  const mimeType = match[1];
  const base64Data = match[2];
  const ext = extFromMime(mimeType);
  const tmpFile = path.join(
    os.tmpdir(),
    `brev-bean-${crypto.randomUUID()}.${ext}`
  );

  await fs.writeFile(tmpFile, Buffer.from(base64Data, 'base64'));

  try {
    let result;

    if (chosen === 'claude') {
      const prompt = `請使用 Read 工具讀取圖片檔案 "${tmpFile}"，${BEAN_RECOGNITION_PROMPT}`;
      result = await runCommand(
        'claude',
        [
          '-p',
          prompt,
          '--allowedTools',
          'Read',
          '--output-format',
          'text',
          '--no-session-persistence',
        ],
        { cwd: os.tmpdir(), timeoutMs: 90000 }
      );
    } else if (chosen === 'gemini') {
      const prompt = `@${tmpFile} ${BEAN_RECOGNITION_PROMPT}`;
      result = await runCommand('gemini', ['-p', prompt], {
        cwd: os.tmpdir(),
        timeoutMs: 90000,
      });
    } else if (chosen === 'codex') {
      result = await runCommand(
        'codex',
        ['exec', '-i', tmpFile, BEAN_RECOGNITION_PROMPT],
        { cwd: os.tmpdir(), timeoutMs: 90000 }
      );
    } else {
      throw new Error(`不支援的供應商：${chosen}`);
    }

    if (result.code !== 0) {
      const detail = (result.stderr || result.stdout || '').trim().slice(0, 240);
      throw new Error(
        `${chosen} CLI 執行失敗 (exit ${result.code})${detail ? `: ${detail}` : ''}`
      );
    }

    const fields = extractJsonObject(result.stdout);
    return { provider: chosen, fields };
  } finally {
    // Always delete temp photo immediately — never persist bean photos
    await fs.unlink(tmpFile).catch(() => {});
  }
}
