document.documentElement.classList.add('js');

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
}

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

const pageParams = new URLSearchParams(location.search);

const enquiry = document.querySelector('[data-form="enquiry"]');

if (enquiry) {
  const service = enquiry.elements.service;
  if (Array.from(service.options).some(option => option.value === pageParams.get('service'))) {
    service.value = pageParams.get('service');
  }
  if (pageParams.get('mode') === 'call') enquiry.elements.mode.value = 'call';
}

const readCV = file => new Promise((resolve, reject) => {
  const reader = new FileReader();
  reader.onload = () => resolve(reader.result.split(',')[1]);
  reader.onerror = () => reject(new Error('The PDF could not be read. Please select it again.'));
  reader.readAsDataURL(file);
});

function enablePreviewForm(form) {
  const section = form.closest('.form-card');
  const status = form.querySelector('.form-status');
  const submit = form.querySelector('[type="submit"]');
  let submissionId;

  section.querySelector('[data-form-fallback]').hidden = true;
  const notice = section.querySelector('[data-preview-notice]');
  notice.textContent = form.dataset.form === 'candidate'
    ? 'Local preview. Upload a sample PDF only. Test submissions stay on this computer.'
    : 'Local preview. Use test details only. Submissions are saved on this computer.';
  notice.hidden = false;
  if (form === enquiry) submit.textContent = 'Save test enquiry';
  form.hidden = false;
  form.addEventListener('input', () => { submissionId = undefined; });

  form.addEventListener('submit', async event => {
    event.preventDefault();
    submit.disabled = true;
    form.setAttribute('aria-busy', 'true');
    status.dataset.state = 'pending';
    status.textContent = 'Saving your test submission…';

    try {
      submissionId ??= crypto.randomUUID();
      const fields = Object.fromEntries(new FormData(form));
      if (form.dataset.form === 'candidate') {
        const file = fields.resume;
        if (!file?.size || file.size > 5 * 1024 * 1024 || !file.name.toLowerCase().endsWith('.pdf')) {
          throw new Error('Please choose a PDF CV up to 5 MB.');
        }
        fields.resume = await readCV(file);
      }
      fields.submissionId = submissionId;

      const response = await fetch(form.action, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(fields),
      });
      const result = await response.json();
      if (!response.ok || !result.saved) throw new Error(result.error || 'The test submission could not be saved.');

      form.reset();
      submissionId = undefined;
      status.dataset.state = 'success';
      status.textContent = fields.mode === 'call'
        ? 'Test call request saved on this computer. No calendar booking was made.'
        : 'Test submission saved on this computer.';
    } catch (error) {
      status.dataset.state = 'error';
      status.textContent = `${error.message} You can also contact us by email.`;
    } finally {
      form.removeAttribute('aria-busy');
      submit.disabled = false;
    }
  });
}

// The live site is static. Visitors review and send their message in their own email app.
function enableEmailEnquiry(form) {
  const section = form.closest('.form-card');
  const status = form.querySelector('.form-status');
  const copy = form.querySelector('[data-copy-brief]');
  const manual = form.querySelector('[data-manual-copy]');
  const text = manual.querySelector('textarea');
  const recipient = 'hello@nexanoval.in';
  const message = () => {
    const fields = form.elements;
    return [
      fields.service.selectedOptions[0].textContent,
      fields.mode.selectedOptions[0].textContent,
      'Name: ' + fields.name.value.trim(),
      'Company: ' + fields.company.value.trim(),
      'Work email: ' + fields.email.value.trim(),
      fields.timeline.value.trim() && 'Target timeline: ' + fields.timeline.value.trim(),
      fields.budget.value.trim() && 'Estimated budget (INR): ' + fields.budget.value.trim(),
    ].filter(Boolean).join('\r\n') + '\r\n\r\n' + fields.brief.value.trim().replace(/\n/g, '\r\n');
  };
  function selectText(body) {
    manual.hidden = false;
    text.value = body;
    status.textContent = 'Copy the text above and send it to ' + recipient + ' in your email app.';
    text.focus();
    text.select();
  }
  form.addEventListener('input', () => {
    status.textContent = '';
    manual.hidden = true;
    text.value = '';
  });
  copy.addEventListener('click', async () => {
    if (!form.reportValidity()) return;
    const body = message();
    try {
      await navigator.clipboard.writeText(body);
      status.textContent = 'Brief copied. Paste it into a message to ' + recipient + ' and send it.';
    } catch {
      selectText(body);
    }
  });
  form.addEventListener('submit', event => {
    event.preventDefault();
    const subject = form.elements.mode.value === 'call' ? 'Introductory call request' : 'Project enquiry';
    const body = message();
    const url = 'mailto:' + recipient + '?subject=' + encodeURIComponent(subject) + '&body=' + encodeURIComponent(body);
    // Long mailto links can be truncated by the browser or the OS.
    if (url.length > 1900) return selectText(body);
    status.textContent = 'Send the draft in your email app. If it didn’t open, use “Copy brief” and email ' + recipient + '.';
    window.location.href = url;
  });
  section.querySelector('[data-form-fallback]').hidden = true;
  section.querySelector('[data-email-help]').hidden = false;
  copy.hidden = false;
  form.hidden = false;
}

async function connectForms() {
  const useEmail = () => { if (enquiry) enableEmailEnquiry(enquiry); };
  if (!['localhost', '127.0.0.1'].includes(location.hostname)) return useEmail();

  try {
    const response = await fetch('/api/status');
    if (!response.ok || !(await response.json()).preview) return useEmail();
  } catch {
    return useEmail();
  }

  document.querySelectorAll('[data-form]').forEach(enablePreviewForm);

  const count = (event, label = '') => {
    fetch('/api/events', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ page: location.pathname, event, label }),
      keepalive: true,
    }).catch(() => {});
  };

  count('page_view');
  document.addEventListener('click', event => {
    const link = event.target.closest('a[data-cta]');
    if (link) count('cta_click', link.dataset.cta);
  });
}

connectForms();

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
    const pane = host.closest('.studio-demo-pane');
    return !motion.matches && !document.hidden && entries.get(host).inView &&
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
  document.querySelector('[data-studio-demo]')?.addEventListener('studio-update', syncAll);
}
enableGlassMotion();
