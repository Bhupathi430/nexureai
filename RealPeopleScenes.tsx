import { useState } from 'react';

const HERO_IMG = '/src/assets/images/flat2d_hero_team_1798176478931.jpg';
const CREATOR_IMG = '/src/assets/images/flat2d_creator_1798176478472.jpg';
const TEAM_IMG = '/src/assets/images/flat2d_team_collab_1798176479548.jpg';

function Flat2DArtFrame({
  src,
  alt,
  fallbackTitle,
}: {
  src: string;
  alt: string;
  fallbackTitle: string;
}) {
  const [failed, setFailed] = useState(false);

  return (
    <div className="relative w-full aspect-[4/3] overflow-hidden bg-gradient-to-br from-[#F4F8FF] to-[#E2EEFF]">
      {!failed ? (
        <img
          src={src}
          alt={alt}
          referrerPolicy="no-referrer"
          loading="lazy"
          onError={() => setFailed(true)}
          className="w-full h-full object-cover object-center transition-transform duration-700 ease-out hover:scale-[1.03]"
        />
      ) : (
        <div className="w-full h-full flex items-center justify-center p-6 text-center">
          <span className="text-[15px] font-medium text-[#1E3A8A]">
            {fallbackTitle}
          </span>
        </div>
      )}
    </div>
  );
}

export function HeroPeopleScene() {
  return (
    <Flat2DArtFrame
      src={HERO_IMG}
      alt="Flat 2D vector cartoon illustration of three diverse colleagues waving and collaborating at a white desk"
      fallbackTitle="NexureAi Collaboration"
    />
  );
}

export function CreatorPeopleScene() {
  return (
    <Flat2DArtFrame
      src={CREATOR_IMG}
      alt="Flat 2D vector cartoon illustration of a young designer in a royal blue sweater working at a laptop"
      fallbackTitle="Everyday Creators"
    />
  );
}

export function TeamPeopleScene() {
  return (
    <Flat2DArtFrame
      src={TEAM_IMG}
      alt="Flat 2D vector cartoon illustration of two friendly colleagues in sky blue and navy pointing at a tablet"
      fallbackTitle="Growing Teams"
    />
  );
}
