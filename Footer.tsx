import { useState } from 'react';

const LOGO_PATH = '/assets/aistudio/Untitled_-_17_June_2026_at_11.37.14_f7e06e2d.png';

export default function Footer() {
  const [logoError, setLogoError] = useState(false);
  const year = new Date().getFullYear();

  return (
    <footer className="bg-white/85 border-t border-[#1E40AF]/12 py-12 backdrop-blur-md">
      <div className="mx-auto max-w-[1160px] px-6 flex flex-col md:flex-row md:items-center justify-between gap-8">
        <div className="flex items-center gap-4">
          {!logoError ? (
            <div className="rounded-xl overflow-hidden bg-[#0A162E] p-1.5 border border-[#1E40AF]/20 shadow-[0_8px_20px_-10px_rgba(15,42,102,0.35)] shrink-0">
              <img
                src={LOGO_PATH}
                alt="NexureAi From Nexure Studio Groups"
                referrerPolicy="no-referrer"
                onError={() => setLogoError(true)}
                className="w-[82px] h-auto object-contain select-none mix-blend-lighten"
              />
            </div>
          ) : (
            <span className="font-brand text-[26px] leading-none blue-text-gradient">
              NexureAi
            </span>
          )}
          <div className="text-[13px] text-[#5B6F8E]">
            <p className="text-[#0A162E] leading-tight">
              <span className="font-brand text-[20px] blue-text-gradient align-baseline">
                NexureAi
              </span>{' '}
              <span className="text-[13px] font-medium text-[#334866]">
                From Nexure Studio Groups.
              </span>
            </p>
            <p className="mt-1">© {year} All rights reserved · From March 2027.</p>
          </div>
        </div>

        <nav
          aria-label="Footer navigation"
          className="flex flex-wrap items-center gap-7 text-[13.5px] text-[#475A78]"
        >
          <a href="#overview" className="hover:text-[#1D4ED8] transition-colors whitespace-nowrap">
            Overview
          </a>
          <a href="#pricing" className="hover:text-[#1D4ED8] transition-colors whitespace-nowrap">
            Pricing
          </a>
          <a href="#nexure" className="hover:text-[#1D4ED8] transition-colors whitespace-nowrap">
            Nexure Agent
          </a>
        </nav>
      </div>
    </footer>
  );
}
