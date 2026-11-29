(function (global) {
  "use strict";
  const http = () => global.T1ShopHttp.request;
  global.T1ShopAuthApi = Object.freeze({
    register: (payload) => http()("/auth/register", { method: "POST", body: JSON.stringify(payload) }),
    login: (payload) => http()("/auth/login", { method: "POST", body: JSON.stringify(payload) }),
    me: () => http()("/auth/me"),
    logout: () => http()("/auth/logout", { method: "POST" })
  });
})(window);



