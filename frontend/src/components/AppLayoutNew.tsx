'use client';

import React from 'react';
import TopbarNew, { NavTabId } from './TopbarNew';
import DisclaimerBanner from './DisclaimerBanner';

interface AppLayoutNewProps {
  children: React.ReactNode;
  activeTab?: string;
  onSelectTab?: (tabId: NavTabId) => void;
}

export default function AppLayoutNew({
  children,
  activeTab,
  onSelectTab,
}: AppLayoutNewProps) {
  return (
    <div className="min-h-screen flex flex-col bg-[#0a0f1e] text-white selection:bg-cyan-500 selection:text-black">
      <DisclaimerBanner />
      <TopbarNew activeTab={activeTab} onSelectTab={onSelectTab} />
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {children}
      </main>
      <footer className="border-t border-[#1e2d45] py-6 px-4 text-center text-xs text-gray-500 bg-[#070b16]">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-3">
          <div>
            <strong className="text-gray-400">
              Evidence-Grounded Retrieval-Augmented Generation for Healthcare
            </strong>
            <p className="text-[11px] text-gray-500 mt-0.5">
              Clinical Guidelines RAG Engine • Dynamic Bayesian Network & Adaptive Correction
            </p>
          </div>
          <div className="text-[11px] text-gray-500">
            Based on ADA / ACC / AHA / GINA / WHO Clinical Practice Guidelines
          </div>
        </div>
      </footer>
    </div>
  );
}
