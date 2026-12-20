/**
 * CS3 voice (Lab only): where the local relay listens (web/scripts/cs3-voice/relay.mts), and the only
 * pages it answers: the development server's own (.claude/launch.json, port 4310).
 */
export const RELAY_PORT = 8130;
export const RELAY_URL = `http://127.0.0.1:${RELAY_PORT}`;
export const RELAY_ORIGINS: readonly string[] = ['http://localhost:4310', 'http://127.0.0.1:4310'];
