// Builds the DOM: the row of cards (layout, hit areas, hidden videos), the four corner controls, the full list and the
// two sheets (profile, contact). Everything user-visible is Spanish; the code is English.

const h = (tag, attrs = {}, ...kids) => {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (v === null || v === undefined || v === false) continue;
    if (k === "class") el.className = v; else if (k === "text") el.textContent = v; else if (k.startsWith("on")) el.addEventListener(k.slice(2), v); else el.setAttribute(k, v === true ? "" : v);
  }
  for (const kid of kids.flat()) if (kid !== null && kid !== undefined && kid !== false) el.append(kid.nodeType ? kid : document.createTextNode(kid));
  return el;
};

export function contactLinks(contact) {
  const msg = encodeURIComponent("Hola Kevin, vi tu sitio y me gustaría platicar contigo sobre: ");
  return {
    whatsapp: `https://wa.me/${contact.whatsapp}?text=${msg}`,
    email: `mailto:${contact.email}?subject=${encodeURIComponent("Quiero platicar contigo")}&body=${encodeURIComponent("Hola Kevin,\n\nMe gustaría platicar contigo sobre: ")}`,
  };
}

export function buildUI(data) {
  const app = document.getElementById("app");
  const links = contactLinks(data.contact);

  // the row
  const track = h("div", { class: "track" });
  const ver = data.mediaVersion ? `?v=${data.mediaVersion}` : "";      // a changed picture must never be shown from an old copy in the visitor's cache
  const cardEls = data.cards.map((c) => {
    let media = null;
    if (c.kind === "video" || c.video) {
      const video = h("video", { id: `video-${c.id}`, loop: true, playsinline: true, autoplay: true, preload: "auto", poster: `${c.video}.jpg${ver}`, "aria-hidden": "true" },
        h("source", { src: `${c.video}.mp4${ver}`, type: "video/mp4" }), h("source", { src: `${c.video}.webm${ver}`, type: "video/webm" }));
      video.muted = true;            // the property, not just the attribute: only then is autoplay allowed
      video.playsInline = true;
      media = h("div", { class: "media" }, video);
    }
    const cta = c.kind === "cta" && !c.video ? [h("span", { class: "cta-line" }, c.line), h("span", { class: "cta-sub" }, "Cuéntamelo y lo platicamos.")] : null;   // only seen in the plain list (WebGL draws it otherwise)
    const a = h("a", { class: "card", href: `#/ejemplo/${c.id}`, "aria-label": c.title, "data-id": c.id }, media, cta, h("span", { class: "name" }, c.title));
    track.append(a);
    return a;
  });
  const row = h("div", { class: "row" }, track);

  // corners
  const brand = h("a", { class: "nav tl", href: "#/", "aria-label": "Cuadra, inicio" }, data.brand);
  const profileBtn = h("button", { class: "nav tr", type: "button", id: "btn-profile" }, "Perfil");
  const modeFeatured = h("button", { type: "button", "aria-pressed": "true", id: "mode-featured" }, "Destacados");
  const modeFull = h("button", { type: "button", "aria-pressed": "false", id: "mode-full" }, "Todos");
  const modeBar = h("div", { class: "nav bl" }, modeFeatured, h("span", { class: "off", "aria-hidden": "true" }, "/"), modeFull);
  const contactBtn = h("button", { class: "nav br", type: "button", id: "btn-contact" }, "Contacto");

  // the full list: everything, built and coming, as centred text
  const fullP = h("p", {});
  const names = [...data.cards.filter((c) => c.kind === "video").map((c) => ({ t: c.title, id: c.id })), ...data.soon.map((t) => ({ t, soon: true }))];
  names.forEach((n, i) => {
    if (i) fullP.append(h("span", { class: "dot", "aria-hidden": "true" }, "·"));
    fullP.append(n.soon ? h("span", { class: "soon", title: "Próximamente" }, n.t) : h("a", { href: `#/ejemplo/${n.id}` }, n.t));
  });
  const full = h("div", { id: "full", "aria-hidden": "true" }, fullP);

  // sheets
  const mkSheet = (id, label, ...content) => {
    const close = h("button", { class: "close", type: "button", "data-close": id }, "Cerrar");
    return h("section", { class: "sheet", id, role: "dialog", "aria-modal": "true", "aria-label": label, "aria-hidden": "true" }, close, h("div", { class: "inner" }, content));
  };
  const WA_BASE = links.whatsapp, MAIL_BASE = links.email;
  const pill = (label, attrs, primary) => h("a", { class: `btn-pill${primary ? " primary" : ""}`, ...attrs }, label, h("span", { "aria-hidden": "true", class: "arr" }, "→"));

  // PROFILE: who and how. A statement, three steps, the tags, and one way on to the contact sheet.
  const toContact = h("button", { class: "btn-pill primary", type: "button", id: "profile-to-contact" }, "Hablemos", h("span", { "aria-hidden": "true", class: "arr" }, "→"));
  const profile = mkSheet("sheet-profile", "Perfil",
    h("span", { class: "eyebrow" }, `${data.contact.person} · ${data.contact.city}`),
    h("h2", {}, "Dime qué necesitas y lo construyo."),
    h("ol", { class: "steps" },
      h("li", {}, h("b", {}, "1"), "Me cuentas lo que tienes en mente"),
      h("li", {}, h("b", {}, "2"), "Te preparo una cotización"),
      h("li", {}, h("b", {}, "3"), "Lo construyo y queda funcionando")),
    h("p", { class: "tags" }, `Por ejemplo — ${data.tags.join(" · ")}`),
    toContact);

  // CONTACT: the action. Pick what it is about, then write by WhatsApp or mail with that already in the message.
  const waBtn = pill("Escribirme por WhatsApp", { href: WA_BASE, target: "_blank", rel: "noopener", id: "contact-wa" }, true);
  const mailBtn = pill("Mandar un correo", { href: MAIL_BASE, id: "contact-mail" }, false);
  const chips = h("div", { class: "chips", role: "group", "aria-label": "¿Sobre qué quieres platicar?" }, data.topics.map((t) =>
    h("button", { type: "button", class: "chip", "aria-pressed": "false", "data-topic": t }, t)));
  const setTopic = (topic) => {
    const msg = topic ? `Hola Kevin, vi tu sitio y me gustaría platicar contigo sobre: ${topic.toLowerCase()}. ` : "Hola Kevin, vi tu sitio y me gustaría platicar contigo sobre: ";
    waBtn.href = `https://wa.me/${data.contact.whatsapp}?text=${encodeURIComponent(msg)}`;
    mailBtn.href = `mailto:${data.contact.email}?subject=${encodeURIComponent(topic ? `Quiero platicar sobre: ${topic.toLowerCase()}` : "Quiero platicar contigo")}&body=${encodeURIComponent(`Hola Kevin,\n\n${topic ? `Me gustaría platicar contigo sobre ${topic.toLowerCase()}: ` : "Me gustaría platicar contigo sobre: "}`)}`;
  };
  chips.addEventListener("click", (e) => {
    const b = e.target.closest(".chip"); if (!b) return;
    const on = b.getAttribute("aria-pressed") !== "true";
    chips.querySelectorAll(".chip").forEach((c) => c.setAttribute("aria-pressed", "false"));
    b.setAttribute("aria-pressed", String(on));
    setTopic(on ? b.dataset.topic : "");
  });
  const contact = mkSheet("sheet-contact", "Contacto",
    h("span", { class: "eyebrow" }, "Escríbeme"),
    h("h2", {}, "Cuéntame tu caso"),
    chips,
    h("div", { class: "cta-row" }, waBtn, mailBtn),
    h("p", { class: "small" }, `${data.contact.phone} · ${data.contact.email}`),
    h("p", { class: "small dim" }, "La cotización no te compromete a nada."));

  // the detail sheet: text on the left, pictures on the right. Its background and the pictures are drawn by WebGL
  // (so the water reaches them); the text and buttons are plain DOM on top.
  const svgNS = "http://www.w3.org/2000/svg";
  const x = document.createElementNS(svgNS, "svg"); x.setAttribute("viewBox", "0 0 24 24"); x.setAttribute("width", "22"); x.setAttribute("height", "22"); x.setAttribute("aria-hidden", "true");
  const xp = document.createElementNS(svgNS, "path"); xp.setAttribute("d", "M6 6l12 12M18 6L6 18"); xp.setAttribute("stroke", "currentColor"); xp.setAttribute("stroke-width", "2.2"); xp.setAttribute("stroke-linecap", "round"); xp.setAttribute("fill", "none"); x.append(xp);
  const detail = h("section", { id: "detail", role: "dialog", "aria-modal": "true", "aria-labelledby": "detail-title", "aria-hidden": "true" },
    h("button", { class: "detail-close", type: "button", "aria-label": "Cerrar" }, x),
    h("div", { class: "detail-scroll" },
      h("div", { class: "detail-left" }, h("h2", { id: "detail-title", class: "detail-title" }), h("p", { class: "detail-text" }), h("div", { class: "detail-row" }), h("a", { class: "detail-link", target: "_blank", rel: "noopener" })),
      h("div", { class: "detail-media" })));

  app.append(row, brand, profileBtn, modeBar, contactBtn, full, profile, contact, detail);
  return { app, row, track, cardEls, full, detail, sheets: { profile, contact }, buttons: { profileBtn, contactBtn, modeFeatured, modeFull }, links };
}

/** Open and close the two sheets (profile, contact). With the WebGL lens a black hole opens in the middle of the scene
 *  and the text arrives inside it; without it (no WebGL, or the machine cannot do the pass) the sheet is a plain black
 *  fade. Esc closes, focus returns to the button. */
export function wireSheets(ui, gsap) {
  const open = { id: null, opener: null };
  let water = null;
  const lensOn = () => !!(water && water.lensAvailable && water.lensAvailable());
  const api = { isOpen: () => !!open.id, onToggle: null, useLens(w) { water = w; document.documentElement.classList.toggle("lens", lensOn()); } };
  const show = (sheet, opener) => {
    if (open.id) hide(open.id, true);
    open.id = sheet.id; open.opener = opener;
    sheet.setAttribute("aria-hidden", "false");
    gsap.killTweensOf(sheet);
    gsap.set(sheet, { visibility: "visible" });
    if (lensOn()) {
      gsap.killTweensOf(water.lens);
      gsap.set(sheet, { opacity: 0 });
      gsap.to(water.lens, { p: 1, mood: sheet.id === "sheet-contact" ? 1 : 0, duration: 1.35, ease: "power3.inOut" });
      gsap.to(sheet, { opacity: 1, duration: 0.6, ease: "power2.out", delay: 0.8 });
    } else gsap.to(sheet, { opacity: 1, duration: 0.45, ease: "power2.out" });
    sheet.querySelector(".close").focus({ preventScroll: true });
    document.body.classList.add("sheet-open");
    api.onToggle?.(true);
  };
  const hide = (id, quick = false) => {
    const sheet = document.getElementById(id);
    sheet.setAttribute("aria-hidden", "true");
    gsap.killTweensOf(sheet);
    if (lensOn()) {
      gsap.killTweensOf(water.lens);
      // the sheet hides when ITS OWN fade ends (the lens tween can be cut short by the next sheet opening, so it must not decide)
      gsap.to(sheet, { opacity: 0, duration: quick ? 0.1 : 0.3, ease: "power2.in", onComplete: () => { if (open.id !== id) gsap.set(sheet, { visibility: "hidden" }); } });
      gsap.to(water.lens, { p: 0, duration: quick ? 0.2 : 1.0, ease: "power3.inOut", delay: quick ? 0 : 0.12 });
    } else gsap.to(sheet, { opacity: 0, duration: quick ? 0.1 : 0.35, ease: "power2.in", onComplete: () => { if (open.id !== id) gsap.set(sheet, { visibility: "hidden" }); } });
    if (!quick && open.opener) open.opener.focus({ preventScroll: true });
    open.id = null;
    if (!quick) { document.body.classList.remove("sheet-open"); api.onToggle?.(false); }
  };
  ui.buttons.profileBtn.addEventListener("click", () => (open.id === "sheet-profile" ? hide("sheet-profile") : show(ui.sheets.profile, ui.buttons.profileBtn)));
  ui.buttons.contactBtn.addEventListener("click", () => (open.id === "sheet-contact" ? hide("sheet-contact") : show(ui.sheets.contact, ui.buttons.contactBtn)));
  document.getElementById("profile-to-contact")?.addEventListener("click", () => show(ui.sheets.contact, ui.buttons.contactBtn));
  document.querySelectorAll("[data-close]").forEach((b) => b.addEventListener("click", () => hide(b.dataset.close)));
  window.addEventListener("keydown", (e) => { if (e.key === "Escape" && open.id) hide(open.id); });
  return api;
}
