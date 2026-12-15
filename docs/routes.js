export const homeUrl='https://ppadaovo.github.io/weeding-exam/';
const roomUrl = new URL('room','https://weeding-exam-paper-1104.lwh7310.chatgpt.site/');
export function isPrivateRoute(route) {
  return /^(?:exam|records|review-\d+)$/.test(route);
}
export function roomLink(route) {
  return roomUrl.href+'#'+(isPrivateRoute(route)?route:'exam');
}
export function isRoom(page) {
  return page.origin===roomUrl.origin && page.pathname.replace(/\/$/,'')===roomUrl.pathname;
}
