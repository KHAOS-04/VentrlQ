import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import s from './layout.module.css';
import { LogoMark, Wordmark } from '../ui/Logo';
import { ButtonLink } from '../ui/Button';

export const NAV_ITEMS = [
  { to: '/', label: 'Overview', end: true },
  { to: '/assessment', label: 'Assessment', end: false },
  { to: '/model-insights', label: 'Model Insights', end: false },
  { to: '/about', label: 'About', end: false },
];

export function Navbar() {
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);
  const location = useLocation();
  const reduced = useReducedMotion();
  const menuButton = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  // Close the menu on navigation.
  useEffect(() => setOpen(false), [location.pathname]);

  // Escape closes; Tab stays inside the open menu; focus returns to the button.
  useEffect(() => {
    if (!open) return;
    const first = panel.current?.querySelector<HTMLElement>('a');
    first?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false);
        menuButton.current?.focus();
      }
      if (e.key === 'Tab' && panel.current) {
        const items = [menuButton.current, ...Array.from(panel.current.querySelectorAll<HTMLElement>('a'))].filter(
          Boolean,
        ) as HTMLElement[];
        const idx = items.indexOf(document.activeElement as HTMLElement);
        const next = e.shiftKey ? (idx <= 0 ? items.length - 1 : idx - 1) : idx >= items.length - 1 ? 0 : idx + 1;
        e.preventDefault();
        items[next].focus();
      }
    };
    document.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
    };
  }, [open]);

  return (
    <header className={`${s.header} ${scrolled || open ? s.scrolled : ''} dark`}>
      <div className={`container-wide ${s.inner}`}>
        <Link to="/" className={s.brand} aria-label="VentrIQ home">
          <LogoMark size={36} />
          <Wordmark />
        </Link>

        <nav aria-label="Main">
          <ul className={s.links}>
            {NAV_ITEMS.map((item) => (
              <li key={item.to}>
                <NavLink to={item.to} end={item.end} className={({ isActive }) => `${s.link} ${isActive ? s.linkActive : ''}`}>
                  {({ isActive }) => (
                    <>
                      {isActive && (
                        <motion.span
                          layoutId="nav-active"
                          className={s.activePill}
                          transition={reduced ? { duration: 0 } : { type: 'spring', stiffness: 380, damping: 34 }}
                        />
                      )}
                      <span className={s.linkLabel}>{item.label}</span>
                    </>
                  )}
                </NavLink>
              </li>
            ))}
          </ul>
        </nav>

        <div className={s.cta}>
          <ButtonLink to="/assessment" variant="secondaryDark" size="small">
            Start Assessment
          </ButtonLink>
        </div>

        <button
          ref={menuButton}
          type="button"
          className={s.menuButton}
          aria-expanded={open}
          aria-controls="mobile-menu"
          onClick={() => setOpen((o) => !o)}
        >
          <span className={s.burger} aria-hidden="true">
            <span />
            <span />
          </span>
          {open ? 'Close' : 'Menu'}
        </button>
      </div>

      <AnimatePresence>
        {open && (
          <motion.div
            id="mobile-menu"
            ref={panel}
            className={s.mobilePanel}
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: reduced ? 0 : 0.22 }}
          >
            <nav aria-label="Mobile">
              {NAV_ITEMS.map((item, i) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  className={({ isActive }) => `${s.mobileLink} ${isActive ? s.mobileLinkActive : ''}`}
                >
                  {item.label}
                  <small>0{i + 1}</small>
                </NavLink>
              ))}
            </nav>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
