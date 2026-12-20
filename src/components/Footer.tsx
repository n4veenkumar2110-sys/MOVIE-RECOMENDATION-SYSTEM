import type { AppRoute } from './Navbar';

interface FooterProps {
  onNavigate: (path: AppRoute) => void;
  onOpenShortcuts: () => void;
}

export function Footer({ onNavigate, onOpenShortcuts }: FooterProps) {
  const handleNav = (e: React.MouseEvent<HTMLAnchorElement>, path: AppRoute) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
    e.preventDefault();
    onNavigate(path);
  };

  return (
    <footer className="mt-20 border-t border-[var(--cm-border)] pb-20 md:pb-0">
      <div className="mx-auto flex max-w-6xl flex-col gap-4 px-5 py-8 text-sm text-[var(--cm-muted)] sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
        <p className="max-w-2xl leading-relaxed">
          This product uses data derived from TMDB but is not endorsed or certified by TMDB.
        </p>
        <div className="flex flex-wrap items-center gap-4 shrink-0">
          <a
            href="/about"
            onClick={(e) => handleNav(e, '/about')}
            className="transition-colors hover:text-[var(--cm-text)] whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#00E5A3] rounded-sm"
          >
            Methodology
          </a>
          <span aria-hidden="true" className="opacity-30">·</span>
          <a
            href="/tests"
            onClick={(e) => handleNav(e, '/tests')}
            className="transition-colors hover:text-[var(--cm-text)] whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#00E5A3] rounded-sm"
          >
            Self-tests
          </a>
          <span aria-hidden="true" className="opacity-30">·</span>
          <button
            type="button"
            onClick={onOpenShortcuts}
            className="transition-colors hover:text-[var(--cm-text)] whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#00E5A3] rounded-sm"
          >
            Shortcuts (?)
          </button>
        </div>
      </div>
    </footer>
  );
}
