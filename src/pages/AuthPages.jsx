import { useState } from 'react';
import { Button, Card, Field, Input, MessageBar, MessageBarBody, MessageBarTitle, Title2 } from '@fluentui/react-components';
import { ArrowLeftRegular, ShieldCheckmarkRegular } from '@fluentui/react-icons';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../components/AuthProvider.jsx';

function AuthLayout({ children, eyebrow, title, description }) {
  return <main className="auth-page">
    <Link className="auth-brand" to="/"><span className="brand-mark">R</span><span className="brand-name">RESQNET <span>AI</span></span></Link>
    <section className="auth-panel">
      <div className="auth-icon"><ShieldCheckmarkRegular fontSize={24} /></div>
      <div className="eyebrow">{eyebrow}</div>
      <Title2>{title}</Title2>
      <p className="page-description">{description}</p>
      {children}
    </section>
    <span className="auth-footnote">Sign-in requires the external identity API.</span>
  </main>;
}

export function LoginPage() {
  const { user, ready, login } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  if (ready && user) return <Navigate to={location.state?.from || '/'} replace />;

  async function submit(event) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setError('');
    setBusy(true);
    try {
      await login({ email: String(form.get('email')), password: String(form.get('password')) });
      navigate(location.state?.from || '/', { replace: true });
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Unable to sign in.');
    } finally {
      setBusy(false);
    }
  }

  return <AuthLayout eyebrow="Operator access" title="Sign in to RESQNET" description="Access your response workspace and coordination tools.">
    {error && <MessageBar intent="error"><MessageBarBody><MessageBarTitle>Sign-in failed</MessageBarTitle>{error}</MessageBarBody></MessageBar>}
    <form className="auth-form" onSubmit={submit}>
      <Field label="Email address" required><Input name="email" type="email" autoComplete="email" required /></Field>
      <Field label="Password" required><Input name="password" type="password" autoComplete="current-password" required /></Field>
      <Button appearance="primary" type="submit" disabled={busy}>{busy ? 'Signing in…' : 'Sign in to response workspace'}</Button>
    </form>
    <DividerLabel />
    <Button appearance="secondary" onClick={() => navigate('/register')}>Create account</Button>
  </AuthLayout>;
}

export function CreateAccountPage() {
  const { user, ready, createAccount } = useAuth();
  const navigate = useNavigate();
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  if (ready && user) return <Navigate to="/" replace />;

  async function submit(event) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const name = String(form.get('name')).trim();
    const email = String(form.get('email')).trim();
    const password = String(form.get('password'));
    const confirmation = String(form.get('confirmation'));
    if (name.length < 2) return setError('Enter your full name.');
    if (password.length < 8) return setError('Use at least 8 characters for your password.');
    if (password !== confirmation) return setError('The passwords do not match.');
    setError('');
    setBusy(true);
    try {
      await createAccount({ name, email, password });
      navigate('/', { replace: true });
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Unable to create the account.');
    } finally {
      setBusy(false);
    }
  }

  return <AuthLayout eyebrow="Community access" title="Create your account" description="Create an account to follow incident reports.">
    {error && <MessageBar intent="error"><MessageBarBody><MessageBarTitle>Account details need attention</MessageBarTitle>{error}</MessageBarBody></MessageBar>}
    <form className="auth-form" onSubmit={submit}>
      <Field label="Full name" required><Input name="name" autoComplete="name" required /></Field>
      <Field label="Email address" required><Input name="email" type="email" autoComplete="email" required /></Field>
      <Field label="Password" required validationState="warning" validationMessage="Use at least 8 characters."><Input name="password" type="password" autoComplete="new-password" minLength={8} required /></Field>
      <Field label="Confirm password" required><Input name="confirmation" type="password" autoComplete="new-password" required /></Field>
      <Button appearance="primary" type="submit" disabled={busy}>{busy ? 'Creating account…' : 'Create RESQNET account'}</Button>
    </form>
    <Button appearance="subtle" icon={<ArrowLeftRegular />} onClick={() => navigate('/login')}>Back to sign in</Button>
  </AuthLayout>;
}

function DividerLabel() {
  return <div className="auth-divider"><span />or<span /></div>;
}