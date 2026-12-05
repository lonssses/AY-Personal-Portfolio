"use strict";

(() => {
  const header = document.querySelector(".site-header");
  const menuButton = document.querySelector("#menu-toggle");
  const navigation = document.querySelector("#site-nav");
  const desktopLayout = window.matchMedia("(min-width: 64rem)");

  function setMenu(open) {
    const desktop = desktopLayout.matches;
    menuButton.hidden = desktop;
    menuButton.setAttribute("aria-expanded", String(!desktop && open));
    navigation.hidden = !desktop && !open;
  }

  function syncLayout() {
    const focusWasInMenu = navigation.contains(document.activeElement);
    const focusWasOnToggle = document.activeElement === menuButton;
    setMenu(false);

    if (!desktopLayout.matches && focusWasInMenu) {
      menuButton.focus();
    } else if (desktopLayout.matches && focusWasOnToggle) {
      navigation.querySelector("a").focus();
    }
  }

  setMenu(false);
  if (typeof desktopLayout.addEventListener === "function") {
    desktopLayout.addEventListener("change", syncLayout);
  } else {
    desktopLayout.addListener(syncLayout);
  }

  menuButton.addEventListener("click", () => {
    setMenu(menuButton.getAttribute("aria-expanded") !== "true");
  });

  header.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && menuButton.getAttribute("aria-expanded") === "true") {
      setMenu(false);
      menuButton.focus();
    }
  });

  navigation.addEventListener("click", (event) => {
    const link = event.target.closest('a[href^="#"]');

    if (link && !desktopLayout.matches && !event.ctrlKey && !event.metaKey &&
        !event.shiftKey && !event.altKey && event.button === 0) {
      setMenu(false);
      document.getElementById(link.hash.slice(1)).focus({ preventScroll: true });
    }
  });

  const translations = window.portfolioContent;
  if (!translations) {
    return;
  }

  const storageKey = "portfolio.language";
  const picker = document.querySelector("#language-picker");
  const description = document.querySelector('meta[name="description"]');
  const textNodes = document.querySelectorAll("[data-copy]");
  const labelNodes = document.querySelectorAll("[data-copy-label]");

  function showLanguage(requestedLanguage) {
    const isSupported = Object.prototype.hasOwnProperty.call(translations, requestedLanguage);
    const language = isSupported ? requestedLanguage : "en";
    const text = translations[language];

    for (const element of textNodes) {
      element.textContent = text[element.dataset.copy];
    }
    for (const element of labelNodes) {
      element.setAttribute("aria-label", text[element.dataset.copyLabel]);
    }

    document.documentElement.lang = language;
    document.title = text.pageTitle;
    description.content = text.metaDescription;
    picker.value = language;
  }

  let savedLanguage = "en";
  try {
    savedLanguage = localStorage.getItem(storageKey);
  } catch {
    // The English page stays usable when the browser blocks storage.
  }

  showLanguage(savedLanguage);
  picker.closest(".language-control").hidden = false;

  picker.addEventListener("change", () => {
    showLanguage(picker.value);

    try {
      localStorage.setItem(storageKey, picker.value);
    } catch {
      // The visitor can still use the chosen language on this page.
    }
  });
})();
