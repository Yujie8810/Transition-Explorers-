import { router } from 'expo-router';
import { AppButton } from '../../components/AppButton';
import { Screen } from '../../components/Screen';
import { Text } from '../../components/Typography';
import { circleActivitySections } from './circleActivity';
import { useNetwork } from './NetworkProvider';
import { styles } from './styles';
import { useCircleSync } from './useCircleSync';

export default function InboxScreen() {
  const network = useNetwork();
  const { syncError } = useCircleSync();

  return <Screen title="Inbox">
    {!network.ready ? (
      <>
        <Text accessibilityRole={network.loadError ? 'alert' : undefined}
          style={network.loadError ? styles.error : styles.body}>
          {network.loadError || 'Loading your inbox…'}
        </Text>
        {network.loadError ? <AppButton label="Retry" onPress={network.reload} /> : null}
      </>
    ) : (
      <>
        {circleActivitySections(network).map(({ id, label, count, href }) => (
          <AppButton key={id} variant="secondary" label={`${label} (${count})`}
            onPress={() => router.push(href)} />
        ))}
        {syncError ? <Text accessibilityRole="alert" style={styles.error}>Inbox could not refresh. Counts may be out of date.</Text> : null}
      </>
    )}
  </Screen>;
}
