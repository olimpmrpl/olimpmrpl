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

  // Highlight current page in navigation
  if (nav) {
    const path = location.pathname.split("/").pop() || "index.html";
    nav.querySelectorAll("a").forEach(a => {
      const href = a.getAttribute("href") || "";
      const page = href.split("#")[0];
      if (page === path || (path === "" && page === "index.html")) {
        a.classList.add("active");
      } else {
        a.classList.remove("active");
      }
    });
  }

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
  const rub = n => new Intl.NumberFormat("ru-RU", { maximumFractionDigits: 0 }).format(n) + " ₽";
  const calculate = () => {
    const total = Math.max(0, Number(price.value) || 0);
    const initial = Math.max(0, Number(down.value) || 0);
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
    [price, down, years, rate].forEach(el => {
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

  // Prepare a Telegram share message. User reviews and sends it themselves.
  $("requestForm")?.addEventListener("submit", e => {
    e.preventDefault();
    const type = $("requestType").value;
    const object = $("objectType").value;
    const budget = $("budget").value.trim();
    const wishes = $("wishes").value.trim();
    const name = $("clientName").value.trim();
    const parts = [
      "Здравствуйте! Хочу обратиться в агентство недвижимости «ОЛИМП».",
      "Запрос: " + type,
      "Объект: " + object,
      budget ? "Бюджет: " + budget + " ₽" : "",
      wishes ? "Пожелания: " + wishes : "",
      name ? "Имя: " + name : "",
      "Подскажите, пожалуйста, какие следующие шаги?"
    ].filter(Boolean);
    const message = encodeURIComponent(parts.join("\n"));
    window.open("https://t.me/share/url?url=https%3A%2F%2Ft.me%2Folimp_helper&text=" + message, "_blank", "noopener");
    $("formHint").textContent = "Сообщение подготовлено. Проверьте текст в Telegram и отправьте его агентству.";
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
  if (intent && $("requestType")) $("requestType").value = intent;
})();
