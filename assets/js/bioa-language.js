document.addEventListener("click", event => {
  const link = event.target?.closest?.(".bioa-lang a[hreflang], .bioa-mobile-menu-lang a[hreflang]");
  const language = link?.hreflang;
  if (language === "vi" || language === "en") {
    document.cookie = "__Host-bioa_lang=" + language + "; Path=/; Secure; SameSite=Lax";
  }
}, true);
