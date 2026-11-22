import { useEffect, useState } from 'react';

import { StatusBadge } from '../components/StatusBadge';
import { api } from '../services/api';

export function DashboardPage() {
  const [ok, setOk] = useState<boolean | null>(null);

  useEffect(() => {
    api
      .health()
      .then(() => setOk(true))
      .catch(() => setOk(false));
  }, []);

  return (
    <main>
      <h1>CalNet Admin</h1>
      <StatusBadge ok={ok} />
    </main>
  );
}
