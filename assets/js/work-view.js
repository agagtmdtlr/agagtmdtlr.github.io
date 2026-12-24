import { el, externalLink } from './common.js';
import { createViewer } from './viewer.js';

function media(item, work) {
  const caption = item.caption && el('figcaption', {}, item.caption);
  switch (item.type) {
    case 'model':
      return el('figure', {}, createViewer({ ...item, color: work.color }), caption);
    case 'video':
      return el('figure', {}, el('video', { src: item.src, poster: item.poster && item.poster, controls: true, playsInline: true, preload: 'metadata' }), caption);
    case 'youtube':
      return el('figure', {}, el('iframe', { src: `https://www.youtube-nocookie.com/embed/${encodeURIComponent(item.id)}`, title: item.alt ?? work.title, loading: 'lazy', allow: 'fullscreen; picture-in-picture', allowfullscreen: true, referrerpolicy: 'strict-origin-when-cross-origin' }), caption);
    default:
      return el('figure', {}, el('img', { src: item.src, alt: item.alt ?? '', loading: 'lazy' }), caption);
  }
}

// 작품 상세 화면을 root 안에 그립니다.
export function renderWork(root, work, next) {
  const facts = [
    ['분류', work.category], ['연도', work.year], ['역할', work.role],
    ['인원', work.team], ['기간', work.period], ['도구', work.tools?.join(', ')],
  ].filter(([, value]) => value);

  root.replaceChildren(
    el('header', { class: 'work-head band' }, el('div', { class: 'wrap' },
      el('h1', {}, work.title),
      el('p', {}, work.summary),
      work.links?.length ? el('div', { class: 'work-links' }, work.links.map((l) => externalLink(l, 'button'))) : null)),
    el('div', { class: 'work-body band' }, el('div', { class: 'wrap' },
      el('dl', { class: 'facts' }, facts.map(([k, v]) => el('div', {}, el('dt', {}, k), el('dd', {}, v)))),
      el('div', { class: 'media' }, (work.media ?? []).map((m) => media(m, work))),
      el('div', { class: 'notes' }, (work.sections ?? []).map((s) =>
        el('section', {}, el('h2', {}, s.title), el('p', {}, s.text)))),
      el('nav', { class: 'next', 'aria-label': '다른 작품' },
        el('a', { href: './#works' }, '작품 목록'),
        next && el('a', { href: `work.html?id=${encodeURIComponent(next.id)}` }, `다음 작품: ${next.title}`)))));
}
