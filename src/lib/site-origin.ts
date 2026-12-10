// Never derive public links from an untrusted Host/X-Forwarded-Host header.
export function siteOrigin() {
  return new URL(process.env.SITE_URL || "https://juegospirata.com").origin;
}
