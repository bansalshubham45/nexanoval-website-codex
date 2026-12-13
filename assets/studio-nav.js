(() => {
  const header = document.querySelector('.studio-header');
  const toggle = header?.querySelector('.studio-menu-toggle');
  const nav = header?.querySelector('.studio-nav');
  const services = nav?.querySelector('.studio-services');
  const summary = services?.querySelector('summary');
  if (!toggle || !nav || !services || !summary) return;

  // Animate the two strokes independently while keeping the no-script menu available.
  const strokes = toggle.querySelector('svg');
  const topStroke = strokes?.querySelector('path');
  if (topStroke) {
    topStroke.setAttribute('d', 'M3 7h14');
    const bottomStroke = topStroke.cloneNode();
    bottomStroke.setAttribute('d', 'M3 13h14');
    strokes.append(bottomStroke);
  }

  const isCompact = () => getComputedStyle(toggle).display !== 'none';
  const menuIsOpen = () => toggle.getAttribute('aria-expanded') === 'true';

  const setMenu = (open, focusLeaving = false) => {
    toggle.setAttribute('aria-expanded', String(open));
    toggle.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    header.classList.toggle('studio-menu-open', open);
    header.classList.toggle('studio-menu-focus-exit', focusLeaving);
    nav.inert = isCompact() && !open;
    if (!open) services.open = false;
  };

  // The scroll handler reads a single offset. Only touch the DOM when the state changes.
  const updateElevation = () => header.toggleAttribute('data-scrolled', window.scrollY > 12);
  updateElevation();
  window.addEventListener('scroll', updateElevation, { passive: true });
  header.classList.add('studio-nav-ready');
  setMenu(false);

  toggle.addEventListener('click', () => setMenu(!menuIsOpen()));
  // Hide the panel before a browser snapshots this page for a cross-page transition.
  nav.addEventListener('click', event => {
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const link = event.target.closest('a[href]');
    if (!link) return;
    if (menuIsOpen()) toggle.focus({ preventScroll: true });
    else if (services.contains(link)) summary.focus({ preventScroll: true });
    setMenu(false, true);
  });

  // History navigation can restore expanded controls from the page cache.
  window.addEventListener('pageshow', event => {
    if (event.persisted) {
      setMenu(false);
      updateElevation();
    }
  });

  header.addEventListener('focusout', ({ relatedTarget }) => {
    if (!relatedTarget) return;
    if (services.open && !services.contains(relatedTarget)) services.open = false;
    if (menuIsOpen() && !nav.contains(relatedTarget) && relatedTarget !== toggle) setMenu(false, true);
  });

  document.addEventListener('click', ({ target }) => {
    if (services.open && !services.contains(target)) services.open = false;
    if (menuIsOpen() && !nav.contains(target) && !toggle.contains(target)) {
      const focusWasInNav = nav.contains(document.activeElement);
      setMenu(false);
      if (focusWasInNav) toggle.focus({ preventScroll: true });
    }
  });

  document.addEventListener('keydown', event => {
    if (event.key !== 'Escape') return;
    if (services.open) {
      event.preventDefault();
      summary.focus({ preventScroll: true });
      services.open = false;
    } else if (menuIsOpen()) {
      event.preventDefault();
      toggle.focus({ preventScroll: true });
      setMenu(false);
    }
  });

  let compact = isCompact();
  function syncHeader() {
    const next = isCompact();
    if (next === compact) return;
    compact = next;
    const focused = document.activeElement;
    if (compact && nav.contains(focused)) toggle.focus({ preventScroll: true });
    setMenu(false);
    if (!compact && (focused === toggle || services.contains(focused))) summary.focus({ preventScroll: true });
  }
  if ('ResizeObserver' in window) {
    const observer = new ResizeObserver(syncHeader);
    observer.observe(header);
    observer.observe(toggle);
  } else window.addEventListener('resize', syncHeader);
})();
