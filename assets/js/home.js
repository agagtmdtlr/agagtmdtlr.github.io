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
  // 작품이 몇 개 없을 때는 분류 단추가 작품보다 먼저 눈에 띄지 않게 숨깁니다.
  filters.hidden = categories.length < 3 || works.length < 4;
  select('전체');
}

function showAbout(about) {
  document.getElementById('about-text').replaceChildren(...about.paragraphs.map((p) =>
    (p.lead ? el('p', {}, el('strong', {}, p.lead), p.text) : el('p', {}, p))));
  document.getElementById('skills').replaceChildren(...about.skills.flatMap((s) => [
    el('dt', {}, s.group), el('dd', {}, s.items.join(', ')),
  ]));
  document.getElementById('history').replaceChildren(...about.history.map((h) =>
    el('li', {}, el('span', {}, h.period), el('div', {}, el('h3', {}, h.title), [h.detail].flat().map((d) => el('p', {}, d))), historyProjects(h.projects))));
}

// 이력에 붙는 참여작입니다. 그림(src)과 출처 설명(caption)이 모두 있으면 그림을 배경으로 깔고, 없으면 글만 보여 줍니다.
function historyProjects(projects) {
  if (!projects?.length) return null;
  return el('div', { class: 'history-projects' }, projects.map(({ name, text, image }) => {
    const words = el('p', {}, el('strong', {}, name), text);
    if (!image?.src || !image.caption) return words;
    return el('figure', {},
      el('div', { class: 'shot' },
        el('div', { class: 'shot-image' }, el('img', { src: image.src, alt: image.alt ?? '', loading: 'lazy', style: image.position && `object-position: ${image.position}` })), words),
      el('figcaption', {}, image.caption));
  }));
}

// hero.image가 있으면 그림을, 없으면 돌려 보는 3D 모델을 보여 줍니다. 그림은 넓은 화면에서 글 뒤에 깔립니다.
function heroStage(hero) {
  document.querySelector('.hero').classList.toggle('photo', Boolean(hero.image));
  if (!hero.image) return createViewer({ src: hero.model, poster: hero.poster, alt: hero.alt, color: 'var(--main)' });
  return el('figure', { class: 'hero-shot' },
    el('picture', {},
      hero.phoneImage && el('source', { media: '(max-width: 620px)', srcset: hero.phoneImage }),
      el('img', { src: hero.image, alt: hero.alt ?? '', width: 1920, height: 823, fetchpriority: 'high' })),
    hero.link && el('figcaption', {}, externalLink(hero.link, 'button')));
}

try {
  const [site, all] = await Promise.all([load('site'), load('works')]);
  const works = all.filter((w) => !w.hidden);
  document.title = `${site.name} 포트폴리오`;
  fillSite(site);
  showMetrics(site.metrics);
  const notice = document.getElementById('notice');
  notice.textContent = site.notice ?? '';
  notice.hidden = !site.notice;
  showWorks(works);
  showAbout(site.about);
  document.getElementById('hero-stage').append(heroStage(site.hero));
  // 목록이 그려진 뒤에야 위치가 정해지므로 #works 같은 주소로 다시 이동합니다.
  if (location.hash) document.querySelector(`#${CSS.escape(location.hash.slice(1))}`)?.scrollIntoView();
} catch (error) {
  showError(grid, error);
}
