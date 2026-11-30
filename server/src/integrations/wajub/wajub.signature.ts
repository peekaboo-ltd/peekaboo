import crypto from 'crypto';

export const WAJUB_SIGNATURE_TOLERANCE_SECONDS = 300;

export type SignatureCheck =
  | { valid: true }
  | { valid: false; reason: 'missing_headers' | 'bad_format' | 'mismatch' | 'stale_timestamp' | 'no_secret' };

// X-Wajub-Signature is `v1=<hex>` where hex = HMAC-SHA256(secret,
// `${X-Wajub-Timestamp}.${rawBody}`). The signature is checked against every
// configured secret (current, then previous during a rotation) before the
// timestamp, so an attacker learns nothing from timing about which failed.
export function verifyWajubSignature(params: {
  rawBody: Buffer | string | undefined;
  signatureHeaders: Array<string | undefined>;
  timestampHeader: string | undefined;
  secrets: Array<string | undefined>;
  nowSeconds?: number;
  toleranceSeconds?: number;
}): SignatureCheck {
  const secrets = params.secrets.filter((secret): secret is string => Boolean(secret));
  if (!secrets.length) return { valid: false, reason: 'no_secret' };

  const signatures = params.signatureHeaders.filter((value): value is string => Boolean(value));
  if (!signatures.length || !params.timestampHeader || params.rawBody === undefined) {
    return { valid: false, reason: 'missing_headers' };
  }

  const timestamp = params.timestampHeader.trim();
  if (!/^\d{1,12}$/.test(timestamp)) return { valid: false, reason: 'bad_format' };

  const provided: Buffer[] = [];
  for (const header of signatures) {
    // Tolerate a comma-separated list of v1 entries.
    for (const part of header.split(',')) {
      const match = /^\s*v1=([0-9a-fA-F]+)\s*$/.exec(part);
      if (match) provided.push(Buffer.from(match[1].toLowerCase(), 'hex'));
    }
  }
  if (!provided.length) return { valid: false, reason: 'bad_format' };

  const body = Buffer.isBuffer(params.rawBody) ? params.rawBody : Buffer.from(params.rawBody, 'utf8');
  const signedPayload = Buffer.concat([Buffer.from(`${timestamp}.`, 'utf8'), body]);

  let matched = false;
  for (const secret of secrets) {
    const expected = crypto.createHmac('sha256', secret).update(signedPayload).digest();
    for (const candidate of provided) {
      if (candidate.length === expected.length && crypto.timingSafeEqual(candidate, expected)) {
        matched = true;
      }
    }
  }
  if (!matched) return { valid: false, reason: 'mismatch' };

  const now = params.nowSeconds ?? Math.floor(Date.now() / 1000);
  const tolerance = params.toleranceSeconds ?? WAJUB_SIGNATURE_TOLERANCE_SECONDS;
  if (Math.abs(now - Number(timestamp)) > tolerance) {
    return { valid: false, reason: 'stale_timestamp' };
  }

  return { valid: true };
}

/** Test helper and local tooling: builds the header value Wajub would send. */
export function signWajubPayload(rawBody: string, timestamp: number, secret: string): string {
  const digest = crypto.createHmac('sha256', secret).update(`${timestamp}.${rawBody}`).digest('hex');
  return `v1=${digest}`;
}
