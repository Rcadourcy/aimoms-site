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
      <b>Giving Tuesday &middot; today only.</b>{' '}Sign up today and we&rsquo;re giving you a free 30&#8209;minute private session with us on Zoom. Plus, 10% of every purchase today goes to Every Mother Counts. First 15 moms, ends tonight at 11:59pm&nbsp;ET.
    </div>
  );
}
