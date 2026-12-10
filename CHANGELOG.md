# Changelog

## 0.1.2

- A device that disconnects now shows as offline within about a minute, instead of staying green for up to 3 minutes. The server watches each device's traffic, not only its last handshake.
- The Profiles page keeps itself current: it refreshes every 10 seconds while the tab is open, so who's connected and whether the VPN is on update without reloading.
- The Revoke links are no longer loaded ahead of time, which saves an engine call per profile on every refresh.

## 0.1.1

A cleaner, more polished look: app bar, VPN status, online dots, setup steps, copy button. Follows the browser's light or dark setting; new logo.

## 0.1.0

First release.

- Profiles list: see every VPN profile and its status.
- New profile: shown once, with a QR code, the config as text, and a download button.
- Revoke a profile, with a confirm step first.
- Mobile friendly.
- Light theme only for now.
- Needs core 1.12.0 with `vpn: true`.
