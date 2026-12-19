'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';

// A group notification goes out in the background: reload every 3 seconds to show how far it got.
export function RefreshWhileSending() {
  const router = useRouter();
  useEffect(() => {
    const t = setInterval(() => {
      if (document.visibilityState === 'visible') router.refresh();
    }, 3000);
    return () => clearInterval(t);
  }, [router]);
  return null;
}
