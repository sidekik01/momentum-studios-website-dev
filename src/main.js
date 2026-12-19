import { computeATMCamera } from './atm-camera.js';
import './instagram.js';
import services from "./services.json";
import studioMedia from "./studio-media.json";

const motionPreference = matchMedia("(prefers-reduced-motion: reduce)");
const entrance = document.querySelector(".entrance");
const camera = document.querySelector(".store-camera");
const room = document.querySelector(".room-plane");
const sceneEffectsToggle = document.querySelector(".scene-effects-toggle");
const featureVideo = document.querySelector(".feature-video");
const phoneBooth = document.querySelector(".phone-booth");
const boothInterior = document.querySelector(".booth-interior");
let boothManuallyOpened = false;
let boothLatchedOpen = false;
let boothFrame = 0;
let sceneVideoIsVisible = false;
let entranceFrame = 0;
let entranceTop = 0;
let entranceTravel = 1;

const clamp = (value, min = 0, max = 1) => Math.max(min, Math.min(max, value));
const smoothstep = (value) => value * value * (3 - 2 * value);

// Project the storefront and rear room separately using the same camera depth.
// Keeping clipped artwork out of a shared 3D surface prevents stale browser
// compositor clips during slow reversals. Only the hinged doors need local 3D.
function renderEntrance() {
  entranceFrame = 0;
  if (!entrance || !camera) return;
  const progress = motionPreference.matches
    ? 0
    : clamp((scrollY - entranceTop) / entranceTravel);
  // Arrive before the sticky section ends, giving the counter a useful dwell.
  const sceneProgress = clamp(progress / 0.78);
  const doorProgress = smoothstep(clamp((sceneProgress - 0.08) / 0.48));
  const travel = smoothstep(sceneProgress) * 1035;
  const counterIsVisible =
    sceneProgress > 0.78 &&
    scrollY < entranceTop + entrance.offsetHeight - innerHeight * 0.25;
  if (room && room.inert !== !counterIsVisible) room.inert = !counterIsVisible;
  if (sceneEffectsToggle) sceneEffectsToggle.hidden = !counterIsVisible;
  entrance.dataset.inside = String(counterIsVisible);
  updateSceneVideoVisibility(counterIsVisible);
  camera.style.setProperty("--camera-z", `${travel.toFixed(2)}px`);
  camera.style.setProperty("--facade-scale", (1100 / (1100 - travel)).toFixed(6));
  camera.style.setProperty("--room-scale", (1100 / (2135 - travel)).toFixed(6));
  camera.style.setProperty("--room-edge", `${(20 * sceneProgress * (1 - sceneProgress)).toFixed(3)}%`);
  camera.style.setProperty("--door-perspective", `${(1100 - travel).toFixed(2)}px`);
  camera.style.setProperty(
    "--door-angle",
    `${(doorProgress * 106).toFixed(2)}deg`,
  );
  camera.style.setProperty(
    "--facade-visibility",
    sceneProgress > 0.98 ? "hidden" : "visible",
  );
  entrance.style.setProperty("--progress", progress.toFixed(4));
  entrance.style.setProperty(
    "--invite-opacity",
    clamp(1 - progress * 6).toFixed(3),
  );
  entrance.style.setProperty(
    "--invite-visibility",
    progress > 0.18 ? "hidden" : "visible",
  );
}
function scheduleEntrance() {
  if (!entranceFrame) entranceFrame = requestAnimationFrame(renderEntrance);
}
function measureEntrance() {
  if (!entrance) return;
  const stage = document.querySelector(".entrance-sticky");
  const viewport = document.querySelector(".store-viewport");
  const aspect = 1672 / 941;
  const fittedWidth = Math.max(stage.clientWidth, stage.clientHeight * aspect);
  viewport.style.width = `${fittedWidth}px`;
  viewport.style.height = `${fittedWidth / aspect}px`;
  entrance.style.setProperty("--scene-height", `${fittedWidth / aspect}px`);
  entranceTop = entrance.offsetTop;
  entranceTravel = Math.max(
    1,
    entrance.offsetHeight -
      document.querySelector(".entrance-sticky").offsetHeight,
  );
  scheduleEntrance();
}
if (entrance) {
  // The first viewport starts at the street, with the site header visible.
  const roomStock = document.querySelector(".room-stock");
  const physicalScales = [0.9, 1.01, 1.06, 1.02, 0.98, 0.88, 1];
  // Solid package bases within the 499px-tall sprite cells, excluding padding.
  const packageFootRows = [467, 462, 462, 472, 464, 464, 458];
  services.forEach((service, index) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "counter-product";
    button.dataset.roomProduct = service.id;
    button.setAttribute(
      "aria-label",
      `Explore ${service.name} — ${service.service}`,
    );
    button.setAttribute("aria-haspopup", "dialog");
    button.setAttribute("aria-controls", "service-dialog");
    button.style.setProperty("--column", String(index % 4));
    button.style.setProperty("--row", String(Math.floor(index / 4)));
    button.style.setProperty("--physical-scale", String(physicalScales[index]));
    button.style.setProperty("--foot-inset", `${((499 - packageFootRows[index]) / 499 * 100).toFixed(4)}%`);
    const art = document.createElement("span");
    art.className = "counter-product-art";
    art.setAttribute("aria-hidden", "true");
    const ticket = document.createElement("span");
    ticket.className = "counter-product-ticket";
    ticket.textContent = service.name;
    button.append(art, ticket);
    roomStock.append(button);
  });
  addEventListener("scroll", scheduleEntrance, { passive: true });
  addEventListener("resize", measureEntrance, { passive: true });
  motionPreference.addEventListener("change", measureEntrance);
  document.querySelector("[data-enter]")?.addEventListener("click", (event) => {
    if (motionPreference.matches) return; // Native anchor skips the animation.
    event.preventDefault();
    const target = document.querySelector("#services");
    if (!target) return;
    // A short guided scroll traverses the same reversible physical entrance.
    const start = scrollY;
    const destination = target.offsetTop - 20;
    const startTime = performance.now();
    const duration = 1800;
    let cancelled = false;
    const cancel = () => {
      cancelled = true;
    };
    const abortKeys = (keyEvent) => {
      if (
        [
          "Escape",
          "Enter",
          "Tab",
          "ArrowUp",
          "ArrowDown",
          "PageUp",
          "PageDown",
          "Home",
          "End",
          " ",
        ].includes(keyEvent.key)
      )
        cancel();
    };
    addEventListener("wheel", cancel, { passive: true, once: true });
    addEventListener("pointerdown", cancel, { passive: true, once: true });
    addEventListener("touchstart", cancel, { passive: true, once: true });
    addEventListener("keydown", abortKeys);
    const cleanUp = () => {
      removeEventListener("wheel", cancel);
      removeEventListener("pointerdown", cancel);
      removeEventListener("touchstart", cancel);
      removeEventListener("keydown", abortKeys);
      document.documentElement.style.scrollBehavior = "";
    };
    document.documentElement.style.scrollBehavior = "auto";
    function step(now) {
      if (cancelled || motionPreference.matches) {
        cleanUp();
        return;
      }
      const p = clamp((now - startTime) / duration);
      scrollTo(0, start + (destination - start) * smoothstep(p));
      if (p < 1) requestAnimationFrame(step);
      else {
        cleanUp();
        history.replaceState(null, "", "#services");
        target.setAttribute("tabindex", "-1");
        target.focus({ preventScroll: true });
      }
    }
    requestAnimationFrame(step);
  });
  measureEntrance();
}

const dialog = document.querySelector("#service-dialog");
let lastProductTrigger = null;
let activeService = null;
function openService(service, trigger) {
  if (!dialog) return;
  activeService = service;
  lastProductTrigger = trigger;
  document.querySelector("#dialog-title").textContent = service.name;
  document.querySelector("#dialog-service").textContent = service.service;
  document.querySelector("#dialog-line").textContent = service.line;
  document.querySelector("#dialog-description").textContent =
    service.description;
  const artworkIndex = services.indexOf(service);
  const artwork = document.querySelector("#dialog-image image");
  artwork.setAttribute("x", String(-394 * (artworkIndex % 4)));
  artwork.setAttribute("y", String(-499 * Math.floor(artworkIndex / 4)));
  const list = document.querySelector("#dialog-capabilities");
  list.replaceChildren(
    ...service.capabilities.map((capability) => {
      const item = document.createElement("li");
      item.textContent = capability;
      return item;
    }),
  );
  dialog.style.setProperty("--package-color", service.color);
  dialog.style.setProperty("--package-ink", service.ink);
  dialog.style.setProperty(
    "--package-small-ink",
    service.id === "sites" ? "#fff0b5" : "#11190f",
  );
  dialog.showModal();
  dialog.scrollTop = 0;
  document.querySelector(".dialog-close").focus({ preventScroll: true });
}
document
  .querySelectorAll("[data-product], [data-room-product]")
  .forEach((button) => {
    button.addEventListener("click", () => {
      const service = services.find(
        (entry) =>
          entry.id === (button.dataset.product || button.dataset.roomProduct),
      );
      if (service) openService(service, button);
    });
  });
dialog
  ?.querySelector(".dialog-close")
  .addEventListener("click", () => dialog.close());
dialog?.addEventListener("click", (event) => {
  const bounds = dialog.getBoundingClientRect();
  if (
    event.target === dialog &&
    (event.clientX < bounds.left ||
      event.clientX > bounds.right ||
      event.clientY < bounds.top ||
      event.clientY > bounds.bottom)
  )
    dialog.close();
});
dialog?.addEventListener("close", () =>
  lastProductTrigger?.focus({ preventScroll: true }),
);
dialog?.querySelector(".dialog-inquire").addEventListener("click", (event) => {
  if (phoneBooth) {
    event.preventDefault();
    history.replaceState(null, "", "#contact");
  }
  revealContactBooth();
  const selected = document.querySelectorAll('input[name="services"]');
  selected.forEach((input) => {
    if (input.value === activeService?.service) input.checked = true;
  });
  dialog.close();
  requestAnimationFrame(() => {
    const name = document.querySelector('input[name="name"]');
    name?.focus({ preventScroll: true });
    if (phoneBooth)
      document.querySelector(".booth-form")?.scrollIntoView({
        behavior: motionPreference.matches ? "instant" : "smooth",
        block: "start",
      });
  });
});

// A transparent email-draft flow; no fake "sent" state or unconfigured endpoint.
export function prepareInquiry(formData) {
  const name = String(formData.get("name") || "").trim();
  const email = String(formData.get("email") || "").trim();
  const business = String(formData.get("business") || "").trim();
  const selectedServices =
    formData.getAll("services").join(", ") || "Let’s figure it out together";
  const details = String(formData.get("details") || "").trim();
  const subject = `Project inquiry: ${business || name}`;
  const body = `MOMENTUM STUDIOS — PROJECT INQUIRY\n\nName: ${name}\nEmail: ${email}\nBusiness: ${business || "—"}\nServices: ${selectedServices}\n\nProject details:\n${details}`;
  return {
    body,
    href: `mailto:hello@momentumstudios.us?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`,
  };
}
const inquiryForm = document.querySelector("#inquiry-form");
const formStatus = document.querySelector("#form-status");
let currentDraft = "";
inquiryForm?.addEventListener("submit", (event) => {
  event.preventDefault();
  const nameField = inquiryForm.elements.namedItem("name");
  const detailsField = inquiryForm.elements.namedItem("details");
  nameField.setCustomValidity(
    nameField.value.trim() ? "" : "Please enter your name.",
  );
  detailsField.setCustomValidity(
    detailsField.value.trim().length >= 10
      ? ""
      : "Please share at least ten characters about your project.",
  );
  if (!inquiryForm.reportValidity()) return;
  const draft = prepareInquiry(new FormData(inquiryForm));
  currentDraft = draft.body;
  const draftLink = document.querySelector("#email-draft");
  draftLink.href = draft.href;
  document.querySelector(".inquiry-actions").hidden = false;
  formStatus.textContent =
    "Your draft is ready. Open your email app to review and send, or copy your inquiry below.";
  draftLink.focus({ preventScroll: true });
});
document.querySelector("#copy-inquiry")?.addEventListener("click", async () => {
  try {
    await navigator.clipboard.writeText(currentDraft);
    formStatus.textContent =
      "Inquiry copied. Paste it into an email to hello@momentumstudios.us to send.";
  } catch {
    const manualCopy = document.querySelector(".manual-copy");
    manualCopy.hidden = false;
    const textarea = document.querySelector("#inquiry-copy");
    textarea.value = currentDraft;
    textarea.focus();
    textarea.select();
    formStatus.textContent =
      "Select and copy the inquiry below, then email it to hello@momentumstudios.us.";
  }
});
inquiryForm?.addEventListener("input", (event) => {
  event.target.setCustomValidity?.("");
  if (currentDraft) {
    document.querySelector(".inquiry-actions").hidden = true;
    document.querySelector(".manual-copy").hidden = true;
    formStatus.textContent =
      "Details changed. Prepare a new draft before sending.";
    currentDraft = "";
  }
});
// No fake stock dates. Copyright follows the visitor's current year.
document.querySelectorAll("[data-year]").forEach((element) => {
  element.textContent = String(new Date().getFullYear());
});
// Redirect old deep links to the corresponding services on the new menu.
const legacyHashes = {
  "#video": "#motion",
  "#photography": "#frames",
  "#direction": "#blend",
  "#design": "#blend",
};
if (
  location.pathname.endsWith("services.html") &&
  legacyHashes[location.hash]
) {
  document.querySelector(legacyHashes[location.hash])?.scrollIntoView();
}

// No placeholder URL: the CRT remains on its branded standby screen until an
// actual studio clip is configured. Native controls remain available when loaded.
function updateSceneVideoVisibility(visible) {
  if (visible === sceneVideoIsVisible) return;
  sceneVideoIsVisible = visible;
  if (!featureVideo?.getAttribute("src")) return;
  if (!visible || motionPreference.matches || document.hidden) {
    featureVideo.pause();
  } else {
    featureVideo.play().catch(() => {
      /* Native play control is the fallback. */
    });
  }
}
if (featureVideo && studioMedia.featureVideo) {
  featureVideo.src = studioMedia.featureVideo;
  featureVideo.setAttribute("aria-label", studioMedia.featureVideoLabel);
  featureVideo.preload = "metadata";
  featureVideo.muted = true;
  featureVideo.addEventListener("loadeddata", () => {
    featureVideo.hidden = false;
    document.querySelector(".feature-standby").hidden = true;
    if (sceneVideoIsVisible && !motionPreference.matches && !document.hidden) {
      featureVideo.play().catch(() => {});
    }
  });
  featureVideo.addEventListener("error", () => {
    featureVideo.hidden = true;
    document.querySelector(".feature-standby").hidden = false;
    document.querySelector("#studio-media-status").textContent =
      "The studio film could not load. You can still explore all services below.";
  });
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) featureVideo.pause();
    else if (sceneVideoIsVisible && !motionPreference.matches)
      featureVideo.play().catch(() => {});
  });
  motionPreference.addEventListener("change", () => {
    if (motionPreference.matches) featureVideo.pause();
  });
}
sceneEffectsToggle?.addEventListener("click", () => {
  const enabled = sceneEffectsToggle.getAttribute("aria-pressed") !== "true";
  sceneEffectsToggle.setAttribute("aria-pressed", String(enabled));
  sceneEffectsToggle.setAttribute(
    "aria-label",
    enabled
      ? "Pause television static effects"
      : "Resume television static effects",
  );
  sceneEffectsToggle.textContent = enabled
    ? "TV EFFECTS: ON"
    : "TV EFFECTS: OFF";
  room?.classList.toggle("tv-effects-paused", !enabled);
});

// The booth opens as it enters view, then stays open while the inquiry is used.
// No-JS markup is already open; reduced-motion and direct contact links skip it.
function renderPhoneBooth() {
  boothFrame = 0;
  if (!phoneBooth || !boothInterior) return;
  const top = phoneBooth.getBoundingClientRect().top;
  const progress =
    boothManuallyOpened || boothLatchedOpen || motionPreference.matches
      ? 1
      : clamp((innerHeight * 0.82 - top) / (innerHeight * 0.48));
  if (progress >= 0.98) boothLatchedOpen = true;
  const open = progress >= 0.9;
  phoneBooth.style.setProperty("--booth-open", progress.toFixed(4));
  phoneBooth.dataset.open = String(open);
  boothInterior.inert = !open;
  phoneBooth
    .querySelector(".booth-open")
    .setAttribute("aria-expanded", String(open));
}
function schedulePhoneBooth() {
  if (!boothFrame) boothFrame = requestAnimationFrame(renderPhoneBooth);
}
function revealContactBooth() {
  if (!phoneBooth) return;
  boothManuallyOpened = true;
  renderPhoneBooth();
}
if (phoneBooth) {
  phoneBooth.dataset.enhanced = "true";
  phoneBooth.querySelector(".booth-open").addEventListener("click", () => {
    revealContactBooth();
    requestAnimationFrame(() =>
      phoneBooth.querySelector('input[name="name"]')?.focus(),
    );
  });
  phoneBooth.addEventListener("focusin", (event) => {
    if (event.target.closest(".booth-interior")) revealContactBooth();
  });
  addEventListener("scroll", schedulePhoneBooth, { passive: true });
  addEventListener("resize", schedulePhoneBooth, { passive: true });
  addEventListener("hashchange", () => {
    if (location.hash === "#contact") revealContactBooth();
  });
  document.addEventListener("click", (event) => {
    const link = event.target.closest("a[href]");
    if (!link) return;
    const target = new URL(link.href, location.href);
    if (
      target.origin === location.origin &&
      target.pathname === location.pathname &&
      target.hash === "#contact"
    )
      revealContactBooth();
  });
  motionPreference.addEventListener("change", renderPhoneBooth);
  if (location.hash === "#contact") revealContactBooth();
  else renderPhoneBooth();
}

// An ATM withdrawal is a content selection, never a purchase.
const atmSelections = [
  ['Short-Form Content', 'Platform-native reels, TikToks, YouTube Shorts, hooks, and cutdowns built for attention.'],
  ['Paid Ad Creative', 'Conversion-focused creative for Meta, TikTok, YouTube, and modern ad platforms.'],
  ['Brand Storytelling', 'Founder stories, campaigns, launches, and cinematic brand films.'],
  ['Product Photography', 'Studio, lifestyle, ecommerce, and campaign-ready photography systems.'],
  ['Website Hero Media', 'Premium homepage visuals and motion content designed to increase engagement.'],
  ['Lifestyle Content', 'Real environments, real usage, and real moments that make brands feel believable.'],
  ['UGC-Style Creative', 'Native-feeling content that blends into feeds naturally.'],
  ['Podcast & Interview Content', 'Long-form content repurposed into clips, reels, and authority content.'],
  ['Before & After Content', 'Transformation-focused edits that drive engagement and conversions.'],
  ['Campaign Visuals', 'Creative built for launches, promos, product drops, and growth campaigns.'],
  ['Content Libraries', 'Organized reusable assets your team can pull from continuously.'],
  ['Creative Direction', 'Strategy, concepts, hooks, scripting, and production planning.'],
];
const atmTerminal = document.querySelector('.atm-terminal');
if (atmTerminal) {
  let slide = 0;
  const machine = document.querySelector('.portfolio-atm');
  const card = machine.querySelector('.atm-card');
  const dock = machine.querySelector('.atm-card-dock');
  const selectors = [...machine.querySelectorAll('.atm-selection-button')];
  let cardInserted = false;
  let suppressClick = false;
  let drag = null;
  // The photographed reader tilts upward to the right; the card lies on its
  // foreshortened plane and follows that plane as it feeds behind the slot lip.
  const positionCard = top => {
    card.style.top = `${top}px`;
    card.style.setProperty('--card-feed-x', `${top * .242}px`);
  };
  const insertCard = () => {
    if (dock.dataset.cardState === 'accepting' || cardInserted) return;
    drag = null;
    dock.dataset.cardState = 'accepting';
    positionCard(-card.offsetHeight * .62 - 2);
    card.setAttribute('aria-disabled', 'true');
    machine.querySelector('#atm-card-status').textContent = 'Taking your card…';
    setTimeout(() => {
      cardInserted = true;
      dock.dataset.cardState = 'inserted';
      machine.dataset.cardInserted = 'true';
      selectors.forEach(button => button.disabled = false);
      machine.querySelector('.atm-insert-prompt').textContent = 'Card inserted';
      machine.querySelector('.atm-browse-prompt').textContent = '. Push buttons left and right to view selections.';
      machine.querySelector('#atm-card-status').textContent = 'Card inserted. Content selection buttons are now active.';
      const hadFocus = document.activeElement === card;
      card.hidden = true;
      if (hadFocus) selectors[1].focus({ preventScroll:true });
    }, motionPreference.matches ? 0 : 800);
  };
  card.addEventListener('pointerdown', event => {
    if (event.button !== 0 || cardInserted || dock.dataset.cardState === 'accepting') return;
    suppressClick = false;
    drag = { y:event.clientY, travel:0, rest:dock.clientHeight * .20 };
    dock.dataset.cardState = 'dragging';
    card.setPointerCapture(event.pointerId);
  });
  card.addEventListener('pointermove', event => {
    if (!drag) return;
    const scale = dock.getBoundingClientRect().height / dock.clientHeight;
    const movement = (drag.y - event.clientY) / scale;
    drag.travel = Math.max(drag.travel, Math.abs(event.clientY - drag.y));
    // Follow the slanted reader plane; take over at half the projected card length.
    const travelToHalfway = drag.rest + card.offsetHeight * .62 * .5;
    const progress = clamp(movement / travelToHalfway);
    positionCard(drag.rest - progress * travelToHalfway);
    if (progress >= 1) insertCard();
  });
  const releaseCard = event => {
    if (!drag) return;
    suppressClick = drag.travel > 8 || event.type === 'pointercancel';
    drag = null;
    dock.dataset.cardState = 'waiting';
    card.style.top = '20%';
    card.style.removeProperty('--card-feed-x');
  };
  card.addEventListener('pointerup', releaseCard);
  card.addEventListener('pointercancel', releaseCard);
  card.addEventListener('click', () => { if (!suppressClick) insertCard(); });
  const browse = direction => {
    if (!cardInserted) return;
    slide = (slide + direction + atmSelections.length + 1) % (atmSelections.length + 1);
    atmTerminal.querySelector('.atm-welcome').hidden = slide !== 0;
    atmTerminal.querySelector('.atm-selection').hidden = slide === 0;
    atmTerminal.dataset.slide = String(slide);
    if (slide === 0) return;
    atmTerminal.querySelector('[data-atm-title]').textContent = atmSelections[slide - 1][0];
    atmTerminal.querySelector('[data-atm-description]').textContent = atmSelections[slide - 1][1];
    atmTerminal.querySelector('[data-atm-count]').textContent = `${String(slide).padStart(2, '0')} / ${atmSelections.length}`;
  };
  document.querySelector('.atm-selection-prev').addEventListener('click', () => browse(-1));
  document.querySelector('.atm-selection-next').addEventListener('click', () => browse(1));
  document.querySelector('.atm-body').addEventListener('keydown', event => {
    if (!event.target.closest('.atm-selection-button') || !['ArrowLeft', 'ArrowRight'].includes(event.key)) return;
    event.preventDefault();
    browse(event.key === 'ArrowLeft' ? -1 : 1);
  });
}
// Keep supplied portfolio footage available without replacing the selections.
const portfolioVideo = document.querySelector('.portfolio-video');
if (portfolioVideo && studioMedia.portfolioVideo) {
  portfolioVideo.src = studioMedia.portfolioVideo;
  const playFilm = document.querySelector('.atm-watch-film');
  const returnToSelections = document.querySelector('.atm-return');
  playFilm.hidden = false;
  playFilm.addEventListener('click', () => {
    atmTerminal.hidden = true;
    portfolioVideo.hidden = false;
    returnToSelections.hidden = false;
    portfolioVideo.focus();
  });
  returnToSelections.addEventListener('click', () => {
    portfolioVideo.pause();
    portfolioVideo.hidden = true;
    returnToSelections.hidden = true;
    atmTerminal.hidden = false;
    playFilm.focus();
  });
  new IntersectionObserver(entries => {
    if (!entries[0].isIntersecting) portfolioVideo.pause();
  }).observe(portfolioVideo);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) portfolioVideo.pause();
  });
}

// A fixed store composition, viewed through a shared camera with two dwell points.
const aisleJourney = document.querySelector('.aisle-journey');
if (aisleJourney) {
  let aisleFrame = 0;
  const aisleCamera = aisleJourney.querySelector('.aisle-camera');
  const aisleStage = aisleJourney.querySelector('.aisle-stage');
  const hint = aisleJourney.querySelector('.aisle-walk-hint');
  function renderAisle() {
    aisleFrame = 0;
    const animated = !motionPreference.matches;
    aisleJourney.dataset.animated = String(animated);
    const travel = Math.max(1, aisleJourney.offsetHeight - aisleStage.offsetHeight);
    const top = aisleJourney.getBoundingClientRect().top + scrollY;
    const progress = clamp((scrollY - top) / travel);
    const camera = animated ? computeATMCamera(progress, {
      width: aisleStage.clientWidth,
      height: aisleStage.clientHeight,
      headerHeight: document.querySelector('.site-header').offsetHeight,
    }) : { scale:1, x:0, y:0, phase:'full' };
    aisleCamera.style.setProperty('--atm-zoom', camera.scale.toFixed(5));
    aisleCamera.style.setProperty('--atm-x', `${camera.x.toFixed(3)}px`);
    aisleCamera.style.setProperty('--atm-y', `${camera.y.toFixed(3)}px`);
    aisleJourney.dataset.view = camera.phase;
    aisleJourney.dataset.arrived = String(!animated || progress >= .32);
    hint.textContent = camera.phase === 'full' ? 'TAKE A LOOK. SCROLL ON FOR A CLOSER VIEW.' : camera.phase === 'screen' ? 'ORIGINAL WORK. UP CLOSE.' : 'AISLE 02 · KEEP GOING. GOOD WORK AHEAD.';
  }
  function scheduleAisle() { if (!aisleFrame) aisleFrame = requestAnimationFrame(renderAisle); }
  function showATMView(progress) {
    if (!motionPreference.matches) {
      scrollTo({ top: aisleJourney.getBoundingClientRect().top + scrollY + (aisleJourney.offsetHeight - aisleStage.offsetHeight) * progress, behavior:'instant' });
    }
    renderAisle();
  }
  aisleJourney.querySelector('.aisle-skip').addEventListener('click', event => {
    event.preventDefault();
    showATMView(.41);
    aisleJourney.querySelector('.portfolio-atm').focus({ preventScroll:true });
  });
  aisleJourney.querySelector('.portfolio-atm').addEventListener('focusin', event => {
    if (event.target.closest('.atm-screen, .atm-selection-button') || event.target.matches('.atm-card:focus-visible')) showATMView(.90);
  });
  addEventListener('scroll', scheduleAisle, { passive:true });
  addEventListener('resize', scheduleAisle, { passive:true });
  motionPreference.addEventListener('change', scheduleAisle);
  scheduleAisle();
}
