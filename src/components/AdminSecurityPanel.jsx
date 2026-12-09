import React, { useState } from 'react';
import { FiCheck, FiKey, FiMail, FiShield } from 'react-icons/fi';
import {
  changePasswordWithOtp,
  requestPasswordOtp,
  setupPrivatePassword,
  updateRecoveryTargets,
} from '../services/portfolioApi';

export default function AdminSecurityPanel({
  mode = 'tab',
  isAdmin,
  security,
  defaultEmail,
  onSuccess,
}) {
  const hasCustomPassword = Boolean(security?.hasCustomPassword);
  const providers = security?.providers || {};

  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [recoveryEmail, setRecoveryEmail] = useState(security?.recoveryEmail || defaultEmail || '');

  const [challengeId, setChallengeId] = useState('');
  const [maskedEmailTarget, setMaskedEmailTarget] = useState('');
  const [emailOtp, setEmailOtp] = useState('');

  const [currentPasswordForTargets, setCurrentPasswordForTargets] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');

  async function handleInitialSetup(e) {
    e.preventDefault();
    setError('');
    setInfo('');
    if (newPassword !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }
    setBusy(true);
    try {
      const res = await setupPrivatePassword({
        newPassword,
        recoveryEmail,
      });
      setNewPassword('');
      setConfirmPassword('');
      setInfo('Private password saved in SQLite! Future password changes now require Email OTP.');
      if (onSuccess) await onSuccess(res, true);
    } catch (err) {
      setError(err.message || 'Could not save private password.');
    } finally {
      setBusy(false);
    }
  }

  async function handleRequestOtp() {
    setError('');
    setInfo('');
    setBusy(true);
    try {
      const res = await requestPasswordOtp();
      setChallengeId(res.challengeId);
      setMaskedEmailTarget(res.maskedEmail || '');
      const consoleNote = res.delivery?.usedDevConsole
        ? ' (Dev console mode active — check server terminal for the OTP.)'
        : '';
      setInfo(`6-digit OTP sent to ${res.maskedEmail}.${consoleNote}`);
    } catch (err) {
      setError(err.message || 'Failed to send Email OTP.');
    } finally {
      setBusy(false);
    }
  }

  async function handleVerifyOtpAndChange(e) {
    e.preventDefault();
    setError('');
    setInfo('');
    if (newPassword !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }
    setBusy(true);
    try {
      const res = await changePasswordWithOtp({
        challengeId,
        emailOtp,
        newPassword,
      });
      setChallengeId('');
      setEmailOtp('');
      setNewPassword('');
      setConfirmPassword('');
      setInfo('Password updated via Email OTP! All previous sessions were invalidated.');
      if (onSuccess) await onSuccess(res, true);
    } catch (err) {
      setError(err.message || 'Email OTP verification failed.');
    } finally {
      setBusy(false);
    }
  }

  async function handleUpdateTargets(e) {
    e.preventDefault();
    setError('');
    setInfo('');
    setBusy(true);
    try {
      const res = await updateRecoveryTargets({
        currentPassword: currentPasswordForTargets,
        recoveryEmail,
      });
      setCurrentPasswordForTargets('');
      setInfo('OTP recovery email updated.');
      if (onSuccess) await onSuccess(res, false);
    } catch (err) {
      setError(err.message || 'Could not update recovery email.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      {error && <div className="cc-alert error">{error}</div>}
      {info && <div className="cc-alert success">{info}</div>}

      <div className="cc-panel" style={{ background: 'var(--bg-elevated)', padding: 14 }}>
        <div className="cc-panel-title">
          <span>Email OTP Status</span>
          <FiShield size={14} />
        </div>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <span className={`cc-badge ${providers.emailProvider ? 'featured' : 'draft'}`}>
            <FiMail size={12} /> Email: {providers.emailProvider || 'Not configured (.env)'}
          </span>
          {providers.devConsoleAllowed && <span className="cc-badge">Dev Console Fallback ON</span>}
        </div>
        {!providers.emailProvider && (
          <p style={{ fontSize: '0.78rem', color: 'var(--text-secondary)', marginTop: 8 }}>
            Configure <code>RESEND_API_KEY</code> (or <code>BREVO_API_KEY</code>) in <code>.env</code> for live Email
            OTP delivery.
          </p>
        )}
      </div>

      {!hasCustomPassword && isAdmin && mode === 'tab' ? (
        <form onSubmit={handleInitialSetup} className="cc-panel" style={{ background: 'var(--bg-elevated)', padding: 16 }}>
          <div className="cc-panel-title">
            <span>Set Your Private Password (First-Time Setup)</span>
            <FiKey size={14} />
          </div>
          <p style={{ fontSize: '0.84rem', color: 'var(--text-secondary)', marginBottom: 12 }}>
            Your current dev password stays active until you save a private password here. Once saved, it persists
            permanently in SQLite and every future password change requires <strong>Email OTP</strong>.
          </p>

          <div className="cc-form">
            <div>
              <label className="cc-field-label">OTP EMAIL ADDRESS *</label>
              <input
                type="email"
                required
                className="cc-input"
                value={recoveryEmail}
                onChange={(e) => setRecoveryEmail(e.target.value)}
                placeholder="vimaleshbalachandran@gmail.com"
              />
            </div>

            <div className="cc-form-row">
              <div>
                <label className="cc-field-label">NEW PRIVATE PASSWORD (MIN 8 CHARS) *</label>
                <input
                  type="password"
                  required
                  minLength={8}
                  className="cc-input"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                />
              </div>
              <div>
                <label className="cc-field-label">CONFIRM PRIVATE PASSWORD *</label>
                <input
                  type="password"
                  required
                  minLength={8}
                  className="cc-input"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                />
              </div>
            </div>

            <div>
              <button type="submit" className="cc-btn cc-btn-primary" disabled={busy}>
                <FiCheck size={14} />
                <span>{busy ? 'Saving...' : 'Save Private Password & Lock Dev Default'}</span>
              </button>
            </div>
          </div>
        </form>
      ) : (
        <div className="cc-panel" style={{ background: 'var(--bg-elevated)', padding: 16 }}>
          <div className="cc-panel-title">
            <span>Change Password via Email OTP</span>
            <FiKey size={14} />
          </div>
          <p style={{ fontSize: '0.84rem', color: 'var(--text-secondary)', marginBottom: 12 }}>
            Registered email: <strong className="mono">{security?.maskedEmail || 'Not set'}</strong>.
          </p>

          <div style={{ marginBottom: 14 }}>
            <button type="button" className="cc-btn cc-btn-primary" disabled={busy} onClick={handleRequestOtp}>
              {busy ? 'Sending...' : challengeId ? 'Resend Email OTP' : 'Send OTP to Email'}
            </button>
          </div>

          {challengeId && (
            <form onSubmit={handleVerifyOtpAndChange} className="cc-form">
              <div>
                <label className="cc-field-label">EMAIL OTP ({maskedEmailTarget}) *</label>
                <input
                  required
                  inputMode="numeric"
                  className="cc-input mono"
                  value={emailOtp}
                  onChange={(e) => setEmailOtp(e.target.value)}
                  placeholder="6-digit Email OTP"
                />
              </div>

              <div className="cc-form-row">
                <div>
                  <label className="cc-field-label">NEW PRIVATE PASSWORD *</label>
                  <input
                    type="password"
                    required
                    minLength={8}
                    className="cc-input"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                  />
                </div>
                <div>
                  <label className="cc-field-label">CONFIRM PASSWORD *</label>
                  <input
                    type="password"
                    required
                    minLength={8}
                    className="cc-input"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                  />
                </div>
              </div>

              <div>
                <button type="submit" className="cc-btn cc-btn-primary" disabled={busy}>
                  <FiCheck size={14} /> Verify Email OTP & Change Password
                </button>
              </div>
            </form>
          )}
        </div>
      )}

      {isAdmin && hasCustomPassword && mode === 'tab' && (
        <form onSubmit={handleUpdateTargets} className="cc-panel" style={{ background: 'var(--bg-elevated)', padding: 16 }}>
          <div className="cc-panel-title">Update Registered OTP Email</div>
          <div className="cc-form">
            <div className="cc-form-row">
              <div>
                <label className="cc-field-label">OTP EMAIL ADDRESS</label>
                <input
                  type="email"
                  required
                  className="cc-input"
                  value={recoveryEmail}
                  onChange={(e) => setRecoveryEmail(e.target.value)}
                />
              </div>
              <div>
                <label className="cc-field-label">CONFIRM WITH CURRENT PASSWORD *</label>
                <input
                  type="password"
                  required
                  className="cc-input"
                  value={currentPasswordForTargets}
                  onChange={(e) => setCurrentPasswordForTargets(e.target.value)}
                />
              </div>
            </div>
            <div>
              <button type="submit" className="cc-btn" disabled={busy}>
                Save Recovery Email
              </button>
            </div>
          </div>
        </form>
      )}
    </div>
  );
}
