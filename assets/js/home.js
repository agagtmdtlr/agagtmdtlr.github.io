import { el, externalLink, fillSite, load, showError } from './common.js';
import { createViewer } from './viewer.js';

const grid = document.getElementById('grid');

function showMetrics(metrics) {
  const container = document.getElementById('hero-metrics');
  if (!container) return;
  const list = Array.isArray(metrics) ? metrics.filter((m) => m?.label && m?.value) : [];
  container.replaceChildren(...list.map((m) =>
    el('div', {},
      el('dt', {}, m.label),
      el('dd', {},
        el('strong', {}, m.value),
        m.context ? el('span', {}, m.context) : null))));
  container.hidden = list.length === 0;
}

function card(work, wide) {
  const meta = [work.category, work.year, ...(work.tools ?? [])].filter(Boolean).join(' · ');
  const summary = work.hook ?? work.summary;
  const links = work.links?.length
    ? el('div', { class: 'card-links' }, work.links.map((link) => externalLink(link, 'card-ext')))
    : null;
  return el('article', { class: wide ? 'card wide' : 'card' },
    el('a', { class: 'card-link', href: `work.html?id=${encodeURIComponent(work.id)}` },
      el('figure', { style: `--card:${work.color ?? '#eee'}` }, work.cover
        ? el('img', { src: work.cover, alt: '', loading: 'lazy', width: 1600, height: 1000 })
        : el('p', { class: 'cover-text', 'aria-hidden': 'true' }, work.coverText ?? work.title)),
      el('h3', {}, work.title),
      el('p', {}, summary),
      el('p', { class: 'meta' }, meta)),
    links);
}

function showWorks(works) {
  const filters = document.getElementById('filters');
  const categories = ['전체', ...new Set(works.map((w) => w.category))];

  const select = (category) => {
    for (const b of filters.children) b.setAttribute('aria-pressed', String(b.textContent === category));
    const list = works.filter((w) => category === '전체' || w.category === category);
    grid.replaceChildren(...(list.length
      ? list.map((w) => card(w, w.featured || list.length === 1))
      : [el('p', { class: 'empty' }, '아직 올린 작품이 없어요.')]));
  };

  filters.replaceChildren(...categories.map((category) => {
    const button = el('button', { type: 'button' }, category);
    button.addEventListener('click', () => select(category));
    return button;
  }));
  filters.hidden = categories.length < 3;
  select('전체');
}

function showAbout(about) {
  document.getElementById('about-text').replaceChildren(...about.paragraphs.map((t) => el('p', {}, t)));
  document.getElementById('skills').replaceChildren(...about.skills.flatMap((s) => [
    el('dt', {}, s.group), el('dd', {}, s.items.join(', ')),
  ]));
  document.getElementById('history').replaceChildren(...about.history.map((h) =>
    el('li', {}, el('span', {}, h.period), el('div', {}, el('h3', {}, h.title), el('p', {}, h.detail)))));
}

try {
  const [site, works] = await Promise.all([load('site'), load('works')]);
  document.title = `${site.name} 포트폴리오`;
  fillSite(site);
  showMetrics(site.metrics);
  const notice = document.getElementById('notice');
  notice.textContent = site.notice ?? '';
  notice.hidden = !site.notice;
  showWorks(works);
  showAbout(site.about);
  document.getElementById('hero-stage').append(
    createViewer({ src: site.hero.model, poster: site.hero.poster, alt: site.hero.alt, color: 'var(--main)' }));
  // 목록이 그려진 뒤에야 위치가 정해지므로 #works 같은 주소로 다시 이동합니다.
  if (location.hash) document.querySelector(`#${CSS.escape(location.hash.slice(1))}`)?.scrollIntoView();
} catch (error) {
  showError(grid, error);
}
