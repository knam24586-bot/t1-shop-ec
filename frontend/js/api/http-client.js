(function (global) {
  "use strict";
  async function request(path, options) {
    const settings = Object.assign({ method: "GET", headers: {} }, options || {});
    const headers = new Headers(settings.headers);
    const token = global.T1ShopSession?.getAccessToken();
    if (token && !headers.has("Authorization")) headers.set("Authorization", "Bearer " + token);
    if (settings.body && !(settings.body instanceof FormData) && !headers.has("Content-Type")) headers.set("Content-Type", "application/json");
    let response;
    try {
      response = await fetch(global.T1ShopConfig.apiBase + path, Object.assign({}, settings, { headers }));
    } catch (_) {
      throw new Error("Không thể kết nối tới máy chủ. Hãy kiểm tra backend và thử lại.");
    }
    if (response.status === 401 && token) global.dispatchEvent(new CustomEvent("t1shop:session-expired"));
    const type = response.headers.get("content-type") || "";
    const body = type.includes("application/json") ? await response.json() : await response.text();
    if (!response.ok) {
      const error = body?.error;
      const detail = Array.isArray(error?.details) ? error.details.map((item) => item.message).join(" ") : "";
      throw new Error(detail || error?.message || body?.detail || "Yêu cầu không thành công.");
    }
    return body;
  }
  global.T1ShopHttp = Object.freeze({ request });
})(window);



