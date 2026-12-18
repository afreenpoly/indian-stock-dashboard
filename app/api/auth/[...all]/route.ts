import { auth } from "@/lib/auth";
export async function GET(req: Request) {
  try {
    return auth ? await auth.handler(req) : new Response(null, { status: 503 });
  } catch {
    return new Response(null, { status: 503 });
  }
}
export const POST = GET;
