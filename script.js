const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
const toggle = document.querySelector('.menu-toggle');
const nav = document.querySelector('.main-nav');
const navLinks = [...document.querySelectorAll('.nav-link, .sidebar-link')];
const revealItems = [...document.querySelectorAll('[data-reveal]')];

// Keep navigation accessible and make anchor targets visible before scrolling to them.
function revealTarget(target) {
  if (!target) return;
  target.classList.add('is-visible');
  target.querySelectorAll('[data-reveal]').forEach(item => item.classList.add('is-visible'));
}

document.querySelectorAll('a[href^="#"]').forEach(link => {
  link.addEventListener('click', () => {
    const id = decodeURIComponent(link.getAttribute('href').slice(1));
    const target = document.getElementById(id);
    revealTarget(target);
    if (nav?.contains(link)) {
      nav.classList.remove('open');
      toggle?.setAttribute('aria-expanded', 'false');
      toggle?.setAttribute('aria-label', 'Open navigation');
    }
  });
});

toggle?.addEventListener('click', () => {
  const open = toggle.getAttribute('aria-expanded') !== 'true';
  toggle.setAttribute('aria-expanded', String(open));
  toggle.setAttribute('aria-label', open ? 'Close navigation' : 'Open navigation');
  nav?.classList.toggle('open', open);
});

// A reveal animation is decorative only: all content stays visible if observation fails.
if (!reduceMotion) {
  document.body.classList.add('motion-ready');
  if ('IntersectionObserver' in window) {
    const revealObserver = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          revealTarget(entry.target);
          revealObserver.unobserve(entry.target);
        }
      });
    }, { threshold: 0.01, rootMargin: '0px 0px 140px 0px' });
    revealItems.forEach(item => revealObserver.observe(item));
    // Safety net for unusual browser/viewport states where an observer never fires.
    window.setTimeout(() => revealItems.forEach(item => item.classList.add('is-visible')), 2400);
  } else {
    revealItems.forEach(item => item.classList.add('is-visible'));
  }
}

// Keep both desktop and compact menus synchronized with the section in view.
if ('IntersectionObserver' in window) {
  const activeObserver = new IntersectionObserver(entries => {
    const visible = entries.filter(entry => entry.isIntersecting)
      .sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];
    if (!visible) return;
    const id = visible.target.id;
    navLinks.forEach(link => {
      const active = link.getAttribute('href') === `#${id}`;
      link.classList.toggle('active', active);
      if (active) link.setAttribute('aria-current', 'location');
      else link.removeAttribute('aria-current');
    });
  }, { threshold: [0.12, 0.3, 0.55], rootMargin: '-24% 0px -58% 0px' });
  ['home', 'about', 'journey', 'projects', 'education', 'skills', 'github-activity', 'blog', 'contact']
    .map(id => document.getElementById(id)).filter(Boolean).forEach(section => activeObserver.observe(section));
}

// Project cards open an accessible dialog with the card artwork, description, stack, and any verified source link.
const projectDialog = document.querySelector('#project-dialog');
const projectDialogArt = document.querySelector('#project-dialog-art');
const projectDialogTitle = document.querySelector('#project-dialog-title');
const projectDialogKicker = document.querySelector('#project-dialog-kicker');
const projectDialogDescription = document.querySelector('#project-dialog-description');
const projectDialogTags = document.querySelector('#project-dialog-tags');
const projectDialogStatus = document.querySelector('#project-dialog-status');
const projectDialogLink = document.querySelector('#project-dialog-link');
const projectDialogClose = document.querySelector('.project-dialog-close');
let lastProjectTrigger = null;

function openProjectDetails(card) {
  if (!projectDialog || !card) return;
  const content = card.querySelector('.project-content');
  const art = card.querySelector('.project-art');
  const title = content?.querySelector('h3')?.textContent.trim() || 'Project details';
  const kicker = content?.querySelector('.project-kicker > span:first-child')?.textContent.trim() || 'PROJECT';
  const description = content?.querySelector(':scope > p')?.textContent.trim() || 'Project details will be updated as this build progresses.';
  const status = content?.querySelector('.project-footer')?.textContent.replace(/\s+/g, ' ').trim() || '';

  projectDialogTitle.textContent = title;
  projectDialogKicker.textContent = `// ${kicker}`;
  projectDialogDescription.textContent = description;
  projectDialogStatus.textContent = status;
  projectDialogArt.replaceChildren(art ? art.cloneNode(true) : makeNode('div', 'modal-art-fallback', 'PROJECT VISUAL'));
  projectDialogTags.replaceChildren();
  content?.querySelectorAll('.project-tags span').forEach(tag => projectDialogTags.append(makeNode('span', '', tag.textContent)));

  const projectUrl = card.dataset.projectUrl;
  projectDialogLink.hidden = !projectUrl;
  if (projectUrl) projectDialogLink.href = projectUrl;
  lastProjectTrigger = card;
  if (typeof projectDialog.showModal === 'function') projectDialog.showModal();
  else projectDialog.setAttribute('open', '');
  document.body.classList.add('project-dialog-open');
  projectDialogClose?.focus();
}

document.querySelectorAll('.project-card[data-project-id]').forEach(card => {
  card.addEventListener('click', event => {
    if (event.target.closest('a,button')) return;
    openProjectDetails(card);
  });
  card.addEventListener('keydown', event => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      openProjectDetails(card);
    }
  });
});
projectDialogClose?.addEventListener('click', () => projectDialog?.close());
projectDialog?.addEventListener('click', event => {
  if (event.target === projectDialog) projectDialog.close();
});
projectDialog?.addEventListener('close', () => {
  document.body.classList.remove('project-dialog-open');
  lastProjectTrigger?.focus();
});

// Load actual public repository and event data; build DOM safely from API text.
const githubContent = document.querySelector('#github-live-content');
const githubUser = 'vishnua-dev06';
const githubProfile = `https://github.com/${githubUser}`;
const makeNode = (tag, className, text) => {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
};
const safeRepoUrl = repo => {
  const candidate = repo?.html_url;
  try {
    const url = new URL(candidate);
    if (url.protocol === 'https:' && url.hostname === 'github.com' && url.pathname.split('/').filter(Boolean).length >= 2) return url.href;
  } catch { /* Use the verified profile fallback below. */ }
  return githubProfile;
};
const eventDescription = event => {
  const repoName = event?.repo?.name || githubUser;
  const labels = {
    PushEvent: 'Pushed updates to', CreateEvent: 'Created in', PullRequestEvent: 'Worked on a pull request in',
    IssuesEvent: 'Updated an issue in', WatchEvent: 'Starred', ForkEvent: 'Forked', ReleaseEvent: 'Published a release in'
  };
  return `${labels[event?.type] || 'Activity on'} ${repoName}`;
};
function renderGithubFallback(message) {
  const box = makeNode('div', 'github-fallback');
  box.append(document.createTextNode(`${message} `));
  const link = makeNode('a', '', 'Open my GitHub profile ↗');
  link.href = githubProfile;
  link.target = '_blank';
  link.rel = 'noopener noreferrer';
  box.append(link);
  githubContent.replaceChildren(box);
}
function renderGithub(repos, events) {
  const results = makeNode('div', 'github-results');
  if (repos?.length) {
    const repoColumn = makeNode('div', 'github-repo-column');
    repoColumn.append(makeNode('p', 'github-subtitle', 'RECENTLY UPDATED REPOSITORIES'));
    const grid = makeNode('div', 'github-repos');
    repos.slice(0, 4).forEach(repo => {
      const card = makeNode('article', 'github-repo');
      const link = makeNode('a', '', repo.name || 'Repository');
      link.href = safeRepoUrl(repo);
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
      const description = makeNode('p', '', repo.description || 'Public repository — open it on GitHub to see the source.');
      const meta = makeNode('div', 'github-repo-meta');
      if (repo.language) {
        const language = makeNode('span', '', repo.language);
        const dot = makeNode('i', 'github-language');
        meta.append(dot, language);
      } else meta.append(makeNode('span', '', 'Public repository'));
      meta.append(makeNode('span', '', `★ ${Number(repo.stargazers_count) || 0}`));
      card.append(link, description, meta);
      grid.append(card);
    });
    repoColumn.append(grid);
    results.append(repoColumn);
  }
  if (events?.length) {
    const eventColumn = makeNode('div', 'github-event-column');
    eventColumn.append(makeNode('p', 'github-subtitle', 'RECENT PUBLIC ACTIVITY'));
    const list = makeNode('div', 'github-events');
    events.slice(0, 4).forEach(event => {
      const item = makeNode('article', 'github-event');
      const link = makeNode('a', '', eventDescription(event));
      link.href = safeRepoUrl({ html_url: `https://github.com/${event?.repo?.name || ''}` });
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
      item.append(link);
      if (event?.created_at) {
        const time = makeNode('time', '', new Intl.DateTimeFormat(undefined, { dateStyle: 'medium' }).format(new Date(event.created_at)));
        time.dateTime = event.created_at;
        item.append(time);
      }
      list.append(item);
    });
    eventColumn.append(list);
    results.append(eventColumn);
  }
  if (!results.children.length) {
    renderGithubFallback('GitHub did not return public repository or recent activity data.');
    return;
  }
  if (!events?.length) results.append(makeNode('p', 'github-fallback', 'No recent public events were returned. Repository data is shown when available.'));
  githubContent.replaceChildren(results);
}
async function loadGithubActivity() {
  if (!githubContent) return;
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), 7000);
  const request = path => fetch(`https://api.github.com${path}`, {
    headers: { Accept: 'application/vnd.github+json' },
    signal: controller.signal
  }).then(response => {
    if (!response.ok) throw new Error(`GitHub API returned ${response.status}`);
    return response.json();
  });
  const [reposResult, eventsResult] = await Promise.allSettled([
    request(`/users/${githubUser}/repos?sort=updated&per_page=6&type=owner`),
    request(`/users/${githubUser}/events/public?per_page=8`)
  ]);
  window.clearTimeout(timer);
  const repos = reposResult.status === 'fulfilled' && Array.isArray(reposResult.value) ? reposResult.value : [];
  const events = eventsResult.status === 'fulfilled' && Array.isArray(eventsResult.value) ? eventsResult.value : [];
  if (repos.length || events.length) renderGithub(repos, events);
  else renderGithubFallback('GitHub activity is unavailable right now.');
}
loadGithubActivity();

// Keep the contribution calendar fresh without embedding a private GitHub token.
const githubChart = document.querySelector('#github-contribution-chart');
const githubChartStatus = document.querySelector('#github-chart-status');
const githubChartFallback = document.querySelector('#github-chart-fallback');
const githubChartRefresh = document.querySelector('#github-chart-refresh');
let githubChartHasLoaded = false;
let githubChartUpdatedAt = 0;
let githubChartRequestedAt = 0;
function refreshGithubChart() {
  if (!githubChart) return;
  const chartUrl = new URL(githubChart.dataset.chartUrl || `https://ghchart.rshah.org/00ffaa/${githubUser}`);
  githubChartRequestedAt = Date.now();
  chartUrl.searchParams.set('refresh', String(Date.now()));
  githubChart.classList.add('is-refreshing');
  if (githubChartStatus) githubChartStatus.textContent = 'UPDATING…';
  githubChart.src = chartUrl.href;
}
githubChart?.addEventListener('load', () => {
  githubChartHasLoaded = true;
  githubChartUpdatedAt = Date.now();
  githubChart.hidden = false;
  githubChart.classList.remove('is-refreshing');
  if (githubChartFallback) githubChartFallback.hidden = true;
  if (githubChartStatus) githubChartStatus.textContent = `UPDATED ${new Date(githubChartUpdatedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`;
});
githubChart?.addEventListener('error', () => {
  githubChart.classList.remove('is-refreshing');
  if (!githubChartHasLoaded) githubChart.hidden = true;
  if (githubChartFallback) githubChartFallback.hidden = false;
  if (githubChartStatus) githubChartStatus.textContent = 'LIVE CHART UNAVAILABLE';
});
githubChartRefresh?.addEventListener('click', refreshGithubChart);
if (githubChart) {
  refreshGithubChart();
  window.setInterval(() => {
    if (document.visibilityState === 'visible' && Date.now() - Math.max(githubChartUpdatedAt, githubChartRequestedAt) >= 15 * 60 * 1000) refreshGithubChart();
  }, 60 * 1000);
}

// Animated network background, disabled for reduced-motion visitors.
const canvas = document.querySelector('.network');
const ctx = canvas?.getContext('2d');
let points = [];
let binaryStreams = [];
function resizeNetwork() {
  if (!ctx || !canvas) return;
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = innerWidth * dpr;
  canvas.height = innerHeight * dpr;
  canvas.style.width = `${innerWidth}px`;
  canvas.style.height = `${innerHeight}px`;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const count = Math.min(76, Math.max(34, Math.floor(innerWidth * innerHeight / 14500)));
  points = Array.from({ length: count }, () => ({
    x: Math.random() * innerWidth, y: Math.random() * innerHeight,
    vx: (Math.random() - 0.5) * 0.32, vy: (Math.random() - 0.5) * 0.32, phase: Math.random() * Math.PI * 2
  }));
  const streamCount = Math.max(5, Math.min(15, Math.floor(innerWidth / 110)));
  binaryStreams = Array.from({ length: streamCount }, () => ({
    x: Math.random() * innerWidth,
    y: Math.random() * innerHeight,
    speed: 0.12 + Math.random() * 0.3,
    alpha: 0.14 + Math.random() * 0.12,
    bits: Array.from({ length: 18 }, () => Math.random() > 0.5 ? '1' : '0').join('')
  }));
}
function drawNetwork() {
  if (!ctx) return;
  ctx.clearRect(0, 0, innerWidth, innerHeight);
  ctx.font = '10px "DM Mono", monospace';
  binaryStreams.forEach(stream => {
    stream.y += stream.speed;
    if (stream.y > innerHeight + 190) stream.y = -180;
    ctx.fillStyle = `rgba(0,255,170,${stream.alpha})`;
    ctx.fillText(stream.bits, stream.x, stream.y);
  });
  // Dots lean toward the mouse (offset only, so their drift speed is unchanged).
  const mouse = window.motionPointer;
  points.forEach(point => {
    let pullX = 0, pullY = 0;
    if (mouse?.active) {
      const dx = mouse.x - point.x, dy = mouse.y - point.y, gap = Math.hypot(dx, dy);
      if (gap < 180) { const pull = 0.35 * (1 - gap / 180); pullX = dx * pull; pullY = dy * pull; }
    }
    point.ox = (point.ox || 0) + (pullX - (point.ox || 0)) * 0.08;
    point.oy = (point.oy || 0) + (pullY - (point.oy || 0)) * 0.08;
  });
  points.forEach((point, index) => {
    point.x += point.vx; point.y += point.vy; point.phase += 0.025;
    const px = point.x + point.ox, py = point.y + point.oy;
    if (point.x < 0 || point.x > innerWidth) point.vx *= -1;
    if (point.y < 0 || point.y > innerHeight) point.vy *= -1;
    const alpha = 0.36 + (Math.sin(point.phase) + 1) * 0.23;
    ctx.fillStyle = `rgba(0,255,170,${alpha})`; ctx.shadowColor = 'rgba(0,255,170,.65)'; ctx.shadowBlur = 6;
    ctx.beginPath(); ctx.arc(px, py, 1.15 + (Math.sin(point.phase) + 1) * 0.35, 0, Math.PI * 2); ctx.fill(); ctx.shadowBlur = 0;
    for (let other = index + 1; other < points.length; other++) {
      const next = points[other]; const distance = Math.hypot(px - next.x - next.ox, py - next.y - next.oy);
      if (distance < 132) {
        ctx.strokeStyle = `rgba(0,255,170,${0.18 * (1 - distance / 132)})`; ctx.lineWidth = 0.7;
        ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(next.x + next.ox, next.y + next.oy); ctx.stroke();
      }
    }
  });
  requestAnimationFrame(drawNetwork);
}
if (!reduceMotion && ctx) {
  resizeNetwork(); drawNetwork();
  window.addEventListener('resize', resizeNetwork, { passive: true });
} else {
  canvas?.remove();
  document.querySelector('.pointer-glow')?.remove();
}
