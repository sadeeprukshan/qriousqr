import React, { useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import SiteLayout from './site/SiteLayout.jsx';
import { FeatureGroupSection, SiteCtaBand } from './site/FeatureGrid.jsx';
import { SiteIcon } from './site/SiteIcon.jsx';
import { FEATURE_GROUPS, FEATURES, HR_CARD } from './site/siteFeatures.js';

const HOME_TITLE = 'QriousQR - QR menus, POS, accounting and HR for restaurants';

const FLOW_STEPS = [
  { label: 'Guest scans the QR menu', to: '/features/qr-menu' },
  { label: 'Order reaches the POS', to: '/features/pos' },
  { label: 'Kitchen display prepares it', to: '/features/kitchen-display' },
  { label: 'Counter screen and phone say it is ready', to: '/features/counter-display' },
  { label: 'Sale posts to stock and accounting', to: '/features/accounting' },
];

export default function LandingPage() {
  const navigate = useNavigate();

  // Catch Supabase password-recovery redirects that land at the site root.
  // The Supabase email link is Site URL + hash - since our Site URL is `/`,
  // the recovery hash comes here. Route it to /auth?mode=reset, preserving
  // the hash so AuthPage.jsx:59 can detect it and the Supabase JS SDK can
  // consume the access_token to open the reset form.
  useEffect(() => {
    const hash = window.location.hash;
    if (hash && hash.includes('type=recovery')) {
      navigate(`/auth?mode=reset${hash}`, { replace: true });
    }
  }, [navigate]);

  useEffect(() => {
    document.title = HOME_TITLE;
  }, []);

  return (
    <SiteLayout>
      {/* 1. Hero */}
      <section className="qs-hero" data-home-hero="1">
        <div className="qs-container qs-hero-grid">
          <div>
            <span className="qs-eyebrow-pill">Restaurant platform for Saudi Arabia and the Gulf</span>
            <h1 className="qs-hero-title">
              Everything your restaurant runs on, from the QR menu to the books
            </h1>
            <p className="qs-hero-sub">
              QR menus and table ordering for your guests. POS, kitchen display, stock, accounting and ZATCA e-invoicing for your team. One platform, one login.
            </p>
            <div className="qs-hero-ctas">
              <Link to="/auth?mode=register" className="qs-btn-primary qs-btn-lg">
                Get started free
              </Link>
              <Link to="/menu/kantami" className="qs-btn-secondary qs-btn-lg">
                View live demo
              </Link>
              <Link to="/contact" className="qs-text-link">
                Get a quote
              </Link>
            </div>
          </div>

          <div className="qs-hero-preview">
            <div className="phone-mockup">
              <div className="phone-notch"></div>
              <div className="phone-screen">
                <iframe
                  src="/menu/kantami"
                  title="Live Demo Preview"
                  className="preview-iframe"
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 2. Quick jump strip (17 features + HR = 18 chips) */}
      <section className="qs-strip" aria-label="Quick feature links">
        <div className="qs-container">
          <div className="qs-strip-scroll" data-quick-strip="1">
            {FEATURES.map((f) => (
              <Link
                key={f.slug}
                to={`/features/${f.slug}`}
                className="qs-strip-chip"
                data-quick-chip={f.slug}
              >
                <SiteIcon name={f.icon} size={15} />
                <span>{f.name}</span>
              </Link>
            ))}
            <Link
              to={HR_CARD.to}
              className="qs-strip-chip qs-strip-chip-hr"
              data-quick-chip="hr"
            >
              <SiteIcon name={HR_CARD.icon} size={15} />
              <span>{HR_CARD.name}</span>
            </Link>
          </div>
        </div>
      </section>

      {/* 3. Feature group sections (#restaurant and #erp) */}
      {FEATURE_GROUPS.map((group, idx) => (
        <FeatureGroupSection key={group.key} group={group} whiteBg={idx % 2 === 1} />
      ))}

      {/* 4. How it fits together */}
      <section className="qs-section" data-home-flow="1">
        <div className="qs-container">
          <div className="qs-section-head">
            <div className="qs-section-eyebrow">One connected workflow</div>
            <h2 className="qs-section-title">How it fits together</h2>
            <p className="qs-section-sub">
              Every part of QriousQR hands off cleanly to the next, from the table to the ledger.
            </p>
          </div>

          <div className="qs-flow">
            {FLOW_STEPS.map((step, idx) => (
              <Link key={step.to} to={step.to} className="qs-flow-step">
                <span className="qs-flow-num">{idx + 1}</span>
                <span className="qs-flow-label">{step.label}</span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* 5. Get started in three steps */}
      <section id="how-it-works" className="qs-section qs-section-white">
        <div className="qs-container">
          <div className="qs-section-head">
            <h2 className="qs-section-title">Get live in three simple steps</h2>
            <p className="qs-section-sub">
              You don't need coding skills to launch your restaurant's digital page.
            </p>
          </div>

          <div className="qs-steps-grid">
            <div className="qs-step-card">
              <div className="qs-step-num">1</div>
              <h3 className="qs-step-title">Sign Up Free</h3>
              <p className="qs-step-desc">
                Create an account, pick your restaurant name, and auto-generate your clean menu URL slug.
              </p>
            </div>

            <div className="qs-step-card">
              <div className="qs-step-num">2</div>
              <h3 className="qs-step-title">Build Your Menu</h3>
              <p className="qs-step-desc">
                Add categories and list your dishes with descriptions, prices, calorie counts, and appetizing images.
              </p>
            </div>

            <div className="qs-step-card">
              <div className="qs-step-num">3</div>
              <h3 className="qs-step-title">Share Your QR</h3>
              <p className="qs-step-desc">
                Place your unique menu URL or QR code at your tables and let customers scan to enjoy.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* 6. CTA band */}
      <SiteCtaBand
        title="Ready to see it with your own menu?"
        primaryLabel="Get started free"
        primaryTo="/auth?mode=register"
        secondaryLabel="Book a call"
        secondaryTo="/contact?subject=demo"
      />
    </SiteLayout>
  );
}
