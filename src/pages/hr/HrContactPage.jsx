import React, { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { setDocumentMeta, resetDocumentMeta } from '../../lib/setDocumentMeta.js';
import {
  HR_COUNTRIES,
  HR_TEAM_SIZES,
  HR_TEXT,
  readInitialHrLang,
  saveHrLang,
} from './hrText.js';
import './HrLanding.css';

const ERP_SIGN_IN_URL = 'https://erp.qriousqr.com/sign-in';
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_RE = /^[+\d][\d\s\-()]{5,39}$/;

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

function CheckIcon() {
  return (
    <svg
      className="hr-check-icon"
      width="18"
      height="18"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.4"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <polyline points="20 6 9 17 4 12" />
    </svg>
  );
}

function addDaysIso(daysFromToday) {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  d.setDate(d.getDate() + daysFromToday);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export default function HrContactPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [lang, setLang] = useState(readInitialHrLang);

  const kind = searchParams.get('type') === 'quote' ? 'quote' : 'demo';
  const isDemo = kind === 'demo';
  const isRtl = lang === 'ar';
  const t = HR_TEXT[lang];
  const c = t.contact;
  const activeCopy = isDemo ? c.demo : c.quote;

  const tomorrowIso = useMemo(() => addDaysIso(1), []);
  const maxDateIso = useMemo(() => addDaysIso(60), []);

  // Shared fields (preserved when switching tabs)
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [companyName, setCompanyName] = useState('');
  const [countryCode, setCountryCode] = useState('SA');
  const [teamSize, setTeamSize] = useState('');

  // Demo extras
  const [preferredDate, setPreferredDate] = useState('');
  const [preferredTime, setPreferredTime] = useState('');
  const [demoNote, setDemoNote] = useState('');

  // Quote extras
  const [quoteNeed, setQuoteNeed] = useState('');

  // Honeypot
  const [website, setWebsite] = useState('');

  // Submit & UI state
  const [fieldErrors, setFieldErrors] = useState({});
  const [generalError, setGeneralError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submittedInfo, setSubmittedInfo] = useState(null); // null | { kind, firstName, email, id }

  const toggleLang = () => {
    const next = lang === 'en' ? 'ar' : 'en';
    setLang(next);
    saveHrLang(next);
  };

  const handleSwitchKind = (nextKind) => {
    if (nextKind === kind) return;
    const nextParams = new URLSearchParams(searchParams);
    nextParams.set('type', nextKind);
    setSearchParams(nextParams, { replace: true });
    setFieldErrors({});
    setGeneralError('');
  };

  useEffect(() => {
    const prevDir = document.body.dir;
    const prevLang = document.documentElement.lang;
    document.body.dir = isRtl ? 'rtl' : 'ltr';
    document.documentElement.lang = lang;

    setDocumentMeta({
      title: c.metaTitle,
      description: t.metaDesc,
      themeColor: '#FF5722',
      url: `https://qriousqr.com/hr/contact?type=${kind}`,
    });

    return () => {
      document.body.dir = prevDir || 'ltr';
      document.documentElement.lang = prevLang || 'en';
      resetDocumentMeta();
    };
  }, [lang, isRtl, kind, c.metaTitle, t.metaDesc]);

  const clearError = (key) => {
    setGeneralError('');
    setFieldErrors((prev) => (prev[key] ? { ...prev, [key]: undefined } : prev));
  };

  const validate = () => {
    const errs = {};
    const cleanName = name.trim();
    const cleanEmail = email.trim();
    const cleanPhone = phone.trim();
    const cleanCompany = companyName.trim();
    const cleanMsg = isDemo ? demoNote.trim() : quoteNeed.trim();

    if (!cleanName) {
      errs.name = c.errors.nameRequired;
    } else if (cleanName.length > 120) {
      errs.name = c.errors.nameMax;
    }

    if (!cleanEmail) {
      errs.email = c.errors.emailRequired;
    } else if (!EMAIL_RE.test(cleanEmail) || cleanEmail.length > 200) {
      errs.email = c.errors.emailInvalid;
    }

    if (isDemo && !cleanPhone) {
      errs.phone = c.errors.phoneRequired;
    } else if (cleanPhone && (cleanPhone.length > 40 || !PHONE_RE.test(cleanPhone))) {
      errs.phone = c.errors.phoneInvalid;
    }

    if (!cleanCompany) {
      errs.companyName = c.errors.companyRequired;
    } else if (cleanCompany.length > 160) {
      errs.companyName = c.errors.companyMax;
    }

    if (!countryCode || countryCode.length !== 2) {
      errs.countryCode = c.errors.countryInvalid;
    }

    if (!teamSize || !HR_TEAM_SIZES.includes(teamSize)) {
      errs.teamSize = c.errors.teamSizeRequired;
    }

    if (isDemo) {
      if (!preferredDate) {
        errs.preferredDate = c.errors.dateRequired;
      } else if (preferredDate < tomorrowIso || preferredDate > maxDateIso) {
        errs.preferredDate = c.errors.dateInvalid;
      }
      if (!preferredTime) {
        errs.preferredTime = c.errors.timeRequired;
      }
      if (cleanMsg && cleanMsg.length > 4000) {
        errs.message = c.errors.messageMax;
      }
    } else {
      if (!cleanMsg || cleanMsg.length < 5) {
        errs.message = c.errors.messageRequired;
      } else if (cleanMsg.length > 4000) {
        errs.message = c.errors.messageMax;
      }
    }

    return errs;
  };

  const mapServerError = (code) => {
    switch (code) {
      case 'invalid_name':
        return { field: 'name', msg: c.errors.nameRequired };
      case 'invalid_email':
        return { field: 'email', msg: c.errors.emailInvalid };
      case 'invalid_phone':
        return { field: 'phone', msg: c.errors.phoneInvalid };
      case 'invalid_company':
        return { field: 'companyName', msg: c.errors.companyRequired };
      case 'invalid_message':
        return { field: 'message', msg: c.errors.messageRequired };
      case 'invalid_team_size':
        return { field: 'teamSize', msg: c.errors.teamSizeRequired };
      case 'invalid_country':
        return { field: 'countryCode', msg: c.errors.countryInvalid };
      case 'invalid_date':
        return { field: 'preferredDate', msg: c.errors.dateInvalid };
      case 'invalid_time':
        return { field: 'preferredTime', msg: c.errors.timeInvalid };
      default:
        return { field: null, msg: c.errors.generic };
    }
  };

  const focusFirstError = (errs) => {
    const order = [
      ['name', '#hr-c-name'],
      ['email', '#hr-c-email'],
      ['phone', '#hr-c-phone'],
      ['companyName', '#hr-c-company'],
      ['countryCode', '#hr-c-country'],
      ['teamSize', '[data-hr-team-size]'],
      ['preferredDate', '#hr-c-date'],
      ['preferredTime', '[data-hr-time-slot]'],
      ['message', isDemo ? '#hr-c-demo-note' : '#hr-c-quote-need'],
    ];
    for (const [key, selector] of order) {
      if (errs[key]) {
        const el = document.querySelector(selector);
        if (el) {
          el.scrollIntoView({ behavior: 'smooth', block: 'center' });
          if (typeof el.focus === 'function') el.focus();
        }
        break;
      }
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setGeneralError('');
    const errs = validate();
    setFieldErrors(errs);
    if (Object.keys(errs).length > 0) {
      focusFirstError(errs);
      return;
    }

    const cleanName = name.trim();
    const cleanEmail = email.trim();
    const cleanPhone = phone.trim();
    const cleanCompany = companyName.trim();
    const cleanMessage = isDemo ? demoNote.trim() : quoteNeed.trim();

    const payload = {
      name: cleanName,
      email: cleanEmail,
      phone: cleanPhone || null,
      company_name: cleanCompany || null,
      website,
      product: 'hr',
      kind,
      team_size: teamSize,
      country_code: countryCode,
      lang,
    };

    if (cleanMessage) {
      payload.message = cleanMessage;
    }

    if (isDemo) {
      payload.preferred_date = preferredDate;
      payload.preferred_time = preferredTime;
    }

    setSubmitting(true);
    try {
      const url = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/send-contact-message`;
      const res = await fetch(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'apikey': import.meta.env.VITE_SUPABASE_ANON_KEY,
        },
        body: JSON.stringify(payload),
      });

      const json = await res.json().catch(() => ({}));
      if (!res.ok || !json.ok) {
        const mapped = mapServerError(json?.error);
        if (mapped.field) {
          setFieldErrors((prev) => ({ ...prev, [mapped.field]: mapped.msg }));
        } else {
          setGeneralError(mapped.msg);
        }
        return;
      }

      const firstName = cleanName.split(/\s+/)[0] || cleanName;
      setSubmittedInfo({
        kind,
        firstName,
        email: cleanEmail,
        id: json.id || null,
      });
    } catch (err) {
      console.error(err);
      setGeneralError(c.errors.generic);
    } finally {
      setSubmitting(false);
    }
  };

  const successBody = submittedInfo
    ? (submittedInfo.kind === 'demo' ? c.demo.successBody : c.quote.successBody)
        .replace('{firstName}', submittedInfo.firstName)
        .replace('{email}', submittedInfo.email)
    : '';

  return (
    <div className="hr-root" dir={isRtl ? 'rtl' : 'ltr'} data-hr-contact="1" data-hr-contact-kind={kind}>
      {/* Header */}
      <nav className="hr-nav">
        <div className="hr-container hr-nav-inner">
          <Link to="/hr" className="hr-logo" aria-label="QriousQR HR">
            <span className="hr-logo-mark">
              <QriousLogoIcon />
            </span>
            <span>QriousQR HR</span>
          </Link>

          <div className="hr-nav-actions">
            <button
              type="button"
              className="hr-lang-btn"
              onClick={toggleLang}
              data-hr-lang-toggle="1"
            >
              {t.nav.langSwitch}
            </button>
            <a href={ERP_SIGN_IN_URL} className="hr-nav-signin">
              {t.nav.signIn}
            </a>
          </div>
        </div>
      </nav>

      <main className="hr-signup-main">
        <div className="hr-container">
          {submittedInfo ? (
            <div className="hr-confirm-card" data-hr-contact-success={submittedInfo.kind}>
              <div className="hr-confirm-icon">
                <svg
                  width="28"
                  height="28"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.4"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <polyline points="20 6 9 17 4 12" />
                </svg>
              </div>
              <h1 className="hr-signup-title" style={{ marginBottom: 0 }}>
                {submittedInfo.kind === 'demo' ? c.demo.successTitle : c.quote.successTitle}
              </h1>
              <p className="hr-signup-sub" style={{ maxWidth: '420px' }}>
                {successBody}
              </p>
              <div className="hr-success-actions">
                <Link to="/hr" className="hr-btn-secondary">
                  {c.successActions.backToHr}
                </Link>
                <Link to="/hr/start" className="hr-btn-primary">
                  {c.successActions.startFree}
                </Link>
              </div>
            </div>
          ) : (
            <div className="hr-signup-card">
              {/* Left column: benefits for selected tab */}
              <aside className="hr-signup-aside">
                <div>
                  <h1 className="hr-signup-title">{activeCopy.title}</h1>
                  <p className="hr-signup-sub">{activeCopy.subtitle}</p>

                  <div className="hr-signup-aside-label">{activeCopy.bulletsTitle}</div>
                  <ul className="hr-bullets" style={{ marginTop: 0 }}>
                    {activeCopy.bullets.map((b) => (
                      <li key={b}>
                        <CheckIcon />
                        <span>{b}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="hr-signup-footer-note">
                  {t.signup.alreadyHave}{' '}
                  <a href={ERP_SIGN_IN_URL}>{t.signup.signInLink}</a>
                </div>
              </aside>

              {/* Right column: segmented switch + form */}
              <div className="hr-signup-form-wrap">
                <div className="hr-segmented" role="tablist" aria-label={c.metaTitle}>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={isDemo}
                    data-hr-tab="demo"
                    className={`hr-segmented-btn ${isDemo ? 'active' : ''}`}
                    onClick={() => handleSwitchKind('demo')}
                  >
                    {c.tabs.demo}
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={!isDemo}
                    data-hr-tab="quote"
                    className={`hr-segmented-btn ${!isDemo ? 'active' : ''}`}
                    onClick={() => handleSwitchKind('quote')}
                  >
                    {c.tabs.quote}
                  </button>
                </div>

                <form className="hr-form" onSubmit={handleSubmit} noValidate>
                  {/* Honeypot field */}
                  <div
                    style={{
                      position: 'fixed',
                      top: '-9999px',
                      insetInlineStart: 0,
                      width: '1px',
                      height: '1px',
                      opacity: 0,
                      pointerEvents: 'none',
                      overflow: 'hidden',
                    }}
                    aria-hidden="true"
                  >
                    <input
                      type="text"
                      name="website"
                      value={website}
                      onChange={(e) => setWebsite(e.target.value)}
                      tabIndex={-1}
                      autoComplete="off"
                    />
                  </div>

                  {generalError && (
                    <div className="hr-banner-error" role="alert" data-hr-contact-error="1">
                      {generalError}
                    </div>
                  )}

                  <div className="hr-form-row-2">
                    <div className="hr-field">
                      <label htmlFor="hr-c-name" className="hr-label">
                        {c.fields.fullName} <span className="hr-req">*</span>
                      </label>
                      <input
                        id="hr-c-name"
                        type="text"
                        maxLength={120}
                        autoComplete="name"
                        className={`hr-input ${fieldErrors.name ? 'invalid' : ''}`}
                        placeholder={c.fields.fullNamePlaceholder}
                        value={name}
                        onChange={(e) => {
                          setName(e.target.value);
                          clearError('name');
                        }}
                      />
                      {fieldErrors.name && <span className="hr-field-error">{fieldErrors.name}</span>}
                    </div>

                    <div className="hr-field">
                      <label htmlFor="hr-c-email" className="hr-label">
                        {c.fields.email} <span className="hr-req">*</span>
                      </label>
                      <input
                        id="hr-c-email"
                        type="email"
                        maxLength={200}
                        autoComplete="email"
                        dir="ltr"
                        className={`hr-input ${fieldErrors.email ? 'invalid' : ''}`}
                        placeholder={c.fields.emailPlaceholder}
                        value={email}
                        onChange={(e) => {
                          setEmail(e.target.value);
                          clearError('email');
                        }}
                      />
                      {fieldErrors.email && <span className="hr-field-error">{fieldErrors.email}</span>}
                    </div>
                  </div>

                  <div className="hr-form-row-2">
                    <div className="hr-field">
                      <label htmlFor="hr-c-phone" className="hr-label">
                        {isDemo ? (
                          <>
                            {c.fields.phone} <span className="hr-req">*</span>
                          </>
                        ) : (
                          c.fields.phoneOptional
                        )}
                      </label>
                      <input
                        id="hr-c-phone"
                        type="tel"
                        maxLength={40}
                        autoComplete="tel"
                        dir="ltr"
                        className={`hr-input ${fieldErrors.phone ? 'invalid' : ''}`}
                        placeholder={c.fields.phonePlaceholder}
                        value={phone}
                        onChange={(e) => {
                          setPhone(e.target.value);
                          clearError('phone');
                        }}
                      />
                      <span className="hr-field-hint">{c.fields.phoneHint}</span>
                      {fieldErrors.phone && <span className="hr-field-error">{fieldErrors.phone}</span>}
                    </div>

                    <div className="hr-field">
                      <label htmlFor="hr-c-company" className="hr-label">
                        {c.fields.companyName} <span className="hr-req">*</span>
                      </label>
                      <input
                        id="hr-c-company"
                        type="text"
                        maxLength={160}
                        autoComplete="organization"
                        className={`hr-input ${fieldErrors.companyName ? 'invalid' : ''}`}
                        placeholder={c.fields.companyNamePlaceholder}
                        value={companyName}
                        onChange={(e) => {
                          setCompanyName(e.target.value);
                          clearError('companyName');
                        }}
                      />
                      {fieldErrors.companyName && <span className="hr-field-error">{fieldErrors.companyName}</span>}
                    </div>
                  </div>

                  <div className="hr-field">
                    <label htmlFor="hr-c-country" className="hr-label">
                      {c.fields.country} <span className="hr-req">*</span>
                    </label>
                    <select
                      id="hr-c-country"
                      className={`hr-select ${fieldErrors.countryCode ? 'invalid' : ''}`}
                      value={countryCode}
                      onChange={(e) => {
                        setCountryCode(e.target.value);
                        clearError('countryCode');
                      }}
                    >
                      {HR_COUNTRIES.map((country) => (
                        <option key={country.code} value={country.code}>
                          {lang === 'ar' ? country.name_ar : country.name_en} ({country.code})
                        </option>
                      ))}
                    </select>
                    {fieldErrors.countryCode && <span className="hr-field-error">{fieldErrors.countryCode}</span>}
                  </div>

                  <div className="hr-field">
                    <span className="hr-label">
                      {c.fields.teamSize} <span className="hr-req">*</span>
                    </span>
                    <div className="hr-chips-row" role="radiogroup" aria-label={c.fields.teamSize}>
                      {HR_TEAM_SIZES.map((sz) => (
                        <button
                          key={sz}
                          type="button"
                          role="radio"
                          aria-checked={teamSize === sz}
                          data-hr-team-size={sz}
                          className={`hr-chip-btn ${teamSize === sz ? 'active' : ''}`}
                          onClick={() => {
                            setTeamSize(sz);
                            clearError('teamSize');
                          }}
                        >
                          {sz}
                        </button>
                      ))}
                    </div>
                    {fieldErrors.teamSize && <span className="hr-field-error">{fieldErrors.teamSize}</span>}
                  </div>

                  {isDemo ? (
                    <>
                      <div className="hr-field">
                        <label htmlFor="hr-c-date" className="hr-label">
                          {c.fields.preferredDate} <span className="hr-req">*</span>
                        </label>
                        <input
                          id="hr-c-date"
                          type="date"
                          required
                          min={tomorrowIso}
                          max={maxDateIso}
                          className={`hr-input ${fieldErrors.preferredDate ? 'invalid' : ''}`}
                          value={preferredDate}
                          onChange={(e) => {
                            setPreferredDate(e.target.value);
                            clearError('preferredDate');
                          }}
                        />
                        {fieldErrors.preferredDate && (
                          <span className="hr-field-error">{fieldErrors.preferredDate}</span>
                        )}
                      </div>

                      <div className="hr-field">
                        <span className="hr-label">
                          {c.fields.preferredTime} <span className="hr-req">*</span>
                        </span>
                        <div className="hr-time-chips" role="radiogroup" aria-label={c.fields.preferredTime}>
                          {c.fields.times.map((slot) => {
                            const active = preferredTime === slot.value;
                            return (
                              <button
                                key={slot.value}
                                type="button"
                                role="radio"
                                aria-checked={active}
                                data-hr-time-slot={slot.value}
                                className={`hr-time-chip ${active ? 'active' : ''}`}
                                onClick={() => {
                                  setPreferredTime(slot.value);
                                  clearError('preferredTime');
                                }}
                              >
                                <span className="hr-time-chip-label">{slot.label}</span>
                                <span className="hr-time-chip-range">{slot.range}</span>
                              </button>
                            );
                          })}
                        </div>
                        <span className="hr-field-hint">{c.fields.timeNote}</span>
                        {fieldErrors.preferredTime && (
                          <span className="hr-field-error">{fieldErrors.preferredTime}</span>
                        )}
                      </div>

                      <div className="hr-field">
                        <label htmlFor="hr-c-demo-note" className="hr-label">
                          {c.fields.demoNote}
                        </label>
                        <textarea
                          id="hr-c-demo-note"
                          rows={3}
                          maxLength={4000}
                          className={`hr-textarea ${fieldErrors.message ? 'invalid' : ''}`}
                          placeholder={c.fields.demoNotePlaceholder}
                          value={demoNote}
                          onChange={(e) => {
                            setDemoNote(e.target.value);
                            clearError('message');
                          }}
                        />
                        {fieldErrors.message && <span className="hr-field-error">{fieldErrors.message}</span>}
                      </div>
                    </>
                  ) : (
                    <div className="hr-field">
                      <label htmlFor="hr-c-quote-need" className="hr-label">
                        {c.fields.quoteNeed} <span className="hr-req">*</span>
                      </label>
                      <textarea
                        id="hr-c-quote-need"
                        rows={4}
                        maxLength={4000}
                        className={`hr-textarea ${fieldErrors.message ? 'invalid' : ''}`}
                        placeholder={c.fields.quoteNeedPlaceholder}
                        value={quoteNeed}
                        onChange={(e) => {
                          setQuoteNeed(e.target.value);
                          clearError('message');
                        }}
                      />
                      {fieldErrors.message && <span className="hr-field-error">{fieldErrors.message}</span>}
                    </div>
                  )}

                  <button
                    type="submit"
                    className="hr-btn-primary hr-btn-lg"
                    disabled={submitting}
                    data-hr-contact-submit="1"
                    style={{ width: '100%', marginTop: '4px' }}
                  >
                    {submitting && <span className="hr-spinner" aria-hidden="true" />}
                    <span>{submitting ? activeCopy.submitting : activeCopy.submit}</span>
                  </button>
                </form>
              </div>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
