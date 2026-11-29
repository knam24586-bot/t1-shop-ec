(function (global) { "use strict"; global.T1ShopDom = Object.freeze({ ready: (callback) => document.readyState === "loading" ? document.addEventListener("DOMContentLoaded", callback, { once: true }) : callback(), one: (selector, root) => (root || document).querySelector(selector), all: (selector, root) => Array.from((root || document).querySelectorAll(selector)) }); })(window);



