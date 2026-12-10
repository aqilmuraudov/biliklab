import { Redirect } from 'expo-router';
import { ROUTES } from '../src/lib/routes';
import { useAppStore } from '../src/store/useAppStore';
import { StudentOnboarding } from './(onboarding)';

export default function ProfileSetupScreen() {
  const ready = useAppStore((state) => state.hasHydrated);
  const token = useAppStore((state) => state.accessToken);
  const profile = useAppStore((state) => state.user);
  if (!ready) return null;
  if (!token) return <Redirect href={ROUTES.login} />;
  if (!profile.profileSetupRequired) return <Redirect href={ROUTES.today} />;
  return <StudentOnboarding key={profile.id} googleSetup />;
}
