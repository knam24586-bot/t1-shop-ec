(function (global) { "use strict"; global.T1ShopValidation = Object.freeze({ email: (value) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(value || "").trim()), phone: (value) => /^\+?[0-9\s().-]{9,16}$/.test(String(value || "").trim()), password: (value) => String(value || "").length >= 8 }); })(window);



