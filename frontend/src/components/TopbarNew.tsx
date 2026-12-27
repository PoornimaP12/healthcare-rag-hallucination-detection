'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  SparklesIcon,
  ShieldCheckIcon,
  CpuChipIcon,
  ArrowPathIcon,
  CommandLineIcon,
} from '@heroicons/react/24/outline';
import { api } from '@/lib/api';

export type NavTabId = 'home' | 'qa' | 'architecture' | 'correction' | 'console';

export interface NavItem {
  id: NavTabId;
  name: string;
  href: string;
  icon: React.ComponentType<{ className?: string }>;
}

export const newNavItems: NavItem[] = [
  { id: 'home', name: 'Home', href: '/new-ui', icon: SparklesIcon },
  { id: 'qa', name: 'Healthcare QA (Voice)', href: '/new-ui/healthcare-qa', icon: ShieldCheckIcon },
  { id: 'architecture', name: 'Topological Pipeline', href: '/new-ui/system-architecture', icon: CpuChipIcon },
  { id: 'correction', name: 'Adaptive Correction', href: '/new-ui/adaptive-correction', icon: ArrowPathIcon },
  { id: 'console', name: 'Console', href: '/new-ui/console', icon: CommandLineIcon },
];

interface TopbarNewProps {
  activeTab?: string;
  onSelectTab?: (tabId: NavTabId) => void;
}

export default function TopbarNew({ activeTab, onSelectTab }: TopbarNewProps) {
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

  const isItemActive = (item: NavItem) => {
    if (activeTab) {
      return activeTab === item.id;
    }
    if (pathname === item.href) return true;
    if (item.id === 'home' && (pathname === '/new-ui' || pathname === '/new-ui/')) return true;
    return false;
  };

  return (
    <header className="sticky top-0 z-40 bg-[#0a0f1e]/90 backdrop-blur-md border-b border-[#1e2d45]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          {/* Brand Logo & Title */}
          <div className="flex items-center">
            {onSelectTab ? (
              <button
                type="button"
                onClick={() => onSelectTab('home')}
                className="flex items-center gap-3 group text-left focus:outline-none"
              >
                <div className="w-9 h-9 rounded-lg bg-gradient-to-br from-cyan-500 to-blue-600 flex items-center justify-center shadow-lg shadow-cyan-500/20 group-hover:scale-105 transition-transform">
                  <SparklesIcon className="w-5 h-5 text-white" />
                </div>
                <div>
                  <div className="font-bold text-sm tracking-wide text-white group-hover:text-cyan-400 transition-colors flex items-center gap-2">
                    HealthRAG{' '}
                    <span className="text-[10px] px-1.5 py-0.5 rounded bg-cyan-950/80 border border-cyan-500/30 text-cyan-400 font-mono">
                      DBN-RAG
                    </span>
                  </div>
                  <div className="text-[11px] text-gray-400 hidden sm:block">
                    Hallucination Detection & Adaptive Correction
                  </div>
                </div>
              </button>
            ) : (
              <Link href="/new-ui" className="flex items-center gap-3 group">
                <div className="w-9 h-9 rounded-lg bg-gradient-to-br from-cyan-500 to-blue-600 flex items-center justify-center shadow-lg shadow-cyan-500/20 group-hover:scale-105 transition-transform">
                  <SparklesIcon className="w-5 h-5 text-white" />
                </div>
                <div>
                  <div className="font-bold text-sm tracking-wide text-white group-hover:text-cyan-400 transition-colors flex items-center gap-2">
                    HealthRAG{' '}
                    <span className="text-[10px] px-1.5 py-0.5 rounded bg-cyan-950/80 border border-cyan-500/30 text-cyan-400 font-mono">
                      DBN-RAG
                    </span>
                  </div>
                  <div className="text-[11px] text-gray-400 hidden sm:block">
                    Hallucination Detection & Adaptive Correction
                  </div>
                </div>
              </Link>
            )}
          </div>

          {/* Navigation Items */}
          <nav className="hidden lg:flex items-center gap-1.5">
            {newNavItems.map((item) => {
              const active = isItemActive(item);
              const Icon = item.icon;

              if (onSelectTab) {
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => onSelectTab(item.id)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all flex items-center gap-1.5 ${
                      active
                        ? 'bg-cyan-950/70 border border-cyan-500/40 text-cyan-300 shadow-sm shadow-cyan-950/50'
                        : 'text-gray-300 hover:text-white hover:bg-[#111827]'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" />
                    <span>{item.name}</span>
                  </button>
                );
              }

              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all flex items-center gap-1.5 ${
                    active
                      ? 'bg-cyan-950/70 border border-cyan-500/40 text-cyan-300 shadow-sm shadow-cyan-950/50'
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
                {backendOnline === true
                  ? 'Backend: 8000'
                  : backendOnline === false
                  ? 'Backend Offline'
                  : 'Connecting...'}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Mobile nav row */}
      <div className="lg:hidden flex items-center justify-around px-2 py-2 border-t border-[#1e2d45]/50 bg-[#070b16] text-xs overflow-x-auto">
        {newNavItems.map((item) => {
          const active = isItemActive(item);
          const Icon = item.icon;

          if (onSelectTab) {
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectTab(item.id)}
                className={`flex items-center gap-1 px-2 py-1 rounded whitespace-nowrap ${
                  active
                    ? 'bg-cyan-950 text-cyan-300 border border-cyan-500/40'
                    : 'text-gray-400 hover:text-white'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{item.name}</span>
              </button>
            );
          }

          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex items-center gap-1 px-2 py-1 rounded whitespace-nowrap ${
                active
                  ? 'bg-cyan-950 text-cyan-300 border border-cyan-500/40'
                  : 'text-gray-400 hover:text-white'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{item.name}</span>
            </Link>
          );
        })}
      </div>
    </header>
  );
}
