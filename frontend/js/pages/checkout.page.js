(function () { "use strict";
  const form = document.getElementById("checkoutForm"); if (!form) return;
  const summary = document.getElementById("checkoutItems"), message = document.getElementById("checkoutMessage"), button = document.getElementById("placeOrder");
  let cart;
  const showError = (text) => { message.className = "checkout-message checkout-error"; message.textContent = text; };
  async function init() {
    if (!window.T1ShopSession.isAuthenticated()) { sessionStorage.setItem("t1shop-return-url", location.href); location.replace("./Login.html?auth=required"); return; }
    try {
      const [user, currentCart] = await Promise.all([window.T1ShopAuthApi.me(), window.T1ShopCartApi.get()]); cart = currentCart;
      document.getElementById("fullName").value = user.full_name || ""; document.getElementById("phone").value = user.phone || ""; document.getElementById("email").value = user.email || "";
      if (!cart.items?.length) { summary.innerHTML = '<p>Giỏ hàng đang trống.</p><a href="./Shop.html">Quay lại cửa hàng</a>'; button.disabled = true; return; }
      summary.innerHTML = cart.items.map((item) => `<div class="summary-row"><span>${window.T1ShopFormat.escapeHtml(item.product_name)} × ${Number(item.quantity)}</span><strong>${window.T1ShopFormat.money(item.line_total)}</strong></div>`).join("") + `<div class="summary-row"><span>Thanh toán</span><strong>COD</strong></div><div class="summary-row"><strong>Tổng cộng</strong><strong>${window.T1ShopFormat.money(cart.total_amount)}</strong></div>`;
    } catch (error) { showError(error.message); button.disabled = true; }
  }
  form.addEventListener("submit", async (event) => {
    event.preventDefault(); if (!form.reportValidity() || !cart?.items?.length) return;
    window.T1ShopLoading.set(button, true, "Đang tạo đơn…");
    try { const result = await window.T1ShopOrdersApi.placeCod({ shipping_address: document.getElementById("shippingAddress").value.trim(), recipient_name: document.getElementById("fullName").value.trim(), recipient_phone: document.getElementById("phone").value.trim() }); const order = result.order || result; if (!order.order_code) throw new Error("Máy chủ chưa trả mã đơn hàng; vui lòng kiểm tra danh sách đơn trước khi thử lại."); location.assign(`./OrderSuccess.html?order=${encodeURIComponent(order.order_code)}`); }
    catch (error) { showError(error.message); window.T1ShopLoading.set(button, false); }
  });
  init();
})();



