export function NexureAvatar({
  size = 40,
  active = false,
}: {
  size?: number;
  active?: boolean;
}) {
  return (
    <div
      style={{ width: size, height: size }}
      className="relative rounded-full flex items-center justify-center shrink-0 border border-[#2563EB]/30 shadow-[0_6px_18px_-6px_rgba(37,99,235,0.45)]"
      aria-hidden="true"
    >
      <div
        className="w-full h-full rounded-full flex items-center justify-center"
        style={{
          background:
            'radial-gradient(circle at 30% 25%, #60A5FA 0%, #2563EB 54%, #1E3A8A 100%)',
        }}
      >
        {active ? (
          <div className="flex items-center gap-[3px]">
            {[0, 1, 2].map((dot) => (
              <span
                key={dot}
                className="w-[3px] h-[3px] rounded-full bg-white animate-pulse"
                style={{ animationDelay: `${dot * 0.18}s` }}
              />
            ))}
          </div>
        ) : (
          <span className="font-brand text-white text-[19px] leading-none pt-[1px]">
            N
          </span>
        )}
      </div>
    </div>
  );
}
