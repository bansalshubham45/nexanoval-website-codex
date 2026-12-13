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

  const mobile = window.matchMedia('(max-width: 760px)');
  const menuIsOpen = () => toggle.getAttribute('aria-expanded') === 'true';

  const setMenu = (open, focusLeaving = false) => {
    toggle.setAttribute('aria-expanded', String(open));
    toggle.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    header.classList.toggle('studio-menu-open', open);
    header.classList.toggle('studio-menu-focus-exit', focusLeaving);
    nav.inert = mobile.matches && !open;
    if (!open) services.open = false;
  };

  const updateElevation = () => header.toggleAttribute('data-scrolled', window.scrollY > 12);
  updateElevation();
  window.addEventListener('scroll', updateElevation, { passive: true });
  setMenu(false);
  header.classList.add('studio-nav-ready');

  toggle.addEventListener('click', () => setMenu(!menuIsOpen()));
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

  mobile.addEventListener('change', ({ matches }) => {
    const focused = document.activeElement;
    if (matches && nav.contains(focused)) toggle.focus({ preventScroll: true });
    if (!matches && (focused === toggle || services.contains(focused))) summary.focus({ preventScroll: true });
    setMenu(false);
  });
})();
