import services from "./services.json";

const motionPreference = matchMedia("(prefers-reduced-motion: reduce)");
const entrance = document.querySelector(".entrance");
const camera = document.querySelector(".store-camera");
let entranceFrame = 0;
let entranceTop = 0;
let entranceTravel = 1;

const clamp = (value, min = 0, max = 1) => Math.max(min, Math.min(max, value));
const smoothstep = (value) => value * value * (3 - 2 * value);

// The camera travels through an opening in the facade. The doors hinge in 3D;
// the room lives 900px behind the exterior, rather than being cross-faded in.
function renderEntrance() {
  entranceFrame = 0;
  if (!entrance || !camera) return;
  const progress = motionPreference.matches
    ? 0
    : clamp((scrollY - entranceTop) / entranceTravel);
  const doorProgress = smoothstep(clamp((progress - 0.08) / 0.48));
  const travel = smoothstep(progress) * 1035;
  camera.style.setProperty("--camera-z", `${travel.toFixed(2)}px`);
  camera.style.setProperty(
    "--door-angle",
    `${(doorProgress * 106).toFixed(2)}deg`,
  );
  camera.style.setProperty(
    "--facade-visibility",
    progress > 0.98 ? "hidden" : "visible",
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
  entranceTop =
    entrance.offsetTop - document.querySelector(".site-header").offsetHeight;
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
  services.forEach((service) => {
    const image = new Image(270, 340);
    image.src = `/products/${service.id}.svg`;
    image.alt = "";
    roomStock.append(image);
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
  document.querySelector("#dialog-image").src = `/products/${service.id}.svg`;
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
document.querySelectorAll("[data-product]").forEach((button) => {
  button.addEventListener("click", () => {
    const service = services.find(
      (entry) => entry.id === button.dataset.product,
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
dialog?.querySelector(".dialog-inquire").addEventListener("click", () => {
  const selected = document.querySelectorAll('input[name="services"]');
  selected.forEach((input) => {
    if (input.value === activeService?.service) input.checked = true;
  });
  dialog.close();
  requestAnimationFrame(() => {
    const name = document.querySelector('input[name="name"]');
    name?.focus({ preventScroll: true });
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
