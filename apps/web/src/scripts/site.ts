/**
 * Small progressive enhancements. The site is fully usable without JavaScript;
 * these only add the sticky-header state, the mobile menu, feature tabs and scroll reveals.
 */

function initHeader(): void {
  const header = document.querySelector<HTMLElement>('[data-header]');
  if (!header) return;
  const update = () => header.setAttribute('data-scrolled', String(window.scrollY > 8));
  update();
  window.addEventListener('scroll', update, { passive: true });
}

function initMobileMenu(): void {
  const toggle = document.querySelector<HTMLButtonElement>('[data-menu-toggle]');
  const menu = document.querySelector<HTMLElement>('[data-menu]');
  if (!toggle || !menu) return;

  const setOpen = (isOpen: boolean) => {
    menu.hidden = !isOpen;
    toggle.setAttribute('aria-expanded', String(isOpen));
    toggle.setAttribute('aria-label', isOpen ? 'Close menu' : 'Open menu');
    toggle.querySelector('.menu-open')?.classList.toggle('hidden', isOpen);
    toggle.querySelector('.menu-close')?.classList.toggle('hidden', !isOpen);
    document.querySelector('[data-header]')?.setAttribute('data-scrolled', String(isOpen || window.scrollY > 8));
  };

  toggle.addEventListener('click', () => setOpen(Boolean(menu.hidden)));
  menu.querySelectorAll('[data-menu-link]').forEach((link) => link.addEventListener('click', () => setOpen(false)));
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && !menu.hidden) {
      setOpen(false);
      toggle.focus();
    }
  });
  window.matchMedia('(min-width: 768px)').addEventListener('change', (query) => {
    if (query.matches) setOpen(false);
  });
}

/** Feature tabs: an accessible tablist that swaps the screen shown in the phone. */
function initFeatureTabs(): void {
  document.querySelectorAll<HTMLElement>('[data-tabs]').forEach((root) => {
    const tabs = Array.from(root.querySelectorAll<HTMLButtonElement>('[role="tab"]'));
    const panels = Array.from(root.querySelectorAll<HTMLElement>('[data-tab-panel]'));

    const select = (index: number, focus = false) => {
      tabs.forEach((tab, at) => {
        const isSelected = at === index;
        tab.setAttribute('aria-selected', String(isSelected));
        tab.tabIndex = isSelected ? 0 : -1;
        if (isSelected && focus) tab.focus();
      });
      panels.forEach((panel) => {
        const isSelected = panel.dataset.tabPanel === tabs[index]?.dataset.tab;
        panel.toggleAttribute('data-active', isSelected);
        panel.setAttribute('aria-hidden', String(!isSelected));
      });
    };

    tabs.forEach((tab, index) => {
      tab.addEventListener('click', () => select(index));
      tab.addEventListener('keydown', (event) => {
        const last = tabs.length - 1;
        const next =
          event.key === 'ArrowDown' || event.key === 'ArrowRight'
            ? (index + 1) % tabs.length
            : event.key === 'ArrowUp' || event.key === 'ArrowLeft'
              ? (index - 1 + tabs.length) % tabs.length
              : event.key === 'Home'
                ? 0
                : event.key === 'End'
                  ? last
                  : -1;
        if (next >= 0) {
          event.preventDefault();
          select(next, true);
        }
      });
    });
  });
}

function initReveal(): void {
  const items = document.querySelectorAll<HTMLElement>('[data-reveal]');
  if (!('IntersectionObserver' in window)) {
    items.forEach((item) => item.classList.add('is-visible'));
    return;
  }
  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add('is-visible');
        observer.unobserve(entry.target);
      });
    },
    { rootMargin: '0px 0px -10% 0px', threshold: 0.1 },
  );
  items.forEach((item) => observer.observe(item));
}

initHeader();
initMobileMenu();
initFeatureTabs();
initReveal();
