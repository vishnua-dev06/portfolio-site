// Mouse-driven motion. One pointermove listener and one animation loop that sleeps when nothing moves.
(() => {
  if (!matchMedia('(pointer: fine)').matches || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  document.documentElement.classList.add('motion-on');

  const pointer = window.motionPointer = { x: -999, y: -999, active: false };
  const glow = document.querySelector('.pointer-glow');
  const glowPos = { x: innerWidth / 2, y: innerHeight / 2 };

  // Split headings into letters. Words stay unbroken; the heading keeps a readable label.
  const headings = [...document.querySelectorAll('main h1 .name-visual, main section h2, main section h3')]
    .map(element => {
      if (!element.classList.contains('name-visual')) {
        const copy = element.cloneNode(true);
        copy.querySelectorAll('br').forEach(br => br.replaceWith(' '));
        element.setAttribute('aria-label', copy.textContent.replace(/\s+/g, ' ').trim());
      }
      const letters = [];
      const walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT);
      const textNodes = [];
      while (walker.nextNode()) textNodes.push(walker.currentNode);
      textNodes.forEach(node => {
        const parts = node.textContent.split(/(\s+)/).filter(Boolean).map(part => {
          if (/^\s+$/.test(part)) return document.createTextNode(part);
          const word = document.createElement('span');
          word.className = 'motion-word';
          word.setAttribute('aria-hidden', 'true');
          Array.from(part).forEach(character => {
            const span = document.createElement('span');
            span.className = 'motion-letter';
            span.textContent = character;
            word.append(span);
            letters.push({ span, x: 0, y: 0, vx: 0, vy: 0, cx: 0, cy: 0 });
          });
          return word;
        });
        node.replaceWith(...parts);
      });
      return { element, letters, measured: false, moving: false };
    });

  // Letter centres are stored relative to their heading, so scrolling needs no re-measure.
  const measure = (heading, box) => {
    heading.letters.forEach(letter => {
      const rect = letter.span.getBoundingClientRect();
      letter.cx = rect.left + rect.width / 2 - box.left - letter.x;
      letter.cy = rect.top + rect.height / 2 - box.top - letter.y;
    });
    heading.measured = true;
  };

  const RADIUS = 100;
  function moveLetters() {
    let busy = false;
    headings.forEach(heading => {
      const box = heading.element.getBoundingClientRect();
      const near = pointer.active && pointer.x > box.left - RADIUS && pointer.x < box.right + RADIUS
        && pointer.y > box.top - RADIUS && pointer.y < box.bottom + RADIUS;
      if (!near && !heading.moving) return;
      if (!heading.measured) measure(heading, box);
      heading.moving = false;
      heading.letters.forEach(letter => {
        let tx = 0, ty = 0;
        if (near) {
          const dx = box.left + letter.cx - pointer.x;
          const dy = box.top + letter.cy - pointer.y;
          const distance = Math.hypot(dx, dy);
          if (distance > 0 && distance < RADIUS) {
            const push = 16 * (1 - distance / RADIUS);
            tx = dx / distance * push;
            ty = dy / distance * push;
          }
        }
        // Spring toward the target.
        letter.vx = (letter.vx + (tx - letter.x) * 0.14) * 0.74;
        letter.vy = (letter.vy + (ty - letter.y) * 0.14) * 0.74;
        letter.x += letter.vx;
        letter.y += letter.vy;
        const settled = Math.abs(letter.vx) + Math.abs(letter.vy) < 0.02 && Math.abs(tx - letter.x) + Math.abs(ty - letter.y) < 0.05;
        if (settled) { letter.x = tx; letter.y = ty; }
        else busy = true;
        if (!settled || tx || ty) heading.moving = true;
        letter.span.style.transform = letter.x || letter.y ? `translate(${letter.x.toFixed(2)}px, ${letter.y.toFixed(2)}px)` : '';
      });
    });
    return busy;
  }

  let frame = 0;
  function tick() {
    frame = 0;
    let busy = moveLetters();
    if (glow && pointer.active) {
      glowPos.x += (pointer.x - glowPos.x) * 0.12;
      glowPos.y += (pointer.y - glowPos.y) * 0.12;
      glow.style.setProperty('--pointer-x', `${glowPos.x}px`);
      glow.style.setProperty('--pointer-y', `${glowPos.y}px`);
      if (Math.abs(pointer.x - glowPos.x) + Math.abs(pointer.y - glowPos.y) > 0.5) busy = true;
    }
    if (busy) wake();
  }
  function wake() { if (!frame) frame = requestAnimationFrame(tick); }

  addEventListener('pointermove', event => {
    if (event.pointerType === 'touch') return;
    pointer.x = event.clientX;
    pointer.y = event.clientY;
    pointer.active = true;
    wake();
  }, { passive: true });
  document.documentElement.addEventListener('pointerleave', () => { pointer.active = false; wake(); });
  addEventListener('scroll', wake, { passive: true });
  const remeasure = () => { headings.forEach(heading => { heading.measured = false; }); wake(); };
  addEventListener('resize', remeasure, { passive: true });
  document.fonts?.ready.then(remeasure);

  // Card tilt (about 4 degrees at most).
  document.querySelectorAll('.project-card, .skill-card, .journey-card').forEach(card => {
    card.addEventListener('pointermove', event => {
      if (event.pointerType === 'touch') return;
      const box = card.getBoundingClientRect();
      const x = (event.clientX - box.left) / box.width - 0.5;
      const y = (event.clientY - box.top) / box.height - 0.5;
      card.classList.add('is-tilting');
      card.style.transform = `perspective(900px) translateY(-4px) rotateX(${(-y * 8).toFixed(2)}deg) rotateY(${(x * 8).toFixed(2)}deg)`;
    });
    card.addEventListener('pointerleave', () => { card.classList.remove('is-tilting'); card.style.transform = ''; });
  });

  // Magnetic buttons.
  document.querySelectorAll('.button-primary, .nav-contact').forEach(button => {
    button.addEventListener('pointermove', event => {
      if (event.pointerType === 'touch') return;
      const box = button.getBoundingClientRect();
      button.style.translate = `${((event.clientX - box.left - box.width / 2) * 0.15).toFixed(1)}px ${((event.clientY - box.top - box.height / 2) * 0.25).toFixed(1)}px`;
    });
    button.addEventListener('pointerleave', () => { button.style.translate = ''; });
  });
})();
