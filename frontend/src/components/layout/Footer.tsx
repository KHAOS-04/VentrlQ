import { Link } from 'react-router-dom';
import s from './layout.module.css';
import { LogoMark, Wordmark } from '../ui/Logo';
import { COURSE, DATASET_CREDIT, DATASET_URL, DISCLAIMER_SHORT, SECTION, TAGLINE } from '../../config/content';

export function Footer() {
  return (
    <footer className={s.footer}>
      <div className="container-wide">
        <div className={s.footerGrid}>
          <div className={s.footerBrand}>
            <Link to="/" aria-label="VentrIQ home" style={{ display: 'inline-flex', gap: 10, alignItems: 'center', color: '#fff', textDecoration: 'none', fontSize: '1.25rem', width: 'fit-content' }}>
              <LogoMark size={32} />
              <Wordmark />
            </Link>
            <p className={s.footerTagline}>{TAGLINE}</p>
            <p>
              {DISCLAIMER_SHORT}{' '}
              <Link className="text-link" to="/about#disclaimer" style={{ color: 'var(--color-teal)' }}>
                Full disclaimer
              </Link>
            </p>
          </div>
          <div>
            <p className={s.footerHeading}>Explore</p>
            <ul className={s.footerList}>
              <li><Link to="/">Overview</Link></li>
              <li><Link to="/assessment">Risk Assessment</Link></li>
              <li><Link to="/model-insights">Model Insights</Link></li>
              <li><Link to="/about">About VentrIQ</Link></li>
            </ul>
          </div>
          <div>
            <p className={s.footerHeading}>Project</p>
            <ul className={s.footerList}>
              <li>{COURSE}</li>
              <li>{SECTION}</li>
              <li>
                <a href={DATASET_URL} target="_blank" rel="noreferrer" aria-label="UCI Heart Disease dataset (opens in a new tab)">
                  UCI Heart Disease dataset ↗
                </a>
              </li>
            </ul>
          </div>
        </div>
        <div className={s.footerBottom}>
          <span>{DATASET_CREDIT}</span>
          <span>No assessment values are stored or tracked.</span>
        </div>
      </div>
    </footer>
  );
}
