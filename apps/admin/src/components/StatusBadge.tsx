interface Props {
  ok: boolean | null;
}

export function StatusBadge({ ok }: Props) {
  const label = ok === null ? 'Checking…' : ok ? 'API online' : 'API offline';
  return <span>{label}</span>;
}
