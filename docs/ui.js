const paths = {
  time: '<circle cx="12" cy="12" r="9"/><path d="M12 6.5V12l4 2"/>',
  edit: '<path d="m15 5 4 4M4 16 17 3a2 2 0 0 1 3 0l1 1a2 2 0 0 1 0 3L8 20l-6 2Z M14 21h7"/>',
  book: '<path d="M12 6c-3-2-6-2-10-1v14c4-1 7-1 10 1 3-2 6-2 10-1V5c-4-1-7-1-10 1Zm0 0v14"/>',
  list: '<path d="M4 5h1M4 12h1M4 19h1M10 5h10M10 12h10M10 19h10"/>',
  clip: '<path d="M8 5H6a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2h-2"/><rect x="8" y="2" width="8" height="5" rx="1.5"/><path d="m8 14 3 3 5-6"/>',
  award: '<circle cx="12" cy="9" r="7"/><path d="m8 15-2 7 6-3 6 3-2-7M9 9l2 2 4-4"/>',
  records: '<path d="M3 5v5h5M3.5 10a9 9 0 1 1 .8 6M12 7v5l3.5 2.5"/>',
  close: '<path d="m5 5 14 14M5 19 19 5"/>',
  bookmark:'<path d="M7 3h10q2 0 2 2v17l-7-4-7 4V5q0-2 2-2Z" fill="#f6bd68" stroke="#49392e"/>',
  ok:'<path d="m4 12 5 5L20 6"/>',
  check:'<circle cx="12" cy="12" r="9"/><path d="m8 12 3 3 5-6"/>',
  print:'<path d="M6 9V3h12v6M6 17H3v-6q0-2 2-2h14q2 0 2 2v6h-3M6 14h12v7H6z"/>',
  info:'<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7v.1"/>',
  tile:'<path d="M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z"/>',
};
export function icon(id) {
  return `<svg class="icon" aria-hidden="true" viewBox="0 0 24 24" width="21" height="21" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${paths[id]}</svg>`;
}
export function esc(value) {
  return String(value).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'",'&#39;');
}
export const num = n => String(n).padStart(2,'0');
export const date = stamp => new Intl.DateTimeFormat('sv-SE', {timeZone:'Asia/Seoul'}).format(stamp);
export const btn = (action, label, style='btn', extra='') => `<button type="button" class="${style}" data-action="${action}" ${extra}>${label}</button>`;
export function refs(links){
  return `<details class="refs"><summary>참고 자료와 학습 기준</summary>
    <p>기준일 2026-11-04 · 창작 연습문항을 위한 해설입니다. 실제 작업에는 현행 법령과 제품 표시사항을 확인하세요.</p>
    <ul>${links.map(([url,title])=>`<li><a href="${esc(url)}" target="_blank" rel="noopener noreferrer">${esc(title)}</a></li>`).join('')}</ul>
  </details>`;
}
