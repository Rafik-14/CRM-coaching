// Docker health check: the app answers and reaches its database.
const r = await fetch("http://127.0.0.1:3000/api/health", { signal: AbortSignal.timeout(4000) }).catch(() => null);
process.exitCode = r?.ok ? 0 : 1;
