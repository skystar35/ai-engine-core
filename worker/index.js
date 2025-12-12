require('dotenv').config();
const Redis = require('ioredis');

const redis = new Redis(process.env.REDIS_URL);

console.log('Worker started. Listening tm:queue and gf:queue ...');

async function handleTmJob(job) {
  // TODO: Buraya TrendMaker video render / FFmpeg logic gelecek
  console.log('[TM] Video render job:', job.id, job.payload);
}

async function handleGfJob(job) {
  // TODO: Buraya AI Girlfriend mesaj işleme logic gelecek
  console.log('[GF] Girlfriend message job:', job.id, job.payload);
}

async function loop() {
  while (true) {
    try {
      // tm:queue veya gf:queue'dan iş bekle
      const res = await redis.blpop('tm:queue', 'gf:queue', 0);
      const queueKey = res[0];
      const raw = res[1];

      const job = JSON.parse(raw);

      if (queueKey === 'tm:queue') {
        await handleTmJob(job);
      } else if (queueKey === 'gf:queue') {
        await handleGfJob(job);
      } else {
        console.warn('Unknown queue key:', queueKey);
      }
    } catch (err) {
      console.error('Worker error:', err);
    }
  }
}

loop();
