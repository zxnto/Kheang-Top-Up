// Client for the ROS LD partner API (https://platform.banteaystudio.com/api/v1).
import { config } from './config.js';

export class RosldError extends Error {
  constructor(httpStatus, code, message) {
    super(message || code);
    this.httpStatus = httpStatus; // 0 = network error / timeout
    this.code = code;
  }
}

async function call(method, path, body) {
  let res;
  try {
    res = await fetch(config.rosld.base + path, {
      method,
      headers: {
        Authorization: `Bearer ${config.rosld.key}`,
        ...(body ? { 'Content-Type': 'application/json' } : {}),
      },
      body: body ? JSON.stringify(body) : undefined,
      signal: AbortSignal.timeout(20000),
    });
  } catch (e) {
    throw new RosldError(0, 'network', `ROS LD API unreachable: ${e.message}`);
  }
  let data = {};
  try { data = await res.json(); } catch { /* not JSON */ }
  if (!res.ok) throw new RosldError(res.status, data.error || 'http_' + res.status, data.message);
  return data;
}

// --- small caches so customers typing IDs don't burn the 120 calls/min limit ---
let packsCache = { at: 0, packs: null };
const playerCache = new Map(); // id -> { at, value }

export async function getPacks() {
  if (packsCache.packs && Date.now() - packsCache.at < 5 * 60_000) return packsCache.packs;
  try {
    const { packs } = await call('GET', '/packs');
    packsCache = { at: Date.now(), packs };
    return packs;
  } catch (e) {
    // ROS LD did not answer: keep selling with the last list we had (packs rarely change).
    if (packsCache.packs) {
      console.warn(`[rosld] packs: ${e.message}. Using the list from ${Math.round((Date.now() - packsCache.at) / 60000)} min ago.`);
      return packsCache.packs;
    }
    throw e;
  }
}

/** Returns {id, nickname} or null when the player does not exist. */
export async function getPlayer(id) {
  const hit = playerCache.get(id);
  if (hit && Date.now() - hit.at < 60_000) return hit.value;
  let value;
  try {
    value = await call('GET', `/players/${id}`);
  } catch (e) {
    if (e.httpStatus === 404) value = null;
    else throw e;
  }
  playerCache.set(id, { at: Date.now(), value });
  if (playerCache.size > 5000) playerCache.delete(playerCache.keys().next().value);
  return value;
}

export const sendTopup = (playerId, pack, ref) =>
  call('POST', '/topups', { player_id: playerId, pack, ref });

/** Returns the top-up, or null when nothing was sent with this ref. */
export async function getTopup(ref) {
  try {
    return await call('GET', `/topups/${encodeURIComponent(ref)}`);
  } catch (e) {
    if (e.httpStatus === 404) return null;
    throw e;
  }
}

export const getBalance = () => call('GET', '/balance');
