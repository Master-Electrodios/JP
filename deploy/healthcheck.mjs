// No external DNS, TLS or curl binary required for the container probe.
try {
  const res = await fetch(`http://127.0.0.1:${process.env.PORT || 3000}/api/health`, { signal: AbortSignal.timeout(4000) });
  process.exitCode = res.ok && (await res.json()).ok === true ? 0 : 1;
} catch { process.exitCode = 1; }
