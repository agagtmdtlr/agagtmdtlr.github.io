import { el, fillSite, load, showError } from './common.js';
import { renderWork } from './work-view.js';

const root = document.getElementById('work');

try {
  const [site, works] = await Promise.all([load('site'), load('works')]);
  fillSite(site);
  const index = works.findIndex((w) => w.id === new URLSearchParams(location.search).get('id'));
  if (index < 0) {
    root.replaceChildren(el('div', { class: 'work-head band' }, el('div', { class: 'wrap' },
      el('h1', {}, '없는 작품이에요'), el('p', {}, el('a', { href: './#works' }, '작품 목록으로 가기')))));
  } else {
    document.title = `${works[index].title} | ${site.name}`;
    renderWork(root, works[index], works.length > 1 ? works[(index + 1) % works.length] : null);
  }
} catch (error) {
  showError(root, error);
} finally {
  root.removeAttribute('aria-busy');
}
