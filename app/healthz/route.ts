// Health check for Docker. No sign-in needed, shows no data.
export const dynamic = 'force-dynamic';

export function GET() {
  return new Response('ok', { status: 200 });
}
