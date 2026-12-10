// Runs once when the server starts: begin watching who is connected, so the
// first page load already knows (lib/presence.ts).
export async function register() {
  if (process.env.NEXT_RUNTIME === 'nodejs') {
    const { startPresence } = await import('./lib/presence');
    startPresence();
  }
}
