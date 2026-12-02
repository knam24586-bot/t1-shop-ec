(function (global) { "use strict"; global.T1ShopLoading = Object.freeze({ set: (node, busy, text) => { if (!node) return; node.disabled = Boolean(busy); node.setAttribute("aria-busy", String(Boolean(busy))); if (text && busy) { node.dataset.originalText ||= node.textContent; node.textContent = text; } else if (node.dataset.originalText) { node.textContent = node.dataset.originalText; delete node.dataset.originalText; } } }); })(window);



