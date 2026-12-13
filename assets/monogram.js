(() => {
  const layers = document.querySelector('.monogram-layers');
  const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const connection = navigator.connection;
  if (!layers || motion.matches || connection?.saveData || /2g/.test(connection?.effectiveType || '')) return;

  const film = document.createElement('video');
  if (!film.canPlayType('video/webm; codecs="vp9"')) return;

  const control = document.createElement('button');
  control.className = 'monogram-control';
  control.hidden = true;
  control.type = 'button';
  const icon = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  icon.setAttribute('viewBox', '0 0 24 24');
  icon.setAttribute('aria-hidden', 'true');
  icon.setAttribute('fill', 'currentColor');
  const path = document.createElementNS(icon.namespaceURI, 'path');
  icon.append(path);
  control.append(icon);

  const labels = {
    play: ['Play logo animation', 'M7 4v16l13-8z'],
    pause: ['Pause logo animation', 'M6 4h4v16H6zM14 4h4v16h-4z'],
    replay: ['Replay logo animation', 'M12 5a8 8 0 1 1-7.85 9.5H2A10 10 0 1 0 12 3V0L6 4l6 4z']
  };
  function setAction(action) {
    const [label, shape] = labels[action];
    control.setAttribute('aria-label', label);
    control.title = label;
    control.dataset.action = action;
    path.setAttribute('d', shape);
  }

  film.muted = true;
  film.defaultMuted = true;
  film.playsInline = true;
  film.disablePictureInPicture = true;
  film.preload = 'auto';
  film.tabIndex = -1;
  layers.append(film);
  layers.after(control);

  let inView = !('IntersectionObserver' in window);
  let ready = false;
  let pausedByUser = false;
  let firstPlay = true;
  let start;

  function fallback() {
    ready = false;
    film.pause();
    layers.removeAttribute('data-playing');
    control.remove();
    film.remove();
  }

  function hasAlpha() {
    // Some video decoders support VP9 but discard its transparent layer.
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 2;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    ctx.drawImage(film, 0, 0, 4, 4, 0, 0, 2, 2);
    // Lossy mobile VP9 can round an empty pixel to alpha 1 instead of 0.
    return ctx.getImageData(0, 0, 1, 1).data[3] < 12;
  }

  function play() {
    if (!ready || motion.matches || !inView || document.hidden) return;
    if (!film.paused) return;
    film.play().catch(() => {
      if (!film.paused || !ready) return;
      setAction('play');
    });
  }

  film.addEventListener('error', fallback, { once: true });
  film.addEventListener('loadeddata', () => {
    try {
      if (!hasAlpha()) return fallback();
    } catch { return fallback(); }
    ready = true;
    setAction('play');
    control.hidden = motion.matches;
    // Keep the still if a slow connection delays the entrance beyond the initial view.
    if (performance.now() - start > 2400) pausedByUser = true;
    if (!pausedByUser) play();
  }, { once: true });

  film.addEventListener('playing', () => {
    if (!ready || motion.matches) return;
    if (firstPlay && performance.now() - start > 420 && layers.animate) {
      layers.animate([{ opacity: .62 }, { opacity: 1 }], { duration: 350, easing: 'ease-out' });
    }
    firstPlay = false;
    layers.removeAttribute('data-ended');
    layers.setAttribute('data-playing', '');
    setAction('pause');
  });
  film.addEventListener('pause', () => setAction(film.ended ? 'replay' : 'play'));
  film.addEventListener('ended', () => {
    layers.setAttribute('data-ended', '');
    layers.removeAttribute('data-playing');
    setAction('replay');
  });

  control.addEventListener('click', () => {
    if (film.paused || film.ended) {
      pausedByUser = false;
      if (film.ended) film.currentTime = 0;
      play();
    } else {
      pausedByUser = true;
      film.pause();
    }
  });

  function syncVisibility() {
    if (!inView || document.hidden || motion.matches) {
      film.pause();
      return;
    }
    // A link to an example can open below the hero. Load the film only on view.
    if (!film.hasAttribute('src')) {
      start = performance.now();
      film.src = matchMedia('(max-width: 700px)').matches
        ? '/assets/monogram-motion-small.webm'
        : '/assets/monogram-motion.webm';
    } else if (!film.ended && !pausedByUser) play();
  }
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(([entry]) => {
      inView = entry.isIntersecting;
      syncVisibility();
    }).observe(layers);
  }
  document.addEventListener('visibilitychange', syncVisibility);
  motion.addEventListener('change', () => {
    control.hidden = !ready || motion.matches;
    if (motion.matches) {
      pausedByUser = true;
      layers.removeAttribute('data-playing');
    }
    syncVisibility();
  });
  syncVisibility();
})();
