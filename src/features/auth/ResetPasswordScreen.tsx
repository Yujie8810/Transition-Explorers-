import { useEffect, useRef, useState } from 'react';
import { router, useLocalSearchParams } from 'expo-router';
import { Text } from '../../components/Typography';
import { Screen } from '../../components/Screen';
import { AppButton } from '../../components/AppButton';
import { getRecoveryClient } from '../../lib/supabase';
import { AuthField, authStyles } from './ui';

async function verifyRecovery(code: string, flowId?: string) {
  const client = getRecoveryClient();
  let isRecovery = false;
  const { data: { subscription } } = client.auth.onAuthStateChange(event => {
    if (event === 'PASSWORD_RECOVERY') isRecovery = true;
  });
  try {
    const { error } = await client.auth.exchangeCodeForSession(code, flowId ? { flowId } : undefined);
    if (error || !isRecovery) throw new Error('Invalid recovery session.');
  } finally {
    subscription.unsubscribe();
  }
}

export default function ResetPasswordScreen() {
  const { code, sb_flow_id: flowId } = useLocalSearchParams<{ code?: string; sb_flow_id?: string }>();
  const verification = useRef<{ code: string; result: Promise<void> }>(undefined);
  const [status, setStatus] = useState<'checking' | 'ready' | 'invalid' | 'done'>('checking');
  const [password, setPassword] = useState('');
  const [confirmation, setConfirmation] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (typeof code !== 'string' || !code) { setStatus('invalid'); return; }
    let active = true;
    setStatus('checking');
    if (verification.current?.code !== code) verification.current = { code, result: verifyRecovery(code, flowId) };
    verification.current.result.then(
      () => { if (active) setStatus('ready'); },
      () => { if (active) setStatus('invalid'); },
    );
    return () => { active = false; };
  }, [code, flowId]);

  const save = async () => {
    if (busy || status !== 'ready') return;
    if (password.length < 8) { setError('Use a password with at least 8 characters.'); return; }
    if (password !== confirmation) { setError('The passwords must match.'); return; }
    setBusy(true); setError('');
    try {
      const client = getRecoveryClient();
      const { error: failure } = await client.auth.updateUser({ password });
      if (failure) throw failure;
      setPassword(''); setConfirmation(''); setStatus('done');
      await client.auth.signOut({ scope: 'local' });
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not update your password. Try again.');
    } finally { setBusy(false); }
  };

  return <Screen title={status === 'done' ? 'Password updated' : 'Reset your password'}>
    {status === 'checking' ? <Text>Checking your reset link…</Text> : null}
    {status === 'invalid' ? <Text accessibilityRole="alert">Request a fresh reset link and open it on the same browser or device.</Text> : null}
    {status === 'done' ? <Text>You can now log in with your new password.</Text> : null}
    {status === 'ready' ? <>
      <AuthField label="New password" value={password} onChangeText={setPassword} editable={!busy}
        secureTextEntry autoComplete="new-password" autoCapitalize="none" />
      <AuthField label="Confirm new password" value={confirmation} onChangeText={setConfirmation} editable={!busy}
        secureTextEntry autoComplete="new-password" autoCapitalize="none" />
      {error ? <Text accessibilityRole="alert" style={authStyles.error}>{error}</Text> : null}
      <AppButton label={busy ? 'Updating…' : 'Update password'} disabled={busy} onPress={() => void save()} />
    </> : null}
    {status === 'invalid' || status === 'done' ? <AppButton label="Continue to Career Commons" onPress={() => router.replace('/')} /> : null}
  </Screen>;
}
