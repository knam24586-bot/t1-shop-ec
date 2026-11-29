(function () {
  "use strict";

  const form = document.getElementById("signupForm");
  if (!form) return;
  const message = document.getElementById("authMessage");
  const submit = form.querySelector('button[type="submit"]');

  function showMessage(text, type) {
    if (!message) return;
    message.textContent = text;
    message.classList.toggle("auth-message--error", type === "error");
    message.classList.toggle("auth-message--success", type === "success");
  }

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    const payload = {
      full_name: document.getElementById("signupName").value.trim(),
      email: document.getElementById("signupEmail").value.trim(),
      phone: document.getElementById("signupPhone").value.trim(),
      password: document.getElementById("signupPassword").value
    };
    const confirmation = document.getElementById("confirmPassword").value;

    if (payload.full_name.length < 2) return showMessage("Họ tên phải có ít nhất 2 ký tự.", "error");
    if (!window.T1ShopValidation.email(payload.email)) return showMessage("Email không đúng định dạng.", "error");
    if (!window.T1ShopValidation.phone(payload.phone)) return showMessage("Số điện thoại không đúng định dạng.", "error");
    if (!window.T1ShopValidation.password(payload.password)) return showMessage("Mật khẩu phải có ít nhất 8 ký tự.", "error");
    if (payload.password !== confirmation) return showMessage("Mật khẩu xác nhận không khớp.", "error");

    if (submit) { submit.disabled = true; submit.setAttribute("aria-busy", "true"); }
    showMessage("Đang tạo tài khoản…", "");
    try {
      await window.T1ShopAuthApi.register(payload);
      location.assign("./Login.html?registered=1");
    } catch (error) {
      showMessage(error.message || "Không thể tạo tài khoản. Hãy thử lại.", "error");
    } finally {
      if (submit) { submit.disabled = false; submit.removeAttribute("aria-busy"); }
    }
  });
})();
