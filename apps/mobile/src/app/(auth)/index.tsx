import { Redirect } from 'expo-router';

/**
 * The app opens at `/`. While signed out, send it to the welcome screen so the
 * root URL always resolves to a real route.
 */
export default function AuthIndex() {
  return <Redirect href="/welcome" />;
}
