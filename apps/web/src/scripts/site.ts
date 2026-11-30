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

/**
 * Feature tabs. A section may have more than one tablist (a pill switcher on phones, a card
 * list on desktop); they stay in sync because selection is by feature id, not by position.
 */
function initFeatureTabs(): void {
  document.querySelectorAll<HTMLElement>('[data-tabs]').forEach((root) => {
    const allTabs = Array.from(root.querySelectorAll<HTMLButtonElement>('[role="tab"]'));
    const panels = Array.from(root.querySelectorAll<HTMLElement>('[data-tab-panel]'));

    const select = (id: string) => {
      allTabs.forEach((tab) => {
        const isSelected = tab.dataset.tab === id;
        tab.setAttribute('aria-selected', String(isSelected));
        tab.tabIndex = isSelected ? 0 : -1;
      });
      panels.forEach((panel) => {
        const isSelected = panel.dataset.tabPanel === id;
        panel.toggleAttribute('data-active', isSelected);
        panel.setAttribute('aria-hidden', String(!isSelected));
      });
    };

    root.querySelectorAll<HTMLElement>('[role="tablist"]').forEach((list) => {
      const tabs = Array.from(list.querySelectorAll<HTMLButtonElement>('[role="tab"]'));
      tabs.forEach((tab, index) => {
        tab.addEventListener('click', () => select(tab.dataset.tab ?? ''));
        tab.addEventListener('keydown', (event) => {
          const keys: Record<string, number> = {
            ArrowRight: (index + 1) % tabs.length,
            ArrowDown: (index + 1) % tabs.length,
            ArrowLeft: (index - 1 + tabs.length) % tabs.length,
            ArrowUp: (index - 1 + tabs.length) % tabs.length,
            Home: 0,
            End: tabs.length - 1,
          };
          const next = keys[event.key];
          if (next === undefined) return;
          event.preventDefault();
          select(tabs[next].dataset.tab ?? '');
          tabs[next].focus();
        });
      });
    });
  });
}

/** Highlights the header link of the section being read. */
function initActiveNav(): void {
  const links = Array.from(document.querySelectorAll<HTMLAnchorElement>('[data-nav-link]'));
  const sections = links
    .map((link) => document.getElementById(link.hash.slice(1)))
    .filter((section): section is HTMLElement => section !== null);
  if (sections.length === 0 || !('IntersectionObserver' in window)) return;

  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        links.forEach((link) => link.setAttribute('aria-current', String(link.hash === `#${entry.target.id}`)));
      });
    },
    { rootMargin: '-45% 0px -50% 0px' },
  );
  sections.forEach((section) => observer.observe(section));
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
initActiveNav();
initReveal();
