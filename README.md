# vpn-ui

A small web page for managing WireGuard VPN profiles on a Quarantine server.
It talks to the VPN engine over a unix socket. It has no database, and sign-in
comes from the oauth2-proxy in front of it (the `X-Forwarded-Email` header).

## Run it

```
npm ci
npm run dev
```

For local work without a real engine, a fake socket script will be added
(see the plan's Task 7). Until then, point `VPN_API_SOCKET` at any socket.

## Environment

- `VPN_API_SOCKET`: path of the engine's socket. Default `/run/quarantine-vpn/api.sock`.
- `PORT`: port to listen on. Default 8080 in the container.

The `@quarantineal/*` packages (added later) come from GitHub's npm registry,
so install with `NODE_AUTH_TOKEN` set to a token that can read them.
