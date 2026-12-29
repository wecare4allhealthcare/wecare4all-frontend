/** Smooth-scroll to a hash target, leaving room for the fixed navbar. */
export function scrollToHash(hash, { offset = 88, behavior = "smooth" } = {}) {
  const id = String(hash || "").replace(/^#/, "");
  if (!id) return false;
  const el = document.getElementById(id);
  if (!el) return false;
  const top = el.getBoundingClientRect().top + window.pageYOffset - offset;
  window.scrollTo({ top: Math.max(0, top), behavior });
  return true;
}

/** Retry until the target exists (lazy pages / async catalogs). */
export function scrollToHashWhenReady(hash, opts) {
  if (!hash) return () => {};
  let tries = 0;
  let timer = 0;
  const run = () => {
    if (scrollToHash(hash, opts) || tries++ >= 25) return;
    timer = window.setTimeout(run, 60);
  };
  timer = window.setTimeout(run, 40);
  return () => window.clearTimeout(timer);
}
