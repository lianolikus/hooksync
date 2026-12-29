import { handleApi } from './index.ts';
import type { Env } from './config.ts';

// Vercel's Node runtime exposes configuration as process.env. The function
// entry files in api/ all delegate here so routing logic stays in one place.
export function vercelFetch(request: Request): Promise<Response> {
  return handleApi(request, process.env as unknown as Env);
}
