(function () {
  "use strict";
  const list = document.getElementById("accountOrderList");
  if (!list) return;
  async function initialize() {
    if (!window.T1ShopSession.isAuthenticated()) {
      sessionStorage.setItem("t1shop-return-url", location.href);
      location.replace("./Login.html?auth=required");
      return;
    }
    try {
      const user = await window.T1ShopAuthApi.me();
      const fullName = String(user.full_name || "").trim();
      const parts = fullName ? fullName.split(/\s+/) : [];
      const first = parts.length > 1 ? parts.slice(0, -1).join(" ") : (parts[0] || "");
      const last = parts.length > 1 ? parts[parts.length - 1] : "";
      const welcome = document.getElementById("welcomeUserDisplay");
      if (welcome) welcome.textContent = fullName || user.email || "Khách hàng";
      if (document.getElementById("firstName")) document.getElementById("firstName").value = first;
      if (document.getElementById("lastName")) document.getElementById("lastName").value = last;
      if (document.getElementById("email")) document.getElementById("email").value = user.email || "";
      if (document.getElementById("address")) document.getElementById("address").value = user.address || "";
      const result = await window.T1ShopOrdersApi.list();
      const orders = result.items || result.orders || [];
      if (!orders.length) { list.innerHTML = "<p>Bạn chưa có đơn hàng nào.</p>"; return; }
      list.innerHTML = `<div class="account-orders-table"><table><thead><tr><th>Mã đơn</th><th>Ngày đặt</th><th>Trạng thái</th><th>Tổng tiền</th></tr></thead><tbody>${orders.map((order) => `<tr><td>${window.T1ShopFormat.escapeHtml(order.order_code || "")}</td><td>${window.T1ShopFormat.escapeHtml(order.created_at || "")}</td><td>${window.T1ShopFormat.escapeHtml(order.status || "")}</td><td>${window.T1ShopFormat.money(order.total_price)}</td></tr>`).join("")}</tbody></table></div>`;
    } catch (error) {
      list.innerHTML = `<p role="alert">${window.T1ShopFormat.escapeHtml(error.message)}</p>`;
    }
  }
  initialize();
})();
