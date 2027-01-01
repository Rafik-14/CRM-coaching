// Runs the scheduled jobs from inside the container: the secret never leaves it.
const r = await fetch("http://127.0.0.1:3000/api/cron/run", {
  method: "POST",
  headers: { Authorization: `Bearer ${process.env.CRON_SECRET}` },
  signal: AbortSignal.timeout(240_000),
});
console.log(r.status, await r.text());
process.exitCode = r.ok ? 0 : 1;
