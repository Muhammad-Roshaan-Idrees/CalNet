import { Text } from 'react-native';

interface Props {
  ok: boolean | null;
}

export function StatusText({ ok }: Props) {
  const label = ok === null ? 'Checking API…' : ok ? 'API online' : 'API offline';
  return <Text>{label}</Text>;
}
