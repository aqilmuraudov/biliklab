import { Redirect } from 'expo-router';
import { ROUTES } from '../../src/lib/routes';

/**
 * Qeydiyyat ayrı addım deyil: hesab onboarding-in son addımında yaradılır.
 * Bu marşrut köhnə keçidləri təhlükəsiz şəkildə onboarding-ə yönləndirir.
 */
export default function RegisterScreen() {
  return <Redirect href={ROUTES.onboarding} />;
}
