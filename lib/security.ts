import "server-only";
import { getAppUrl } from "@/lib/env";

export function hasValidOrigin(request: Request): boolean {
  const origin = request.headers.get("origin");
  if (!origin) return true;

  try {
    const originUrl = new URL(origin);
    const host = request.headers.get("host");
    if (host && originUrl.host === host) return true;
    if (origin === getAppUrl()) return true;
  } catch {
    return false;
  }
  return false;
}
