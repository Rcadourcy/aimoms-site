'use client';

import { useEffect, useState } from 'react';

// Giving Tuesday (Dec 1, 2026) offer. Hides itself after 11:59pm ET (05:00 UTC Dec 2).
const ENDS = Date.UTC(2026, 11, 2, 5, 0, 0);

export default function GivingTuesdayBanner() {
  const [show, setShow] = useState(false);
  useEffect(() => { setShow(Date.now() < ENDS); }, []);
  if (!show) return null;
  return (
    <div className="pl-giving">
      <span className="pl-giving-tag">Giving Tuesday &middot; Today only</span>
      <p className="pl-giving-main">Sign up today and we&rsquo;re giving you a <span className="pl-giving-u">free 30&#8209;minute private session</span> with us. Plus, for every 10 sign&#8209;ups, we&rsquo;re giving a free course seat to a mom who can&rsquo;t afford one&nbsp;🤍</p>
      <p className="pl-giving-fine">First 15 moms &middot; Ends tonight at 11:59pm&nbsp;ET</p>
    </div>
  );
}
