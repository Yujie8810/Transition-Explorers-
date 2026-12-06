import { Text } from '../../components/Typography';
import { useState } from 'react';
import { Keyboard } from 'react-native';
import { createURL } from 'expo-linking';
import { getRecoveryClient } from '../../lib/supabase';
import { Link } from 'expo-router';
import { Screen } from '../../components/Screen';
import { AppButton } from '../../components/AppButton';
import { useAuth } from './AuthProvider';
import { normalizeEmail, validEmail } from './accountStore';
import { AuthField, authStyles } from './ui';

export default function LoginScreen() {
  const { signIn, busy } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [recovering, setRecovering] = useState(false);
  const [sending, setSending] = useState(false);
  const [resetSent, setResetSent] = useState(false);
  const sendReset = async () => {
    if (sending) return;
    const address = normalizeEmail(email);
    if (!validEmail(address)) { setError('Enter a valid email address.'); return; }
    setSending(true); setError(''); setResetSent(false);
    try {
      const { error: failure } = await getRecoveryClient().auth.resetPasswordForEmail(address, {
        redirectTo: createURL('reset-password'),
      });
      if (failure) throw failure;
      setResetSent(true);
    } catch { setError('Could not request a reset link. Try again in a moment.'); }
    finally { setSending(false); }
  };
  const toggleRecovery = () => { setRecovering(!recovering); setError(''); setResetSent(false); };

  const submit = async () => {
    if (busy) return;
    if (!validEmail(normalizeEmail(email))) { setError('Enter a valid email address.'); return; }
    if (!password) { setError('Enter your password.'); return; }
    Keyboard.dismiss(); setError('');
    try { await signIn(email, password); }
    catch (cause) { setError(cause instanceof Error ? cause.message : 'We could not log you in. Please try again.'); }
  };
  return <Screen title={recovering ? 'Reset your password' : 'Welcome back'} subtitle={recovering ? 'Enter the email address you use for Career Commons.' : 'Find advice and support for your next step.'}>
    <AuthField label="Email" value={email} onChangeText={value => { setEmail(value); setError(''); setResetSent(false); }}
      keyboardType="email-address" autoCapitalize="none" autoCorrect={false} autoComplete="email"
      maxLength={254} editable={!busy && !sending} returnKeyType={recovering ? 'go' : 'next'}
      onSubmitEditing={recovering ? () => void sendReset() : undefined} />
    {!recovering ? <AuthField label="Password" value={password} onChangeText={value => { setPassword(value); setError(''); }}
      secureTextEntry autoCapitalize="none" autoCorrect={false} autoComplete="current-password"
      editable={!busy} returnKeyType="go" onSubmitEditing={() => void submit()} /> : null}
    {error ? <Text style={authStyles.error} accessibilityRole="alert">{error}</Text> : null}
    {recovering ? <>
      {resetSent ? <Text accessibilityLiveRegion="polite">If that email is associated with an account, a reset link will arrive. Open it in this browser or app.</Text> : null}
      <AppButton label={sending ? 'Requesting…' : 'Email me a reset link'} disabled={sending} onPress={() => void sendReset()} />
      <AppButton label="Back to log in" variant="secondary" disabled={sending} onPress={toggleRecovery} />
    </> : <>
      <AppButton label={busy ? 'Logging in…' : 'Log in'} disabled={busy} onPress={() => void submit()} />
      <AppButton label="Forgot password?" variant="secondary" disabled={busy} onPress={toggleRecovery} />
    </>}
    {!busy && !recovering ? <Link href="/signup" asChild><Text style={authStyles.link}>New here? Create an account</Text></Link> : null}
  </Screen>;
}
