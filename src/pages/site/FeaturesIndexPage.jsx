import React, { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import SiteLayout from './SiteLayout.jsx';
import { FeatureGroupSection, SiteCtaBand } from './FeatureGrid.jsx';
import { FEATURE_GROUPS } from './siteFeatures.js';

export default function FeaturesIndexPage() {
  const { hash } = useLocation();

  useEffect(() => {
    const prevTitle = document.title;
    document.title = 'Features - QriousQR';
    return () => {
      document.title = prevTitle;
    };
  }, []);

  useEffect(() => {
    if (hash) {
      const id = hash.replace(/^#/, '');
      const el = document.getElementById(id);
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'start' });
        return;
      }
    }
    window.scrollTo(0, 0);
  }, [hash]);

  const scrollToGroup = (e, key) => {
    e.preventDefault();
    const el = document.getElementById(key);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  return (
    <SiteLayout>
      <section className="qs-index-head" data-features-index="1">
        <div className="qs-container">
          <h1 className="qs-index-title">All features</h1>
          <p className="qs-index-sub">
            Everything in QriousQR, from the menu your guests see to the books your accountant reads.
          </p>
          <div className="qs-anchor-chips">
            {FEATURE_GROUPS.map((g) => (
              <a
                key={g.key}
                href={`#${g.key}`}
                className="qs-anchor-chip"
                data-anchor-chip={g.key}
                onClick={(e) => scrollToGroup(e, g.key)}
              >
                {g.title}
              </a>
            ))}
          </div>
        </div>
      </section>

      {FEATURE_GROUPS.map((group, idx) => (
        <FeatureGroupSection key={group.key} group={group} whiteBg={idx % 2 === 1} />
      ))}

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
