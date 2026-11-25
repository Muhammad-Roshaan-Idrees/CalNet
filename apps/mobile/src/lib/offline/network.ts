import { addNetworkStateListener, getNetworkStateAsync, type NetworkState } from 'expo-network';

/** True unless the device definitely has no connection (unknown counts as online). */
export function isOnline(state: Pick<NetworkState, 'isConnected'> | null | undefined): boolean {
  return state?.isConnected !== false;
}

export async function checkOnline(): Promise<boolean> {
  try {
    return isOnline(await getNetworkStateAsync());
  } catch {
    return true;
  }
}

/** Calls `onChange(isOnline)` whenever connectivity changes. */
export function subscribeToConnectivity(onChange: (online: boolean) => void): () => void {
  const subscription = addNetworkStateListener((state) => onChange(isOnline(state)));
  return () => subscription.remove();
}
