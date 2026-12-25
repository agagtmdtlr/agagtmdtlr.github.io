import { el, externalLink } from './common.js';
import { createViewer } from './viewer.js';

// loop 영상은 소리 없이 되풀이합니다. 움직임 줄이기를 켠 사람에게는 직접 재생할 때까지 멈춰 둡니다.
function loopProps(item) {
  if (!item.loop) return {};
  return { loop: true, muted: true, autoplay: !matchMedia('(prefers-reduced-motion: reduce)').matches };
}

function media(item, work) {
  const caption = item.caption && el('figcaption', {}, item.caption);
  switch (item.type) {
    case 'model':
      return el('figure', {}, createViewer({ ...item, color: work.color }), caption);
    case 'video':
      return el('figure', {}, el('video', { src: item.src, poster: item.poster, 'aria-label': item.alt, controls: true, playsInline: true, preload: 'metadata', ...loopProps(item) }), caption);
    case 'youtube':
      return el('figure', {}, el('iframe', { src: `https://www.youtube-nocookie.com/embed/${encodeURIComponent(item.id)}`, title: item.alt ?? work.title, loading: 'lazy', allow: 'fullscreen; picture-in-picture', allowfullscreen: true, referrerpolicy: 'strict-origin-when-cross-origin' }), caption);
    default:
      return el('figure', {}, el('img', { src: item.src, alt: item.alt ?? '', loading: 'lazy' }), caption);
  }
}

function renderOutcomes(outcomes) {
  const list = Array.isArray(outcomes) ? outcomes.filter((o) => o?.label && o?.value) : [];
  if (!list.length) return null;
  return el('dl', { class: 'work-outcomes', 'aria-label': '핵심 지표' },
    list.map((o) => el('div', {}, el('dt', {}, o.label), el('dd', {}, o.value))));
}

function renderArchitecture(arch) {
  if (!arch) return null;
  const diagram = arch.diagram?.src
    ? el('figure', { class: 'arch-diagram' },
      el('img', { src: arch.diagram.src, alt: arch.diagram.alt ?? '', loading: 'lazy' }),
      arch.diagram.caption && el('figcaption', {}, arch.diagram.caption))
    : null;

  const rejected = arch.rejected?.length
    ? el('div', { class: 'arch-block' },
      el('h3', {}, '배제한 대안'),
      el('dl', { class: 'arch-rejected' }, arch.rejected.flatMap((r) => [
        el('dt', {}, r.option), el('dd', {}, r.reason),
      ])))
    : null;

  const bottlenecks = arch.bottlenecks?.length
    ? el('div', { class: 'arch-block' },
      el('h3', {}, '병목 · 트러블슈팅 (Before / After)'),
      el('div', { class: 'table-scroll' },
        el('table', { class: 'arch-metrics' },
          el('thead', {}, el('tr', {},
            el('th', { scope: 'col' }, '이슈'),
            el('th', { scope: 'col' }, '이전'),
            el('th', { scope: 'col' }, '이후'),
            el('th', { scope: 'col' }, '조치'))),
          el('tbody', {}, arch.bottlenecks.map((b) =>
            el('tr', {},
              el('td', {}, b.issue),
              el('td', {}, b.before),
              el('td', {}, b.after),
              el('td', {}, b.fix)))))))
    : null;

  return el('section', { class: 'work-arch' },
    el('h2', {}, '프로젝트 구조'),
    el('div', { class: 'arch-body' },
      diagram,
      arch.chosen && el('p', { class: 'arch-chosen' }, arch.chosen),
      rejected,
      bottlenecks));
}

function renderTimeline(timeline) {
  if (!timeline) return null;
  const phases = timeline.phases?.length
    ? el('ol', { class: 'work-timeline' }, timeline.phases.map((p) =>
      el('li', { class: 'timeline-phase' },
        el('div', { class: 'timeline-head' },
          el('span', { class: 'timeline-num' }, p.phase),
          p.badge && el('span', { class: 'timeline-badge' }, p.badge)),
        el('h4', {}, p.title),
        el('p', { class: 'timeline-range' }, p.range),
        p.basis && el('p', { class: 'timeline-basis' }, p.basis),
        p.items?.length && el('ul', { class: 'timeline-items' }, p.items.map((item) =>
          el('li', {},
            item.ref && el('code', {}, item.ref),
            el('span', {}, item.text)))))))
    : null;

  const ciGates = timeline.ciGates?.length
    ? el('div', { class: 'timeline-ci' },
      el('h4', {}, 'CI · 자동 머지 게이트 (pr.yml · deploy.yml)'),
      el('ol', { class: 'work-ci-gates' }, timeline.ciGates.map((g) =>
        el('li', {},
          el('code', {}, g.command),
          el('span', {}, g.purpose)))))
    : null;

  return el('div', { class: 'work-timeline-block' },
    el('h3', {}, timeline.title ?? '개발 타임라인'),
    timeline.summary && el('p', { class: 'timeline-summary' }, timeline.summary),
    timeline.source && el('p', { class: 'timeline-source' }, timeline.source),
    phases,
    ciGates,
    timeline.note && el('p', { class: 'timeline-note' }, timeline.note));
}

function renderAppendix(workflow, timeline) {
  if (!workflow && !timeline) return null;
  const workflowBlock = workflow
    ? el('div', { class: 'workflow-block' },
      workflow.summary && el('p', { class: 'workflow-summary' }, workflow.summary),
      el('div', { class: 'workflow-grid' },
        workflow.delegated?.length && el('div', { class: 'workflow-col' },
          el('h3', {}, '에이전트 위임'),
          el('ul', {}, workflow.delegated.map((t) => el('li', {}, t)))),
        workflow.verified?.length && el('div', { class: 'workflow-col' },
          el('h3', {}, '직접 결정 · 검증'),
          el('ul', {}, workflow.verified.map((t) => el('li', {}, t))))))
    : null;

  const label = workflow && timeline
    ? '작업 프로세스 (AI Agent Workflow · 개발 타임라인)'
    : workflow ? '작업 프로세스 (AI Agent Workflow)' : '개발 타임라인';

  return el('details', { class: 'work-appendix' },
    el('summary', {}, label),
    el('div', { class: 'appendix-body' }, workflowBlock, renderTimeline(timeline)));
}

// 포트폴리오 문서(슬라이드, 상세 문서)가 있는 작품에만 단추를 답니다.
function docLinks(id) {
  if (!id) return [];
  const p = encodeURIComponent(id);
  return [
    el('a', { class: 'button line', href: `project.html?p=${p}` }, '슬라이드'),
    el('a', { class: 'button line', href: `doc.html?p=${p}` }, '상세 문서'),
  ];
}

// 설명을 글(text) 대신 이유, 방법, 결과로 나누거나 짧은 항목(points)으로 적은 경우에 씁니다.
function renderReason(section) {
  const rows = [['왜', section.why], ['어떻게', section.how], ['결과', section.result],
    ...(section.points ?? []).map((p) => [p.label, p.text])].filter(([, text]) => text);
  if (!rows.length) return null;
  return el('dl', { class: 'reason' }, rows.map(([label, text]) => el('div', {}, el('dt', {}, label), el('dd', {}, text))));
}

// 작품 상세 화면을 root 안에 그립니다.
export function renderWork(root, work, next) {
  const facts = [
    ['분류', work.category], ['연도', work.year], ['역할', work.role],
    ['인원', work.team], ['기간', work.period], ['도구', work.tools?.join(', ')],
  ].filter(([, value]) => value);

  const buttons = [...(work.links ?? []).map((l) => externalLink(l, 'button')), ...docLinks(work.portfolioId)];

  root.replaceChildren(
    el('header', { class: 'work-head band' }, el('div', { class: 'wrap' },
      el('h1', {}, work.title),
      el('p', {}, work.summary),
      renderOutcomes(work.outcomes),
      buttons.length ? el('div', { class: 'work-links' }, buttons) : null)),
    el('div', { class: 'work-body band' }, el('div', { class: 'wrap' },
      el('dl', { class: 'facts' }, facts.map(([k, v]) => el('div', {}, el('dt', {}, k), el('dd', {}, v)))),
      el('div', { class: 'media' }, (work.media ?? []).map((m) => media(m, work))),
      renderArchitecture(work.architecture),
      work.sections?.length ? el('div', { class: 'notes' }, work.sections.map((s) =>
        el('section', {}, s.group && el('p', { class: 'note-group' }, s.group), el('h2', {}, s.title),
          el('div', { class: 'note-body' },
            s.text && el('p', {}, s.text),
            renderReason(s),
            s.media?.length ? el('div', { class: 'media' }, s.media.map((m) => media(m, work))) : null)))) : null,
      renderAppendix(work.workflow, work.timeline),
      el('nav', { class: 'next', 'aria-label': '다른 작품' },
        el('a', { href: './#works' }, '작품 목록'),
        next && el('a', { href: `work.html?id=${encodeURIComponent(next.id)}` }, `다음 작품: ${next.title}`)))));
}
