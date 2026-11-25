import { TabPlaceholderScreen } from '@/features/app-shell/screens/TabPlaceholderScreen';

export default function ProfileTab() {
  return (
    <TabPlaceholderScreen
      title="Profile"
      icon="person"
      message="Your profile, targets and account settings will live here."
      hasSignOut
    />
  );
}
