/**
 * A Conversation Guide (Lab only): where its relay listens (web/scripts/guide/relay.mts), and the only
 * pages it answers: the development server's own (port 4310). Not 8130, which the voice relay and the
 * booth tests use.
 */
export const RELAY_PORT = 8140;
export const RELAY_URL = `http://127.0.0.1:${RELAY_PORT}`;
export const RELAY_ORIGINS: readonly string[] = ['http://localhost:4310', 'http://127.0.0.1:4310'];
