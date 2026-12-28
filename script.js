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
  // Units sold per month in the ZARA dataset, January 2018 to December 2022
  const sales = [
    2763,3262,2740,2805,3286,3202,2638,2894,2287,3490,3038,2970,
    2965,3289,2928,2241,3305,2638,3003,3252,2500,3439,2176,3059,
    2899,2410,3485,2775,3285,2729,3044,2892,3366,3520,2303,2942,
    2074,3260,3383,2735,2628,2028,3110,3132,2882,3134,3306,2893,
    2918,2703,2963,2959,2574,3169,3011,2352,2555,3014,3170,3492];
  const months = ["January","February","March","April","May","June","July","August","September","October","November","December"];
  const top = Math.max(...sales), low = Math.min(...sales);
  let stopMusic = () => {};

  const charts = r => {
    const eq = $("#eq", r), ci = $("#ci", r), wer = $("#wer", r);
    if (eq) {
      eq.innerHTML = sales.map(v => `<i style="height:${v / top * 100}%"></i>`).join("");
      const cells = [...eq.children], readout = $("#readout", r), intro = readout.textContent, play = $("#play", r);
      const show = i => {
        cells.forEach((c, k) => c.classList.toggle("on", k === i));
        readout.textContent = i < 0 ? intro : `${months[i % 12]} ${2018 + Math.floor(i / 12)}: ${sales[i].toLocaleString("en-US")} units sold`;
      };
      const at = e => { const b = eq.getBoundingClientRect(); return Math.max(0, Math.min(59, Math.floor((e.clientX - b.left) / b.width * 60))); };
      let timer = 0, audio;
      ["pointermove", "pointerdown"].forEach(ev => eq.addEventListener(ev, e => { if (!timer) show(at(e)); }));
      eq.addEventListener("pointerleave", () => { if (!timer) show(-1); });
      // Play the data: higher sales, higher note (pentatonic scale)
      const scale = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24];
      const stop = stopMusic = () => { clearInterval(timer); timer = 0; play.textContent = "Play the data"; show(-1); };
      play.addEventListener("click", () => {
        if (timer) return stop();
        try { audio ??= new AudioContext(); audio.resume(); } catch { audio = null; }
        let i = 0;
        play.textContent = "Stop";
        const step = () => {
          if (i >= sales.length) return stop();
          show(i);
          if (audio) {
            const n = scale[Math.round((sales[i] - low) / (top - low) * (scale.length - 1))];
            const o = audio.createOscillator(), g = audio.createGain(), t = audio.currentTime;
            o.type = "triangle"; o.frequency.value = 261.63 * 2 ** (n / 12);
            g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.16, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.32);
            o.connect(g).connect(audio.destination); o.start(t); o.stop(t + 0.34);
          }
          i++;
        };
        timer = setInterval(step, 135);
        step();
      });
    }
    // ZARA, summer items: category, items, average units, 95% CI. Recalculate with zara/recheck.py
    const summer = [["Jeans",20,313,257.9,368.1],["Skirt",13,300.9,226.7,375.2],["Shoes",9,271.9,139,404.8],["Blouse",20,267.2,202.2,332.1],["Shirt",21,263.2,206.4,320],["Dress",12,235.7,159.7,311.6],["Jacket",12,209.6,150.2,268.9],["Shorts",7,184,72.2,295.8]];
    const pct = v => (v / 420 * 100).toFixed(2) + "%";
    if (ci) ci.innerHTML = summer.map(([name, n, mean, lo, hi]) =>
      `<div class="${name === "Blouse" ? "on" : ""}" title="${name}: ${mean} units per item, 95% CI ${lo} to ${hi}, ${n} items"><span>${name}</span><span class="plot"><i style="left:${pct(lo)};width:${pct(hi - lo)}"></i><u style="left:${pct(mean)}"></u></span><b>${Math.round(mean)}</b></div>`).join("");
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
  const reveal = r => $$(".big,.body,.panel,.story>div,.wide,.listen h2,.screens figure,.next b,.title,.tag,.lead,.numbers,.filters,.rows,.grid>div,.time li,.huge,.acts", r)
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
      stopMusic();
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
    panel.addEventListener("close", () => { stopMusic(); inside.replaceChildren(); });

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
