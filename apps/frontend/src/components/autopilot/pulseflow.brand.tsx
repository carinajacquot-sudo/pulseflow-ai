'use client';

import React, { FC } from 'react';

export const PULSEFLOW_BRAND = {
  name: 'PulseFlow AI',
  tagline: 'Agent IA autonome de marketing vidéo & réseaux sociaux',
  primaryColor: '#4F46E5', // Indigo 600
  accentColor: '#0EA5E9', // Sky 500
};

export const PulseFlowLogo: FC<{ className?: string }> = ({ className = '' }) => (
  <div className={`inline-flex items-center gap-2.5 ${className}`}>
    <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-indigo-600 to-sky-500 flex items-center justify-center shadow-sm shadow-indigo-500/25">
      <svg
        width="20"
        height="20"
        viewBox="0 0 24 24"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <path
          d="M3 12H7L10 5L14 19L17 12H21"
          stroke="white"
          strokeWidth="2.4"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    </div>
    <div className="flex flex-col leading-none">
      <span className="text-lg font-bold tracking-tight text-slate-900">
        PulseFlow <span className="text-indigo-600">AI</span>
      </span>
      <span className="text-[11px] font-medium text-slate-500">
        Marketing Autopilot
      </span>
    </div>
  </div>
);
