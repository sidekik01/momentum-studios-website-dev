import media from './clean-media.json';
import VimeoPlayer from '@vimeo/player';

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

// Only typed media entries are rendered; supplied embed HTML is never executed.
const players = [];
let motionPaused = reduced.matches;
const motionButton = document.createElement('button');
motionButton.type = 'button';
motionButton.className = 'media-motion-toggle';
motionButton.setAttribute('aria-label', 'Pause or resume looping videos');
document.querySelector('.hero-media').after(motionButton);
function updateMotionLabel() {
  motionButton.textContent = motionPaused ? 'Resume video loops' : 'Pause video loops';
  motionButton.setAttribute('aria-pressed', String(motionPaused));
}
function updatePlayer(entry) {
  if (document.hidden || !entry.visible || motionPaused) entry.pause();
  else if (entry.autoplay) entry.play();
}
const mediaObserver = 'IntersectionObserver' in window ? new IntersectionObserver(entries => {
  entries.forEach(event => {
    const player = players.find(item => item.element === event.target);
    if (player) { player.visible = event.isIntersecting; updatePlayer(player); }
  });
}, { threshold: .1 }) : null;
function registerPlayer(entry) {
  entry.visible = false;
  players.push(entry);
  mediaObserver?.observe(entry.element);
}
function externalLink(frame, href, label) {
  const link = document.createElement('a');
  link.href = href;
  link.target = '_blank';
  link.rel = 'noopener noreferrer';
  link.className = 'media-source-link';
  link.textContent = '↗';
  link.setAttribute('aria-label', label);
  frame.append(link);
}
let sirvNeeded = false;
for (const frame of document.querySelectorAll('[data-media-key]')) {
  const asset = media[frame.dataset.mediaKey];
  if (!asset?.src) continue;
  frame.removeAttribute('role');
  frame.removeAttribute('aria-label');
  frame.replaceChildren();
  frame.dataset.mediaType = asset.type;
  if (asset.aspectRatio) frame.style.aspectRatio = asset.aspectRatio;
  if (asset.type === 'vimeo') {
    const url = new URL(asset.src);
    if (url.origin !== 'https://player.vimeo.com') continue;
    const autoplay = asset.background === true;
    const initialAuto = autoplay && !reduced.matches;
    Object.entries({ background: initialAuto ? '1' : '0', autoplay: initialAuto ? '1' : '0', muted: '1', loop: '1', autopause: '0', byline: '0', title: '0', badge: '0', dnt: '1', controls: initialAuto ? '0' : '1' }).forEach(([key, value]) => url.searchParams.set(key, value));
    const iframe = document.createElement('iframe');
    iframe.src = url.href;
    iframe.title = asset.alt;
    iframe.loading = 'lazy';
    iframe.allow = 'autoplay; fullscreen; picture-in-picture';
    iframe.allowFullscreen = true;
    frame.append(iframe);
    const player = new VimeoPlayer(iframe);
    registerPlayer({ element: frame, autoplay, play: () => player.play().catch(() => {}), pause: () => player.pause().catch(() => {}) });
    externalLink(frame, `https://vimeo.com/${url.pathname.split('/').pop()}`, `Open ${asset.alt} on Vimeo`);
  } else if (asset.type === 'youtube') {
    const url = new URL(asset.src);
    if (url.origin !== 'https://www.youtube-nocookie.com') continue;
    url.searchParams.set('enablejsapi', '1');
    url.searchParams.set('playsinline', '1');
    url.searchParams.set('rel', '0');
    const iframe = document.createElement('iframe');
    iframe.src = url.href;
    iframe.title = asset.alt;
    iframe.loading = 'lazy';
    iframe.allow = 'fullscreen; picture-in-picture; encrypted-media';
    iframe.allowFullscreen = true;
    frame.append(iframe);
    registerPlayer({ element: frame, autoplay: false, play: () => {}, pause: () => iframe.contentWindow?.postMessage(JSON.stringify({ event: 'command', func: 'pauseVideo', args: [] }), 'https://www.youtube-nocookie.com') });
    externalLink(frame, `https://www.youtube.com/shorts/${url.pathname.split('/').pop()}`, 'Open this Short on YouTube');
  } else if (asset.type === 'sirv') {
    const viewer = document.createElement('div');
    viewer.className = 'Sirv';
    viewer.dataset.src = asset.src;
    viewer.setAttribute('role', 'group');
    viewer.setAttribute('aria-label', asset.alt);
    frame.append(viewer);
    externalLink(frame, asset.src, 'Open the Third Brake Light 360° source');
    sirvNeeded = true;
  } else if (asset.type === 'comparison') {
    const after = document.createElement('img');
    after.src = asset.src;
    after.alt = asset.afterAlt;
    after.loading = 'lazy';
    const before = document.createElement('img');
    before.src = asset.before;
    before.alt = asset.beforeAlt;
    before.loading = 'lazy';
    before.className = 'comparison-before';
    const divider = document.createElement('span');
    divider.className = 'comparison-divider';
    divider.setAttribute('aria-hidden', 'true');
    const range = document.createElement('input');
    range.type = 'range'; range.min = '0'; range.max = '100'; range.value = '50';
    range.setAttribute('aria-label', 'Compare toolbox before and after');
    range.className = 'comparison-range';
    const label = document.createElement('span');
    label.className = 'comparison-label'; label.textContent = 'BEFORE ↔ AFTER';
    label.setAttribute('aria-hidden', 'true');
    const update = () => {
      frame.style.setProperty('--comparison', `${range.value}%`);
      range.setAttribute('aria-valuetext', `${range.value}% before, ${100 - range.value}% after`);
    };
    range.addEventListener('input', update);
    update();
    frame.append(after, before, divider, range, label);
  } else {
    const isVideo = asset.type === 'video';
    const element = document.createElement(isVideo ? 'video' : 'img');
    element.src = asset.src;
    if (isVideo) {
      element.controls = true; element.playsInline = true; element.preload = 'none';
      element.setAttribute('aria-label', asset.alt || 'Momentum Studios production');
      if (asset.poster) element.poster = asset.poster;
      registerPlayer({ element: frame, autoplay: false, play: () => element.play().catch(() => {}), pause: () => element.pause() });
    } else {
      element.alt = asset.alt || ''; element.loading = 'lazy'; element.decoding = 'async';
    }
    frame.append(element);
  }
}
if (sirvNeeded) {
  const script = document.createElement('script');
  script.src = 'https://scripts.sirv.com/sirvjs/v3/sirv.js';
  script.async = true;
  script.addEventListener('load', () => window.Sirv?.start?.());
  document.head.append(script);
}
motionButton.addEventListener('click', () => {
  motionPaused = !motionPaused;
  updateMotionLabel();
  players.forEach(updatePlayer);
});
reduced.addEventListener('change', () => {
  motionPaused = reduced.matches;
  updateMotionLabel();
  players.forEach(updatePlayer);
});
document.addEventListener('visibilitychange', () => players.forEach(updatePlayer));
updateMotionLabel();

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
