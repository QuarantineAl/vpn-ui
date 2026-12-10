// Pretend VPN engine for the smoke test: node scripts/fake-vpn-api.mjs <socketPath>
// Same fake as tests/helpers/fake-engine.mjs, plus a request log at <socketPath>.log.
process.env.FAKE_ENGINE_LOG = '1';
await import('../tests/helpers/fake-engine.mjs');
