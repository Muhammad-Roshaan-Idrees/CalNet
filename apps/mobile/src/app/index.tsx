import { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { StatusText } from '@/components/status-text';
import { api } from '@/services/api';

export default function HomeScreen() {
  const [ok, setOk] = useState<boolean | null>(null);

  useEffect(() => {
    api
      .health()
      .then(() => setOk(true))
      .catch(() => setOk(false));
  }, []);

  return (
    <View style={styles.container}>
      <Text style={styles.title}>CalNet</Text>
      <StatusText ok={ok} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 8 },
  title: { fontSize: 28, fontWeight: '700' },
});
