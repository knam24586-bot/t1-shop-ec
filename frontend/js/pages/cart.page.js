(function () { "use strict";
  const root = document.getElementById("cartContent"); if (!root) return;
  const money = window.T1ShopFormat.money, esc = window.T1ShopFormat.escapeHtml;
  async function load() {
    if (!window.T1ShopSession.isAuthenticated()) { sessionStorage.setItem("t1shop-return-url", location.href); location.replace("./Login.html?auth=required"); return; }
    root.innerHTML = '<p class="cart-message" aria-live="polite">Đang tải giỏ hàng…</p>';
    try { render(await window.T1ShopCartApi.get()); } catch (error) { root.innerHTML = `<div class="cart-message cart-error"><p>${esc(error.message)}</p><button id="cartRetry" type="button">Thử lại</button></div>`; root.querySelector("#cartRetry").addEventListener("click", load); }
  }
  function render(cart) {
    if (!cart.items?.length) { root.innerHTML = '<div class="empty-cart"><h2>Giỏ hàng đang trống</h2><p>Hãy chọn sản phẩm để bắt đầu mua sắm.</p><a class="btn-primary-red" href="./Shop.html">Tiếp tục mua sắm</a></div>'; return; }
    root.innerHTML = `<table class="cart-table"><thead><tr><th>Sản phẩm</th><th>Đơn giá</th><th>Số lượng</th><th>Thành tiền</th><th></th></tr></thead><tbody>${cart.items.map((i) => `<tr><td><strong>${esc(i.product_name || "Sản phẩm")}</strong><br><small>${esc(i.sku || "")}</small></td><td>${money(i.price)}</td><td><input type="number" min="1" max="${Number(i.stock)}" value="${Number(i.quantity)}" data-quantity="${Number(i.id)}" aria-label="Số lượng ${esc(i.product_name)}"></td><td>${money(i.line_total)}</td><td><button type="button" data-remove="${Number(i.id)}">Xóa</button></td></tr>`).join("")}</tbody></table><div class="cart-actions"><a class="btn-secondary" href="./Shop.html">Tiếp tục mua sắm</a></div><section class="cart-summary"><div class="cart-summary-row"><strong>Số sản phẩm</strong><span>${Number(cart.total_items)}</span></div><div class="cart-summary-row"><strong>Tạm tính</strong><strong>${money(cart.total_amount)}</strong></div><div class="cart-summary-row"><span>Thanh toán</span><span>COD khi nhận hàng</span></div><a class="btn-primary-red" href="./Checkout.html">Tiến hành đặt hàng</a></section>`;
    root.querySelectorAll("[data-quantity]").forEach((input) => input.addEventListener("change", async () => { try { const result = await window.T1ShopCartApi.update(input.dataset.quantity, Math.max(1, Number(input.value) || 1)); render(result.cart || result); } catch (error) { window.T1ShopToast.show(error.message, "error"); await load(); } }));
    root.querySelectorAll("[data-remove]").forEach((button) => button.addEventListener("click", async () => { try { const result = await window.T1ShopCartApi.remove(button.dataset.remove); render(result.cart || result); } catch (error) { window.T1ShopToast.show(error.message, "error"); } }));
  }
  load();
})();
