import { Text, TextInput } from '../../components/Typography';
import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { Screen } from '../../components/Screen';
import { AppButton } from '../../components/AppButton';
import { usePeople } from '../people/PeopleProvider';
import { CheckIn } from '../../types';
import { useNetwork } from './NetworkProvider';
import { styles } from './styles';

const dateKey = (date: Date) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
const timeKey = (date: Date) => `${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`;
const slots = ['09:00', '10:00', '12:00', '14:00', '16:00', '18:00'];
function nextSlot(now: Date) {
  const today = dateKey(now);
  const time = slots.find(slot => new Date(`${today}T${slot}:00`).getTime() > now.getTime());
  if (time) return { date: today, time };
  const tomorrow = new Date(now);
  tomorrow.setDate(now.getDate() + 1);
  return { date: dateKey(tomorrow), time: slots[0] };
}
const first = (value: string | string[] | undefined) => Array.isArray(value) ? value[0] : value;
function Choice({ label, selected, onPress, disabled = false }: { label: string; selected: boolean; onPress: () => void; disabled?: boolean }) {
  return <Pressable accessibilityRole="radio" aria-checked={selected} aria-disabled={disabled} accessibilityState={{ checked: selected, disabled }} disabled={disabled} onPress={onPress} style={[styles.choice, selected && styles.selected, disabled && { opacity: 0.5 }]}>
    <Text style={styles.label}>{label}</Text>
  </Pressable>;
}

export default function CheckInScreen() {
  const { ready: peopleReady, loadError: peopleError, reload: reloadPeople } = usePeople();
  const network = useNetwork();
  const params = useLocalSearchParams<{ guideId?: string | string[]; checkInId?: string | string[]; fromGuidance?: string }>();
  if (!network.ready) return <Screen title="Plan a check-in">
    <Text style={styles.body}>{network.loadError || 'Loading your circle…'}</Text>
    {network.loadError ? <AppButton label="Retry" onPress={network.reload} /> : null}
  </Screen>;
  if (!peopleReady && network.contactIds.some(id => id.includes('-'))) return <Screen title="Plan a check-in">
    <Text style={styles.body}>{peopleError || 'Loading your contacts…'}</Text>
    {peopleError ? <AppButton label="Retry profiles" onPress={reloadPeople} /> : null}
  </Screen>;
  const id = first(params.checkInId);
  const existing = network.checkIns.find((item) => item.id === id);
  if (id && (!existing || existing.status === 'cancelled')) return <Screen title="Check-in unavailable"><Text style={styles.body}>This check-in no longer exists.</Text><AppButton label="Your Circle" onPress={() => router.replace('/network')} /></Screen>;
  return <CheckInForm key={id ?? first(params.guideId) ?? 'new'} existing={existing} initialGuideId={first(params.guideId)} fromGuidance={params.fromGuidance === '1'} />;
}

function CheckInForm({ existing, initialGuideId, fromGuidance }: { existing?: CheckIn; initialGuideId?: string; fromGuidance: boolean }) {
  const network = useNetwork();
  const { guides } = usePeople();
  const contacts = guides.filter((guide) => network.contactIds.includes(guide.id));
  const [guideId, setGuideId] = useState(existing?.guideId ?? initialGuideId ?? contacts[0]?.id ?? '');
  const [topic, setTopic] = useState(existing?.topic ?? '');
  const [duration, setDuration] = useState<15 | 30>(existing?.durationMinutes ?? 15);
  const [initial] = useState(() => existing
    ? { date: dateKey(new Date(existing.startsAt)), time: timeKey(new Date(existing.startsAt)) }
    : nextSlot(new Date()));
  const [date, setDate] = useState(initial.date);
  const [time, setTime] = useState(initial.time);
  const [error, setError] = useState('');
  const [fieldError, setFieldError] = useState<{ field: 'contact' | 'topic' | 'time'; message: string } | null>(null);
  const [review, setReview] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState<CheckIn | null>(null);
  const guide = contacts.find((contact) => contact.id === guideId);
  const days = Array.from({ length: 7 }, (_, index) => {
    const day = new Date(); day.setDate(day.getDate() + index); return day;
  });
  const startsAt = new Date(`${date}T${time}:00`);
  const validate = (): typeof fieldError => {
    if (!guide) return { field: 'contact', message: 'Select a contact from your circle.' };
    if (!topic.trim()) return { field: 'topic', message: 'Enter a topic for your check-in.' };
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !/^([01]\d|2[0-3]):[0-5]\d$/.test(time)
      || !Number.isFinite(startsAt.getTime()) || dateKey(startsAt) !== date || timeKey(startsAt) !== time) return { field: 'time', message: 'Enter a valid date (YYYY-MM-DD) and time (HH:mm).' };
    if (startsAt.getTime() <= Date.now()) return { field: 'time', message: 'Choose a future date and time.' };
    return null;
  };
  const save = async () => {
    const problem = validate();
    if (problem) { setFieldError(problem); setReview(false); return; }
    setSaving(true); setError('');
    try {
      const result = await network.saveCheckIn({ guideId, topic, durationMinutes: duration, startsAt: startsAt.toISOString() }, existing?.id);
      setSaved(result);
    } catch (cause) { setError(cause instanceof Error ? cause.message : 'Could not save. Please try again.'); }
    finally { setSaving(false); }
  };
  if (saved) return <Screen title={saved.delivered && saved.status === 'pending' ? 'Invitation sent' : 'Check-in saved'}
    subtitle={saved.delivered ? saved.status === 'pending'
      ? 'The graduate can accept or decline. Their decision will appear in Your Circle.'
      : `Invitation status: ${saved.status}. Find your check-in in Your Circle.`
      : 'Find your personal plan in Your Circle.'}>
    <View style={styles.card}><Text style={styles.title}>{saved.topic}</Text><Text style={styles.body}>{guides.find(contact => contact.id === saved.guideId)?.name ?? 'Your contact'}</Text>
      <Text style={styles.body}>{new Date(saved.startsAt).toLocaleString()} · {saved.durationMinutes} minutes</Text></View>
    <AppButton label="View check-in" onPress={() => router.replace({ pathname: '/network/check-ins', params: { checkIn: saved.id } })} />
  </Screen>;
  if (!contacts.length) return <Screen title="Plan a check-in"><Text style={styles.body}>Add a graduate to your circle before scheduling a check-in.</Text><AppButton label="Find people" onPress={() => router.push('/people')} /></Screen>;
  return <Screen title={review ? 'Review your check-in' : existing ? 'Edit check-in' : 'Plan a check-in'} subtitle="Make time to connect. Choose a topic and a time that works for you.">
    {review ? <>
      <View style={styles.card}><Text style={styles.title}>{topic.trim()}</Text><Text style={styles.label}>{guide?.name}</Text>
        <Text style={styles.body}>{startsAt.toLocaleString()} · {duration} minutes</Text>
        <Text style={styles.body}>Time zone: {Intl.DateTimeFormat().resolvedOptions().timeZone}</Text></View>
      {guide?.listed !== undefined ? <Text style={styles.body}>This time will be sent as an invitation. Editing a sent invitation asks the graduate to accept the new details.</Text> : null}
      {error ? <Text accessibilityRole="alert" style={styles.error}>{error}</Text> : null}
      {guide?.listed === undefined ? <Text style={styles.body}>This plan is private. Demo graduates cannot receive invitations.</Text> : null}
      <AppButton label={saving ? 'Saving…' : guide?.listed !== undefined ? 'Send invitation' : 'Save personal plan'} disabled={saving} onPress={() => void save()} />
      <AppButton variant="secondary" label="Edit details" disabled={saving} onPress={() => { setReview(false); setError(''); }} />
    </> : <>
      <Text style={styles.label}>Contact</Text>
      {existing ? <View style={styles.card}>
        <Text style={styles.label}>{guide?.name ?? 'Unavailable contact'}</Text>
        <Text style={styles.body}>To choose a different contact, create a new check-in.</Text>
      </View> : <View style={styles.row}>{contacts.map((contact) => <Choice key={contact.id} label={`${contact.name} · ${contact.role}${contact.listed === undefined ? ' · Demo' : ''}`} selected={guideId === contact.id} onPress={() => { setGuideId(contact.id); setFieldError(null); }} />)}</View>}
      {fieldError?.field === 'contact' ? <Text style={styles.error}>{fieldError.message}</Text> : null}
      <Text style={styles.body}>{guide?.listed !== undefined ? `Confirming will send an invitation to ${guide.name}.` : 'This is a personal plan with a demo graduate.'}</Text>
      <Text style={styles.label}>Topic</Text>
      <TextInput style={styles.input} value={topic} onChangeText={value => { setTopic(value); setFieldError(null); }} placeholder="What would you like to talk about?" accessibilityLabel="Check-in topic" maxLength={200} />
      {fieldError?.field === 'topic' ? <Text style={styles.error}>{fieldError.message}</Text> : null}
      <Text style={styles.label}>Duration</Text>
      <View style={styles.row}>{([15, 30] as const).map((minutes) => <Choice key={minutes} label={`${minutes} minutes`} selected={duration === minutes} onPress={() => setDuration(minutes)} />)}</View>
      <Text style={styles.label}>Date</Text>
      <View style={styles.row}>{days.map((day) => <Choice key={dateKey(day)} label={day.toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' })} selected={date === dateKey(day)} onPress={() => { setDate(dateKey(day)); setFieldError(null); }} />)}</View>
      <TextInput style={styles.input} value={date} onChangeText={value => { setDate(value); setFieldError(null); }} placeholder="YYYY-MM-DD" accessibilityLabel="Check-in date, YYYY-MM-DD" autoCapitalize="none" />
      <Text style={styles.label}>Time</Text>
      <Text style={styles.body}>Suggested times, not confirmed availability. Real contacts can accept or decline your invitation.</Text>
      <View style={styles.row}>{slots.map((slot) => <Choice key={slot} label={slot} selected={time === slot} disabled={new Date(`${date}T${slot}:00`).getTime() <= Date.now()} onPress={() => { setTime(slot); setFieldError(null); }} />)}</View>
      <TextInput style={styles.input} value={time} onChangeText={value => { setTime(value); setFieldError(null); }} placeholder="HH:mm (24-hour time)" accessibilityLabel="Check-in time, HH:mm in 24-hour time" autoCapitalize="none" />
      <Text style={styles.body}>Time zone: {Intl.DateTimeFormat().resolvedOptions().timeZone}</Text>
      {fieldError ? <Text accessibilityRole="alert" style={styles.error}>{fieldError.message}</Text> : null}
      <AppButton label="Review check-in" onPress={() => { const problem = validate(); setFieldError(problem); if (!problem) { setError(''); setReview(true); } }} />
    </>}
    <AppButton variant="secondary" label={fromGuidance ? 'Back to guidance draft' : 'Back to Your Circle'} disabled={saving} onPress={() => fromGuidance && router.canGoBack() ? router.back() : router.replace('/network')} />
  </Screen>;
}
