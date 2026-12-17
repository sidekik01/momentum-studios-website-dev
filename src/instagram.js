const section = document.querySelector('.social-ceiling');
if (section) {
  const profileURL = 'https://www.instagram.com/momentumstudios.us/';
  const cards = [...section.querySelectorAll('[data-instagram-post]')];
  const status = section.querySelector('.social-feed-status');
  const motion = section.querySelector('.social-motion-toggle');
  const preference = matchMedia('(prefers-reduced-motion: reduce)');
  let paused = preference.matches;
  function updateMotion() {
    section.classList.toggle('social-paused', paused);
    motion.setAttribute('aria-pressed', String(paused));
    motion.textContent = paused ? 'Resume gentle sway' : 'Pause gentle sway';
  }
  motion.addEventListener('click', () => { paused = !paused; updateMotion(); });
  preference.addEventListener('change', () => { paused = preference.matches; updateMotion(); });
  updateMotion();
  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver(entries => section.classList.toggle('social-offscreen', !entries[0].isIntersecting));
    observer.observe(section);
  }
  async function loadFeed() {
    try {
      const response = await fetch('/api/instagram-feed', { signal: AbortSignal.timeout(10000) });
      if (!response.ok) throw new Error('Feed unavailable');
      const feed = await response.json();
      const posts = Array.isArray(feed.posts) ? feed.posts.slice(0, 4) : [];
      if (!posts.length) return;
      cards.forEach((card, index) => {
        const post = posts[index];
        if (!post) return;
        let permalink, image;
        try { permalink = new URL(post.permalink); image = new URL(post.image); } catch { return; }
        if (!['instagram.com', 'www.instagram.com'].includes(permalink.hostname) || permalink.protocol !== 'https:' || image.protocol !== 'https:') return;
        const img = document.createElement('img');
        img.loading = 'lazy';
        card.querySelector('.social-sign-face').append(img);
        img.src = image.href;
        img.alt = post.caption || `Momentum Studios Instagram post ${index + 1}`;
        img.hidden = false;
        img.addEventListener('error', () => {
          img.hidden = true;
          card.querySelector('.social-post-placeholder').hidden = false;
        }, { once: true });
        card.querySelector('.social-post-placeholder').hidden = true;
        card.href = permalink.href;
        card.setAttribute('aria-label', `View Instagram post: ${post.caption || index + 1}`);
        card.querySelector('.social-post-caption').textContent = post.type === 'VIDEO' ? 'WATCH ON INSTAGRAM ↗' : 'VIEW ON INSTAGRAM ↗';
      });
      section.dataset.feedReady = 'true';
      status.textContent = 'The latest from @momentumstudios.us.';
    } catch {
      // The profile remains usable when Instagram is disconnected or unavailable.
      status.textContent = 'Catch the latest posts on Instagram.';
      cards.forEach(card => { if (!card.getAttribute('href')) card.href = profileURL; });
    }
  }
  loadFeed();
}
