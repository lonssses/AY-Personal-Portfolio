"use strict";

(() => {
  const header = document.querySelector(".site-header");
  const menuButton = document.querySelector("#menu-toggle");
  const navigation = document.querySelector("#site-nav");
  const languageControl = document.querySelector(".language-control");
  const desktopLayout = window.matchMedia("(min-width: 64rem)");

  function setMenu(open) {
    const desktop = desktopLayout.matches;
    menuButton.hidden = desktop;
    menuButton.setAttribute("aria-expanded", String(!desktop && open));
    navigation.hidden = !desktop && !open;
  }

  function syncLayout() {
    const focused = document.activeElement;
    const focusWasInMenu = navigation.contains(focused);
    const focusWasOnToggle = focused === menuButton;

    // Keep keyboard focus in the same order as the visible header.
    if (desktopLayout.matches) {
      languageControl.before(navigation);
    } else {
      languageControl.after(navigation);
    }
    setMenu(false);

    if (!desktopLayout.matches && focusWasInMenu) {
      menuButton.focus();
    } else if (desktopLayout.matches && focusWasOnToggle) {
      navigation.querySelector("a").focus();
    } else if (focusWasInMenu) {
      focused.focus();
    }
  }

  syncLayout();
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
  const page = document.documentElement;
  const copyVersion = page.dataset.copyVersion;
  if (!translations || !copyVersion || window.portfolioContentVersion !== copyVersion) {
    return;
  }

  const picker = document.querySelector("#language-picker");
  const description = document.querySelector('meta[name="description"]');
  const textNodes = document.querySelectorAll("[data-copy]");
  const labelNodes = document.querySelectorAll("[data-copy-label]");
  const languages = Array.from(picker.options, option => option.value);
  const requiredKeys = [
    "pageTitle", "metaDescription",
    ...Array.from(textNodes, element => element.dataset.copy),
    ...Array.from(labelNodes, element => element.dataset.copyLabel),
  ];
  const hasCompleteCopy = languages.every(language => {
    const copy = translations[language];
    return copy && requiredKeys.every(key => typeof copy[key] === "string" && copy[key].trim());
  });
  if (!hasCompleteCopy) {
    return;
  }

  const storageKey = "portfolio.language";

  function showLanguage(requestedLanguage) {
    const language = languages.includes(requestedLanguage) ? requestedLanguage : "en";
    const text = translations[language];

    for (const element of textNodes) {
      element.textContent = text[element.dataset.copy];
    }
    for (const element of labelNodes) {
      element.setAttribute("aria-label", text[element.dataset.copyLabel]);
    }

    page.lang = language;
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
  languageControl.hidden = false;

  picker.addEventListener("change", () => {
    showLanguage(picker.value);

    try {
      localStorage.setItem(storageKey, picker.value);
    } catch {
      // The visitor can still use the chosen language on this page.
    }
  });
})();
