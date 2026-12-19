import React, { useEffect } from 'react';
import { Link, Navigate, useParams } from 'react-router-dom';
import SiteLayout from './SiteLayout.jsx';
import { FeatureCard, SiteCtaBand } from './FeatureGrid.jsx';
import { SiteIcon } from './SiteIcon.jsx';
import { FEATURE_GROUPS, FEATURES, FEATURES_BY_SLUG } from './siteFeatures.js';

function CheckIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <polyline points="20 6 9 17 4 12" />
    </svg>
  );
}

function DeviceIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect x="2" y="4" width="14" height="10" rx="2" />
      <line x1="6" y1="18" x2="12" y2="18" />
      <line x1="9" y1="14" x2="9" y2="18" />
      <rect x="16" y="8" width="6" height="12" rx="1.5" />
    </svg>
  );
}

export default function FeaturePage() {
  const { slug } = useParams();
  const feature = slug ? FEATURES_BY_SLUG[slug] : null;

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [slug]);

  useEffect(() => {
    if (!feature) return undefined;
    const prevTitle = document.title;
    let descMeta = document.head.querySelector('meta[name="description"]');
    const createdMeta = !descMeta;
    const prevDesc = descMeta?.getAttribute('content') ?? '';

    document.title = `${feature.name} - QriousQR`;
    if (!descMeta) {
      descMeta = document.createElement('meta');
      descMeta.setAttribute('name', 'description');
      document.head.appendChild(descMeta);
    }
    descMeta.setAttribute('content', feature.short);

    return () => {
      document.title = prevTitle;
      if (createdMeta && descMeta?.parentNode) {
        descMeta.parentNode.removeChild(descMeta);
      } else if (descMeta) {
        descMeta.setAttribute('content', prevDesc);
      }
    };
  }, [feature]);

  if (!feature) {
    return <Navigate to="/features" replace />;
  }

  const group = FEATURE_GROUPS.find((g) => g.key === feature.group) || FEATURE_GROUPS[0];
  const idx = FEATURES.findIndex((item) => item.slug === feature.slug);
  const prevFeature = FEATURES[(idx - 1 + FEATURES.length) % FEATURES.length];
  const nextFeature = FEATURES[(idx + 1) % FEATURES.length];
  const relatedFeatures = (feature.related || [])
    .map((relSlug) => FEATURES_BY_SLUG[relSlug])
    .filter(Boolean);

  const askHref = `/contact?subject=${encodeURIComponent(feature.name)}`;

  return (
    <SiteLayout>
      <div data-feature-page={feature.slug}>
        {/* 1. Breadcrumb */}
        <div className="qs-breadcrumb-bar">
          <div className="qs-container">
            <nav className="qs-breadcrumb" aria-label="Breadcrumb">
              <Link to="/features">Features</Link>
              <span className="qs-breadcrumb-sep" aria-hidden="true">/</span>
              <Link to={`/features#${group.key}`}>{group.title}</Link>
              <span className="qs-breadcrumb-sep" aria-hidden="true">/</span>
              <span className="qs-breadcrumb-current" aria-current="page">
                {feature.name}
              </span>
            </nav>
          </div>
        </div>

        {/* 2. Hero */}
        <section className="qs-detail-hero">
          <div className="qs-container qs-detail-hero-grid">
            <div>
              <div className="qs-section-eyebrow">{group.title}</div>
              <h1 className="qs-detail-title">{feature.title}</h1>
              <p className="qs-detail-intro">{feature.intro}</p>

              <div className="qs-hero-ctas">
                <Link to="/auth?mode=register" className="qs-btn-primary qs-btn-lg">
                  Get started free
                </Link>
                <Link to={askHref} className="qs-btn-secondary qs-btn-lg" data-ask-about="1">
                  Ask about this
                </Link>
                {feature.demo && (
                  <Link to={feature.demo} className="qs-text-link">
                    View live demo
                  </Link>
                )}
              </div>

              {feature.links && feature.links.length > 0 && (
                <div className="qs-detail-extra-links">
                  {feature.links.map((item) => (
                    <Link key={item.to} to={item.to} className="qs-text-link">
                      {item.label}
                    </Link>
                  ))}
                </div>
              )}
            </div>

            <div className="qs-detail-tile" aria-hidden="true">
              <div className="qs-detail-tile-icon">
                <SiteIcon name={feature.icon} size={42} />
              </div>
              <span className="qs-detail-tile-name">{feature.name}</span>
            </div>
          </div>
        </section>

        {/* 3. What you get */}
        <section className="qs-section">
          <div className="qs-container">
            <div className="qs-section-head">
              <h2 className="qs-section-title">What you get</h2>
            </div>

            <div className="qs-highlights-grid" data-feature-highlights="1">
              {feature.highlights.map((h) => (
                <div key={h.title} className="qs-highlight-card" data-highlight-item="1">
                  <span className="qs-highlight-check">
                    <CheckIcon />
                  </span>
                  <div>
                    <h3 className="qs-highlight-title">{h.title}</h3>
                    <p className="qs-highlight-text">{h.text}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* 4. How it works */}
        <section className="qs-section qs-section-white">
          <div className="qs-container">
            <div className="qs-section-head">
              <h2 className="qs-section-title">How it works</h2>
            </div>

            <div className="qs-steps-grid" data-feature-steps="1">
              {feature.steps.map((step, i) => (
                <div key={step} className="qs-step-card" data-step-item="1">
                  <div className="qs-step-num">{i + 1}</div>
                  <p className="qs-step-desc" style={{ color: '#181411', fontWeight: 600 }}>
                    {step}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* 5. Where it runs */}
        <section className="qs-section">
          <div className="qs-container">
            <div className="qs-where-box">
              <div className="qs-where-icon">
                <DeviceIcon />
              </div>
              <div>
                <h2 className="qs-where-label">Where it runs</h2>
                <p className="qs-where-text">{feature.where}</p>
              </div>
            </div>
          </div>
        </section>

        {/* 6. Works well with */}
        {relatedFeatures.length > 0 && (
          <section className="qs-section qs-section-white">
            <div className="qs-container">
              <div className="qs-section-head">
                <h2 className="qs-section-title">Works well with</h2>
              </div>

              <div className="qs-card-grid" data-feature-related="1">
                {relatedFeatures.map((rel) => (
                  <FeatureCard key={rel.slug} feature={rel} />
                ))}
              </div>
            </div>
          </section>
        )}

        {/* 7. Previous / Next */}
        <div className="qs-container">
          <nav className="qs-prev-next" aria-label="Adjacent features">
            <Link
              to={`/features/${prevFeature.slug}`}
              className="qs-pn-card"
              data-prev-feature={prevFeature.slug}
            >
              <span className="qs-pn-dir">Previous feature</span>
              <span className="qs-pn-name">{prevFeature.name}</span>
            </Link>
            <Link
              to={`/features/${nextFeature.slug}`}
              className="qs-pn-card qs-pn-next"
              data-next-feature={nextFeature.slug}
            >
              <span className="qs-pn-dir">Next feature</span>
              <span className="qs-pn-name">{nextFeature.name}</span>
            </Link>
          </nav>
        </div>

        {/* 8. CTA band */}
        <SiteCtaBand
          title={`Want ${feature.name} for your restaurant?`}
          primaryLabel="Get started free"
          primaryTo="/auth?mode=register"
          secondaryLabel="Get a quote"
          secondaryTo={askHref}
        />
      </div>
    </SiteLayout>
  );
}
