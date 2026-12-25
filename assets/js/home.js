import { el, externalLink, fillSite, load, showError } from './common.js';

const root = document.documentElement;
const story = document.getElementById('content');
const calm = matchMedia('(prefers-reduced-motion: reduce)');

function showMetrics(metrics) {
  const list = (metrics ?? []).filter((m) => m?.label && m?.value);
  const box = document.getElementById('metrics');
  box.replaceChildren(...list.map((m) => el('div', {},
    el('dt', {}, m.label),
    el('dd', {}, el('strong', {}, m.value), m.context && el('span', {}, m.context)))));
  box.hidden = !list.length;
}

const detail = (work) => `work.html?id=${encodeURIComponent(work.id)}`;

// 작품 하나가 카메라 지점 하나입니다. 되풀이 영상이 있으면 그림 대신 보여 줍니다.
function chapter(work, index) {
  const clip = work.media?.find((m) => m.type === 'video' && m.loop);
  const picture = clip
    ? el('video', { src: clip.src, poster: clip.poster ?? work.cover, muted: true, loop: true, playsInline: true, preload: 'none', 'aria-label': clip.alt ?? '' })
    : work.cover && el('img', { src: work.cover, alt: '', width: 1600, height: 1000 });
  return el('section', { class: 'chapter', id: index ? work.id : 'works', 'data-side': index % 2 ? '-1' : '1', 'data-line': index % 2 ? 'archer' : 'mage' },
    el('div', { class: 'inner band' }, el('div', { class: 'panel' },
      picture && el('figure', { class: 'shot' }, picture),
      el('h2', {}, work.title),
      el('p', {}, work.hook ?? work.summary),
      el('p', { class: 'meta' }, (work.tools ?? []).join(' · ')),
      el('div', { class: 'work-actions' },
        el('a', { class: 'button', href: detail(work) }, '자세히 보기'),
        (work.links ?? []).map((link) => externalLink(link, 'button line'))))));
}

function card(work) {
  return el('article', { class: 'card' }, el('a', { class: 'card-link', href: detail(work) },
    el('figure', { style: `--card:${work.color ?? '#eee'}` }, work.cover
      ? el('img', { src: work.cover, alt: '', loading: 'lazy', width: 1600, height: 1000 })
      : el('p', { class: 'cover-text', 'aria-hidden': 'true' }, work.coverText ?? work.title)),
    el('h3', {}, work.title),
    el('p', {}, work.hook ?? work.summary),
    el('p', { class: 'meta' }, [work.category, work.year, ...(work.tools ?? [])].filter(Boolean).join(' · '))));
}

function showAbout(about) {
  document.getElementById('about-text').replaceChildren(...about.paragraphs.map((p) =>
    (p.lead ? el('p', {}, el('strong', {}, p.lead), p.text) : el('p', {}, p))));
  document.getElementById('skill-list').replaceChildren(...about.skills.flatMap((s) => [
    el('dt', {}, s.group), el('dd', {}, s.items.join(', ')),
  ]));
  document.getElementById('history-list').replaceChildren(...about.history.map((h) =>
    el('li', {}, el('span', {}, h.period), el('div', {}, el('h3', {}, h.title), el('p', {}, h.detail)))));
}

// 숫자가 0에서 올라갑니다. 끝나면 원래 글자로 되돌립니다.
function countUp(node) {
  const text = node.textContent, value = text.match(/\d+/)?.[0];
  if (!value) return;
  const start = performance.now();
  const tick = (now) => {
    const t = Math.min((now - start) / 900, 1);
    node.textContent = t < 1 ? text.replace(value, Math.round(value * (1 - (1 - t) ** 3))) : text;
    if (t < 1) requestAnimationFrame(tick);
  };
  tick(start);
}

// 3D 전투 장면. 켜지 못하면 그림 한 장과 글만 있는 보통 페이지로 남습니다.
let battle = null, starting = false;
async function turnOn(tags) {
  if (battle || starting) return;
  starting = true;
  const nodes = [...document.querySelectorAll('.chapter')];
  const chapters = nodes.map((node) => ({ node, side: Number(node.dataset.side) }));
  const bar = document.querySelector('#hp b'), hp = document.getElementById('hp');
  let counted = false;
  try {
    const { startBattle } = await import('./battle.js');
    root.classList.add('battle');
    battle = await startBattle({
      stage: document.getElementById('stage'), chapters, tags,
      onFrame({ s, hp: left, sky }) {
        nodes.forEach((node, i) => {
          const far = Math.abs(s - i), show = 1 - Math.min(1, Math.max(0, (far - 0.1) / 0.24));
          node.style.setProperty('--show', show.toFixed(3));
          node.classList.toggle('away', show === 0);
          if (far < 0.16) node.classList.add('in'); else if (far > 0.4) node.classList.remove('in');
          const video = node.querySelector('video');
          if (video && (far < 0.5) === video.paused) { if (video.paused) video.play().catch(() => {}); else video.pause(); }
          if (node.id === 'skills' && far < 0.16 && !counted) { counted = true; node.querySelectorAll('.metrics strong').forEach(countUp); }
        });
        bar.style.transform = `scaleX(${left})`;
        hp.style.opacity = s > 0.3 ? 1 : 0;
        root.style.setProperty('--sky', `rgb(${[sky.r, sky.g, sky.b].map((v) => Math.round(v * 255)).join(' ')})`);
      },
    });
  } catch (error) {
    console.error(error);
    turnOff();
  }
  starting = false;
}
function turnOff() {
  battle?.stop();
  battle = null;
  root.classList.remove('battle');
  root.style.removeProperty('--sky');
  document.querySelectorAll('.chapter').forEach((node) => { node.classList.remove('in', 'away', 'flow'); node.style.removeProperty('--show'); node.querySelector('video')?.pause(); });
}

const memory = {
  get: () => { try { return localStorage.getItem('motion'); } catch { return null; } },
  set: (v) => { try { localStorage.setItem('motion', v); } catch { /* 저장을 막은 브라우저 */ } },
};

try {
  const [site, all] = await Promise.all([load('site'), load('works')]);
  const works = all.filter((w) => !w.hidden);
  document.title = `${site.name} 포트폴리오`;
  document.getElementById('skills').before(...works.slice(0, 2).map(chapter));
  const more = works.slice(2);
  document.getElementById('more').hidden = !more.length;
  document.getElementById('grid').replaceChildren(...more.map(card));
  fillSite(site);
  showMetrics(site.metrics);
  showAbout(site.about);
  const notice = document.getElementById('notice');
  notice.textContent = site.notice ?? '';
  notice.hidden = !site.notice;

  // 공격이 맞을 때 튀어나오는 글자: 작품마다 첫 도구, 전사는 첫 기술
  const tags = [works[0]?.tools?.[0], works[1]?.tools?.[0], site.about.skills[0]?.items[0]].map((t) => t ?? '');
  const button = document.getElementById('motion');
  const apply = async (on) => {
    button.textContent = on ? '움직임 끄기' : '움직임 켜기';
    button.disabled = true;
    if (on) await turnOn(tags); else turnOff();
    button.disabled = false;
  };
  button.hidden = false;
  button.addEventListener('click', () => { const on = !battle; memory.set(on ? 'on' : 'off'); apply(on); });
  await apply(memory.get() ? memory.get() === 'on' : !calm.matches);
  if (!battle) button.textContent = '움직임 켜기';
  window.battle = battle;
  // 글이 그려진 뒤에야 위치가 정해지므로 #works 같은 주소로 다시 이동합니다.
  if (location.hash) document.getElementById(location.hash.slice(1))?.scrollIntoView({ behavior: 'instant' });
} catch (error) {
  showError(story, error);
}
