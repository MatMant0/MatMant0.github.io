{
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const root = document.documentElement;

  /* ---------- Numbers that count up ---------- */
  const count = el => {
    if (calm) return;
    const end = +el.dataset.count, dec = +(el.dataset.dec || 0), t0 = performance.now();
    const tick = now => {
      const k = Math.min(1, (now - t0) / 1100);
      el.textContent = (end * (1 - (1 - k) ** 4)).toFixed(dec);
      if (k < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  };

  /* ---------- Charts on the project pages ---------- */
  const charts = r => {
    const wer = $("#wer", r);
    // Word error rate in percent, from the team's paper
    const bar = (name, v, c) => `<div title="${name}: ${v}%"><i class="${c}" style="width:${v / 9.49 * 76}%" role="img" aria-label="${name}"></i><b>${v}%</b></div>`;
    if (wer) wer.innerHTML = [["Clear audio", 4.24, 8.08], ["Background noise", 5.66, 9.49]].map(([label, zoom, meet]) =>
      `<h3>${label}</h3>${bar("Zoom", zoom, "s1")}${bar("Google Meet", meet, "s2")}`).join("");
  };
  charts(document);

  /* ---------- Things rise in when they come into view ---------- */
  const seen = new IntersectionObserver(es => es.forEach(e => {
    if (!e.isIntersecting) return;
    seen.unobserve(e.target);
    e.target.classList.add("in");
    $$("[data-count]", e.target).forEach(count);
  }), { rootMargin: "0px 0px -8% 0px" });
  const reveal = r => $$(".big,.body,.panel,.story>div,.wide,.screens figure,.next b,.title,.tag,.lead,.numbers,.filters,.rows,.grid>div,.time li,.huge,.acts", r)
    .forEach(el => { el.classList.add("rv"); seen.observe(el); });
  reveal(document);

  if (document.body.classList.contains("home")) home();

  function home() {
    const screens = $$(".screen"), ids = screens.map(s => s.id);
    const links = $$("nav .l"), next = $("#next"), dots = $("#dots");
    const wide = matchMedia("(min-width: 861px)"), mouse = matchMedia("(pointer: fine)");
    dots.innerHTML = ids.map(id => `<a href="#${id}" tabindex="-1"></a>`).join("");

    /* ---------- One screen at a time ---------- */
    let starts = [], cur = -1, vh = innerHeight;
    const measure = () => {
      vh = innerHeight;
      let y = 0;
      starts = screens.map(s => { const h = s.offsetHeight, a = y; y += h; s.style.setProperty("--top", Math.min(0, vh - h) + "px"); return a; });
      paint();
    };
    const spare = i => Math.max(0, screens[i].offsetHeight - vh);   // how far a tall screen can scroll by itself
    const paint = () => {
      const y = scrollY;
      let i = 0;
      starts.forEach((s, k) => { if (y >= s - vh / 2) i = k; });
      if (wide.matches) screens.forEach((s, k) => {
        const p = (y - starts[k] - spare(k)) / vh;
        s.style.setProperty("--dim", k < screens.length - 1 && p > 0 ? Math.min(.6, p * .6).toFixed(3) : 0);
      });
      document.body.classList.toggle("mid", spare(i) > 60 && y < starts[i] + spare(i) - 4);
      if (i === cur) return;
      cur = i;
      links.forEach(a => a.classList.toggle("on", a.hash === "#" + ids[i]));
      [...dots.children].forEach((d, k) => d.classList.toggle("on", k === i));
      const last = i === screens.length - 1;
      next.firstChild.textContent = last ? "Back to start" : screens[i + 1].dataset.name;
      next.classList.toggle("up", last);
    };
    let ride = 0;   // the running scroll animation, 0 when still
    const glide = to => {
      const from = scrollY, t0 = performance.now();
      cancelAnimationFrame(ride);
      const tick = now => {
        const k = Math.max(0, Math.min(1, (now - t0) / 750)), e = k < .5 ? 4 * k ** 3 : 1 - (2 - 2 * k) ** 3 / 2;
        scrollTo({ top: from + (to - from) * e, behavior: "instant" });
        ride = k < 1 ? requestAnimationFrame(tick) : 0;
      };
      ride = requestAnimationFrame(tick);
    };
    ["touchstart", "pointerdown"].forEach(ev => addEventListener(ev, () => { cancelAnimationFrame(ride); ride = 0; }, { passive: true }));
    const go = (i, how = "smooth") => {
      i = Math.max(0, Math.min(screens.length - 1, i));
      if (calm || how === "instant") { cancelAnimationFrame(ride); ride = 0; scrollTo({ top: starts[i], behavior: "instant" }); }
      else glide(starts[i]);
      history.replaceState(null, "", i ? "#" + ids[i] : location.pathname + location.search);
    };
    addEventListener("scroll", paint, { passive: true });
    new ResizeObserver(measure).observe($("main"));
    addEventListener("resize", measure);
    measure();
    if (ids.includes(location.hash.slice(1))) { const i = ids.indexOf(location.hash.slice(1)); go(i, "instant"); addEventListener("load", () => { measure(); go(i, "instant"); }); }
    next.addEventListener("click", () => go(cur === screens.length - 1 ? 0 : cur + 1));
    document.addEventListener("click", e => {
      const a = e.target.closest('a[href^="#"]');
      const i = a ? ids.indexOf(a.hash.slice(1)) : -1;
      if (i < 0) return;
      e.preventDefault();
      $("#menu").close();
      go(i);
    });
    // Tabbing to something on a covered screen brings that screen back
    $("main").addEventListener("focusin", e => {
      const i = screens.indexOf(e.target.closest(".screen"));
      if (i >= 0 && i !== cur && e.target.matches(":focus-visible")) go(i, "instant");
    });

    // One turn of the wheel moves one screen. Tall screens scroll normally until their end.
    const paged = () => wide.matches && mouse.matches && !calm && !$("dialog[open]");
    const room = d => d > 0 ? scrollY < starts[cur] + spare(cur) - 2 : scrollY > starts[cur] + 2;
    let locked = 0, last = 0;
    addEventListener("wheel", e => {
      if (e.ctrlKey || !e.deltaY || !paged()) return;
      const now = performance.now(), fresh = now - last > 140, d = Math.sign(e.deltaY);
      last = now;
      e.preventDefault();
      if (now > locked && spare(cur) > 60 && room(d)) {   // scroll inside a tall screen, but never past its edge
        const step = e.deltaMode ? e.deltaY * 32 : e.deltaY;
        scrollTo({ top: Math.max(starts[cur], Math.min(starts[cur] + spare(cur), scrollY + step)), behavior: "instant" });
        if (!room(d)) locked = now + 350;
        return;
      }
      if (now < locked || (!fresh && now < locked + 450)) return;
      locked = now + 800;
      go(cur + d);
    }, { passive: false });
    // Never rest halfway between two screens (after dragging the scrollbar or pressing Space)
    addEventListener("scrollend", () => {
      if (ride || !paged()) return;
      const i = starts.findLastIndex(s => scrollY >= s - 1), past = scrollY - starts[i] - spare(i);
      if (i >= 0 && i < screens.length - 1 && past > 2) go(past > vh / 2 ? i + 1 : i);
    });
    addEventListener("keydown", e => {
      const d = { ArrowDown: 1, PageDown: 1, ArrowUp: -1, PageUp: -1 }[e.key];
      if (d && ride && paged()) return e.preventDefault();
      if (!d || !paged() || (spare(cur) > 60 && room(d))) return;
      e.preventDefault();
      go(cur + d);
    });

    /* ---------- Name: letters stretch like an equalizer near the cursor ---------- */
    $$("#home h1 span").forEach((s, r) => { s.innerHTML = [...s.textContent].map((c, i) => `<i style="--i:${i + r * 5}">${c}</i>`).join(""); });
    const letters = $$("#home h1 i");
    if (!calm && mouse.matches) {
      $("#home").addEventListener("pointermove", e => letters.forEach(l => {
        const b = l.getBoundingClientRect(), d = Math.abs(e.clientX - b.left - b.width / 2) / innerWidth;
        l.style.scale = `1 ${(1 + .26 * Math.max(0, 1 - d * 5)).toFixed(3)}`;
      }));
      $("#home").addEventListener("pointerleave", () => letters.forEach(l => { l.style.scale = ""; }));
    }

    /* ---------- Loader ---------- */
    if (root.classList.contains("loading")) {
      const box = $("#loader"), num = $("b", box), bars = $$(".lb i", box), t0 = performance.now();
      const tick = now => {
        const k = Math.min(1, (now - t0) / 1300);
        num.textContent = Math.round(k * 100) + "%";
        bars.forEach((b, i) => { b.style.scale = `1 ${(k * (.55 + .45 * Math.sin(now / 90 + i * 1.7))).toFixed(3)}`; });
        if (k < 1) return requestAnimationFrame(tick);
        box.classList.add("up");
      };
      requestAnimationFrame(tick);
      setTimeout(() => box.classList.add("up"), 1500);
      setTimeout(() => root.classList.remove("loading"), 2100);
    }

    /* ---------- Projects: filters and the card that follows the cursor ---------- */
    const filters = $$(".filters button"), items = $$(".rows li"), card = $("#card");
    filters.forEach(b => b.addEventListener("click", () => {
      filters.forEach(x => x.setAttribute("aria-pressed", x === b));
      items.forEach(li => { li.hidden = !!b.dataset.f && !li.dataset.tags.split(" ").includes(b.dataset.f); });
    }));
    if (mouse.matches) {
      $(".rows").addEventListener("pointermove", e => {
        const row = e.target.closest(".row");
        if (!row) return;
        const pic = $(".shot", row).innerHTML;
        if (card.dataset.for !== row.href) { card.dataset.for = row.href; card.firstChild.innerHTML = pic; }
        const x = Math.min(innerWidth - 270, e.clientX + 24), y = Math.max(10, Math.min(innerHeight - 190, e.clientY - 200));
        card.style.transform = `translate(${x}px,${y}px)`;
        card.classList.add("on");
      });
      $(".rows").addEventListener("pointerleave", () => card.classList.remove("on"));
      addEventListener("scroll", () => card.classList.remove("on"), { passive: true });
    }

    /* ---------- Project panel: shows the project page without leaving this one ---------- */
    const panel = $("#case"), inside = $(".inside", panel);
    const open = async url => {
      let page;
      try { const r = await fetch(url); if (!r.ok) throw 0; page = new DOMParser().parseFromString(await r.text(), "text/html"); }
      catch { location.href = url; return; }
      const parts = [page.querySelector("main"), page.querySelector(".next")];
      parts.forEach(p => ["src", "href"].forEach(k => [p, ...p.querySelectorAll(`[${k}]`)].forEach(el => { if (el.hasAttribute(k)) el.setAttribute(k, new URL(el.getAttribute(k), url).href); })));
      const box = document.createElement("div");
      box.append(...parts[0].childNodes);
      inside.replaceChildren(box, parts[1]);
      card.classList.remove("on");
      charts(inside);
      if (!panel.open) panel.showModal();
      panel.scrollTop = 0;
      panel.setAttribute("aria-label", $("h1", inside).textContent);
      reveal(inside);
    };
    document.addEventListener("click", e => {
      const a = e.target.closest(".row, #case .next");
      if (!a || e.ctrlKey || e.metaKey || e.shiftKey || e.button) return;
      e.preventDefault();
      open(a.href);
    });
    panel.addEventListener("close", () => inside.replaceChildren());

    /* ---------- CV viewer, menu, closing ---------- */
    const doc = $("#doc");
    $$("[data-cv]").forEach(a => a.addEventListener("click", e => {
      if (!wide.matches || !mouse.matches || navigator.pdfViewerEnabled === false || e.ctrlKey || e.metaKey || e.shiftKey) return;
      e.preventDefault();
      $(".inside", doc).innerHTML = `<iframe title="CV of Matthew Hermanto" src="${a.href}"></iframe>`;
      doc.showModal();
    }));
    $("#menu-open").addEventListener("click", () => $("#menu").showModal());
    $$("dialog").forEach(d => d.addEventListener("click", e => { if (e.target === d || e.target.closest("[data-close]")) d.close(); }));

    /* ---------- Copy email and the clock ---------- */
    const copy = $("#copy"), mail = copy.dataset.mail;
    copy.addEventListener("click", async () => {
      try { await navigator.clipboard.writeText(mail); copy.textContent = "Email copied"; }
      catch { location.href = "mailto:" + mail; }
      setTimeout(() => { copy.textContent = mail; }, 1800);
    });
    const clock = $("#clock");
    const time = () => { clock.textContent = `Jakarta, ${new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Jakarta", hour: "2-digit", minute: "2-digit" }).format()} WIB`; };
    time();
    setInterval(time, 10000);
  }
}
