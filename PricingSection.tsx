import { useState } from 'react';
import { Check } from 'lucide-react';

interface PricingTier {
  id: string;
  name: string;
  description: string;
  inrMonthly: number | null;
  inrYearlyPerMonth: number | null;
  inrYearlyTotal: number | null;
  // USD includes +$10 extra international billing fee
  usdMonthly: number | null;
  usdYearlyPerMonth: number | null;
  usdYearlyTotal: number | null;
  features: string[];
  highlighted?: boolean;
}

const TIERS: PricingTier[] = [
  {
    id: 'starter',
    name: 'Starter Agent',
    description: 'For individuals pairing daily focus with a personal AI Agent.',
    inrMonthly: 1999,
    inrYearlyPerMonth: 1599,
    inrYearlyTotal: 19188,
    // $24 base + $10 extra = $34/mo (yearly $19 base + $10 extra = $29/mo)
    usdMonthly: 34,
    usdYearlyPerMonth: 29,
    usdYearlyTotal: 348,
    features: [
      '1 personal Nexure AI Agent workspace',
      'Direct chat and goal tracking',
      'Core workflow and app automation',
      'Early access onboarding in March 2027',
    ],
  },
  {
    id: 'growth',
    name: 'Growth Suite',
    description: 'For ambitious teams running coordinated AI Agents.',
    inrMonthly: 5999,
    inrYearlyPerMonth: 4799,
    inrYearlyTotal: 57588,
    // $72 base + $10 extra = $82/mo (yearly $58 base + $10 extra = $68/mo)
    usdMonthly: 82,
    usdYearlyPerMonth: 68,
    usdYearlyTotal: 816,
    features: [
      'Up to 5 connected AI Agents',
      'Custom multi-step tool workflows',
      'Human approval gates and full history',
      'Priority setup at March 2027 launch',
    ],
    highlighted: true,
  },
  {
    id: 'custom',
    name: 'Signature Custom',
    description: 'Bespoke AI Agent architecture tailored to your organization.',
    inrMonthly: null,
    inrYearlyPerMonth: null,
    inrYearlyTotal: null,
    usdMonthly: null,
    usdYearlyPerMonth: null,
    usdYearlyTotal: null,
    features: [
      'Unlimited tailored AI Agents',
      'Private cloud or isolated deployment',
      'Direct collaboration with NexureAi leads',
      'Dedicated SLA and white-glove rollout',
    ],
  },
];

function formatINR(value: number): string {
  return `₹${value.toLocaleString('en-IN')}`;
}

function formatUSD(value: number): string {
  return `$${value.toLocaleString('en-US')}`;
}

export default function PricingSection() {
  const [billing, setBilling] = useState<'monthly' | 'yearly'>('monthly');
  const [currency, setCurrency] = useState<'INR' | 'USD'>('INR');

  return (
    <section id="pricing" className="scroll-mt-20 py-16 sm:py-20 md:py-28">
      <div className="mx-auto max-w-[1160px] px-5 sm:px-6">
        <div className="reveal flex flex-col lg:flex-row lg:items-end justify-between gap-8">
          <div className="max-w-xl">
            <p className="text-[12.5px] font-semibold tracking-[0.12em] uppercase text-[#1D4ED8] mb-3">
              Pricing · From March 2027
            </p>
            <h2
              className="text-[clamp(2rem,3.6vw,3rem)] font-semibold leading-[1.08] tracking-[-0.03em] text-[#0A162E]"
              style={{ textWrap: 'balance' }}
            >
              Plans in <span className="blue-text-gradient">Rupees &amp; Dollars.</span>
            </h2>
            <p className="mt-4 text-[16px] leading-[1.6] text-[#425573]">
              <span className="font-brand text-[18px] blue-text-gradient align-baseline">
                NexureAi
              </span>{' '}
              launches <strong className="font-semibold text-[#0A162E]">March 2027</strong>.
              USD billing includes a <strong className="font-semibold text-[#1D4ED8]">+$10</strong>{' '}
              international billing fee.
            </p>
          </div>

          {/* Interactive Currency + Billing Switchers */}
          <div className="flex flex-wrap items-center gap-3 self-start lg:self-end">
            <div
              role="tablist"
              aria-label="Currency selector"
              className="inline-flex items-center p-1 rounded-xl bg-[#EDF3FC] border border-[#1E40AF]/12"
            >
              <button
                type="button"
                role="tab"
                aria-selected={currency === 'INR'}
                onClick={() => setCurrency('INR')}
                className={`px-3.5 py-2 text-[13px] font-medium rounded-lg transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                  currency === 'INR'
                    ? 'blue-btn font-semibold'
                    : 'text-[#425573] hover:text-[#0A162E]'
                }`}
              >
                ₹ INR
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={currency === 'USD'}
                onClick={() => setCurrency('USD')}
                className={`px-3.5 py-2 text-[13px] font-medium rounded-lg transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                  currency === 'USD'
                    ? 'blue-btn font-semibold'
                    : 'text-[#425573] hover:text-[#0A162E]'
                }`}
              >
                $ USD (+$10)
              </button>
            </div>

            <div
              role="tablist"
              aria-label="Billing cycle"
              className="inline-flex items-center p-1 rounded-xl bg-[#EDF3FC] border border-[#1E40AF]/12"
            >
              <button
                type="button"
                role="tab"
                aria-selected={billing === 'monthly'}
                onClick={() => setBilling('monthly')}
                className={`px-3.5 py-2 text-[13px] font-medium rounded-lg transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                  billing === 'monthly'
                    ? 'bg-white text-[#1D4ED8] shadow-[0_2px_8px_-3px_rgba(30,64,175,0.2)]'
                    : 'text-[#425573] hover:text-[#0A162E]'
                }`}
              >
                Monthly
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={billing === 'yearly'}
                onClick={() => setBilling('yearly')}
                className={`px-3.5 py-2 text-[13px] font-medium rounded-lg transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                  billing === 'yearly'
                    ? 'bg-white text-[#1D4ED8] shadow-[0_2px_8px_-3px_rgba(30,64,175,0.2)]'
                    : 'text-[#425573] hover:text-[#0A162E]'
                }`}
              >
                Yearly (-20%)
              </button>
            </div>
          </div>
        </div>

        <div className="reveal mt-10 sm:mt-14 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 sm:gap-6 items-stretch">
          {TIERS.map((tier) => {
            const inr =
              billing === 'yearly' ? tier.inrYearlyPerMonth : tier.inrMonthly;
            const usd =
              billing === 'yearly' ? tier.usdYearlyPerMonth : tier.usdMonthly;
            const primary =
              currency === 'INR'
                ? inr !== null
                  ? formatINR(inr)
                  : null
                : usd !== null
                  ? formatUSD(usd)
                  : null;
            const secondary =
              currency === 'INR'
                ? usd !== null
                  ? `${formatUSD(usd)}/mo in USD (+$10 fee)`
                  : null
                : inr !== null
                  ? `${formatINR(inr)}/mo in INR`
                  : null;
            const billingNote =
              currency === 'INR'
                ? billing === 'yearly' && tier.inrYearlyTotal !== null
                  ? `${formatINR(tier.inrYearlyTotal)} billed yearly`
                  : 'Billed monthly · March 2027'
                : billing === 'yearly' && tier.usdYearlyTotal !== null
                  ? `${formatUSD(tier.usdYearlyTotal)} billed yearly (+$10/mo included)`
                  : 'Includes +$10 USD fee · March 2027';

            return (
              <div
                key={tier.id}
                className={`rounded-3xl p-6 sm:p-8 flex flex-col justify-between ${
                  tier.highlighted ? 'studio-card-featured' : 'studio-card'
                } ${tier.id === 'custom' ? 'sm:col-span-2 lg:col-span-1' : ''}`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2 text-[12px]">
                    <span className="font-semibold text-[#1D4ED8]">
                      {tier.highlighted ? 'Most Popular' : 'AI Agents Plan'}
                    </span>
                    <span className="text-[#5B6F8E] font-mono tabular-nums">
                      March 2027
                    </span>
                  </div>

                  <h3 className="mt-4 text-[24px] font-semibold tracking-[-0.025em] leading-tight text-[#0A162E]">
                    {tier.name}
                  </h3>
                  <p className="mt-2.5 text-[14.5px] leading-[1.6] text-[#425573]">
                    {tier.description}
                  </p>

                  <div className="mt-7 pb-6 border-b border-[#1E40AF]/12">
                    {primary !== null ? (
                      <>
                        <div className="flex items-baseline gap-2">
                          <span className="text-[38px] font-semibold tracking-[-0.03em] blue-text-gradient tabular-nums">
                            {primary}
                          </span>
                          <span className="text-[14px] text-[#5B6F8E]">/ month</span>
                        </div>
                        {secondary && (
                          <p className="mt-1.5 text-[13px] font-medium text-[#1E3A8A] tabular-nums">
                            {secondary}
                          </p>
                        )}
                        <p className="mt-1 text-[12px] text-[#5B6F8E] tabular-nums">
                          {billingNote}
                        </p>
                      </>
                    ) : (
                      <>
                        <div className="text-[38px] leading-none font-semibold tracking-[-0.03em] blue-text-gradient">
                          Custom
                        </div>
                        <p className="mt-2 text-[12.5px] text-[#5B6F8E]">
                          Tailored quote in ₹ (INR) or $ (USD)
                        </p>
                      </>
                    )}
                  </div>

                  <ul className="mt-6 space-y-3">
                    {tier.features.map((feature) => (
                      <li
                        key={feature}
                        className="flex items-start gap-2.5 text-[14px] text-[#2B3E5E]"
                      >
                        <Check className="w-4 h-4 text-[#2563EB] mt-0.5 shrink-0" />
                        <span>{feature}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
