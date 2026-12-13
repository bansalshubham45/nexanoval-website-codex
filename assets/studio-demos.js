(() => {
  const demo = document.querySelector('[data-studio-demo]');
  if (!demo || !CSS.supports('selector(:has(*))')) return;

  const next = demo.querySelector('[data-studio-next]');
  const nextText = next.querySelector('span');
  const status = demo.querySelector('[data-studio-status]');
  const steps = [...demo.querySelectorAll('[name="studio-step"]')];
  const projects = [...demo.querySelectorAll('[name="studio-example"]')];
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  let animations = [];
  let previousStep = 0;
  let previousProject = 0;
  let initialized = false;

  const stopMotion = () => {
    animations.forEach(animation => animation.cancel());
    animations = [];
  };

  function update() {
    const projectIndex = projects.findIndex(input => input.checked);
    const stepIndex = steps.findIndex(input => input.checked);
    const example = projects[projectIndex];
    const step = steps[stepIndex];
    const following = steps[stepIndex + 1];
    const pane = demo.querySelector('[data-example="' + example.value + '"][data-step="' + step.value + '"]');
    if (!pane) return;

    const direction = Math.sign(projectIndex - previousProject || stepIndex - previousStep);
    previousProject = projectIndex;
    previousStep = stepIndex;
    nextText.textContent = following ? 'Next: ' + following.dataset.label : 'Back to brief';
    next.dataset.direction = following ? 'next' : 'back';
    demo.dispatchEvent(new Event('studio-update'));
    if (!initialized) {
      initialized = true;
      return;
    }

    status.textContent = example.dataset.label + ', ' + step.dataset.label + '. ' + pane.querySelector('h3').textContent;
    stopMotion();
    if (motion.matches || !pane.animate) return;

    const ease = 'cubic-bezier(.19,.78,.21,1)';
    const comeIn = (item, x, y, duration, delay) => {
      animations.push(item.animate([
        { opacity: .18, transform: 'translate3d(' + x + 'px, ' + y + 'px, 0)' },
        { opacity: 1, transform: 'none' }
      ], { duration, delay, easing: ease, fill: 'backwards' }));
    };
    comeIn(pane.querySelector('.demo-story'), direction * 12, 0, 390, 0);
    comeIn(pane.querySelector('.demo-visual'), direction * 16, 3, 460, 16);
    pane.querySelectorAll('.studio-demo-flow li, .studio-demo-ui-body > *, .studio-demo-handoff').forEach((item, index) => {
      comeIn(item, 0, 8, 400, 45 + index * 55);
    });
  }

  demo.addEventListener('change', event => {
    if (event.target.matches('.studio-demo-control')) update();
  });
  next.addEventListener('click', () => {
    const index = steps.findIndex(step => step.checked);
    steps[(index + 1) % steps.length].checked = true;
    update();
    const stage = demo.querySelector('.studio-demo-stage');
    const head = document.querySelector('.studio-header')?.getBoundingClientRect().bottom || 0;
    // Keep the triggering control in view for keyboard users as the new panel appears.
    const box = stage.getBoundingClientRect();
    if (box.top < head && box.height + head + 100 < innerHeight) {
      stage.scrollIntoView({ block: 'start', behavior: motion.matches ? 'instant' : 'smooth' });
    }
  });
  motion.addEventListener('change', stopMotion);
  update();
  next.hidden = false;
})();
