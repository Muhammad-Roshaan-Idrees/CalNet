import { TabPlaceholderScreen } from '@/features/app-shell/screens/TabPlaceholderScreen';

export default function TodayTab() {
  return (
    <TabPlaceholderScreen
      title="Today"
      icon="home"
      message="Your daily calories, workout and next consultation will appear here."
    />
  );
}
