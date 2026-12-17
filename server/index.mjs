import express from 'express';
import cors from 'cors';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { existsSync } from 'node:fs';
import {
  getFullState,
  initDatabase,
  insertBean,
  insertBrew,
  insertEquipment,
  insertTemplate,
  pool,
  rowToBean,
  rowToBrew,
  rowToEquipment,
  rowToTemplate,
} from './db.mjs';
import {
  DEFAULT_EQUIPMENT,
  DEFAULT_SETTINGS,
  DEFAULT_TEMPLATES,
  buildSeedBeansAndBrews,
} from './seed.mjs';
import {
  detectAvailableProviders,
  recognizeBeanViaCli,
} from '../bridge/aiProviders.mjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const distDir = path.resolve(__dirname, '..', 'dist');

const PORT = Number(process.env.PORT || 8080);

const app = express();
app.use(cors({ origin: true }));
app.use(express.json({ limit: '15mb' }));

// Health check
app.get('/api/health', async (_req, res) => {
  try {
    await pool.query('SELECT 1');
    const providers = await detectAvailableProviders();
    res.json({ ok: true, db: 'connected', localProviders: providers });
  } catch (err) {
    res.status(500).json({
      ok: false,
      db: 'error',
      error: err instanceof Error ? err.message : 'DB error',
    });
  }
});

// Full state fetch
app.get('/api/state', async (_req, res) => {
  try {
    const state = await getFullState();
    res.json(state);
  } catch (err) {
    console.error('[GET /api/state]', err);
    res.status(500).json({ error: '無法讀取資料庫狀態' });
  }
});

// Beans CRUD
app.post('/api/beans', async (req, res) => {
  try {
    const b = {
      ...req.body,
      id: req.body.id || `bean-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      createdAt: req.body.createdAt || new Date().toISOString(),
    };
    await insertBean(pool, b);
    const { rows } = await pool.query('SELECT * FROM beans WHERE id = $1', [b.id]);
    res.status(201).json(rowToBean(rows[0]));
  } catch (err) {
    console.error('[POST /api/beans]', err);
    res.status(500).json({ error: '新增咖啡豆失敗' });
  }
});

app.patch('/api/beans/:id', async (req, res) => {
  try {
    const { rows } = await pool.query('SELECT * FROM beans WHERE id = $1', [req.params.id]);
    if (rows.length === 0) return res.status(404).json({ error: '找不到咖啡豆' });
    const merged = { ...rowToBean(rows[0]), ...req.body, id: req.params.id };
    await insertBean(pool, merged);
    const updated = await pool.query('SELECT * FROM beans WHERE id = $1', [req.params.id]);
    res.json(rowToBean(updated.rows[0]));
  } catch (err) {
    console.error('[PATCH /api/beans/:id]', err);
    res.status(500).json({ error: '更新咖啡豆失敗' });
  }
});

app.delete('/api/beans/:id', async (req, res) => {
  try {
    await pool.query('DELETE FROM beans WHERE id = $1', [req.params.id]);
    res.json({ ok: true });
  } catch (err) {
    console.error('[DELETE /api/beans/:id]', err);
    res.status(500).json({ error: '刪除咖啡豆失敗' });
  }
});

// Brews CRUD (transactional weight deduction)
app.post('/api/brews', async (req, res) => {
  const client = await pool.connect();
  try {
    const { deductBeanWeight = true, ...brewPayload } = req.body;
    const br = {
      ...brewPayload,
      id: brewPayload.id || `brew-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      brewedAt: brewPayload.brewedAt || new Date().toISOString(),
    };

    await client.query('BEGIN');
    await insertBrew(client, br);

    let updatedBean = null;
    if (deductBeanWeight && br.beanId) {
      const bRes = await client.query('SELECT * FROM beans WHERE id = $1 FOR UPDATE', [
        br.beanId,
      ]);
      if (bRes.rows.length > 0) {
        const current = rowToBean(bRes.rows[0]);
        const nextRemaining = Math.max(
          0,
          Number((current.remainingGrams - Number(br.coffeeGrams)).toFixed(1))
        );
        const nextArchived = nextRemaining === 0 ? true : current.archived;
        await client.query(
          'UPDATE beans SET remaining_grams = $1, archived = $2 WHERE id = $3',
          [nextRemaining, nextArchived, br.beanId]
        );
        const after = await client.query('SELECT * FROM beans WHERE id = $1', [br.beanId]);
        updatedBean = rowToBean(after.rows[0]);
      }
    }

    await client.query('COMMIT');
    const savedBrew = await pool.query('SELECT * FROM brews WHERE id = $1', [br.id]);
    res.status(201).json({ brew: rowToBrew(savedBrew.rows[0]), bean: updatedBean });
  } catch (err) {
    await client.query('ROLLBACK').catch(() => {});
    console.error('[POST /api/brews]', err);
    res.status(500).json({ error: '儲存沖煮紀錄失敗' });
  } finally {
    client.release();
  }
});

app.delete('/api/brews/:id', async (req, res) => {
  try {
    await pool.query('DELETE FROM brews WHERE id = $1', [req.params.id]);
    res.json({ ok: true });
  } catch (err) {
    console.error('[DELETE /api/brews/:id]', err);
    res.status(500).json({ error: '刪除沖煮紀錄失敗' });
  }
});

// Templates CRUD
app.post('/api/templates', async (req, res) => {
  try {
    const t = {
      ...req.body,
      id: req.body.id || `tpl-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    };
    await insertTemplate(pool, t);
    const { rows } = await pool.query('SELECT * FROM templates WHERE id = $1', [t.id]);
    res.status(201).json(rowToTemplate(rows[0]));
  } catch (err) {
    console.error('[POST /api/templates]', err);
    res.status(500).json({ error: '新增手法失敗' });
  }
});

app.patch('/api/templates/:id', async (req, res) => {
  try {
    const { rows } = await pool.query('SELECT * FROM templates WHERE id = $1', [
      req.params.id,
    ]);
    if (rows.length === 0) return res.status(404).json({ error: '找不到手法' });
    const merged = { ...rowToTemplate(rows[0]), ...req.body, id: req.params.id };
    await insertTemplate(pool, merged);
    const updated = await pool.query('SELECT * FROM templates WHERE id = $1', [
      req.params.id,
    ]);
    res.json(rowToTemplate(updated.rows[0]));
  } catch (err) {
    console.error('[PATCH /api/templates/:id]', err);
    res.status(500).json({ error: '更新手法失敗' });
  }
});

app.delete('/api/templates/:id', async (req, res) => {
  try {
    await pool.query('DELETE FROM templates WHERE id = $1', [req.params.id]);
    res.json({ ok: true });
  } catch (err) {
    console.error('[DELETE /api/templates/:id]', err);
    res.status(500).json({ error: '刪除手法失敗' });
  }
});

// Equipment CRUD
app.post('/api/equipment', async (req, res) => {
  try {
    const eq = {
      ...req.body,
      id: req.body.id || `eq-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    };
    await insertEquipment(pool, eq);
    const { rows } = await pool.query('SELECT * FROM equipment WHERE id = $1', [eq.id]);
    res.status(201).json(rowToEquipment(rows[0]));
  } catch (err) {
    console.error('[POST /api/equipment]', err);
    res.status(500).json({ error: '新增器具失敗' });
  }
});

app.delete('/api/equipment/:id', async (req, res) => {
  try {
    await pool.query('DELETE FROM equipment WHERE id = $1', [req.params.id]);
    res.json({ ok: true });
  } catch (err) {
    console.error('[DELETE /api/equipment/:id]', err);
    res.status(500).json({ error: '移除器具失敗' });
  }
});

// Settings
app.patch('/api/settings', async (req, res) => {
  try {
    const currentRes = await pool.query(
      `SELECT value FROM settings WHERE key = 'app_settings'`
    );
    const merged = {
      ...DEFAULT_SETTINGS,
      ...(currentRes.rows[0]?.value ?? {}),
      ...req.body,
    };
    await pool.query(
      `INSERT INTO settings (key, value) VALUES ('app_settings', $1::jsonb)
       ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value`,
      [JSON.stringify(merged)]
    );
    res.json(merged);
  } catch (err) {
    console.error('[PATCH /api/settings]', err);
    res.status(500).json({ error: '更新設定失敗' });
  }
});

// Bulk Import / Reset
app.post('/api/import', async (req, res) => {
  const client = await pool.connect();
  try {
    const payload = req.body;
    if (!payload || !Array.isArray(payload.beans) || !Array.isArray(payload.brews)) {
      return res.status(400).json({ error: '無效的 JSON 備份格式' });
    }
    await client.query('BEGIN');
    await client.query('DELETE FROM brews');
    await client.query('DELETE FROM beans');
    await client.query('DELETE FROM templates');
    await client.query('DELETE FROM equipment');

    for (const b of payload.beans) await insertBean(client, b);
    for (const br of payload.brews) await insertBrew(client, br);
    for (const t of payload.templates ?? DEFAULT_TEMPLATES) await insertTemplate(client, t);
    for (const eq of payload.equipment ?? DEFAULT_EQUIPMENT) await insertEquipment(client, eq);
    if (payload.settings) {
      await client.query(
        `INSERT INTO settings (key, value) VALUES ('app_settings', $1::jsonb)
         ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value`,
        [JSON.stringify({ ...DEFAULT_SETTINGS, ...payload.settings })]
      );
    }
    await client.query('COMMIT');
    res.json(await getFullState());
  } catch (err) {
    await client.query('ROLLBACK').catch(() => {});
    console.error('[POST /api/import]', err);
    res.status(500).json({ error: '匯入資料失敗' });
  } finally {
    client.release();
  }
});

app.post('/api/reset/empty', async (_req, res) => {
  try {
    await pool.query('DELETE FROM brews');
    await pool.query('DELETE FROM beans');
    res.json(await getFullState());
  } catch (err) {
    console.error('[POST /api/reset/empty]', err);
    res.status(500).json({ error: '清空資料失敗' });
  }
});

app.post('/api/reset/seed', async (_req, res) => {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    await client.query('DELETE FROM brews');
    await client.query('DELETE FROM beans');
    await client.query('DELETE FROM templates');
    await client.query('DELETE FROM equipment');
    const { beans, brews } = buildSeedBeansAndBrews();
    for (const b of beans) await insertBean(client, b);
    for (const br of brews) await insertBrew(client, br);
    for (const t of DEFAULT_TEMPLATES) await insertTemplate(client, t);
    for (const eq of DEFAULT_EQUIPMENT) await insertEquipment(client, eq);
    await client.query('COMMIT');
    res.json(await getFullState());
  } catch (err) {
    await client.query('ROLLBACK').catch(() => {});
    console.error('[POST /api/reset/seed]', err);
    res.status(500).json({ error: '還原範例資料失敗' });
  } finally {
    client.release();
  }
});

// Direct local CLI recognition (used when running server directly on Windows/macOS host)
app.post('/api/ai/recognize-bean', async (req, res) => {
  try {
    const { imageDataUrl, provider = 'auto' } = req.body || {};
    const result = await recognizeBeanViaCli({ imageDataUrl, provider });
    res.json({ ok: true, ...result });
  } catch (err) {
    res.status(400).json({
      ok: false,
      error: err instanceof Error ? err.message : '本機 AI 辨識失敗',
    });
  }
});

// Serve built Vite static frontend
if (existsSync(distDir)) {
  app.use(express.static(distDir));
  app.get('/{*path}', (_req, res) => {
    res.sendFile(path.join(distDir, 'index.html'));
  });
}

async function start() {
  if (!process.env.DATABASE_URL) {
    console.warn('[brev-server] Warning: DATABASE_URL is not set.');
  } else {
    await initDatabase();
  }
  app.listen(PORT, '0.0.0.0', () => {
    console.log(`[brev-server] Brev API + Web listening on port ${PORT}`);
  });
}

start().catch((err) => {
  console.error('[brev-server] Fatal startup error:', err);
  process.exit(1);
});
