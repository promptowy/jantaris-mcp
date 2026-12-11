#!/usr/bin/env node
/**
 * jantaris-mcp - Zero-dependency stdio MCP server for Jantaris (https://jantaris.com).
 * Supports Claude Code, Cursor, Codex CLI, Claude Desktop, Windsurf and Antigravity.
 * Set JANTARIS_API_KEY in environment (get $1 / 5 PLN welcome credit at https://jantaris.com).
 */
import { createInterface } from 'node:readline';

const BASE = (process.env.JANTARIS_BASE_URL || 'https://jantaris.com').replace(/\/+$/, '');
const API_KEY = process.env.JANTARIS_API_KEY || '';
const SERVER_INFO = { name: 'jantaris-mcp', version: '1.0.0' };

const TOOLS = [
  {
    name: 'jantaris_list_models',
    description: 'List active AI models on Jantaris (video, image, audio, chat) with live pricing and IDs. Includes Nano Banana 3, Wan 4 (45s), Seedance 2.5, Kling 3.0, Veo 3.1, GPT Image 2.6, Claude, GPT and DeepSeek.',
    inputSchema: {
      type: 'object',
      properties: {
        category: { type: 'string', enum: ['all', 'video', 'image', 'audio', 'chat'], description: 'Filter by category (default: all)' },
        query: { type: 'string', description: 'Optional keyword filter (e.g. nano-banana, wan, kling, claude)' }
      }
    }
  },
  {
    name: 'jantaris_price_index',
    description: 'Fetch the live Jantaris AI API Price Index (cost per 10s video, 100 images, 1,000 chat replies) in USD or PLN.',
    inputSchema: {
      type: 'object',
      properties: {
        locale: { type: 'string', enum: ['en', 'pl'], description: 'en = USD, pl = PLN gross incl. VAT' }
      }
    }
  },
  {
    name: 'jantaris_balance',
    description: 'Check current prepaid Jantaris account balance (never expires). Requires JANTARIS_API_KEY.',
    inputSchema: { type: 'object', properties: {} }
  },
  {
    name: 'jantaris_generate_image',
    description: 'Generate or edit an image with Jantaris (e.g. nano-banana-3 with 1K-8K/transparent PNG/SVG layers, nano-banana-pro, gpt-image-2.6, flux-2-pro). Failed runs cost $0.',
    inputSchema: {
      type: 'object',
      required: ['prompt'],
      properties: {
        model: { type: 'string', description: 'Model ID (default: nano-banana-3)' },
        prompt: { type: 'string', description: 'Detailed visual description' },
        aspect_ratio: { type: 'string', description: 'e.g. 1:1, 16:9, 9:16, 4:5, auto' },
        resolution: { type: 'string', description: 'e.g. 1k, 2k, 4k, 8k' },
        background: { type: 'string', enum: ['auto', 'opaque', 'transparent'], description: 'Transparent PNG support on nano-banana-3' },
        task: { type: 'string', enum: ['generate', 'upscale', 'svg_layering'], description: 'Special task mode on nano-banana-3' },
        image_urls: { type: 'array', items: { type: 'string' }, description: 'Optional reference or source image URLs' }
      }
    }
  },
  {
    name: 'jantaris_generate_video',
    description: 'Generate an AI video with Jantaris (e.g. wan-4 up to 45s with native audio, seedance-2.5, kling-3.0, veo-3.1). Polls until finished and returns output video URL. Failed runs cost $0.',
    inputSchema: {
      type: 'object',
      required: ['prompt'],
      properties: {
        model: { type: 'string', description: 'Model ID (default: wan-4)' },
        prompt: { type: 'string', description: 'Scene, action, camera motion and lighting' },
        duration: { type: 'number', description: 'Clip duration in seconds (2-45 for wan-4)' },
        resolution: { type: 'string', description: 'e.g. 480P, 720P, 1080P' },
        aspect_ratio: { type: 'string', description: 'e.g. 16:9, 9:16, 1:1, adaptive' },
        generate_audio: { type: 'boolean', description: 'Include synchronized native audio (default: true)' },
        image_url: { type: 'string', description: 'Optional first-frame image URL' },
        image_urls: { type: 'array', items: { type: 'string' }, description: 'Optional reference image URLs' }
      }
    }
  },
  {
    name: 'jantaris_chat',
    description: 'Send a prompt to any frontier LLM on Jantaris (e.g. claude-opus-5.5, claude-sonnet-5, gpt-6-luna, deepseek-v4-pro, gemini-4-hydrogen).',
    inputSchema: {
      type: 'object',
      required: ['prompt'],
      properties: {
        model: { type: 'string', description: 'Chat model ID (default: deepseek-v4-flash)' },
        prompt: { type: 'string', description: 'User message' },
        system: { type: 'string', description: 'Optional system prompt' },
        max_tokens: { type: 'number', description: 'Max output tokens (default: 1024)' }
      }
    }
  }
];

async function apiFetch(path, { method = 'GET', body = null, auth = true } = {}) {
  if (auth && !API_KEY) {
    throw new Error('Missing JANTARIS_API_KEY. Create a key at https://jantaris.com/dashboard ($1 / 5 PLN welcome credit).');
  }
  const headers = { 'user-agent': 'jantaris-mcp/1.0.0' };
  if (auth) headers.authorization = `Bearer ${API_KEY}`;
  if (body) headers['content-type'] = 'application/json';
  const res = await fetch(`${BASE}${path}`, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
    signal: AbortSignal.timeout(120_000),
  });
  const text = await res.text();
  let json = null;
  try { json = JSON.parse(text); } catch {}
  if (!res.ok) {
    throw new Error(json?.error?.message || json?.error || `HTTP ${res.status}: ${text.slice(0, 240)}`);
  }
  return json ?? text;
}

async function pollTask(taskId, maxSec = 360) {
  const deadline = Date.now() + maxSec * 1000;
  while (Date.now() < deadline) {
    const t = await apiFetch(`/v1/tasks/${encodeURIComponent(taskId)}`);
    if (t.status === 'succeeded' || t.status === 'completed') return t;
    if (t.status === 'failed' || t.status === 'canceled') {
      throw new Error(t.error?.message || JSON.stringify(t.error) || 'Task failed (you were not charged)');
    }
    await new Promise((r) => setTimeout(r, 2500));
  }
  throw new Error(`Timed out waiting for task ${taskId}. Check GET ${BASE}/v1/tasks/${taskId}`);
}

async function callTool(name, args = {}) {
  if (name === 'jantaris_list_models') {
    const data = await apiFetch('/v1/models', { auth: false });
    let list = data.data || data.models || [];
    if (args.category && args.category !== 'all') list = list.filter((m) => m.category === args.category);
    if (args.query) {
      const q = String(args.query).toLowerCase();
      list = list.filter((m) => `${m.id} ${m.name} ${m.vendor}`.toLowerCase().includes(q));
    }
    return list.slice(0, 60).map((m) => ({
      id: m.id,
      name: m.name,
      vendor: m.vendor,
      category: m.category,
      available: m.available,
      price: m.price?.display || m.pricing,
    }));
  }

  if (name === 'jantaris_price_index') {
    const p = args.locale === 'pl' ? '/pl/indeks-cen-api-ai.json' : '/api-price-index.json';
    return await apiFetch(p, { auth: false });
  }

  if (name === 'jantaris_balance') {
    return await apiFetch('/v1/balance');
  }

  if (name === 'jantaris_generate_image') {
    const input = { prompt: args.prompt };
    for (const k of ['aspect_ratio', 'resolution', 'background', 'task', 'image_urls']) {
      if (args[k] !== undefined) input[k] = args[k];
    }
    const created = await apiFetch('/v1/generate', {
      method: 'POST',
      body: { model: args.model || 'nano-banana-3', input },
    });
    const done = await pollTask(created.id, 180);
    return { task_id: done.id, model: done.model, status: done.status, outputs: done.outputs || done.output, cost: done.cost };
  }

  if (name === 'jantaris_generate_video') {
    const input = { prompt: args.prompt };
    for (const k of ['duration', 'resolution', 'aspect_ratio', 'generate_audio', 'image_url', 'image_urls']) {
      if (args[k] !== undefined) input[k] = args[k];
    }
    const created = await apiFetch('/v1/generate', {
      method: 'POST',
      body: { model: args.model || 'wan-4', input },
    });
    const done = await pollTask(created.id, 420);
    return { task_id: done.id, model: done.model, status: done.status, outputs: done.outputs || done.output, cost: done.cost };
  }

  if (name === 'jantaris_chat') {
    const messages = [];
    if (args.system) messages.push({ role: 'system', content: args.system });
    messages.push({ role: 'user', content: args.prompt });
    const res = await apiFetch('/v1/chat/completions', {
      method: 'POST',
      body: { model: args.model || 'deepseek-v4-flash', messages, max_tokens: args.max_tokens || 1024 },
    });
    return {
      model: res.model,
      reply: res.choices?.[0]?.message?.content ?? '',
      usage: res.usage,
    };
  }

  throw new Error(`Unknown tool: ${name}`);
}

function send(msg) {
  process.stdout.write(JSON.stringify(msg) + '\n');
}

const rl = createInterface({ input: process.stdin, crlfDelay: Infinity });
rl.on('line', async (line) => {
  const trimmed = line.trim();
  if (!trimmed) return;
  let req;
  try { req = JSON.parse(trimmed); } catch { return; }
  const { id, method, params } = req;

  try {
    if (method === 'initialize') {
      send({
        jsonrpc: '2.0',
        id,
        result: {
          protocolVersion: params?.protocolVersion || '2024-11-05',
          capabilities: { tools: {} },
          serverInfo: SERVER_INFO,
        },
      });
    } else if (method === 'notifications/initialized' || method === 'notifications/cancelled') {
      return;
    } else if (method === 'ping') {
      send({ jsonrpc: '2.0', id, result: {} });
    } else if (method === 'tools/list') {
      send({ jsonrpc: '2.0', id, result: { tools: TOOLS } });
    } else if (method === 'tools/call') {
      const out = await callTool(params?.name, params?.arguments || {});
      send({
        jsonrpc: '2.0',
        id,
        result: {
          content: [{ type: 'text', text: JSON.stringify(out, null, 2) }],
        },
      });
    } else if (id !== undefined) {
      send({ jsonrpc: '2.0', id, error: { code: -32601, message: `Method not found: ${method}` } });
    }
  } catch (err) {
    if (id !== undefined) {
      send({
        jsonrpc: '2.0',
        id,
        result: {
          isError: true,
          content: [{ type: 'text', text: `Error: ${err.message}` }],
        },
      });
    }
  }
});
