import { createHash, timingSafeEqual } from 'node:crypto';

const digest = (text: string) => createHash('sha256').update(text).digest();

/** The browser sends "Basic name:password" in Base64 with every request. */
export function isAdmin(authorization: string | null): boolean {
  const password = process.env.ADMIN_PASSWORD;
  const [scheme, encoded] = authorization?.split(' ') ?? [];
  if (!password || scheme !== 'Basic' || !encoded) return false;
  const typed = Buffer.from(encoded, 'base64').toString().split(':');
  return timingSafeEqual(digest(typed.slice(1).join(':')), digest(password));
}
