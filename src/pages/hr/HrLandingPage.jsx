import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { setDocumentMeta, resetDocumentMeta } from '../../lib/setDocumentMeta.js';
import { HR_PRICING, HR_TEXT, readInitialHrLang, saveHrLang } from './hrText.js';
import './HrLanding.css';

function QriousLogoIcon() {
  return (
    <svg
      width="26"
      height="26"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.4"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <rect width="18" height="18" x="3" y="3" rx="2" />
      <path d="M7 7h2v2H7z" />
      <path d="M7 15h2v2H7z" />
      <path d="M15 7h2v2h-2z" />
      <path d="M15 15h2v2h-2z" />
    </svg>
  );
}

function FeatureIcon({ id }) {
  switch (id) {
    case 'employees':
      return (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
          <circle cx="9" cy="7" r="4" />
          <path d="M22 21v-2a4 4 0 0 0-3-3.87" />
          <path d="M16 3.13a4 4 0 0 1 0 7.75" />
        </svg>
      );
    case 'attendance':
      return (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="12" cy="12" r="10" />
          <polyline points="12 6 12 12 16 14" />
        </svg>
      );
    case 'shifts':
      return (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <rect x="3" y="4" width="18" height="18" rx="2" />
          <line x1="16" y1="2" x2="16" y2="6" />
          <line x1="8" y1="2" x2="8" y2="6" />
          <line x1="3" y1="10" x2="21" y2="10" />
        </svg>
      );
    case 'leave':
      return (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M8 2v4" />
          <path d="M16 2v4" />
          <rect x="3" y="4" width="18" height="18" rx="2" />
          <path d="M9 14l2 2 4-4" />
        </svg>
      );
    case 'advances':
      return (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <rect x="2" y="6" width="20" height="12" rx="2" />
          <circle cx="12" cy="12" r="2" />
          <path d="M6 12h.01M18 12h.01" />
        </svg>
      );
    case 'payroll':
      return (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
          <polyline points="14 2 14 8 20 8" />
          <line x1="8" y1="13" x2="16" y2="13" />
          <line x1="8" y1="17" x2="13" y2="17" />
        </svg>
      );
    case 'portal':
      return (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <rect x="5" y="2" width="14" height="20" rx="2" />
          <line x1="12" y1="18" x2="12.01" y2="18" />
        </svg>
      );
    default:
      return (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M12 20h9" />
          <path d="M16.5 3.5a2.121 2.121 0 1 1 3 3L7 19l-4 1 1-4 12.5-12.5z" />
        </svg>
      );
  }
}

function CheckIcon() {
  return (
    <svg className="hr-check-icon" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <polyline points="20 6 9 17 4 12" />
    </svg>
  );
}

export default function HrLandingPage() {
  const [lang, setLang] = useState(readInitialHrLang);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [openFaqIdx, setOpenFaqIdx] = useState(0);

  const isRtl = lang === 'ar';
  const t = HR_TEXT[lang];
  const pricing = HR_PRICING[lang];

  const toggleLang = () => {
    const next = lang === 'en' ? 'ar' : 'en';
    setLang(next);
    saveHrLang(next);
  };

  useEffect(() => {
    const prevDir = document.body.dir;
    const prevLang = document.documentElement.lang;
    document.body.dir = isRtl ? 'rtl' : 'ltr';
    document.documentElement.lang = lang;

    setDocumentMeta({
      title: t.metaTitle,
      description: t.metaDesc,
      themeColor: '#FF5722',
      url: 'https://qriousqr.com/hr',
    });

    return () => {
      document.body.dir = prevDir || 'ltr';
      document.documentElement.lang = prevLang || 'en';
      resetDocumentMeta();
    };
  }, [lang, isRtl, t.metaTitle, t.metaDesc]);

  const handleAnchorClick = (e, id) => {
    e.preventDefault();
    setMobileMenuOpen(false);
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  return (
    <div className="hr-root" dir={isRtl ? 'rtl' : 'ltr'} data-hr-landing="1">
      {/* 1. Nav */}
      <nav className="hr-nav">
        <div className="hr-container hr-nav-inner">
          <Link to="/hr" className="hr-logo" aria-label="QriousQR HR">
            <span className="hr-logo-mark">
              <QriousLogoIcon />
            </span>
            <span>QriousQR HR</span>
          </Link>

          <div className="hr-nav-links">
            <a href="#features" className="hr-nav-link" onClick={(e) => handleAnchorClick(e, 'features')}>
              {t.nav.features}
            </a>
            <a href="#how-it-works" className="hr-nav-link" onClick={(e) => handleAnchorClick(e, 'how-it-works')}>
              {t.nav.how}
            </a>
            <a href="#pricing" className="hr-nav-link" onClick={(e) => handleAnchorClick(e, 'pricing')}>
              {t.nav.pricing}
            </a>
            <a href="#faq" className="hr-nav-link" onClick={(e) => handleAnchorClick(e, 'faq')}>
              {t.nav.faq}
            </a>
          </div>

          <div className="hr-nav-actions">
            <button
              type="button"
              className="hr-lang-btn"
              onClick={toggleLang}
              data-hr-lang-toggle="1"
            >
              {t.nav.langSwitch}
            </button>
            <Link to="/hr/contact?type=demo" className="hr-nav-signin" data-hr-nav-demo="1">
              {t.nav.bookDemo}
            </Link>
            <a
              href="https://erp.qriousqr.com/sign-in"
              className="hr-nav-signin"
            >
              {t.nav.signIn}
            </a>
            <Link to="/hr/start" className="hr-btn-primary hr-nav-cta-desktop">
              {t.nav.startFree}
            </Link>
            <button
              type="button"
              className="hr-hamburger"
              aria-label={t.nav.menuLabel}
              aria-expanded={mobileMenuOpen}
              onClick={() => setMobileMenuOpen((v) => !v)}
            >
              {mobileMenuOpen ? (
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
                  <line x1="18" y1="6" x2="6" y2="18" />
                  <line x1="6" y1="6" x2="18" y2="18" />
                </svg>
              ) : (
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
                  <line x1="4" y1="7" x2="20" y2="7" />
                  <line x1="4" y1="12" x2="20" y2="12" />
                  <line x1="4" y1="17" x2="20" y2="17" />
                </svg>
              )}
            </button>
          </div>
        </div>

        {mobileMenuOpen && (
          <div className="hr-mobile-drawer">
            <a href="#features" className="hr-mobile-link" onClick={(e) => handleAnchorClick(e, 'features')}>
              {t.nav.features}
            </a>
            <a href="#how-it-works" className="hr-mobile-link" onClick={(e) => handleAnchorClick(e, 'how-it-works')}>
              {t.nav.how}
            </a>
            <a href="#pricing" className="hr-mobile-link" onClick={(e) => handleAnchorClick(e, 'pricing')}>
              {t.nav.pricing}
            </a>
            <a href="#faq" className="hr-mobile-link" onClick={(e) => handleAnchorClick(e, 'faq')}>
              {t.nav.faq}
            </a>
            <Link
              to="/hr/contact?type=demo"
              className="hr-mobile-link"
              data-hr-mobile-demo="1"
              onClick={() => setMobileMenuOpen(false)}
            >
              {t.nav.bookDemo}
            </Link>
            <div className="hr-mobile-actions">
              <a href="https://erp.qriousqr.com/sign-in" className="hr-btn-secondary">
                {t.nav.signIn}
              </a>
              <Link to="/hr/start" className="hr-btn-primary" onClick={() => setMobileMenuOpen(false)}>
                {t.nav.startFree}
              </Link>
            </div>
          </div>
        )}
      </nav>

      {/* 2. Hero */}
      <header className="hr-hero">
        <div className="hr-container hr-hero-grid">
          <div>
            <span className="hr-pill-badge">{t.hero.badge}</span>
            <h1 className="hr-hero-title">{t.hero.title}</h1>
            <p className="hr-hero-sub">{t.hero.sub}</p>
            <div className="hr-hero-ctas">
              <Link to="/hr/start" className="hr-btn-primary hr-btn-lg">
                {t.hero.primaryCta}
              </Link>
              <Link to="/hr/contact?type=demo" className="hr-btn-secondary hr-btn-lg" data-hr-hero-demo="1">
                {t.hero.bookDemoCta}
              </Link>
            </div>
            <div>
              <a
                href="#how-it-works"
                className="hr-hero-sublink"
                onClick={(e) => handleAnchorClick(e, 'how-it-works')}
              >
                {t.hero.secondaryCta}
              </a>
            </div>
          </div>

          {/* HTML/CSS HR overview + payslip mock cards */}
          <div className="hr-mock-stack" aria-hidden="true">
            <div className="hr-mock-card">
              <div className="hr-mock-top">
                <span className="hr-mock-title">{t.hero.mock.headerTitle}</span>
                <span className="hr-mock-date">{t.hero.mock.headerDate}</span>
              </div>

              <div className="hr-mock-kpis">
                <div className="hr-mock-kpi">
                  <div className="hr-mock-kpi-label">{t.hero.mock.headcountLabel}</div>
                  <div className="hr-mock-kpi-val">{t.hero.mock.headcountValue}</div>
                </div>
                <div className="hr-mock-kpi">
                  <div className="hr-mock-kpi-label">{t.hero.mock.onLeaveLabel}</div>
                  <div className="hr-mock-kpi-val">{t.hero.mock.onLeaveValue}</div>
                </div>
                <div className="hr-mock-kpi">
                  <div className="hr-mock-kpi-label">{t.hero.mock.pendingLabel}</div>
                  <div className="hr-mock-kpi-val accent">{t.hero.mock.pendingValue}</div>
                </div>
              </div>

              <div className="hr-mock-payroll">
                <div className="hr-mock-payroll-head">
                  <span className="hr-mock-payroll-month">{t.hero.mock.payrollMonth}</span>
                  <span className="hr-mock-pill-ok">{t.hero.mock.payrollBadge}</span>
                </div>
                <div className="hr-mock-payroll-total">{t.hero.mock.payrollTotal}</div>
                <div className="hr-mock-payroll-sub">{t.hero.mock.payrollSub}</div>
              </div>

              <div className="hr-mock-alert">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" />
                  <line x1="12" y1="9" x2="12" y2="13" />
                  <line x1="12" y1="17" x2="12.01" y2="17" />
                </svg>
                <span>{t.hero.mock.alertText}</span>
              </div>
            </div>

            <div className="hr-mock-payslip">
              <div>
                <div className="hr-mock-payslip-meta">{t.hero.mock.payslipTitle}</div>
                <div className="hr-mock-payslip-name">{t.hero.mock.payslipName}</div>
              </div>
              <div className="hr-mock-payslip-right">
                <div className="hr-mock-payslip-meta">{t.hero.mock.payslipNetLabel}</div>
                <div className="hr-mock-payslip-net">{t.hero.mock.payslipNet}</div>
                <div className="hr-mock-payslip-tag">{t.hero.mock.payslipGosi}</div>
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* 3. Built-for strip */}
      <section className="hr-strip" aria-label="Highlights">
        <div className="hr-container">
          <div className="hr-strip-list">
            {t.strip.map((label) => (
              <span key={label} className="hr-strip-chip">
                <span className="hr-strip-dot" />
                <span>{label}</span>
              </span>
            ))}
          </div>
        </div>
      </section>

      {/* 4. Features */}
      <section id="features" className="hr-section">
        <div className="hr-container">
          <div className="hr-section-head">
            <h2 className="hr-section-title">{t.features.title}</h2>
            <p className="hr-section-sub">{t.features.sub}</p>
          </div>

          <div className="hr-features-grid">
            {t.features.cards.map((card) => (
              <div key={card.id} className="hr-feature-card">
                <div className="hr-feature-icon">
                  <FeatureIcon id={card.id} />
                </div>
                <h3 className="hr-feature-title">{card.title}</h3>
                <p className="hr-feature-desc">{card.desc}</p>
              </div>
            ))}
          </div>

          <div className="hr-notify-wrap">
            <p className="hr-notify-line">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#FF5722" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" />
                <path d="M13.73 21a2 2 0 0 1-3.46 0" />
              </svg>
              <span>{t.features.notifyNote}</span>
            </p>
          </div>
        </div>
      </section>

      {/* 5. How it works */}
      <section id="how-it-works" className="hr-section hr-section-white">
        <div className="hr-container">
          <div className="hr-section-head">
            <h2 className="hr-section-title">{t.how.title}</h2>
            <p className="hr-section-sub">{t.how.sub}</p>
          </div>

          <div className="hr-steps-grid">
            {t.how.steps.map((step) => (
              <div key={step.num} className="hr-step-card">
                <div className="hr-step-num">{step.num}</div>
                <h3 className="hr-step-title">{step.title}</h3>
                <p className="hr-step-desc">{step.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 6. Employee portal band */}
      <section className="hr-section">
        <div className="hr-container hr-portal-grid">
          <div>
            <div className="hr-eyebrow">{t.portalBand.eyebrow}</div>
            <h2 className="hr-section-title">{t.portalBand.title}</h2>
            <p className="hr-section-sub">{t.portalBand.desc}</p>
            <ul className="hr-bullets">
              {t.portalBand.bullets.map((b) => (
                <li key={b}>
                  <CheckIcon />
                  <span>{b}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="hr-phone-wrap" aria-hidden="true">
            <div className="hr-phone">
              <div className="hr-phone-notch" />
              <div className="hr-phone-screen">
                <div className="hr-phone-head">
                  <div>
                    <div className="hr-phone-app">{t.portalBand.phone.appTitle}</div>
                    <div className="hr-phone-greet">{t.portalBand.phone.greeting}</div>
                  </div>
                  <span className="hr-logo-badge">EN / ع</span>
                </div>

                <div className="hr-phone-btn">+ {t.portalBand.phone.requestLeave}</div>

                <div className="hr-phone-box">
                  <div className="hr-phone-box-title">{t.portalBand.phone.payslipsHeading}</div>
                  {t.portalBand.phone.payslips.map((slip) => (
                    <div key={slip.month} className="hr-phone-slip">
                      <span>{slip.month}</span>
                      <strong>{slip.net}</strong>
                    </div>
                  ))}
                </div>

                <div className="hr-phone-box">
                  <div className="hr-phone-box-title">{t.portalBand.phone.weekHeading}</div>
                  <div className="hr-phone-week">
                    {t.portalBand.phone.days.map((d) => (
                      <div key={d.label} className="hr-phone-day">
                        <span>{d.label}</span>
                        <span className={`hr-phone-dot ${d.status === 'now' ? 'now' : ''}`} />
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 7. Pricing */}
      <section id="pricing" className="hr-section hr-section-white">
        <div className="hr-container">
          <div className="hr-section-head">
            <h2 className="hr-section-title">{t.pricing.title}</h2>
            <p className="hr-section-sub">{t.pricing.sub}</p>
          </div>

          <div className="hr-pricing-card">
            <div className="hr-pricing-title">{pricing.title}</div>
            <div className="hr-pricing-price">{pricing.price}</div>
            <div className="hr-pricing-period">{pricing.period}</div>
            <ul className="hr-pricing-list">
              {pricing.lines.map((line) => (
                <li key={line}>
                  <CheckIcon />
                  <span>{line}</span>
                </li>
              ))}
            </ul>
            <Link to="/hr/start" className="hr-btn-primary hr-btn-lg" style={{ width: '100%' }}>
              {pricing.cta}
            </Link>
            <p className="hr-pricing-quote-line">
              {t.pricing.moreThan50Prefix}
              <Link to="/hr/contact?type=quote" data-hr-pricing-quote="1">
                {t.pricing.moreThan50Link}
              </Link>
            </p>
          </div>

          <p className="hr-pricing-erp-note">
            {t.pricing.erpNotePrefix}
            <a href="https://erp.qriousqr.com/settings/plugins">
              {t.pricing.erpNoteLink}
            </a>
            {t.pricing.erpNoteSuffix}
          </p>
        </div>
      </section>

      {/* 8. FAQ */}
      <section id="faq" className="hr-section">
        <div className="hr-container">
          <div className="hr-section-head">
            <h2 className="hr-section-title">{t.faq.title}</h2>
          </div>

          <div className="hr-faq-list">
            {t.faq.items.map((item, idx) => {
              const isOpen = openFaqIdx === idx;
              return (
                <div key={item.q} className={`hr-faq-item ${isOpen ? 'open' : ''}`}>
                  <button
                    type="button"
                    className="hr-faq-btn"
                    aria-expanded={isOpen}
                    onClick={() => setOpenFaqIdx(isOpen ? -1 : idx)}
                  >
                    <span>{item.q}</span>
                    <svg className="hr-faq-chevron" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                      <polyline points="6 9 12 15 18 9" />
                    </svg>
                  </button>
                  {isOpen && (
                    <div className="hr-faq-body">
                      <p>{item.a}</p>
                      {item.linkTo && (
                        <Link to={item.linkTo} className="hr-faq-link" data-hr-faq-demo="1">
                          {item.linkLabel}
                        </Link>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* 9. Final CTA band */}
      <section className="hr-cta-band">
        <div className="hr-container">
          <h2 className="hr-cta-title">{t.finalCta.title}</h2>
          <p className="hr-cta-sub">{t.finalCta.sub}</p>
          <div className="hr-cta-actions">
            <Link to="/hr/start" className="hr-btn-white">
              {t.finalCta.primary}
            </Link>
            <Link to="/hr/contact?type=demo" className="hr-btn-outline-white" data-hr-final-demo="1">
              {t.finalCta.secondary}
            </Link>
          </div>
        </div>
      </section>

      {/* 10. Footer */}
      <footer className="hr-footer">
        <div className="hr-container hr-footer-inner">
          <div>
            <Link to="/hr" className="hr-logo">
              <span className="hr-logo-mark">
                <QriousLogoIcon />
              </span>
              <span>QriousQR HR</span>
            </Link>
            <p className="hr-footer-copy" style={{ marginTop: '6px' }}>
              {t.footer.productDesc}
            </p>
          </div>

          <div className="hr-footer-links">
            <Link to="/legal/terms">{t.footer.terms}</Link>
            <Link to="/legal/privacy">{t.footer.privacy}</Link>
            <Link to="/hr/contact?type=quote" data-hr-footer-contact="1">{t.footer.contact}</Link>
            <Link to="/hr/contact?type=demo" data-hr-footer-demo="1">{t.footer.bookDemo}</Link>
            <Link to="/">{t.footer.qrLink}</Link>
          </div>

          <div className="hr-footer-copy">
            © {new Date().getFullYear()} {t.footer.copyright}
          </div>
        </div>
      </footer>
    </div>
  );
}
