// modules/ws-shim.js
//
// @supabase/realtime-js depends on the `ws` package, which in turn imports
// Node.js built-ins (stream, http, https, etc.) that don't exist in React
// Native's JS runtime, causing Metro bundling to fail.
//
// React Native already ships a native WebSocket implementation as a global,
// so we simply point `ws` at that global and everything works without any
// Node polyfills.

const W = typeof WebSocket !== 'undefined' ? WebSocket : null;

module.exports = W;
module.exports.default = W;
module.exports.WebSocket = W;