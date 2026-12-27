import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const SNAPSHOT_PATH = path.join(ROOT, 'data', 'models-snapshot.json');
const GPU_PATH = path.join(ROOT, 'data', 'gpu-benchmarks.json');
const API_URL = 'https://openrouter.ai/api/v1/models';

const SKIP_VARIANTS = new Set([
  'batch',
  'tee',
  'free',
  'extended',
  'nitro',
  'floor',
  'online',
  'thinking',
]);

const PROVIDER_MAP = {
  openai: 'OpenAI',
  anthropic: 'Anthropic',
  google: 'Google',
  deepseek: 'DeepSeek',
  moonshotai: 'Moonshot AI',
  mistralai: 'Mistral AI',
  meta: 'Meta',
  'meta-llama': 'Meta',
  qwen: 'Qwen',
  'x-ai': 'xAI',
  xai: 'xAI',
  tencent: 'Tencent',
  cohere: 'Cohere',
  'prime-intellect': 'Prime Intellect',
  perplexity: 'Perplexity',
  amazon: 'Amazon',
  nvidia: 'NVIDIA',
  microsoft: 'Microsoft',
  bytedance: 'ByteDance',
  'z-ai': 'Z.ai',
  zhipu: 'Zhipu AI',
  minimax: 'MiniMax',
  stepfun: 'StepFun',
  baichuan: 'Baichuan',
  allenai: 'AllenAI',
  nousresearch: 'Nous Research',
  openrouter: 'OpenRouter',
  subquadratic: 'Subquadratic',
  'nex-agi': 'Nex AGI',
  liquid: 'Liquid AI',
  arcee: 'Arcee AI',
  inception: 'Inception',
  inflection: 'Inflection',
};

function round4(n) {
  return Math.round(n * 10000) / 10000;
}

const MAX_PAYLOAD_BYTES = 15 * 1024 * 1024;
const VALID_SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const RESERVED_SLUGS = new Set(['__proto__', 'constructor', 'prototype']);

function stripUnsafeText(raw) {
  return String(raw ?? '')
    .replace(/<[^>]*>/g, '')
    .replace(/[\x00-\x1F\x7F]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function toSlug(raw) {
  return String(raw || '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

function formatProvider(providerSlug) {
  const key = String(providerSlug || 'other').toLowerCase();
  if (PROVIDER_MAP[key]) return PROVIDER_MAP[key];
  return key
    .split(/[-_]+/)
    .filter(Boolean)
    .map((part) => (part.length <= 2 ? part.toUpperCase() : part[0].toUpperCase() + part.slice(1)))
    .join(' ');
}

function cleanDescription(desc) {
  if (!desc) return '';
  let text = stripUnsafeText(
    String(desc)
      .replace(/\[([^\]]+)\]\((https?:\/\/[^)]+)\)/g, '$1')
      .replace(/`([^`]+)`/g, '$1')
  );
  if (text.length > 260) {
    text = text.slice(0, 257).replace(/\s+\S*$/, '') + '...';
  }
  return text;
}

function parsePer1M(raw) {
  if (raw === null || raw === undefined || raw === '') return null;
  const val = Number(raw);
  if (!Number.isFinite(val)) return null;
  return round4(val * 1_000_000);
}

function pickGpuTier(vramQ4GB, gpus) {
  for (const gpu of gpus) {
    if (vramQ4GB <= gpu.usableVramGB) return gpu;
  }
  return gpus[gpus.length - 1];
}

function extractParamBillions(model) {
  const sources = [model.name || '', model.id || ''];
  for (const src of sources) {
    const match = src.match(/\b(\d+(?:\.\d+)?)\s*[bB]\b/);
    if (match) {
      const val = Number(match[1]);
      if (Number.isFinite(val) && val >= 0.5 && val <= 1000) {
        return { paramBillions: val, paramEstimated: false };
      }
    }
  }
  const lower = `${model.id} ${model.name}`.toLowerCase();
  if (/(flash|nano|mini|lite|small|tiny|8b|9b|12b|14b)/.test(lower)) {
    return { paramBillions: 14, paramEstimated: true };
  }
  return { paramBillions: 70, paramEstimated: true };
}

async function fileExists(filePath) {
  try {
    await fs.access(filePath);
    return true;
  } catch {
    return false;
  }
}

async function main() {
  const gpuBenchmarks = JSON.parse(await fs.readFile(GPU_PATH, 'utf8'));
  const gpus = gpuBenchmarks.gpus || [];

  let payload;
  try {
    const res = await fetch(API_URL, {
      headers: { Accept: 'application/json', 'User-Agent': 'TokenMeter-SSG/1.0' },
      signal: AbortSignal.timeout(15000),
    });
    if (!res.ok) {
      throw new Error(`HTTP ${res.status} ${res.statusText}`);
    }
    const contentLength = Number(res.headers.get('content-length') || 0);
    if (contentLength > MAX_PAYLOAD_BYTES) {
      throw new Error(`Upstream payload exceeds ${MAX_PAYLOAD_BYTES} bytes (${contentLength}).`);
    }
    const rawText = await res.text();
    if (Buffer.byteLength(rawText, 'utf8') > MAX_PAYLOAD_BYTES) {
      throw new Error(`Upstream response body exceeds ${MAX_PAYLOAD_BYTES} bytes.`);
    }
    payload = JSON.parse(rawText);
  } catch (err) {
    if (await fileExists(SNAPSHOT_PATH)) {
      console.warn(`[fetch-live-data] Warning: failed to fetch OpenRouter API (${err.message}). Keeping existing snapshot.`);
      return;
    }
    throw new Error(`Failed to fetch OpenRouter API and no snapshot exists: ${err.message}`);
  }

  const rawList = Array.isArray(payload?.data) ? payload.data : [];
  const batchMap = new Map();

  // First pass: extract :batch pricing
  for (const m of rawList) {
    const id = String(m?.id || '');
    if (!id || id.startsWith('~') || !id.endsWith(':batch')) continue;
    const baseId = id.slice(0, -':batch'.length);
    const inputPer1M = parsePer1M(m?.pricing?.prompt);
    const outputPer1M = parsePer1M(m?.pricing?.completion);
    if (inputPer1M !== null && outputPer1M !== null && inputPer1M > 0 && outputPer1M > 0) {
      batchMap.set(baseId, { batchInputPer1M: inputPer1M, batchOutputPer1M: outputPer1M });
    }
  }

  const seenSlugs = new Set();
  const models = [];

  // Second pass: normalize primary models
  for (const m of rawList) {
    const id = String(m?.id || '');
    if (!id || id.startsWith('~')) continue;

    const colonIdx = id.indexOf(':');
    if (colonIdx !== -1) {
      const variant = id.slice(colonIdx + 1).toLowerCase();
      if (SKIP_VARIANTS.has(variant)) continue;
      // Also skip any colon variants that have base model equivalents to prevent SEO duplicates
      continue;
    }

    const inputPer1M = parsePer1M(m?.pricing?.prompt);
    const outputPer1M = parsePer1M(m?.pricing?.completion);
    if (
      inputPer1M === null ||
      outputPer1M === null ||
      inputPer1M <= 0 ||
      outputPer1M <= 0 ||
      inputPer1M > 500 ||
      outputPer1M > 1000
    ) {
      continue;
    }

    const slug = toSlug(id);
    if (!slug || slug.length > 120 || RESERVED_SLUGS.has(slug) || !VALID_SLUG_RE.test(slug) || seenSlugs.has(slug)) continue;
    seenSlugs.add(slug);

    const [rawProvider] = id.split('/');
    const providerSlug = toSlug(rawProvider || 'other');
    const provider = formatProvider(rawProvider || 'other');

    const rawCacheRead = parsePer1M(m?.pricing?.input_cache_read);
    const cacheReadPer1M = rawCacheRead !== null && rawCacheRead >= 0 ? rawCacheRead : null;

    const rawCacheWrite = parsePer1M(m?.pricing?.input_cache_write);
    const cacheWritePer1M = rawCacheWrite !== null && rawCacheWrite >= 0 ? rawCacheWrite : null;

    const supportedParams = Array.isArray(m?.supported_parameters)
      ? m.supported_parameters.map((p) => String(p).toLowerCase())
      : [];

    const batchInfo = batchMap.get(id) || {};
    const batchInputPer1M = batchInfo.batchInputPer1M ?? null;
    const batchOutputPer1M = batchInfo.batchOutputPer1M ?? null;

    const blendedPer1M = round4((inputPer1M * 3 + outputPer1M) / 4);

    const inputModalities = Array.isArray(m?.architecture?.input_modalities)
      ? m.architecture.input_modalities
      : ['text'];
    const outputModalities = Array.isArray(m?.architecture?.output_modalities)
      ? m.architecture.output_modalities
      : ['text'];

    const aa = m?.benchmarks?.artificial_analysis || {};
    const toNum = (v) => (typeof v === 'number' && Number.isFinite(v) && v > 0 ? v : null);
    const intelligenceIndex = toNum(aa.intelligence_index);
    const codingAgentIndex = toNum(aa.coding_agent_index);
    const codingIndex = toNum(aa.coding_index) ?? codingAgentIndex;
    const agenticIndex = toNum(aa.agentic_index);
    const financeIndex = toNum(aa.finance_and_accounting_index);
    const legalIndex = toNum(aa.legal_index);
    const engineeringIndex = toNum(aa.engineering_index);
    const cyberIndex = toNum(aa.cyber_index);
    const multilingualIndex = toNum(aa.multilingual_index);

    let topArenaElo = null;
    if (Array.isArray(m?.benchmarks?.design_arena) && m.benchmarks.design_arena.length > 0) {
      const elos = m.benchmarks.design_arena
        .map((x) => toNum(x?.elo))
        .filter((x) => x !== null);
      if (elos.length > 0) topArenaElo = Math.max(...elos);
    }

    const valueScore =
      intelligenceIndex !== null
        ? Number((intelligenceIndex / Math.max(blendedPer1M, 0.025)).toFixed(1))
        : null;

    const isOpenWeight = Boolean(m?.is_open_weight);
    const hasParamInName = /\b(\d+(?:\.\d+)?)\s*[bB]\b/.test(`${m?.name || ''} ${id}`);

    let paramBillions = null;
    let paramEstimated = false;
    let vramQ4GB = null;
    let vramFP16GB = null;
    let recommendedGpuId = null;
    let recommendedGpuName = null;

    if (isOpenWeight || hasParamInName) {
      const paramInfo = extractParamBillions(m);
      paramBillions = paramInfo.paramBillions;
      paramEstimated = paramInfo.paramEstimated;
      vramQ4GB = Math.ceil(paramBillions * 0.62 + 2.5);
      vramFP16GB = Math.ceil(paramBillions * 2.15 + 4.0);
      const tier = pickGpuTier(vramQ4GB, gpus);
      if (tier) {
        recommendedGpuId = tier.id;
        recommendedGpuName = tier.name;
      }
    }

    const contextLength = Number(m?.context_length || m?.top_provider?.context_length || 0);
    const maxCompletionTokens = Number(m?.top_provider?.max_completion_tokens || 0);

    models.push({
      id: stripUnsafeText(id),
      slug,
      name: stripUnsafeText(m?.name || id),
      provider: stripUnsafeText(provider),
      providerSlug,
      created: Number(m?.created || 0),
      description: cleanDescription(m?.description),
      contextLength,
      maxCompletionTokens,
      isOpenWeight,
      huggingFaceId: m?.hugging_face_id || null,
      modalities: {
        inputModalities,
        outputModalities,
        hasVision: inputModalities.includes('image'),
        hasAudio: inputModalities.includes('audio'),
        hasVideo: inputModalities.includes('video'),
        hasReasoning:
          Boolean(m?.reasoning) ||
          supportedParams.includes('reasoning') ||
          supportedParams.includes('include_reasoning'),
        hasTools: supportedParams.includes('tools'),
        hasStructuredOutputs: supportedParams.includes('structured_outputs'),
      },
      inputPer1M,
      outputPer1M,
      cacheReadPer1M,
      cacheWritePer1M,
      batchInputPer1M,
      batchOutputPer1M,
      blendedPer1M,
      benchmarks: {
        intelligenceIndex,
        codingIndex,
        codingAgentIndex,
        agenticIndex,
        financeIndex,
        legalIndex,
        engineeringIndex,
        cyberIndex,
        multilingualIndex,
        topArenaElo,
      },
      valueScore,
      paramBillions,
      paramEstimated,
      vramQ4GB,
      vramFP16GB,
      recommendedGpuId,
      recommendedGpuName,
    });
  }

  // Sort deterministically: benchmarked intelligence desc, then recency desc
  models.sort((a, b) => {
    const ai = a.benchmarks.intelligenceIndex ?? -1;
    const bi = b.benchmarks.intelligenceIndex ?? -1;
    if (ai !== bi) return bi - ai;
    return b.created - a.created;
  });

  if (models.length < 50) {
    if (await fileExists(SNAPSHOT_PATH)) {
      console.warn(`[fetch-live-data] Only ${models.length} valid models returned; keeping existing snapshot.`);
      return;
    }
    throw new Error(`Unexpected OpenRouter payload: only ${models.length} valid models found.`);
  }

  if (await fileExists(SNAPSHOT_PATH)) {
    try {
      const prev = JSON.parse(await fs.readFile(SNAPSHOT_PATH, 'utf8'));
      const prevCount = Number(prev?.totalModels || 0);
      if (prevCount >= 100 && models.length < Math.floor(prevCount * 0.5)) {
        console.warn(
          `[fetch-live-data] Anti-poisoning guard: upstream returned ${models.length} models vs ${prevCount} previously (>50% drop). Keeping existing snapshot.`
        );
        return;
      }
    } catch {
      // Ignore corrupt previous snapshot and overwrite cleanly
    }
  }

  const output = {
    updatedAt: new Date().toISOString(),
    source: API_URL,
    totalModels: models.length,
    models,
  };

  await fs.mkdir(path.dirname(SNAPSHOT_PATH), { recursive: true });
  await fs.writeFile(SNAPSHOT_PATH, JSON.stringify(output, null, 2), 'utf8');

  const benchmarked = models.filter((m) => m.benchmarks.intelligenceIndex !== null).length;
  const openWeight = models.filter((m) => m.isOpenWeight).length;
  console.log(
    `[fetch-live-data] Saved ${models.length} normalized models (${benchmarked} benchmarked, ${openWeight} open-weight) to data/models-snapshot.json`
  );
}

main().catch((err) => {
  console.error('[fetch-live-data] Fatal:', err);
  process.exit(1);
});
