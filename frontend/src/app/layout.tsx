import React from 'react';
import type { Metadata } from 'next';
import '../styles/index.css';

export const metadata: Metadata = {
  title: 'Healthcare RAG | Hallucination Detection & Adaptive Correction',
  description: 'An Evidence-Grounded AI System for Reliable Healthcare Question Answering using Dynamic Bayesian Networks.',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className="dark">
      <body className="bg-[#0a0f1e] text-gray-100 antialiased selection:bg-cyan-500 selection:text-black min-h-screen">
        {children}
      </body>
    </html>
  );
}
