const TRANSIENT_STATUS = new Set([408, 425, 429, 502, 503, 504]);

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function methodOf(options = {}) {
  return String(options.method || "GET").toUpperCase();
}

export function isRetryableMethod(options = {}) {
  const method = methodOf(options);
  return method === "GET" || method === "HEAD";
}

export function isTransientStatus(status) {
  return TRANSIENT_STATUS.has(Number(status));
}

/**
 * GET/HEAD helper: retries twice on network errors, timeouts, and
 * transient 5xx/502-style responses so a cold backend or brief blip
 * does not flash an empty list. Non-idempotent methods are not retried.
 */
export async function fetchWithRetry(url, options = {}, { retries = 2, backoffMs = 400 } = {}) {
  const canRetry = isRetryableMethod(options);
  const maxAttempts = canRetry ? retries + 1 : 1;
  let lastError;

  for (let attempt = 0; attempt < maxAttempts; attempt += 1) {
    try {
      const res = await fetch(url, { cache: "no-store", ...options });
      if (canRetry && attempt < maxAttempts - 1 && isTransientStatus(res.status)) {
        await sleep(backoffMs * 2 ** attempt);
        continue;
      }
      return res;
    } catch (err) {
      lastError = err;
      if (!canRetry || attempt >= maxAttempts - 1) throw err;
      await sleep(backoffMs * 2 ** attempt);
    }
  }

  throw lastError;
}
