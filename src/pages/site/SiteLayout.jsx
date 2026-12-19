import React, { useEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { FEATURE_GROUPS, HR_CARD, featuresInGroup } from './siteFeatures.js';
import { QriousMark, SiteIcon } from './SiteIcon.jsx';
import './Site.css';

const ERP_SIGN_IN_URL = 'https://erp.qriousqr.com/sign-in';

function ChevronDown({ className = '' }) {
  return (
    <svg
      width="15"
      height="15"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={`qs-chevron ${className}`}
      aria-hidden="true"
    >
      <polyline points="6 9 12 15 18 9" />
    </svg>
  );
}

export default function SiteLayout({ children }) {
  const { pathname, hash } = useLocation();
  const [openMenu, setOpenMenu] = useState(null); // null | 'features' | 'signin'
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [drawerFeaturesOpen, setDrawerFeaturesOpen] = useState(false);

  const navRef = useRef(null);
  const featuresBtnRef = useRef(null);
  const signInBtnRef = useRef(null);

  const restaurantFeatures = featuresInGroup('restaurant');
  const erpFeatures = featuresInGroup('erp');

  // Close menus & drawer on route change
  useEffect(() => {
    setOpenMenu(null);
    setDrawerOpen(false);
  }, [pathname, hash]);

  // Outside click and Escape handling
  useEffect(() => {
    const onMouseDown = (e) => {
      if (navRef.current && !navRef.current.contains(e.target)) {
        setOpenMenu(null);
      }
    };
    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        if (openMenu === 'features') {
          setOpenMenu(null);
          featuresBtnRef.current?.focus();
        } else if (openMenu === 'signin') {
          setOpenMenu(null);
          signInBtnRef.current?.focus();
        } else if (drawerOpen) {
          setDrawerOpen(false);
        }
      }
    };
    document.addEventListener('mousedown', onMouseDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onMouseDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [openMenu, drawerOpen]);

  // Lock body scroll while mobile drawer is open
  useEffect(() => {
    if (!drawerOpen) return undefined;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [drawerOpen]);

  return (
    <div className="qs-root" dir="ltr" data-site-layout="1">
      <header className="qs-nav" ref={navRef}>
        <div className="qs-container qs-nav-inner">
          <Link to="/" className="qs-logo" aria-label="QriousQR">
            <span className="qs-logo-mark">
              <QriousMark size={26} />
            </span>
            <span>QriousQR</span>
          </Link>

          {/* Desktop center nav */}
          <nav className="qs-nav-center" aria-label="Main navigation">
            <div className="qs-nav-item">
              <button
                ref={featuresBtnRef}
                type="button"
                className="qs-nav-trigger"
                aria-expanded={openMenu === 'features'}
                aria-controls="qs-features-menu"
                data-nav-features-btn="1"
                onClick={() => setOpenMenu((m) => (m === 'features' ? null : 'features'))}
              >
                <span>Features</span>
                <ChevronDown />
              </button>

              {openMenu === 'features' && (
                <div
                  id="qs-features-menu"
                  className="qs-mega-menu"
                  data-nav-features-panel="1"
                >
                  <div className="qs-mega-grid">
                    {FEATURE_GROUPS.map((group) => {
                      const items = featuresInGroup(group.key);
                      return (
                        <div key={group.key} className="qs-mega-col">
                          <div className="qs-mega-col-title">{group.title}</div>
                          <div className="qs-mega-list">
                            {items.map((f) => (
                              <Link
                                key={f.slug}
                                to={`/features/${f.slug}`}
                                className="qs-mega-row"
                                onClick={() => setOpenMenu(null)}
                              >
                                <span className="qs-mega-icon">
                                  <SiteIcon name={f.icon} size={17} />
                                </span>
                                <span className="qs-mega-text">
                                  <span className="qs-mega-name" style={{ display: 'block' }}>
                                    {f.name}
                                  </span>
                                  <span className="qs-mega-short" style={{ display: 'block' }}>
                                    {f.short}
                                  </span>
                                </span>
                              </Link>
                            ))}

                            {group.key === 'erp' && (
                              <Link
                                to={HR_CARD.to}
                                className="qs-mega-row"
                                onClick={() => setOpenMenu(null)}
                              >
                                <span className="qs-mega-icon">
                                  <SiteIcon name={HR_CARD.icon} size={17} />
                                </span>
                                <span className="qs-mega-text">
                                  <span className="qs-mega-name" style={{ display: 'block' }}>
                                    {HR_CARD.name}
                                  </span>
                                  <span className="qs-mega-short" style={{ display: 'block' }}>
                                    {HR_CARD.short}
                                  </span>
                                </span>
                              </Link>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                  <div className="qs-mega-footer">
                    <Link
                      to="/features"
                      className="qs-mega-all"
                      onClick={() => setOpenMenu(null)}
                    >
                      <span>See all features</span>
                      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                        <line x1="5" y1="12" x2="19" y2="12" />
                        <polyline points="12 5 19 12 12 19" />
                      </svg>
                    </Link>
                  </div>
                </div>
              )}
            </div>

            <Link to="/menu/kantami" className="qs-nav-link">
              Live demo
            </Link>
            <Link to="/hr" className="qs-nav-link">
              QriousQR HR
            </Link>
            <Link to="/contact" className="qs-nav-link">
              Get a quote
            </Link>
          </nav>

          {/* Desktop right actions */}
          <div className="qs-nav-right">
            <div className="qs-nav-item">
              <button
                ref={signInBtnRef}
                type="button"
                className="qs-nav-trigger"
                aria-expanded={openMenu === 'signin'}
                aria-controls="qs-signin-menu"
                data-nav-signin-btn="1"
                onClick={() => setOpenMenu((m) => (m === 'signin' ? null : 'signin'))}
              >
                <span>Sign in</span>
                <ChevronDown />
              </button>

              {openMenu === 'signin' && (
                <div
                  id="qs-signin-menu"
                  className="qs-signin-menu"
                  data-nav-signin-panel="1"
                >
                  <Link
                    to="/auth"
                    className="qs-signin-item"
                    onClick={() => setOpenMenu(null)}
                  >
                    Restaurant dashboard
                  </Link>
                  <a
                    href={ERP_SIGN_IN_URL}
                    className="qs-signin-item"
                    onClick={() => setOpenMenu(null)}
                  >
                    QriousQR ERP
                  </a>
                  <Link
                    to="/customer/login"
                    className="qs-signin-item"
                    onClick={() => setOpenMenu(null)}
                  >
                    Diner account
                  </Link>
                </div>
              )}
            </div>

            <Link to="/auth?mode=register" className="qs-btn-primary">
              Get started free
            </Link>
          </div>

          {/* Mobile hamburger */}
          <button
            type="button"
            className="qs-hamburger"
            aria-label="Open navigation menu"
            aria-expanded={drawerOpen}
            aria-controls="qs-mobile-drawer"
            data-nav-hamburger="1"
            onClick={() => setDrawerOpen(true)}
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true">
              <line x1="4" y1="7" x2="20" y2="7" />
              <line x1="4" y1="12" x2="20" y2="12" />
              <line x1="4" y1="17" x2="20" y2="17" />
            </svg>
          </button>
        </div>
      </header>

      {/* Mobile full-height drawer */}
      {drawerOpen && (
        <div
          className="qs-drawer-backdrop"
          onClick={() => setDrawerOpen(false)}
          data-mobile-drawer-backdrop="1"
        >
          <div
            id="qs-mobile-drawer"
            className="qs-drawer"
            role="dialog"
            aria-modal="true"
            aria-label="Navigation menu"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="qs-drawer-head">
              <Link to="/" className="qs-logo" onClick={() => setDrawerOpen(false)}>
                <span className="qs-logo-mark">
                  <QriousMark size={24} />
                </span>
                <span>QriousQR</span>
              </Link>
              <button
                type="button"
                className="qs-drawer-close"
                aria-label="Close navigation menu"
                onClick={() => setDrawerOpen(false)}
              >
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true">
                  <line x1="18" y1="6" x2="6" y2="18" />
                  <line x1="6" y1="6" x2="18" y2="18" />
                </svg>
              </button>
            </div>

            <div className="qs-drawer-body">
              <button
                type="button"
                className="qs-drawer-accordion-btn"
                aria-expanded={drawerFeaturesOpen}
                aria-controls="qs-drawer-features-list"
                data-drawer-features-btn="1"
                onClick={() => setDrawerFeaturesOpen((v) => !v)}
              >
                <span>Features</span>
                <ChevronDown />
              </button>

              {drawerFeaturesOpen && (
                <div
                  id="qs-drawer-features-list"
                  className="qs-drawer-accordion-panel"
                  data-drawer-features-panel="1"
                >
                  {FEATURE_GROUPS.map((group) => {
                    const items = featuresInGroup(group.key);
                    return (
                      <div key={group.key}>
                        <div className="qs-drawer-group-title">{group.title}</div>
                        {items.map((f) => (
                          <Link
                            key={f.slug}
                            to={`/features/${f.slug}`}
                            className="qs-drawer-sublink"
                            onClick={() => setDrawerOpen(false)}
                          >
                            <SiteIcon name={f.icon} size={16} />
                            <span>{f.name}</span>
                          </Link>
                        ))}
                        {group.key === 'erp' && (
                          <Link
                            to={HR_CARD.to}
                            className="qs-drawer-sublink"
                            onClick={() => setDrawerOpen(false)}
                          >
                            <SiteIcon name={HR_CARD.icon} size={16} />
                            <span>{HR_CARD.name}</span>
                          </Link>
                        )}
                      </div>
                    );
                  })}
                  <Link
                    to="/features"
                    className="qs-mega-all"
                    style={{ padding: '4px 8px' }}
                    onClick={() => setDrawerOpen(false)}
                  >
                    See all features
                  </Link>
                </div>
              )}

              <Link to="/menu/kantami" className="qs-drawer-link" onClick={() => setDrawerOpen(false)}>
                Live demo
              </Link>
              <Link to="/hr" className="qs-drawer-link" onClick={() => setDrawerOpen(false)}>
                QriousQR HR
              </Link>
              <Link to="/contact" className="qs-drawer-link" onClick={() => setDrawerOpen(false)}>
                Get a quote
              </Link>

              <div className="qs-drawer-divider" />
              <div className="qs-drawer-section-label">Sign in</div>
              <Link to="/auth" className="qs-drawer-sublink" onClick={() => setDrawerOpen(false)}>
                Restaurant dashboard
              </Link>
              <a href={ERP_SIGN_IN_URL} className="qs-drawer-sublink" onClick={() => setDrawerOpen(false)}>
                QriousQR ERP
              </a>
              <Link to="/customer/login" className="qs-drawer-sublink" onClick={() => setDrawerOpen(false)}>
                Diner account
              </Link>

              <div style={{ marginTop: '16px' }}>
                <Link
                  to="/auth?mode=register"
                  className="qs-btn-primary qs-btn-lg"
                  style={{ width: '100%' }}
                  onClick={() => setDrawerOpen(false)}
                >
                  Get started free
                </Link>
              </div>
            </div>
          </div>
        </div>
      )}

      <main className="qs-main">{children}</main>

      {/* Dark 4-column footer */}
      <footer className="qs-footer">
        <div className="qs-container">
          <div className="qs-footer-grid">
            <div>
              <Link to="/" className="qs-footer-logo">
                <span className="qs-logo-mark">
                  <QriousMark size={24} />
                </span>
                <span>QriousQR</span>
              </Link>
              <p className="qs-footer-desc">
                QR menus, ordering, POS, accounting and HR for restaurants in Saudi Arabia and the Gulf.
              </p>
            </div>

            <div>
              <h2 className="qs-footer-heading">Restaurant and guests</h2>
              <ul className="qs-footer-list">
                {restaurantFeatures.map((f) => (
                  <li key={f.slug}>
                    <Link to={`/features/${f.slug}`}>{f.name}</Link>
                  </li>
                ))}
              </ul>
            </div>

            <div>
              <h2 className="qs-footer-heading">QriousQR ERP</h2>
              <ul className="qs-footer-list">
                {erpFeatures.map((f) => (
                  <li key={f.slug}>
                    <Link to={`/features/${f.slug}`}>{f.name}</Link>
                  </li>
                ))}
                <li>
                  <Link to={HR_CARD.to}>{HR_CARD.name}</Link>
                </li>
              </ul>
            </div>

            <div>
              <h2 className="qs-footer-heading">Company</h2>
              <ul className="qs-footer-list">
                <li>
                  <Link to="/menu/kantami">Live demo</Link>
                </li>
                <li>
                  <Link to="/contact">Get a quote</Link>
                </li>
                <li>
                  <Link to="/customer/register">Join as a diner</Link>
                </li>
                <li>
                  <Link to="/legal/terms">Terms</Link>
                </li>
                <li>
                  <Link to="/legal/privacy">Privacy</Link>
                </li>
              </ul>
            </div>
          </div>

          <div className="qs-footer-bottom">
            © {new Date().getFullYear()} QriousQR. All rights reserved.
          </div>
        </div>
      </footer>
    </div>
  );
}
