(function (global) {
  "use strict";
  const TOKEN_KEY = "t1shop-access-token";
  const USER_KEY = "t1shop-user";
  function getAccessToken() { try { return localStorage.getItem(TOKEN_KEY); } catch (_) { return null; } }
  function getUser() { try { return JSON.parse(localStorage.getItem(USER_KEY) || "null"); } catch (_) { return null; } }
  function save(token, user) {
    if (!token) throw new Error("Máy chủ không trả access token.");
    localStorage.setItem(TOKEN_KEY, token);
    localStorage.setItem(USER_KEY, JSON.stringify(user || {}));
    global.dispatchEvent(new CustomEvent("t1shop:session-changed"));
  }
  function clear() {
    try { localStorage.removeItem(TOKEN_KEY); localStorage.removeItem(USER_KEY); } catch (_) {}
    global.dispatchEvent(new CustomEvent("t1shop:session-changed"));
  }
  global.T1ShopSession = Object.freeze({ getAccessToken, getUser, save, clear, isAuthenticated: () => Boolean(getAccessToken()) });
})(window);



