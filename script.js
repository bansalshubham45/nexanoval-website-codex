document.documentElement.classList.add('js');

// Open deep links at their destination, then allow smooth in-page navigation.
window.addEventListener('pageshow', () => {
  requestAnimationFrame(() => document.documentElement.classList.add('smooth-links'));
}, { once: true });

const year = document.getElementById('year');
if (year) year.textContent = new Date().getFullYear();

const reveals = document.querySelectorAll('.reveal');
const showAll = () => reveals.forEach(el => el.classList.add('visible'));
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

if (reducedMotion || !('IntersectionObserver' in window)) {
  showAll();
} else {
  const observer = new IntersectionObserver(entries => entries.forEach(entry => {
    if (entry.isIntersecting) {
      entry.target.classList.add('visible');
      observer.unobserve(entry.target);
    }
  }), { threshold: .05, rootMargin: "0px 0px 5% 0px" });
  reveals.forEach(el => observer.observe(el));
  matchMedia('(prefers-reduced-motion: reduce)').addEventListener('change', event => {
    if (event.matches) { observer.disconnect(); showAll(); }
  });
}

// The native radios are clipped to one pixel. Keep their full visible label in view
// when tabbing between groups on short screens or with a larger font.
document.addEventListener('focusin', event => {
  const input = event.target;
  if (!input.matches('input[type="radio"]:focus-visible')) return;
  const label = input.labels[0];
  if (!label) return;
  const header = document.querySelector('.studio-header');
  const inset = header && getComputedStyle(header).position === 'sticky'
    ? header.getBoundingClientRect().bottom : 0;
  const box = label.getBoundingClientRect();
  if (box.top < inset + 6 || box.bottom > innerHeight - 6) {
    label.scrollIntoView({ block: 'center', behavior: 'instant' });
  }
});

// Cross-page links should open the requested answer, including in history navigation.
const faq = document.querySelector('.faq-list');
if (faq) {
  const showAnswer = () => {
    const requested = document.getElementById(location.hash.slice(1));
    if (!requested || !faq.contains(requested) || !requested.matches('details')) return;
    requested.open = true;
    requested.scrollIntoView({ block: 'start', behavior: 'instant' });
  };
  showAnswer();
  window.addEventListener('hashchange', showAnswer);
}

// Drafts are prepared in the browser. Only the visitor's email app can send them.
const recipient = 'hello@nexanoval.in';
const copyEmail = document.querySelector('[data-copy-email]');
if (copyEmail) {
  const feedback = document.querySelector('[data-copy-status]');
  copyEmail.hidden = false;
  copyEmail.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(recipient);
      feedback.textContent = 'Email address copied.';
    } catch {
      const link = document.querySelector('.email-direct a');
      const range = document.createRange();
      range.selectNodeContents(link.firstChild);
      const selection = window.getSelection();
      selection.removeAllRanges();
      selection.addRange(range);
      feedback.textContent = 'Select and copy the email address above.';
    }
  });
}

const enquiry = document.querySelector('[data-form="enquiry"]');
if (enquiry) {
  const params = new URLSearchParams(location.search);
  const form = enquiry.elements;
  const service = form.namedItem('service');
  const brief = form.namedItem('brief');
  const help = document.getElementById('brief-help');
  const status = enquiry.querySelector('.form-status');
  const manual = enquiry.querySelector('[data-manual-copy]');
  const text = manual.querySelector('textarea');
  const copy = enquiry.querySelector('[data-copy-brief]');
  const prompts = new Map([
    ['technology', 'Who will use it? Describe the task, any tools you use now and the change you need.'],
    ['marketing', 'What do you sell, who should see it and what do you want them to do next?'],
    ['recruitment', 'Include the role, location, key skills and when you hope to hire.'],
  ]);
  // Only recognised example IDs are accepted. Never copy free text from a URL into a message.
  const ideas = new Map([
    ['website', 'We need a product catalogue where buyers can compare specifications and ask for a quote on a specific item.'],
    ['portal', 'We’d like customers to sign in, submit a request and see its progress without having to email us for updates.'],
    ['dashboard', 'Our team needs one view of open requests, who owns each one and which decisions are overdue.'],
    ['workflow', 'We want to route new enquiries to the right team automatically and flag incomplete requests for review.'],
  ]);
  const requested = params.get('service');
  if (Array.from(service.options).some(option => option.value === requested)) service.value = requested;
  const example = ideas.get(params.get('idea'));
  if (example && service.value === 'technology' && !brief.value) brief.value = example;

  const defaultHelp = help.textContent;
  const updateHelp = () => {
    help.textContent = (brief.value === example && service.value === 'technology')
      ? 'Edit this example to suit your business before sending it.'
      : prompts.get(service.value) || defaultHelp;
  };
  updateHelp();
  service.addEventListener('change', () => {
    if (example && brief.value === example && service.value !== 'technology') brief.value = '';
    if (example && !brief.value && service.value === 'technology') brief.value = example;
    updateHelp();
  });

  function draft() {
    brief.setCustomValidity(brief.value.trim() ? '' : 'Please add a message.');
    if (!enquiry.reportValidity()) return;
    const name = form.namedItem('name').value.trim();
    const company = form.namedItem('company').value.trim();
    const subject = service.value === 'other' ? 'Project enquiry' : service.selectedOptions[0].textContent + ' enquiry';
    const body = [
      'Hello Nexanoval,',
      service.value === 'other' ? '' : 'I’m interested in ' + service.selectedOptions[0].textContent.toLowerCase() + '.',
      brief.value.trim().replace(/\r?\n/g, '\r\n'),
      [name, company].filter(Boolean).join('\r\n'),
    ].filter(Boolean).join('\r\n\r\n');
    return { subject, body };
  }

  function selectText(body) {
    manual.hidden = false;
    text.value = body;
    text.focus();
    text.select();
    status.textContent = 'Copy the draft below and send it to ' + recipient + ' from your email app.';
  }

  enquiry.addEventListener('input', () => {
    brief.setCustomValidity('');
    updateHelp();
    status.textContent = '';
    manual.hidden = true;
    text.value = '';
  });

  copy.addEventListener('click', async () => {
    const message = draft();
    if (!message) return;
    try {
      await navigator.clipboard.writeText(message.body);
      manual.hidden = true;
      status.textContent = 'Draft copied. Paste it into an email to ' + recipient + ' and send it.';
    } catch {
      selectText(message.body);
    }
  });

  enquiry.addEventListener('submit', event => {
    event.preventDefault();
    const message = draft();
    if (!message) return;
    const url = 'mailto:' + recipient + '?subject=' + encodeURIComponent(message.subject) +
      '&body=' + encodeURIComponent(message.body);
    if (url.length > 1900) return selectText(message.body);
    status.textContent = 'Review and send the email in your app. If the app didn’t open, copy the draft and email ' + recipient + '.';
    window.location.href = url;
  });

  document.querySelector('[data-form-fallback]').hidden = true;
  document.querySelector('[data-email-help]').hidden = false;
  enquiry.hidden = false;
}

// The selectors and example cards also work without JavaScript, using native radio buttons.
const chooser = document.querySelector('.service-switch, .idea-explorer');
if (chooser) {
  const options = [...chooser.querySelectorAll('.choice-input')];
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const param = chooser.classList.contains('idea-explorer') ? 'idea' : 'service';
  const query = new URLSearchParams(location.search);
  const requested = query.get(param) || (location.hash === '#community-website' ? 'portal' : null);
  const initial = options.find(option => option.value === requested);
  if (initial) initial.checked = true;
  let animation;
  const stop = () => animation?.cancel();
  motion.addEventListener('change', stop);
  chooser.addEventListener('change', event => {
    if (!options.includes(event.target)) return;
    const panel = chooser.querySelector('[data-illustration="' + event.target.value + '"]');
    const url = new URL(location.href);
    url.searchParams.set(param, event.target.value);
    if (url.hash === '#community-website') url.hash = '#build-demo';
    history.replaceState(history.state, '', url);
    document.dispatchEvent(new Event('studio-update'));
    stop();
    if (!motion.matches && panel?.animate) {
      animation = panel.animate([
        { opacity: .58, transform: 'translateY(7px)' },
        { opacity: 1, transform: 'none' },
      ], { duration: 340, easing: 'cubic-bezier(.2,.76,.2,1)' });
    }
    // A choice made near the bottom of a phone should reveal the selected example.
    const rect = panel?.getBoundingClientRect();
    if (rect && rect.top > innerHeight - 120 && matchMedia('(max-width: 960px)').matches) {
      const controls = chooser.querySelector('fieldset');
      controls.scrollIntoView({ block: 'start', behavior: motion.matches ? 'instant' : 'smooth' });
    }
  });
}

// The still image reserves its final size. Only a visible illustration gets a short clip.
function enableGlassMotion() {
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const network = navigator.connection;
  const images = document.querySelectorAll('img.glass-object, img.demo-object, img.conversation-object');
  if (!images.length || !('IntersectionObserver' in window) || motion.matches ||
      network?.saveData || /2g/.test(network?.effectiveType || '') ||
      !document.createElement('video').canPlayType('video/webm; codecs="vp9"')) return;

  const entries = new Map();
  const visible = host => {
    const pane = host.closest('.studio-demo-pane, [data-illustration]');
    return !motion.matches && !document.hidden && entries.get(host).inView && host.getClientRects().length > 0 &&
      (!pane || getComputedStyle(pane).visibility === 'visible');
  };

  function start(host) {
    const item = entries.get(host);
    if (!visible(host) || item.started) return;
    item.started = true;
    const clip = document.createElement('video');
    item.clip = clip;
    clip.muted = true;
    clip.defaultMuted = true;
    clip.playsInline = true;
    clip.disablePictureInPicture = true;
    clip.preload = 'auto';
    clip.tabIndex = -1;
    clip.setAttribute('aria-hidden', 'true');
    const done = () => {
      if (item.clip !== clip) return;
      host.classList.remove('is-moving');
      clip.remove();
      item.clip = null;
    };
    clip.addEventListener('ended', done, { once: true });
    clip.addEventListener('error', done, { once: true });
    clip.addEventListener('loadeddata', () => {
      if (item.clip !== clip || !visible(host)) return done();
      try {
        const canvas = document.createElement('canvas');
        canvas.width = canvas.height = 1;
        const ctx = canvas.getContext('2d', { willReadFrequently: true });
        ctx.drawImage(clip, 0, 0, 1, 1, 0, 0, 1, 1);
        if (ctx.getImageData(0, 0, 1, 1).data[3] > 12) return done();
        clip.play().catch(done);
      } catch { done(); }
    }, { once: true });
    clip.addEventListener('playing', () => {
      if (item.clip !== clip || !visible(host)) return done();
      host.classList.add('is-moving');
    }, { once: true });
    host.append(clip);
    clip.src = item.source;
  }

  const sync = host => {
    const item = entries.get(host);
    if (!visible(host)) {
      if (item.clip) {
        item.clip.pause();
        item.clip.remove();
        item.clip = null;
        item.started = host.classList.contains('is-moving');
        host.classList.remove('is-moving');
      }
      return;
    }
    start(host);
  };
  const observer = new IntersectionObserver(changes => {
    for (const entry of changes) {
      entries.get(entry.target).inView = entry.isIntersecting && entry.intersectionRatio >= .25;
      sync(entry.target);
    }
  }, { threshold: [0, .25] });
  for (const img of images) {
    const host = document.createElement('span');
    host.className = img.className + ' motion-object';
    host.setAttribute('aria-hidden', 'true');
    img.className = '';
    img.replaceWith(host);
    host.append(img);
    entries.set(host, { source: img.src.replace('.webp', '.webm'), inView: false, started: false });
    observer.observe(host);
  }
  const syncAll = () => entries.forEach((_, host) => sync(host));
  document.addEventListener('visibilitychange', syncAll);
  motion.addEventListener('change', syncAll);
  document.addEventListener('studio-update', syncAll);
}
enableGlassMotion();
