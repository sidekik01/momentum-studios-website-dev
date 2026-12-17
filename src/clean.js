import media from './clean-media.json';

const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const blocks = [...document.querySelectorAll('[data-fade]')];
let fadeObserver;
function setFadeMode() {
  fadeObserver?.disconnect();
  if (reduced.matches || !('IntersectionObserver' in window)) {
    blocks.forEach(block => block.classList.remove('fade-ready'));
    return;
  }
  fadeObserver = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add('is-visible');
        fadeObserver.unobserve(entry.target);
      }
    });
  }, { threshold: 0, rootMargin: '0px 0px -35px 0px' });
  blocks.forEach(block => {
    // Keep the opening block visible on arrival; fade subsequent blocks once.
    if (block.getBoundingClientRect().top < innerHeight * .9) block.classList.add('is-visible');
    block.classList.add('fade-ready');
    fadeObserver.observe(block);
  });
}
setFadeMode();
reduced.addEventListener('change', setFadeMode);
document.addEventListener('focusin', event => {
  event.target.closest('[data-fade]')?.classList.add('is-visible');
});

// Empty source values deliberately retain the reference-sized media slots.
const players = [];
const mediaObserver = 'IntersectionObserver' in window ? new IntersectionObserver(entries => {
  entries.forEach(entry => {
    if (!entry.isIntersecting) entry.target.pause();
  });
}) : null;
for (const frame of document.querySelectorAll('[data-media-key]')) {
  const asset = media[frame.dataset.mediaKey];
  if (!asset?.src) continue;
  const isVideo = asset.type === 'video';
  const element = document.createElement(isVideo ? 'video' : 'img');
  element.src = asset.src;
  if (isVideo) {
    element.controls = true;
    element.playsInline = true;
    element.preload = 'none';
    element.setAttribute('aria-label', asset.alt || 'Momentum Studios production');
    if (asset.poster) element.poster = asset.poster;
    players.push(element);
    mediaObserver?.observe(element);
  } else {
    element.alt = asset.alt || '';
    element.loading = 'lazy';
    element.decoding = 'async';
  }
  frame.removeAttribute('role');
  frame.removeAttribute('aria-label');
  frame.replaceChildren(element);
}
document.addEventListener('visibilitychange', () => {
  if (document.hidden) players.forEach(player => player.pause());
});

document.querySelector('[data-clean-year]').textContent = new Date().getFullYear();
const form = document.querySelector('#clean-inquiry');
const draft = document.querySelector('#clean-draft');
const status = document.querySelector('#clean-form-status');
form.addEventListener('submit', event => {
  event.preventDefault();
  if (!form.reportValidity()) return;
  const data = new FormData(form);
  const body = `Name: ${data.get('name')}\nEmail: ${data.get('email')}\nCompany: ${data.get('company')}\nWebsite: ${data.get('website')}\n\nBiggest pain point right now:\n${data.get('message')}`;
  const subject = `Momentum Studios inquiry — ${data.get('company')}`;
  draft.href = `mailto:hello@momentumstudios.us?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
  draft.hidden = false;
  status.textContent = 'Your email draft is ready. Open it below to review and send from your email app.';
  draft.focus();
});
form.addEventListener('input', () => {
  draft.hidden = true;
  draft.removeAttribute('href');
  status.textContent = '';
});
