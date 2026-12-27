'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  SparklesIcon,
  ShieldCheckIcon,
  CpuChipIcon,
  ArrowPathIcon,
  AcademicCapIcon,
  ChartBarIcon,
  CommandLineIcon,
} from '@heroicons/react/24/outline';
import { api } from '@/lib/api';

const navItems = [
  { name: 'Home', href: '/', icon: SparklesIcon },
  { name: 'Healthcare QA', href: '/healthcare-qa-demo', icon: ShieldCheckIcon },
  { name: 'Architecture', href: '/system-architecture', icon: CpuChipIcon },
  { name: 'DBN Risk', href: '/dbn-risk', icon: ChartBarIcon },
  { name: 'Adaptive Correction', href: '/adaptive-correction', icon: ArrowPathIcon },
  { name: 'Research', href: '/research', icon: AcademicCapIcon },
  { name: 'Evaluation', href: '/evaluation', icon: ChartBarIcon },
  { name: 'Console', href: '/research-console', icon: CommandLineIcon },
];

export default function Topbar() {
  const pathname = usePathname();
  const [backendOnline, setBackendOnline] = useState<boolean | null>(null);

  useEffect(() => {
    let isMounted = true;
    const checkBackend = async () => {
      try {
        await api.healthCheck();
        if (isMounted) setBackendOnline(true);
      } catch {
        if (isMounted) setBackendOnline(false);
      }
    };
    checkBackend();
    const interval = setInterval(checkBackend, 15000);
    return () => {
      isMounted = false;
      clearInterval(interval);
    };
  }, []);

  return (
    <header className="sticky top-0 z-40 bg-[#0a0f1e]/90 backdrop-blur-md border-b border-[#1e2d45]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          {/* Logo / Title */}
          <Link href="/" className="flex items-center gap-3 group">
            <div className="w-9 h-9 rounded-lg bg-gradient-to-br from-cyan-500 to-blue-600 flex items-center justify-center shadow-lg shadow-cyan-500/20 group-hover:scale-105 transition-transform">
              <SparklesIcon className="w-5 h-5 text-white" />
            </div>
            <div>
              <div className="font-bold text-sm tracking-wide text-white group-hover:text-cyan-400 transition-colors flex items-center gap-2">
                HealthRAG <span className="text-[10px] px-1.5 py-0.5 rounded bg-cyan-950/80 border border-cyan-500/30 text-cyan-400 font-mono">DBN-RAG</span>
              </div>
              <div className="text-[11px] text-gray-400 hidden sm:block">
                Hallucination Detection & Adaptive Correction
              </div>
            </div>
          </Link>

          {/* Navigation Links */}
          <nav className="hidden lg:flex items-center gap-1">
            {navItems.map((item) => {
              const isActive = pathname === item.href;
              const Icon = item.icon;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`px-3 py-1.5 rounded-md text-xs font-medium transition-all flex items-center gap-1.5 ${
                    isActive
                      ? 'bg-cyan-950/60 border border-cyan-500/40 text-cyan-300 shadow-sm'
                      : 'text-gray-300 hover:text-white hover:bg-[#111827]'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{item.name}</span>
                </Link>
              );
            })}
          </nav>

          {/* Backend Status Telemetry */}
          <div className="flex items-center gap-2">
            <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#111827] border border-[#1e2d45] text-xs font-mono">
              <span
                className={`w-2 h-2 rounded-full ${
                  backendOnline === true
                    ? 'bg-emerald-400 animate-pulse'
                    : backendOnline === false
                    ? 'bg-rose-400'
                    : 'bg-amber-400'
                }`}
              />
              <span className="text-gray-300 text-[11px]">
                {backendOnline === true ? 'Backend: 8000' : backendOnline === false ? 'Backend Offline' : 'Connecting...'}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Mobile nav row */}
      <div className="lg:hidden flex items-center gap-2 px-4 py-2 border-t border-[#1e2d45]/50 overflow-x-auto text-xs">
        {navItems.map((item) => {
          const isActive = pathname === item.href;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`whitespace-nowrap px-2.5 py-1 rounded ${
                isActive ? 'bg-cyan-950 text-cyan-300 border border-cyan-500/40' : 'text-gray-400 hover:text-white'
              }`}
            >
              {item.name}
            </Link>
          );
        })}
      </div>
    </header>
  );
}
