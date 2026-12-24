// 콘텐츠 불러오기와 두 페이지가 함께 쓰는 도우미

export async function load(name) {
  const res = await fetch(`content/${name}.json`, { cache: 'no-cache' });
  if (!res.ok) throw new Error(`content/${name}.json을 불러오지 못했습니다 (${res.status})`);
  return res.json();
}

// el('a', { href: '…' }, '글자', 자식요소) 꼴로 요소를 만듭니다. 글자는 HTML로 해석하지 않습니다.
export function el(tag, props = {}, ...children) {
  const node = document.createElement(tag);
  for (const [key, value] of Object.entries(props)) {
    if (value === undefined || value === null || value === false) continue;
    if (key in node && typeof value !== 'string') node[key] = value;
    else node.setAttribute(key, value === true ? '' : value);
  }
  node.append(...children.flat().filter((c) => c !== null && c !== undefined && c !== false));
  return node;
}

export function externalLink({ label, url }, className) {
  const outside = /^https?:/.test(url);
  return el('a', { href: url, class: className, target: outside && '_blank', rel: outside && 'noopener' }, label);
}

export function fillSite(site) {
  for (const node of document.querySelectorAll('[data-site]')) {
    const value = node.dataset.site.split('.').reduce((obj, key) => obj?.[key], site);
    if (value) node.textContent = value;
  }
  document.getElementById('contact-links').replaceChildren(
    ...(site.contact.links ?? []).map((link) => el('li', {}, externalLink(link))),
  );
}

export function showError(target, error) {
  console.error(error);
  target.replaceChildren(el('p', { class: 'empty' }, '내용을 불러오지 못했어요. 잠시 뒤 새로고침해 주세요.'));
}
