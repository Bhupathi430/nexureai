import { useRef, useState, useCallback, useEffect } from 'react';
import { ArrowRight, MessageSquare } from 'lucide-react';
import Navbar from './components/Navbar';
import IntroSplash from './components/IntroSplash';
import EarthBackground from './components/EarthBackground';
import {
  HeroPeopleScene,
  CreatorPeopleScene,
  TeamPeopleScene,
} from './components/RealPeopleScenes';
import PricingSection from './components/PricingSection';
import NexureAgent from './components/NexureAgent';
import Footer from './components/Footer';

export default function App() {
  const [showIntro, setShowIntro] = useState(true);
  const [queuedPrompt, setQueuedPrompt] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  const handleIntroDone = useCallback(() => {
    setShowIntro(false);
  }, []);

  useEffect(() => {
    const elements = document.querySelectorAll('.reveal');
    if (elements.length === 0) return;

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            observer.unobserve(entry.target);
          }
        }
      },
      { threshold: 0.1, rootMargin: '0px 0px -30px 0px' }
    );

    elements.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, []);

  const goToNexure = useCallback((prompt?: string) => {
    const el = document.getElementById('nexure');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
    if (prompt) {
      setQueuedPrompt(prompt);
    } else {
      setTimeout(() => inputRef.current?.focus(), 460);
    }
  }, []);

  return (
    <div className="min-h-screen text-[#0A162E] antialiased overflow-x-clip">
      {showIntro && <IntroSplash onDone={handleIntroDone} />}

      <Navbar onChatClick={() => goToNexure()} />

      <main>
        {/* Hero: Balanced alignment across Mobile, Tablet, and Desktop with Live 3D Earth */}
        <section
          id="top"
          className="relative pt-24 pb-64 sm:pt-28 sm:pb-72 lg:pt-28 lg:pb-24 overflow-hidden min-h-[700px] sm:min-h-[760px] lg:min-h-[700px] flex items-start lg:items-center"
        >
          {/* Live High-Capture Revolving 3D Earth */}
          <EarthBackground />

          {/* Mobile & Tablet top porcelain fade for crisp legibility above the Earth */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-0 lg:hidden bg-gradient-to-b from-[#F7FAFF] via-[#F7FAFF]/90 to-transparent h-[56%]"
          />
          {/* Desktop centered subtle porcelain readability glow over the middle of the Earth */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 hidden lg:block bg-[radial-gradient(ellipse_48%_56%_at_50%_50%,rgba(247,250,255,0.82)_0%,rgba(247,250,255,0.44)_58%,rgba(247,250,255,0)_100%)]"
          />
          {/* Soft bottom horizon blend */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 bottom-0 h-16 sm:h-24 bg-gradient-to-t from-[#F7FAFF] to-transparent"
          />

          <div className="relative z-10 mx-auto w-full max-w-[1160px] px-5 sm:px-6 lg:pt-6">
            <div className="max-w-[760px] mx-auto text-center flex flex-col items-center">
              <div className="animate-fade-up inline-flex flex-col items-center">
                <span className="font-brand text-[clamp(2.5rem,5vw,3.7rem)] leading-[0.95] blue-text-gradient">
                  NexureAi
                </span>
                <span className="mt-1 text-[13.5px] sm:text-[15px] font-medium tracking-[0.02em] text-[#273E63]">
                  From Nexure Studio Groups.
                </span>
              </div>

              <h1
                className="animate-fade-up-delay-1 mt-5 sm:mt-6 text-[clamp(2.6rem,6.4vw,4.7rem)] font-bold leading-[1.03] tracking-[-0.04em] blue-text-gradient animate-shimmer"
                style={{ textWrap: 'balance' }}
              >
                From March 2027
              </h1>

              <p className="animate-fade-up-delay-2 mt-5 sm:mt-6 text-[18px] sm:text-[21px] font-medium leading-[1.38] tracking-[-0.02em] text-[#0A1D3D] max-w-[34ch]">
                &ldquo;Work smarter every day—with intelligence designed around people.&rdquo;
              </p>

              <p className="animate-fade-up-delay-2 mt-3.5 max-w-[46ch] text-[15px] sm:text-[16px] leading-[1.6] text-[#2B4369]">
                Meet <strong className="font-semibold text-[#0A162E]">Nexure</strong>,
                your fast personal AI Agent—available from{' '}
                <strong className="font-semibold text-[#1D4ED8]">March 2027</strong>.
              </p>

              <div className="animate-fade-up-delay-3 mt-8 flex flex-wrap items-center justify-center gap-4 sm:gap-5">
                <button
                  type="button"
                  onClick={() => goToNexure()}
                  className="blue-btn inline-flex items-center justify-center gap-2 px-7 min-h-[48px] text-[15px] font-semibold rounded-xl whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <MessageSquare className="w-4 h-4" />
                  Chat with Nexure
                </button>

                <a
                  href="#pricing"
                  className="inline-flex items-center gap-1.5 min-h-[48px] px-2 text-[15px] font-semibold text-[#1D4ED8] hover:text-[#1E3A8A] transition-colors whitespace-nowrap shrink-0"
                >
                  View ₹ &amp; $ Plans
                  <ArrowRight className="w-4 h-4" />
                </a>
              </div>
            </div>
          </div>
        </section>

        <div className="mx-auto max-w-[1160px] px-5 sm:px-6"><div className="blue-divider" /></div>

        {/* Pure Flat 2D Cartoon Showcase (1 col mobile / 2 col tablet / 3 col desktop) */}
        <section id="overview" className="scroll-mt-20 py-16 sm:py-20 md:py-24">
          <div className="mx-auto max-w-[1160px] px-5 sm:px-6">
            <div className="reveal max-w-2xl">
              <p className="text-[12px] sm:text-[12.5px] font-semibold tracking-[0.12em] uppercase text-[#1D4ED8] mb-3">
                NexureAi From Nexure Studio Groups.
              </p>
              <h2
                className="text-[clamp(1.85rem,3.6vw,3rem)] font-semibold leading-[1.08] tracking-[-0.03em] text-[#0A162E]"
                style={{ textWrap: 'balance' }}
              >
                One refined AI Agent.{' '}
                <span className="blue-text-gradient">Built around real people.</span>
              </h2>
            </div>

            <div className="reveal mt-10 sm:mt-12 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 sm:gap-6 items-stretch">
              <article className="rounded-3xl studio-card overflow-hidden flex flex-col">
                <div className="border-b border-[#1E40AF]/10">
                  <HeroPeopleScene />
                </div>
                <div className="p-6 sm:p-7 flex-1 flex flex-col">
                  <span className="font-mono text-[12px] text-[#1D4ED8] tabular-nums">
                    01.
                  </span>
                  <h3 className="mt-2 text-[19px] sm:text-[20px] font-semibold tracking-[-0.025em] text-[#0A162E]">
                    Natural Collaboration
                  </h3>
                  <p className="mt-2 text-[14.5px] leading-[1.6] text-[#425573]">
                    Designed for teams communicating together—clear, calm, and ready to support every decision.
                  </p>
                </div>
              </article>

              <article className="rounded-3xl studio-card overflow-hidden flex flex-col">
                <div className="border-b border-[#1E40AF]/10">
                  <CreatorPeopleScene />
                </div>
                <div className="p-6 sm:p-7 flex-1 flex flex-col">
                  <span className="font-mono text-[12px] text-[#1D4ED8] tabular-nums">
                    02.
                  </span>
                  <h3 className="mt-2 text-[19px] sm:text-[20px] font-semibold tracking-[-0.025em] text-[#0A162E]">
                    Everyday Creators
                  </h3>
                  <p className="mt-2 text-[14.5px] leading-[1.6] text-[#425573]">
                    Nexure keeps messages, workflows, and daily ideas organized so your focus stays on creative work.
                  </p>
                </div>
              </article>

              <article className="rounded-3xl studio-card overflow-hidden flex flex-col sm:col-span-2 lg:col-span-1">
                <div className="border-b border-[#1E40AF]/10">
                  <TeamPeopleScene />
                </div>
                <div className="p-6 sm:p-7 flex-1 flex flex-col">
                  <span className="font-mono text-[12px] text-[#1D4ED8] tabular-nums">
                    03.
                  </span>
                  <h3 className="mt-2 text-[19px] sm:text-[20px] font-semibold tracking-[-0.025em] text-[#0A162E]">
                    Growing Teams
                  </h3>
                  <p className="mt-2 text-[14.5px] leading-[1.6] text-[#425573]">
                    Plan milestones together and move faster with transparent plans in both Rupees and Dollars.
                  </p>
                </div>
              </article>
            </div>
          </div>
        </section>

        <div className="mx-auto max-w-[1160px] px-5 sm:px-6"><div className="blue-divider" /></div>

        <PricingSection />

        <div className="mx-auto max-w-[1160px] px-5 sm:px-6"><div className="blue-divider" /></div>

        <NexureAgent
          queuedPrompt={queuedPrompt}
          onPromptConsumed={() => setQueuedPrompt(null)}
          inputRef={inputRef}
        />
      </main>

      <Footer />
    </div>
  );
}
