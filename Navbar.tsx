import { useState, useEffect } from 'react';
import { Menu, X } from 'lucide-react';

interface NavbarProps {
  onChatClick: () => void;
}

const NAV_LINKS = [
  { id: 'overview', label: 'Overview', href: '#overview' },
  { id: 'pricing', label: 'Pricing', href: '#pricing' },
  { id: 'nexure', label: 'Nexure Agent', href: '#nexure' },
];

export default function Navbar({ onChatClick }: NavbarProps) {
  const [scrolled, setScrolled] = useState(false);
  const [activeId, setActiveId] = useState<string>('');
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => {
      setScrolled(window.scrollY > 18);
      const scrollPosition = window.scrollY + 190;
      let current = '';
      for (const link of NAV_LINKS) {
        const el = document.getElementById(link.id);
        if (el && el.offsetTop <= scrollPosition) {
          current = link.id;
        }
      }
      if (window.scrollY < 160) current = '';
      setActiveId(current);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const handleNavClick = (id: string) => {
    setActiveId(id);
    setMobileOpen(false);
  };

  return (
    <header
      className={`fixed top-0 inset-x-0 z-50 transition-all duration-300 ${
        scrolled || mobileOpen
          ? 'bg-white/95 border-b border-[#1E40AF]/12 shadow-[0_8px_30px_-22px_rgba(15,42,102,0.22)]'
          : 'bg-[#F7FAFF]/86 border-b border-transparent'
      }`}
    >
      <div className="mx-auto max-w-[1160px] px-6 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Company Name in Bebas Neue */}
        <a
          href="#top"
          onClick={() => handleNavClick('')}
          className="font-brand text-[28px] leading-none blue-text-gradient whitespace-nowrap shrink-0 transition-opacity hover:opacity-85"
        >
          NexureAi
        </a>

        {/* Zone 2: Scroll-aware Interactive Navigation */}
        <nav
          aria-label="Primary navigation"
          className="hidden md:flex items-center gap-1 p-1 rounded-xl bg-[#EDF3FC]/90 border border-[#1E40AF]/10"
        >
          {NAV_LINKS.map((link) => {
            const isActive = activeId === link.id;
            return (
              <a
                key={link.href}
                href={link.href}
                onClick={() => handleNavClick(link.id)}
                aria-current={isActive ? 'location' : undefined}
                className={`px-4 py-1.5 text-[13px] font-medium rounded-lg transition-all duration-200 whitespace-nowrap shrink-0 ${
                  isActive
                    ? 'bg-white text-[#1D4ED8] shadow-[0_2px_8px_-3px_rgba(30,64,175,0.2)]'
                    : 'text-[#475A78] hover:text-[#0A162E]'
                }`}
              >
                {link.label}
              </a>
            );
          })}
        </nav>

        {/* Zone 3: Single Primary Action */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onChatClick}
            className="blue-btn hidden sm:inline-flex items-center justify-center px-5 py-2 text-[13px] font-semibold rounded-lg whitespace-nowrap shrink-0 cursor-pointer"
          >
            Ask Nexure
          </button>

          <button
            type="button"
            aria-label={mobileOpen ? 'Close menu' : 'Open menu'}
            aria-expanded={mobileOpen}
            onClick={() => setMobileOpen((prev) => !prev)}
            className="md:hidden inline-flex items-center justify-center w-10 h-10 rounded-lg text-[#1D4ED8] hover:bg-[#DBEAFE]/60 transition-colors cursor-pointer"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <nav
          aria-label="Mobile navigation"
          className="md:hidden border-t border-[#1E40AF]/12 bg-white/96 px-6 py-4 flex flex-col gap-1"
        >
          {NAV_LINKS.map((link) => {
            const isActive = activeId === link.id;
            return (
              <a
                key={link.href}
                href={link.href}
                onClick={() => handleNavClick(link.id)}
                className={`py-3 px-3 rounded-lg text-[15px] font-medium transition-colors ${
                  isActive
                    ? 'bg-[#EFF6FF] text-[#1D4ED8]'
                    : 'text-[#425573] hover:text-[#0A162E]'
                }`}
              >
                {link.label}
              </a>
            );
          })}
          <button
            type="button"
            onClick={() => {
              setMobileOpen(false);
              onChatClick();
            }}
            className="blue-btn mt-3 w-full py-3 px-4 text-[14.5px] font-semibold rounded-lg cursor-pointer"
          >
            Ask Nexure
          </button>
        </nav>
      )}
    </header>
  );
}
