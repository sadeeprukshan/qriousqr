import React from 'react';
import { Link } from 'react-router-dom';
import { HR_CARD, featuresInGroup } from './siteFeatures.js';
import { SiteIcon } from './SiteIcon.jsx';

function ArrowRightIcon() {
  return (
    <svg
      width="15"
      height="15"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.3"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <line x1="5" y1="12" x2="19" y2="12" />
      <polyline points="12 5 19 12 12 19" />
    </svg>
  );
}

export function FeatureCard({ feature }) {
  return (
    <Link
      to={`/features/${feature.slug}`}
      className="qs-feature-card"
      data-feature-card={feature.slug}
    >
      <div className="qs-card-top">
        <span className="qs-card-icon">
          <SiteIcon name={feature.icon} size={22} />
        </span>
      </div>
      <h3 className="qs-card-title">{feature.name}</h3>
      <p className="qs-card-short">{feature.short}</p>
      <span className="qs-card-more">
        <span>Learn more</span>
        <ArrowRightIcon />
      </span>
    </Link>
  );
}

export function HrFeatureCard() {
  return (
    <Link
      to={HR_CARD.to}
      className="qs-feature-card qs-feature-card-hr"
      data-feature-card="hr"
    >
      <div className="qs-card-top">
        <span className="qs-card-icon">
          <SiteIcon name={HR_CARD.icon} size={22} />
        </span>
        <span className="qs-hr-pill">Also sold on its own</span>
      </div>
      <h3 className="qs-card-title">{HR_CARD.name}</h3>
      <p className="qs-card-short">{HR_CARD.short}</p>
      <span className="qs-card-more">
        <span>{HR_CARD.cta}</span>
        <ArrowRightIcon />
      </span>
    </Link>
  );
}

export function FeatureGroupSection({ group, whiteBg = false }) {
  const items = featuresInGroup(group.key);
  return (
    <section
      id={group.key}
      className={`qs-section ${whiteBg ? 'qs-section-white' : ''}`}
      data-feature-group={group.key}
    >
      <div className="qs-container">
        <div className="qs-section-head">
          <div className="qs-section-eyebrow">{group.eyebrow}</div>
          <h2 className="qs-section-title">{group.title}</h2>
          <p className="qs-section-sub">{group.subtitle}</p>
        </div>

        <div className="qs-card-grid">
          {items.map((feature) => (
            <FeatureCard key={feature.slug} feature={feature} />
          ))}
          {group.key === 'erp' && <HrFeatureCard />}
        </div>
      </div>
    </section>
  );
}

export function SiteCtaBand({ title, primaryTo = '/auth?mode=register', primaryLabel = 'Get started free', secondaryTo, secondaryLabel }) {
  return (
    <section className="qs-cta-band">
      <div className="qs-container">
        <h2 className="qs-cta-title">{title}</h2>
        <div className="qs-cta-actions">
          <Link to={primaryTo} className="qs-btn-white">
            {primaryLabel}
          </Link>
          {secondaryTo && secondaryLabel && (
            <Link to={secondaryTo} className="qs-btn-outline-white">
              {secondaryLabel}
            </Link>
          )}
        </div>
      </div>
    </section>
  );
}
