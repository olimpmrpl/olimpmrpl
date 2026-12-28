(() => {
  const $ = (id) => document.getElementById(id);
  const menuToggle = $("menuToggle");
  const nav = $("mainNav");

  const themeToggle = $("themeToggle");
  if (themeToggle) {
    themeToggle.addEventListener("click", () => {
      const next = document.documentElement.dataset.theme === "light" ? "dark" : "light";
      document.documentElement.dataset.theme = next;
      try { localStorage.setItem("olimp-theme", next); } catch (e) {}
    });
  }

  const currentPage = () => {
    const raw = location.pathname.split("/").pop();
    return !raw || !raw.includes(".") ? "index.html" : raw;
  };

  // Highlight current page in navigation, including catalog hash tabs.
  const updateNavActive = () => {
    if (!nav) return;
    const path = currentPage();
    const hash = location.hash.slice(1) || "flat";
    nav.querySelectorAll("a").forEach(a => {
      const href = a.getAttribute("href") || "";
      const [page, linkHash] = href.split("#");
      let active = page === path;
      if (active && path === "catalog.html") {
        if (linkHash === "rent") active = hash === "rent";
        else if (linkHash === "flat") active = hash !== "rent";
      }
      a.classList.toggle("active", active);
      if (active) a.setAttribute("aria-current", "page");
      else a.removeAttribute("aria-current");
    });
  };
  updateNavActive();
  addEventListener("hashchange", updateNavActive);

  // Mobile bottom tabs for quick navigation.
  const tabItems = [
    { page: "index.html", href: "index.html", label: "Главная", icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 10.5 12 3l9 7.5"/><path d="M5 9.5V21h14V9.5"/></svg>' },
    { page: "catalog.html", href: "catalog.html#flat", label: "Каталог", icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/></svg>' },
    { page: "services.html", href: "services.html", label: "Услуги", icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="7" width="18" height="13" rx="2"/><path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>' },
    { page: "social.html", href: "social.html", label: "Соцсети", icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="9" cy="8" r="3"/><path d="M3 20c0-3.3 2.7-6 6-6s6 2.7 6 6"/><circle cx="17" cy="9" r="2.5"/><path d="M16 14c2.8.5 5 2.9 5 6"/></svg>' },
    { page: "contacts.html", href: "contacts.html", label: "Контакты", icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 3h4l2 5-3 2a12 12 0 0 0 6 6l2-3 5 2v4a2 2 0 0 1-2 2A17 17 0 0 1 3 5a2 2 0 0 1 2-2z"/></svg>' }
  ];
  const path = currentPage();
  const tabBar = document.createElement("nav");
  tabBar.className = "tab-bar";
  tabBar.setAttribute("aria-label", "Мобильная навигация");
  tabItems.forEach(item => {
    const link = document.createElement("a");
    link.href = item.href;
    if (item.page === path) {
      link.classList.add("active");
      link.setAttribute("aria-current", "page");
    }
    link.innerHTML = item.icon + `<span>${item.label}</span>`;
    tabBar.append(link);
  });
  document.body.append(tabBar);

  // Mobile navigation: closes on link selection, Escape and outside click.
  if (menuToggle && nav) {
    const closeMenu = () => {
      nav.classList.remove("open");
      menuToggle.setAttribute("aria-expanded", "false");
      menuToggle.setAttribute("aria-label", "Открыть меню");
      document.body.classList.remove("menu-open");
    };
    menuToggle.addEventListener("click", () => {
      const open = menuToggle.getAttribute("aria-expanded") !== "true";
      menuToggle.setAttribute("aria-expanded", String(open));
      menuToggle.setAttribute("aria-label", open ? "Закрыть меню" : "Открыть меню");
      nav.classList.toggle("open", open);
      document.body.classList.toggle("menu-open", open);
    });
    nav.querySelectorAll("a").forEach(a => a.addEventListener("click", closeMenu));
    document.addEventListener("keydown", e => { if (e.key === "Escape") closeMenu(); });
    document.addEventListener("click", e => {
      const insideHeader = e.target instanceof Element && e.target.closest(".header");
      if (!insideHeader) closeMenu();
    });
    window.addEventListener("resize", () => { if (window.innerWidth > 1180) closeMenu(); });
  }

  // Soft reveal animations; content remains visible if IntersectionObserver is unavailable.
  const revealTargets = document.querySelectorAll(
    ".value-card,.service-card,.newbuild-visual,.newbuild-copy,.process-item,.check-row,.contact-card,.faq-list details,.career-banner,.quick-grid>a"
  );
  if ("IntersectionObserver" in window && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    revealTargets.forEach(el => el.classList.add("reveal"));
    const observer = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.add("visible");
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12, rootMargin: "0px 0px -35px 0px" });
    revealTargets.forEach(el => observer.observe(el));
  }

  // Mortgage calculator: validates input and handles zero interest.
  const price = $("propertyPrice"), down = $("downPayment"), years = $("loanYears"), rate = $("loanRate");
  const payment = $("monthlyPayment"), summary = $("loanSummary");
  const formatAmountValue = value => {
    const digits = String(value).replace(/\D/g, "").replace(/^0+(?=\d)/, "");
    return digits ? digits.replace(/\B(?=(\d{3})+(?!\d))/g, " ") : "";
  };
  const parseAmount = el => {
    const digits = String(el.value).replace(/\D/g, "");
    return digits ? Number(digits) : 0;
  };
  const rub = n => Math.round(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, " ") + " ₽";
  const formatAmountInput = el => {
    const oldValue = el.value;
    const caret = el.selectionStart ?? oldValue.length;
    const digitsBefore = oldValue.slice(0, caret).replace(/\D/g, "").length;
    const formatted = formatAmountValue(oldValue);
    el.value = formatted;
    let digitsSeen = 0;
    let position = formatted.length;
    if (digitsBefore === 0) {
      position = 0;
    } else {
      for (let i = 0; i < formatted.length; i++) {
        if (/\d/.test(formatted[i])) digitsSeen++;
        if (digitsSeen === digitsBefore) {
          position = i + 1;
          break;
        }
      }
    }
    el.setSelectionRange(position, position);
  };
  const calculate = () => {
    const total = Math.max(0, parseAmount(price));
    const initial = Math.max(0, parseAmount(down));
    const term = Math.max(1, Number(years.value) || 1) * 12;
    const annual = Math.min(40, Math.max(0, Number(rate.value) || 0)) / 100;
    const loan = Math.max(0, total - initial);
    if (!total || initial > total) {
      payment.textContent = "Проверьте данные";
      summary.textContent = initial > total ? "Первоначальный взнос не может быть больше стоимости объекта." : "Укажите стоимость недвижимости.";
      return;
    }
    const monthlyRate = annual / 12;
    const amount = monthlyRate === 0 ? loan / term : loan * monthlyRate / (1 - Math.pow(1 + monthlyRate, -term));
    payment.textContent = rub(amount);
    summary.textContent = "Сумма кредита: " + rub(loan) + " · Срок: " + (term / 12) + " лет";
  };
  if (price && down && years && rate && payment) {
    [price, down].forEach(el => {
      el.value = formatAmountValue(el.value);
      el.addEventListener("input", () => {
        formatAmountInput(el);
        calculate();
      });
      el.addEventListener("change", () => {
        formatAmountInput(el);
        calculate();
      });
    });
    [years, rate].forEach(el => {
      el.addEventListener("input", calculate);
      el.addEventListener("change", calculate);
    });
    calculate();
  }

  // Fill the request type from contextual links.
  document.querySelectorAll("[data-intent]").forEach(link => {
    link.addEventListener("click", () => {
      const field = $("requestType");
      if (field) field.value = link.dataset.intent;
    });
  });

  // Open the Telegram chat and prepare a friendly message for copying.
  $("requestForm")?.addEventListener("submit", e => {
    e.preventDefault();
    const type = $("requestType").value;
    const object = $("objectType").value;
    const budget = $("budget").value.trim();
    const wishes = $("wishes").value.trim();
    const name = $("clientName").value.trim();
    const objectText = object === "Пока не определился" ? "недвижимость" : object.toLowerCase();
    let requestLine;
    if (/продаж/i.test(type)) requestLine = `Хочу продать: ${objectText}`;
    else if (/аренд/i.test(type)) requestLine = `Хочу снять в аренду: ${objectText}`;
    else if (/покупк/i.test(type)) requestLine = `Хочу купить: ${objectText}`;
    else requestLine = `Меня интересует: ${type.toLowerCase()}`;
    const message = [
      `Привет! Меня зовут: ${name || "—"}`,
      requestLine,
      `Бюджет: ${budget ? budget + " ₽" : "—"}`,
      `Пожелания: ${wishes || "—"}`,
      "Подскажите, с чего начать?"
    ].join("\n");

    let messageBox = $("preparedMessage");
    if (!messageBox) {
      messageBox = document.createElement("textarea");
      messageBox.id = "preparedMessage";
      messageBox.className = "prepared-message";
      messageBox.readOnly = true;
      messageBox.rows = 6;
      messageBox.setAttribute("aria-label", "Текст сообщения для Telegram");
      $("requestForm").insertBefore(messageBox, $("formHint"));
    }
    messageBox.value = message;

    let copied = Promise.resolve(false);
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        copied = navigator.clipboard.writeText(message).then(() => true).catch(() => false);
      }
    } catch (error) {
      copied = Promise.resolve(false);
    }
    window.open("https://t.me/olimp_helper", "_blank", "noopener");
    copied.then(ok => {
      $("formHint").textContent = ok
        ? "Чат @olimp_helper открыт. Сообщение скопировано — вставьте его в чат (Ctrl+V или длинное нажатие → Вставить)."
        : "Чат @olimp_helper открыт. Скопируйте текст из поля ниже и вставьте его в чат.";
    });
  });

  // Current year in footer.
  if ($("year")) $("year").textContent = new Date().getFullYear();

  // Scroll progress bar, rAF-throttled to stay smooth.
  const progress = document.createElement("div");
  progress.id = "scrollProgress";
  document.body.append(progress);
  let progressTicking = false;
  const updateProgress = () => {
    const el = document.documentElement;
    const max = el.scrollHeight - el.clientHeight;
    const value = max > 0 ? el.scrollTop / max : 0;
    progress.style.transform = `scaleX(${value})`;
    progressTicking = false;
  };
  addEventListener("scroll", () => {
    if (!progressTicking) {
      progressTicking = true;
      requestAnimationFrame(updateProgress);
    }
  }, { passive: true });
  updateProgress();

  // Make opening one FAQ close the others for a calmer mobile experience.
  const faqItems = [...document.querySelectorAll(".faq-list details")];
  faqItems.forEach(item => item.addEventListener("toggle", () => {
    if (item.open) faqItems.filter(other => other !== item).forEach(other => other.open = false);
  }));
  const intent = new URLSearchParams(location.search).get("intent");
  const requestType = $("requestType");
  if (intent && requestType && [...requestType.options].some(option => option.value === intent)) {
    requestType.value = intent;
  }
})();
