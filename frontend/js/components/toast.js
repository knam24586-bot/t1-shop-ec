(function (global) { "use strict"; function show(message, kind) { let node = document.getElementById("t1-shop-toast"); if (!node) { node = document.createElement("div"); node.id = "t1-shop-toast"; node.className = "app-toast"; node.setAttribute("role", "status"); document.body.appendChild(node); } node.textContent = message; node.dataset.kind = kind || "info"; node.classList.add("is-visible"); clearTimeout(node._timer); node._timer = setTimeout(() => node.classList.remove("is-visible"), 3000); } global.T1ShopToast = Object.freeze({ show }); })(window);



