require('dotenv').config();
const fastify = require('fastify')({ logger: true });
const cors = require('@fastify/cors');
const Redis = require('ioredis');

const redis = new Redis(process.env.REDIS_URL);

// CORS
fastify.register(cors, {
  origin: '*',
});

// Health check
fastify.get('/health', async () => {
  return { status: 'ok', service: 'ai-engine-backend' };
});

/**
 * Ortak job kuyruğa ekleme fonksiyonu
 * domain: "tm" | "gf"
 * type: iş tipi (örn: "render_video", "process_message")
 */
async function enqueueJob(domain, type, payload) {
  const queueKey = `${domain}:queue`; // tm:queue veya gf:queue

  const job = {
    id: Date.now().toString(),
    domain,
    type,
    payload,
    createdAt: new Date().toISOString(),
  };

  await redis.rpush(queueKey, JSON.stringify(job));
  return job;
}

// TrendMaker Studio örnek route'u
fastify.post('/studio/video/render', async (request, reply) => {
  const { script, templateId } = request.body || {};

  if (!script || !templateId) {
    return reply.code(400).send({ error: 'script ve templateId zorunlu' });
  }

  const job = await enqueueJob('tm', 'render_video', {
    script,
    templateId,
  });

  return { ok: true, jobId: job.id };
});

// AI Girlfriend evreni örnek route'u
fastify.post('/girlfriend/message', async (request, reply) => {
  const { userId, characterId, message } = request.body || {};

  if (!userId || !characterId || !message) {
    return reply.code(400).send({ error: 'userId, characterId, message zorunlu' });
  }

  const job = await enqueueJob('gf', 'process_message', {
    userId,
    characterId,
    message,
  });

  return { ok: true, jobId: job.id };
});

const start = async () => {
  try {
    await fastify.listen({
      port: process.env.PORT || 3000,
      host: '0.0.0.0',
    });
    fastify.log.info('Backend running');
  } catch (err) {
    fastify.log.error(err);
    process.exit(1);
  }
};

start();
