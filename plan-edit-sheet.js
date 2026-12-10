(() => {
  const lockPortrait = () => {
    try { screen.orientation?.lock?.('portrait')?.catch(() => {}); } catch {}
  };
  lockPortrait();
  document.addEventListener('pointerup', lockPortrait, {once:true});
  const sync = () => {
    const main = document.querySelector('.training-active');
    const original = main?.querySelector('.workout-tools .delete-plan');
    const form = main?.querySelector('.simple-form');
    document.querySelectorAll('.plan-delete-wide').forEach(button => {
      if (!form || !form.contains(button)) button.remove();
    });
    if (!original) return;
    if (!form) {
      original.hidden = true;
      return;
    }
    original.hidden = true;
    if (form.querySelector('.plan-delete-wide')) return;
    const button = original.cloneNode(true);
    button.hidden = false;
    button.className = 'plan-delete-wide';
    button.removeAttribute('title');
    button.setAttribute('aria-label', 'Trainingstag löschen');
    button.append(document.createTextNode('Trainingstag löschen'));
    button.addEventListener('click', () => original.click());
    form.append(button);
  };
  new MutationObserver(sync).observe(document.documentElement, {subtree:true, childList:true});
  document.addEventListener('click', event => {
    if (event.target.closest('[aria-label="Plan bearbeiten"]')) setTimeout(sync, 0);
  }, true);
  sync();
})();
