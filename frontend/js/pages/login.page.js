(function () {
  "use strict";

  const form = document.getElementById("loginForm");
  if (!form) return;
  const message = document.getElementById("authMessage");
  const submit = form.querySelector('button[type="submit"]');

  function showMessage(text, type) {
    if (!message) return;
    message.textContent = text;
    message.classList.toggle("auth-message--error", type === "error");
    message.classList.toggle("auth-message--success", type === "success");
  }

  const params = new URLSearchParams(location.search);
  if (params.has("registered")) showMessage("Tạo tài khoản thành công. Hãy đăng nhập để tiếp tục.", "success");
  else if (params.has("expired")) showMessage("Phiên đăng nhập đã hết hạn. Hãy đăng nhập lại.", "error");
  else if (params.has("auth")) showMessage("Vui lòng đăng nhập để tiếp tục.", "error");
  else if (params.has("logged_out")) showMessage("Bạn đã đăng xuất thành công.", "success");

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    const identifier = document.getElementById("loginEmail").value.trim();
    const password = document.getElementById("loginPassword").value;
    if (!identifier || !password) {
      showMessage("Vui lòng nhập đầy đủ email/số điện thoại và mật khẩu.", "error");
      return;
    }

    if (submit) { submit.disabled = true; submit.setAttribute("aria-busy", "true"); }
    showMessage("Đang đăng nhập…", "");
    try {
      if (!window.T1ShopAuthApi || typeof window.T1ShopAuthApi.login !== "function" || !window.T1ShopAuth) {
        throw new Error("Không tải được mô-đun đăng nhập. Hãy tải lại trang hoặc kiểm tra các tệp JavaScript.");
      }
      const result = await window.T1ShopAuthApi.login({ identifier, password });
      window.T1ShopAuth.saveSession(result.access_token, result.user);
      const storedReturnUrl = sessionStorage.getItem("t1shop-return-url");
      sessionStorage.removeItem("t1shop-return-url");
      let destination = "./E-CommerceHomePage.html";
      if (storedReturnUrl) {
        try {
          const candidate = new URL(storedReturnUrl, location.href);
          if (candidate.origin === location.origin) {
            destination = candidate.pathname.toLowerCase().endsWith("/home.html")
              ? "./E-CommerceHomePage.html" + candidate.search + candidate.hash
              : candidate.href;
          }
        } catch (_) {}
      }
      showMessage("Đăng nhập thành công. Đang chuyển trang…", "success");
      setTimeout(() => location.assign(destination), 300);
    } catch (error) {
      showMessage(error.message || "Không thể đăng nhập. Hãy thử lại.", "error");
    } finally {
      if (submit) { submit.disabled = false; submit.removeAttribute("aria-busy"); }
    }
  });
})();
