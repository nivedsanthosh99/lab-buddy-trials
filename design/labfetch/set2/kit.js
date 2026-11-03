// Shared kit for LabFetch set 2: theme toggle, icons, type glyphs, brand mark.
(function () {
  const LF = window.LF;
  // ---- Theme: light/dark, follows the OS until the user picks one.
  const root = document.documentElement;
  let saved = null; try { saved = localStorage.getItem('lf-theme'); } catch (e) {}
  const prefersDark = window.matchMedia && matchMedia('(prefers-color-scheme: dark)').matches;
  root.dataset.theme = saved || (prefersDark ? 'dark' : 'light');
  LF.toggleTheme = function () {
    root.dataset.theme = root.dataset.theme === 'dark' ? 'light' : 'dark';
    try { localStorage.setItem('lf-theme', root.dataset.theme); } catch (e) {}
    document.querySelectorAll('[data-theme-label]').forEach(el => el.textContent = root.dataset.theme === 'dark' ? 'Dark' : 'Light');
  };
  // Theme switch button markup. Pages place it with LF.themeButton().
  LF.themeButton = (cls = '') => `<button class="lf-theme ${cls}" onclick="LF.toggleTheme()" title="Switch light / dark" aria-label="Switch light or dark mode">
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5"><circle cx="8" cy="8" r="5.5"/><path d="M8 2.5a5.5 5.5 0 0 0 0 11z" fill="currentColor"/></svg>
    <span data-theme-label>${root.dataset.theme === 'dark' ? 'Dark' : 'Light'}</span></button>`;

  // ---- Okabe-Ito type colours (colour-blind safe) + a shape per type,
  // so type is never shown by colour alone.
  LF.typeVar = t => `var(--t-${t})`;
  const shapes = {
    plasmid:  '<circle cx="8" cy="8" r="4.6" fill="none" stroke="currentColor" stroke-width="2.2"/>',
    cell:     '<path d="M8 2.6l4.7 2.7v5.4L8 13.4l-4.7-2.7V5.3z" fill="currentColor"/>',
    antibody: '<path d="M8 14V8.5M8 8.5L3.5 3.5M8 8.5l4.5-5" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/>',
    oligo:    '<path d="M2.5 9.5c1.4-3 2.6-3 4 0s2.6 3 4 0 2.1-2.4 3 -1" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/>',
    reagent:  '<rect x="3.5" y="3.5" width="9" height="9" rx="1" fill="currentColor"/>',
    sample:   '<path d="M8 2.8l5.4 9.6H2.6z" fill="currentColor"/>',
  };
  LF.glyph = (t, size = 14, color) => t ? `<svg class="lf-glyph" width="${size}" height="${size}" viewBox="0 0 16 16" style="color:${color || LF.typeVar(t)}" aria-label="${LF.types[t].label}">${shapes[t]}</svg>` : '';

  // ---- Line icons (16px grid, 1.5 stroke).
  const I = {
    search: '<circle cx="7" cy="7" r="4.5"/><path d="M10.5 10.5L14 14"/>',
    scan: '<path d="M2 5V3a1 1 0 0 1 1-1h2M11 2h2a1 1 0 0 1 1 1v2M14 11v2a1 1 0 0 1-1 1h-2M5 14H3a1 1 0 0 1-1-1v-2M2 8h12"/>',
    box: '<rect x="2" y="2" width="12" height="12" rx="1.5"/><path d="M2 6h12M6 2v12"/>',
    freezer: '<rect x="3" y="1.5" width="10" height="13" rx="1.5"/><path d="M3 6h10M5 3.5v1M5 8v3"/>',
    flask: '<path d="M6 2h4M6.5 2v4L3 13a1 1 0 0 0 .9 1.4h8.2A1 1 0 0 0 13 13L9.5 6V2"/>',
    tag: '<path d="M2 2h6l6 6-6 6-6-6z"/><circle cx="5.5" cy="5.5" r="1"/>',
    print: '<path d="M4 6V2h8v4M4 12H2.5A.5.5 0 0 1 2 11.5v-5a.5.5 0 0 1 .5-.5h11a.5.5 0 0 1 .5.5v5a.5.5 0 0 1-.5.5H12"/><rect x="4" y="9.5" width="8" height="5"/>',
    plus: '<path d="M8 3v10M3 8h10"/>',
    move: '<path d="M8 2v12M2 8h12M8 2L6 4M8 2l2 2M8 14l-2-2M8 14l2-2M2 8l2-2M2 8l2 2M14 8l-2-2M14 8l-2 2"/>',
    take: '<path d="M8 2v8M5 7l3 3 3-3M3 13h10"/>',
    split: '<path d="M8 2v5M8 7L4 11v3M8 7l4 4v3M8 7v7"/>',
    trash: '<path d="M3 4h10M6 4V2.5h4V4M4.5 4l.7 9.5h5.6l.7-9.5"/>',
    history: '<path d="M2.5 8a5.5 5.5 0 1 0 1.6-3.9M2 2.5v2.5h2.5"/><path d="M8 5v3l2 1.5"/>',
    users: '<circle cx="6" cy="5.5" r="2.5"/><path d="M1.5 14c0-2.5 2-4 4.5-4s4.5 1.5 4.5 4M11 3a2.5 2.5 0 0 1 0 5M12.5 10c1.3.5 2 1.8 2 4"/>',
    gear: '<circle cx="8" cy="8" r="2.2"/><path d="M8 1.5v2M8 12.5v2M1.5 8h2M12.5 8h2M3.4 3.4l1.4 1.4M11.2 11.2l1.4 1.4M3.4 12.6l1.4-1.4M11.2 4.8l1.4-1.4"/>',
    import: '<path d="M8 2v8M5 7l3 3 3-3M2.5 11v2.5h11V11"/>',
    alert: '<path d="M8 2l6.5 11.5h-13z"/><path d="M8 6.5v3M8 11.5v.1"/>',
    check: '<path d="M3 8.5l3 3 7-7"/>',
    chevron: '<path d="M6 3.5L10.5 8 6 12.5"/>',
    undo: '<path d="M5 3L2 6l3 3"/><path d="M2 6h7.5a4 4 0 0 1 0 8H6"/>',
    cart: '<path d="M1.5 2h2l1.6 8h7.4l1.5-5.5H4.3"/><circle cx="6" cy="13" r="1"/><circle cx="12" cy="13" r="1"/>',
    home: '<path d="M2 7.5L8 2.5l6 5V14H2z"/><path d="M6.5 14v-4h3v4"/>',
    list: '<path d="M5.5 4h8.5M5.5 8h8.5M5.5 12h8.5M2 4h.1M2 8h.1M2 12h.1"/>',
    lock: '<rect x="3" y="7" width="10" height="7" rx="1"/><path d="M5 7V5a3 3 0 0 1 6 0v2"/>',
    thermo: '<path d="M6.5 9.5V3a1.5 1.5 0 0 1 3 0v6.5a3 3 0 1 1-3 0z"/>',
    filter: '<path d="M2 3h12L9.5 8.5V13l-3 1V8.5z"/>',
    route: '<circle cx="3.5" cy="12.5" r="1.5"/><circle cx="12.5" cy="3.5" r="1.5"/><path d="M5 12.5h5a2.5 2.5 0 0 0 0-5H6a2.5 2.5 0 0 1 0-5h5"/>',
    bell: '<path d="M4 11V7a4 4 0 0 1 8 0v4l1.5 1.5h-11zM6.5 14h3"/>',
    keyboard: '<rect x="1.5" y="4" width="13" height="8" rx="1"/><path d="M4 6.5h.1M6.5 6.5h.1M9 6.5h.1M11.5 6.5h.1M5 9.5h6"/>',
    map: '<path d="M1.5 3.5l4-1.5 5 2 4-1.5v10l-4 1.5-5-2-4 1.5z"/><path d="M5.5 2v10M10.5 4v10"/>',
    clock: '<circle cx="8" cy="8" r="6"/><path d="M8 4.5V8l2.5 1.5"/>',
    x: '<path d="M4 4l8 8M12 4l-8 8"/>',
    dots: '<path d="M3.5 8h.1M8 8h.1M12.5 8h.1"/>',
    edit: '<path d="M10.5 2.5l3 3L6 13H3v-3z"/><path d="M9 4l3 3"/>',
    eye: '<path d="M1.5 8s2.5-5 6.5-5 6.5 5 6.5 5-2.5 5-6.5 5-6.5-5-6.5-5z"/><circle cx="8" cy="8" r="2"/>',
    sun: '<circle cx="8" cy="8" r="3"/><path d="M8 1v1.5M8 13.5V15M1 8h1.5M13.5 8H15M3 3l1 1M12 12l1 1M3 13l1-1M12 4l1-1"/>',
  };
  LF.icon = (n, s = 16, sw = 1.5) => `<svg class="lf-icon" width="${s}" height="${s}" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${I[n] || ''}</svg>`;

  // ---- Brand mark: a sample label with a dog-eared corner (the "Lab" pun
  // without a dog). The fold uses the accent colour.
  LF.mark = (s = 24, fg = 'currentColor', acc = 'var(--acc)') => `<svg width="${s}" height="${s}" viewBox="0 0 24 24" aria-label="LabFetch">
    <path d="M9 2h11a2 2 0 0 1 2 2v16a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V9z" fill="${fg}"/>
    <path d="M9 2v5a2 2 0 0 1-2 2H2z" fill="${acc}"/>
    <path d="M7 14h10M7 17.5h6" stroke="var(--mark-line, #fff)" stroke-width="2" stroke-linecap="round"/></svg>`;

  // Fill [data-icon] / [data-glyph] / [data-mark] / [data-theme-btn] placeholders.
  LF.hydrate = function (scope = document) {
    scope.querySelectorAll('[data-icon]').forEach(el => { el.insertAdjacentHTML('afterbegin', LF.icon(el.dataset.icon, +(el.dataset.size || 16))); el.removeAttribute('data-icon'); });
    scope.querySelectorAll('[data-glyph]').forEach(el => { el.insertAdjacentHTML('afterbegin', LF.glyph(el.dataset.glyph, +(el.dataset.size || 14))); el.removeAttribute('data-glyph'); });
    scope.querySelectorAll('[data-mark]').forEach(el => { el.innerHTML = LF.mark(+(el.dataset.mark || 24)); });
    scope.querySelectorAll('[data-theme-btn]').forEach(el => { el.outerHTML = LF.themeButton(el.className); });
  };
})();
