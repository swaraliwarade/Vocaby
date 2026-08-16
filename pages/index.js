import { useEffect } from 'react';
import { useRouter } from 'next/router';
import Onboarding from '@/components/Onboarding';
import { useVocaby } from '@/lib/useVocaby';

export default function Index() {
  const { state, loading, saveProfile } = useVocaby();
  const router = useRouter();

  useEffect(() => {
    if (!loading && state && state.profile && state.profile.onboarded) {
      router.replace('/home');
    }
  }, [loading, state, router]);

  if (loading) return null;
  if (state && state.profile && state.profile.onboarded) return null; // redirecting

  return <Onboarding saveProfile={saveProfile} />;
}
