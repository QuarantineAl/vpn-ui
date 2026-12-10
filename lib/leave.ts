// Goes to `url` without leaving the current page in the history, so the
// browser's Back button can't return to it. (Its own module so tests can mock it.)
export function leaveTo(url: string) {
  window.location.replace(url);
}
