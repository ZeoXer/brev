import express from 'express';
import cors from 'cors';
import {
  detectAvailableProviders,
  recognizeBeanViaCli,
} from './aiProviders.mjs';

const PORT = Number(process.env.BRIDGE_PORT || 47821);
const HOST = process.env.BRIDGE_HOST || '127.0.0.1';

const app = express();

// Allow browser apps (including http://app.brev.localhost & localhost) to reach local bridge
app.use((req, res, next) => {
  res.setHeader('Access-Control-Allow-Private-Network', 'true');
  next();
});
app.use(cors({ origin: true }));
app.use(express.json({ limit: '15mb' }));

app.get('/health', async (_req, res) => {
  const providers = await detectAvailableProviders();
  res.json({
    ok: true,
    service: 'brev-local-ai-bridge',
    platform: process.platform,
    providers,
  });
});

app.post('/recognize-bean', async (req, res) => {
  try {
    const { imageDataUrl, provider = 'auto' } = req.body || {};
    const result = await recognizeBeanViaCli({ imageDataUrl, provider });
    res.json({ ok: true, ...result });
  } catch (err) {
    res.status(400).json({
      ok: false,
      error: err instanceof Error ? err.message : '辨識失敗',
    });
  }
});

app.listen(PORT, HOST, async () => {
  const providers = await detectAvailableProviders();
  const detected = Object.entries(providers)
    .filter(([k, v]) => k !== 'recommended' && v)
    .map(([k]) => k);
  console.log(
    `[brev-bridge] Local AI subscription bridge listening on http://${HOST}:${PORT}`
  );
  console.log(
    `[brev-bridge] Platform: ${process.platform} | Detected CLIs: ${
      detected.length ? detected.join(', ') : 'none'
    }`
  );
});
