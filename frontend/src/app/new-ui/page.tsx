'use client';

import React, { Suspense } from 'react';
import AppNew from '@/components/AppNew';
import { NavTabId } from '@/components/TopbarNew';
import { useSearchParams } from 'next/navigation';

function NewUIContent() {
  const searchParams = useSearchParams();
  const tabParam = searchParams.get('tab') as NavTabId | null;
  const initialTab: NavTabId = (tabParam && ['home', 'qa', 'architecture', 'correction', 'console'].includes(tabParam))
    ? tabParam
    : 'home';

  return <AppNew key={initialTab} initialTab={initialTab} />;
}

export default function NewUIPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#0a0f1e] flex items-center justify-center text-cyan-400">Loading New UI...</div>}>
      <NewUIContent />
    </Suspense>
  );
}
