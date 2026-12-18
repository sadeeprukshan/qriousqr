import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { supabase } from '../../supabaseClient.js';
import { setDocumentMeta, resetDocumentMeta } from '../../lib/setDocumentMeta.js';
import {
  HR_COUNTRIES,
  HR_CURRENCIES,
  HR_TEAM_SIZES,
  HR_TEXT,
  readInitialHrLang,
  saveHrLang,
} from './hrText.js';
import './HrLanding.css';

const HR_EMAIL_REDIRECT = 'https://erp.qriousqr.com/welcome?hr=1';
const ERP_SIGN_IN_URL = 'https://erp.qriousqr.com/sign-in';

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
    <svg className="hr-check-icon" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <polyline points="20 6 9 17 4 12" />
    </svg>
  );
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_RE = /^[+\d][\d\s\-()]{5,24}$/;

export default function HrSignupPage() {
  const [lang, setLang] = useState(readInitialHrLang);
  const isRtl = lang === 'ar';
  const t = HR_TEXT[lang];
  const s = t.signup;

  const [fullName, setFullName] = useState('');
  const [companyName, setCompanyName] = useState('');
  const [companyNameAr, setCompanyNameAr] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [countryCode, setCountryCode] = useState('SA');
  const [currencyCode, setCurrencyCode] = useState('SAR');
  const [phone, setPhone] = useState('');
  const [teamSize, setTeamSize] = useState('1-10');
  const [agreedTerms, setAgreedTerms] = useState(false);

  const [fieldErrors, setFieldErrors] = useState({});
  const [submitError, setSubmitError] = useState(null); // null | { kind: 'exists' | 'generic', message?: string }
  const [submitting, setSubmitting] = useState(false);

  // Post-signup screen state: 'form' | 'check_email' | 'created'
  const [screen, setScreen] = useState('form');
  const [submittedEmail, setSubmittedEmail] = useState('');
  const [resendCooldown, setResendCooldown] = useState(0);
  const [resending, setResending] = useState(false);
  const [resendMessage, setResendMessage] = useState('');
  const [resendError, setResendError] = useState('');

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
      title: t.signupMetaTitle,
      description: t.metaDesc,
      themeColor: '#FF5722',
      url: 'https://qriousqr.com/hr/start',
    });

    return () => {
      document.body.dir = prevDir || 'ltr';
      document.documentElement.lang = prevLang || 'en';
      resetDocumentMeta();
    };
  }, [lang, isRtl, t.signupMetaTitle, t.metaDesc]);

  useEffect(() => {
    if (resendCooldown <= 0) return undefined;
    const timer = window.setInterval(() => {
      setResendCooldown((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [resendCooldown]);

  const handleCountryChange = (nextCode) => {
    setCountryCode(nextCode);
    const match = HR_COUNTRIES.find((c) => c.code === nextCode);
    if (match?.currency) {
      setCurrencyCode(match.currency);
    }
    setFieldErrors((prev) => ({ ...prev, countryCode: undefined, currencyCode: undefined }));
  };

  const validate = () => {
    const errs = {};
    if (!fullName.trim()) errs.fullName = s.errors.fullNameRequired;
    if (!companyName.trim()) errs.companyName = s.errors.companyNameRequired;
    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail) {
      errs.email = s.errors.emailRequired;
    } else if (!EMAIL_RE.test(cleanEmail)) {
      errs.email = s.errors.emailInvalid;
    }
    if (!password || password.length < 8 || password.length > 72) {
      errs.password = s.errors.passwordLength;
    }
    if (!countryCode) errs.countryCode = s.errors.countryRequired;
    if (!currencyCode) errs.currencyCode = s.errors.currencyRequired;
    if (phone.trim() && !PHONE_RE.test(phone.trim())) {
      errs.phone = s.errors.phoneInvalid;
    }
    if (!agreedTerms) errs.terms = s.errors.termsRequired;
    return errs;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitError(null);
    const errs = validate();
    setFieldErrors(errs);
    if (Object.keys(errs).length > 0) return;

    const cleanEmail = email.trim().toLowerCase();
    setSubmitting(true);
    try {
      const hrSignupPayload = {
        company_name: companyName.trim(),
        company_name_ar: companyNameAr.trim() || null,
        country_code: countryCode,
        currency_code: currencyCode,
        phone: phone.trim() || null,
        team_size: teamSize || '1-10',
        lang,
      };

      const { data, error } = await supabase.auth.signUp({
        email: cleanEmail,
        password,
        options: {
          emailRedirectTo: HR_EMAIL_REDIRECT,
          data: {
            full_name: fullName.trim(),
            hr_signup: hrSignupPayload,
          },
        },
      });

      if (error) {
        const msg = (error.message || '').toLowerCase();
        if (msg.includes('already registered') || msg.includes('already exists')) {
          setSubmitError({ kind: 'exists' });
        } else {
          setSubmitError({ kind: 'generic', message: error.message || s.errors.generic });
        }
        return;
      }

      // Supabase returns empty identities array when email already exists with confirmation enabled
      if (data?.user && Array.isArray(data.user.identities) && data.user.identities.length === 0) {
        setSubmitError({ kind: 'exists' });
        return;
      }

      setSubmittedEmail(cleanEmail);

      if (data?.session) {
        // Confirmation is disabled on the project: sign out of the QR site and send to ERP sign-in
        await supabase.auth.signOut();
        setScreen('created');
      } else {
        setScreen('check_email');
        setResendCooldown(60);
        setResendMessage('');
        setResendError('');
      }
    } catch (err) {
      setSubmitError({ kind: 'generic', message: err?.message || s.errors.generic });
    } finally {
      setSubmitting(false);
    }
  };

  const handleResend = async () => {
    if (resendCooldown > 0 || resending || !submittedEmail) return;
    setResending(true);
    setResendMessage('');
    setResendError('');
    try {
      const { error } = await supabase.auth.resend({
        type: 'signup',
        email: submittedEmail,
        options: { emailRedirectTo: HR_EMAIL_REDIRECT },
      });
      if (error) {
        setResendError(error.message || s.errors.generic);
      } else {
        setResendMessage(s.checkEmail.resentSuccess);
        setResendCooldown(60);
      }
    } catch (err) {
      setResendError(err?.message || s.errors.generic);
    } finally {
      setResending(false);
    }
  };

  const handleStartAgain = () => {
    setScreen('form');
    setSubmitError(null);
    setResendMessage('');
    setResendError('');
  };

  return (
    <div className="hr-root" dir={isRtl ? 'rtl' : 'ltr'} data-hr-signup="1">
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
          {screen === 'check_email' ? (
            <div className="hr-confirm-card" data-hr-check-email="1">
              <div className="hr-confirm-icon">
                <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z" />
                  <polyline points="22,6 12,13 2,6" />
                </svg>
              </div>
              <h1 className="hr-signup-title" style={{ marginBottom: 0 }}>{s.checkEmail.title}</h1>
              <p className="hr-signup-sub">{s.checkEmail.sentTo}</p>
              <div className="hr-confirm-email">{submittedEmail}</div>
              <p className="hr-signup-sub">{s.checkEmail.body}</p>

              {resendMessage && <div className="hr-banner-success">{resendMessage}</div>}
              {resendError && <div className="hr-banner-error">{resendError}</div>}

              <div className="hr-confirm-actions">
                <button
                  type="button"
                  className="hr-btn-secondary"
                  disabled={resendCooldown > 0 || resending}
                  onClick={handleResend}
                >
                  {resendCooldown > 0
                    ? s.checkEmail.resendCooldown.replace('{n}', String(resendCooldown))
                    : s.checkEmail.resend}
                </button>
                <button
                  type="button"
                  className="hr-link-btn"
                  onClick={handleStartAgain}
                >
                  {s.checkEmail.wrongEmail}
                </button>
              </div>
            </div>
          ) : screen === 'created' ? (
            <div className="hr-confirm-card" data-hr-account-created="1">
              <div className="hr-confirm-icon">
                <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
                  <polyline points="20 6 9 17 4 12" />
                </svg>
              </div>
              <h1 className="hr-signup-title" style={{ marginBottom: 0 }}>{s.createdNoConfirm.title}</h1>
              <p className="hr-signup-sub">{s.createdNoConfirm.body}</p>
              <a href={ERP_SIGN_IN_URL} className="hr-btn-primary hr-btn-lg">
                {s.createdNoConfirm.cta}
              </a>
            </div>
          ) : (
            <div className="hr-signup-card">
              {/* Left column: 3 benefit bullets */}
              <aside className="hr-signup-aside">
                <div>
                  <h1 className="hr-signup-title">{s.title}</h1>
                  <p className="hr-signup-sub">{s.subtitle}</p>

                  <div className="hr-signup-aside-label">{s.bulletsTitle}</div>
                  <ul className="hr-bullets" style={{ marginTop: 0 }}>
                    {s.bullets.map((b) => (
                      <li key={b}>
                        <CheckIcon />
                        <span>{b}</span>
                      </li>
                    ))}
                  </ul>

                  <p className="hr-signup-demo-note">
                    {s.preferDemoPrefix}
                    <Link to="/hr/contact?type=demo" data-hr-signup-demo="1">
                      {s.preferDemoLink}
                    </Link>
                  </p>
                </div>

                <div className="hr-signup-footer-note">
                  {s.alreadyHave}{' '}
                  <a href={ERP_SIGN_IN_URL}>{s.signInLink}</a>
                </div>
              </aside>

              {/* Right column: sign-up form */}
              <div className="hr-signup-form-wrap">
                <form className="hr-form" onSubmit={handleSubmit} noValidate>
                  {submitError && (
                    <div className="hr-banner-error" role="alert" data-hr-submit-error="1">
                      {submitError.kind === 'exists' ? (
                        <>
                          {s.errors.alreadyRegisteredPrefix}
                          <a href={ERP_SIGN_IN_URL}>{s.errors.alreadyRegisteredLink}</a>.
                        </>
                      ) : (
                        submitError.message
                      )}
                    </div>
                  )}

                  <div className="hr-field">
                    <label htmlFor="hr-full-name" className="hr-label">
                      {s.fields.fullName} <span className="hr-req">*</span>
                    </label>
                    <input
                      id="hr-full-name"
                      type="text"
                      autoComplete="name"
                      className={`hr-input ${fieldErrors.fullName ? 'invalid' : ''}`}
                      placeholder={s.fields.fullNamePlaceholder}
                      value={fullName}
                      onChange={(e) => {
                        setFullName(e.target.value);
                        setFieldErrors((p) => ({ ...p, fullName: undefined }));
                      }}
                    />
                    {fieldErrors.fullName && <span className="hr-field-error">{fieldErrors.fullName}</span>}
                  </div>

                  <div className="hr-form-row-2">
                    <div className="hr-field">
                      <label htmlFor="hr-company-name" className="hr-label">
                        {s.fields.companyName} <span className="hr-req">*</span>
                      </label>
                      <input
                        id="hr-company-name"
                        type="text"
                        autoComplete="organization"
                        className={`hr-input ${fieldErrors.companyName ? 'invalid' : ''}`}
                        placeholder={s.fields.companyNamePlaceholder}
                        value={companyName}
                        onChange={(e) => {
                          setCompanyName(e.target.value);
                          setFieldErrors((p) => ({ ...p, companyName: undefined }));
                        }}
                      />
                      {fieldErrors.companyName && <span className="hr-field-error">{fieldErrors.companyName}</span>}
                    </div>

                    <div className="hr-field">
                      <label htmlFor="hr-company-name-ar" className="hr-label">
                        {s.fields.companyNameAr}
                      </label>
                      <input
                        id="hr-company-name-ar"
                        type="text"
                        dir="rtl"
                        className="hr-input"
                        placeholder={s.fields.companyNameArPlaceholder}
                        value={companyNameAr}
                        onChange={(e) => setCompanyNameAr(e.target.value)}
                      />
                    </div>
                  </div>

                  <div className="hr-field">
                    <label htmlFor="hr-email" className="hr-label">
                      {s.fields.email} <span className="hr-req">*</span>
                    </label>
                    <input
                      id="hr-email"
                      type="email"
                      autoComplete="email"
                      dir="ltr"
                      className={`hr-input ${fieldErrors.email ? 'invalid' : ''}`}
                      placeholder={s.fields.emailPlaceholder}
                      value={email}
                      onChange={(e) => {
                        setEmail(e.target.value);
                        setFieldErrors((p) => ({ ...p, email: undefined }));
                      }}
                    />
                    {fieldErrors.email && <span className="hr-field-error">{fieldErrors.email}</span>}
                  </div>

                  <div className="hr-field">
                    <label htmlFor="hr-password" className="hr-label">
                      {s.fields.password} <span className="hr-req">*</span>
                    </label>
                    <div className="hr-pass-wrap">
                      <input
                        id="hr-password"
                        type={showPassword ? 'text' : 'password'}
                        autoComplete="new-password"
                        className={`hr-input ${fieldErrors.password ? 'invalid' : ''}`}
                        placeholder={s.fields.passwordPlaceholder}
                        value={password}
                        onChange={(e) => {
                          setPassword(e.target.value);
                          setFieldErrors((p) => ({ ...p, password: undefined }));
                        }}
                      />
                      <button
                        type="button"
                        className="hr-pass-toggle"
                        onClick={() => setShowPassword((v) => !v)}
                      >
                        {showPassword ? s.fields.hidePassword : s.fields.showPassword}
                      </button>
                    </div>
                    {fieldErrors.password && <span className="hr-field-error">{fieldErrors.password}</span>}
                  </div>

                  <div className="hr-form-row-2">
                    <div className="hr-field">
                      <label htmlFor="hr-country" className="hr-label">
                        {s.fields.country} <span className="hr-req">*</span>
                      </label>
                      <select
                        id="hr-country"
                        className={`hr-select ${fieldErrors.countryCode ? 'invalid' : ''}`}
                        value={countryCode}
                        onChange={(e) => handleCountryChange(e.target.value)}
                      >
                        {HR_COUNTRIES.map((c) => (
                          <option key={c.code} value={c.code}>
                            {lang === 'ar' ? c.name_ar : c.name_en} ({c.code})
                          </option>
                        ))}
                      </select>
                      {fieldErrors.countryCode && <span className="hr-field-error">{fieldErrors.countryCode}</span>}
                    </div>

                    <div className="hr-field">
                      <label htmlFor="hr-currency" className="hr-label">
                        {s.fields.currency} <span className="hr-req">*</span>
                      </label>
                      <select
                        id="hr-currency"
                        className={`hr-select ${fieldErrors.currencyCode ? 'invalid' : ''}`}
                        value={currencyCode}
                        onChange={(e) => {
                          setCurrencyCode(e.target.value);
                          setFieldErrors((p) => ({ ...p, currencyCode: undefined }));
                        }}
                      >
                        {HR_CURRENCIES.map((cur) => (
                          <option key={cur.code} value={cur.code}>
                            {cur.code} - {lang === 'ar' ? cur.name_ar : cur.name_en}
                          </option>
                        ))}
                      </select>
                      {fieldErrors.currencyCode && <span className="hr-field-error">{fieldErrors.currencyCode}</span>}
                    </div>
                  </div>

                  <div className="hr-field">
                    <label htmlFor="hr-phone" className="hr-label">
                      {s.fields.phone}
                    </label>
                    <input
                      id="hr-phone"
                      type="tel"
                      dir="ltr"
                      autoComplete="tel"
                      className={`hr-input ${fieldErrors.phone ? 'invalid' : ''}`}
                      placeholder={s.fields.phonePlaceholder}
                      value={phone}
                      onChange={(e) => {
                        setPhone(e.target.value);
                        setFieldErrors((p) => ({ ...p, phone: undefined }));
                      }}
                    />
                    {fieldErrors.phone && <span className="hr-field-error">{fieldErrors.phone}</span>}
                  </div>

                  <div className="hr-field">
                    <span className="hr-label">{s.fields.teamSize}</span>
                    <div className="hr-chips-row" role="radiogroup" aria-label={s.fields.teamSize}>
                      {HR_TEAM_SIZES.map((sz) => (
                        <button
                          key={sz}
                          type="button"
                          role="radio"
                          aria-checked={teamSize === sz}
                          className={`hr-chip-btn ${teamSize === sz ? 'active' : ''}`}
                          onClick={() => setTeamSize(sz)}
                        >
                          {sz}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="hr-field">
                    <label className="hr-checkbox-row">
                      <input
                        id="hr-terms"
                        type="checkbox"
                        checked={agreedTerms}
                        onChange={(e) => {
                          setAgreedTerms(e.target.checked);
                          setFieldErrors((p) => ({ ...p, terms: undefined }));
                        }}
                      />
                      <span>
                        {s.fields.termsPrefix}
                        <Link to="/legal/terms" target="_blank" rel="noreferrer">{s.fields.termsLink}</Link>
                        {s.fields.termsAnd}
                        <Link to="/legal/privacy" target="_blank" rel="noreferrer">{s.fields.privacyLink}</Link>
                      </span>
                    </label>
                    {fieldErrors.terms && <span className="hr-field-error">{fieldErrors.terms}</span>}
                  </div>

                  <button
                    type="submit"
                    className="hr-btn-primary hr-btn-lg"
                    disabled={submitting}
                    style={{ width: '100%', marginTop: '4px' }}
                  >
                    {submitting && <span className="hr-spinner" aria-hidden="true" />}
                    <span>{submitting ? s.submitting : s.submit}</span>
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
