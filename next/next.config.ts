import type { NextConfig } from "next";
import path from "node:path";
import fs from "node:fs";

// The AIM (/theaim) is built to static pages in public/editorial by scripts/build-editorial.mjs.
// Old /article?id= links go to the new article when it's published, otherwise to /theaim.
function editorialRedirects() {
  const dir = path.join(__dirname, 'content/editorial');
  const out: { source: string; has: { type: 'query'; key: string; value: string }[]; destination: string; permanent: boolean }[] = [];
  for (const f of fs.readdirSync(dir)) {
    if (!f.endsWith('.json') || f.startsWith('_')) continue;
    const a = JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8'));
    const dest = a.status === 'draft' ? '/theaim' : a.archived ? (a.archivedTo || '/theaim') : `/theaim/${a.slug}`;
    for (const id of [a.legacyId, ...(a.mergedIds || [])].filter(Boolean)) {
      for (const source of ['/article', '/article.html']) out.push({ source, has: [{ type: 'query', key: 'id', value: id }], destination: dest, permanent: true });
    }
  }
  return out;
}

const nextConfig: NextConfig = {
  // Pin the workspace root to this folder so Next doesn't pick up a stray
  // lockfile elsewhere on the machine (e.g. ~/pnpm-lock.yaml).
  turbopack: {
    root: path.join(__dirname),
  },
  // The homepage and in-person thank-you page are hand-built static pages in /public.
  // beforeFiles runs ahead of app/page.tsx, so "/" serves the new homepage.
  // Old page addresses that now live elsewhere. The quiz is on the homepage.
  async redirects() {
    return [
      // Dec 23: gift version of Build Aime. Checkout asks for the friend's email; the Stripe webhook sends her the gift
      { source: '/give-aime', destination: 'https://buy.stripe.com/14AbJ35Q4eURc370WSdZ60v', permanent: false },
      // Dec 23: gift version of the private session, same idea
      { source: '/give-session', destination: 'https://buy.stripe.com/dRm6oJ5Q4aEB1ot350dZ60w', permanent: false },
      { source: '/tmp-lived-intelligence', destination: '/themomproject-deck', permanent: false },
      { source: '/off-your-plate', destination: '/ai-coaching-for-moms', permanent: false },
      // Dec 10: the private session page's main address is /ai-coaching-for-moms (readable for people + search); every old address forwards there
      { source: '/oneononeaicoachingformoms', destination: '/ai-coaching-for-moms', permanent: true },
      { source: '/top3', destination: '/ai-coaching-for-moms', permanent: true },
      { source: '/top3.html', destination: '/ai-coaching-for-moms', permanent: true },
      // Dec 3: no monthly virtual workshop anymore; old links go to Foundations.
      { source: '/workshop', destination: '/foundations', permanent: false },
      { source: '/workshop.html', destination: '/foundations', permanent: false },
      { source: '/workshop-register', destination: '/foundations', permanent: false },
      { source: '/workshop-register.html', destination: '/foundations', permanent: false },
      { source: '/workshop-thank-you', destination: '/foundations', permanent: false },
      { source: '/curriculum', destination: '/foundations#curriculum', permanent: false },
      { source: '/ues-jan20-fgs5eu', destination: '/aimomsues', permanent: true },
      { source: '/ues-jan20-fgs5eu.html', destination: '/aimomsues', permanent: true },
      // Dec 26: this role is closed; shared links go to the open roles.
      { source: '/ai-product-ops-intern', destination: '/careers', permanent: false },
      // Jan 1: short address for the 2027 book list, easy to type from an Instagram comment.
      { source: '/reading-list', destination: '/books-to-read-in-2027?utm_source=instagram&utm_medium=comment&utm_campaign=books2027', permanent: false },
      { source: '/quiz', destination: '/#quiz', permanent: true },
      { source: '/quiz.html', destination: '/#quiz', permanent: true },
      ...editorialRedirects(),
      // Dec 29: the Claude connectors article moved to a shorter address.
      { source: '/theaim/claude-connectors-google-drive-canva', destination: '/theaim/how-to-use-connectors-claude', permanent: true },
      { source: '/editorial/claude-connectors-google-drive-canva', destination: '/theaim/how-to-use-connectors-claude', permanent: true },
      // Dec 29: the holiday articles are archived (Thanksgiving since Dec 18). Their links go to On Mom's Mind, the seasonal section.
      { source: '/theaim/thanksgiving-planning-with-ai-for-moms', destination: '/theaim/whats-on-moms-mind', permanent: true },
      { source: '/editorial/thanksgiving-planning-with-ai-for-moms', destination: '/theaim/whats-on-moms-mind', permanent: true },
      { source: '/theaim/christmas-planning-with-ai-for-moms', destination: '/theaim/whats-on-moms-mind', permanent: true },
      { source: '/editorial/christmas-planning-with-ai-for-moms', destination: '/theaim/whats-on-moms-mind', permanent: true },
      { source: '/theaim/ai-prompts-for-moms-holiday-gifts', destination: '/theaim/whats-on-moms-mind', permanent: true },
      { source: '/editorial/ai-prompts-for-moms-holiday-gifts', destination: '/theaim/whats-on-moms-mind', permanent: true },
      { source: '/theaim/ai-teacher-gifts-prompt-for-moms', destination: '/theaim/whats-on-moms-mind', permanent: true },
      { source: '/editorial/ai-teacher-gifts-prompt-for-moms', destination: '/theaim/whats-on-moms-mind', permanent: true },
      // Dec 13: "Course login" (bottom of the menu) opens the current Foundations course. Switch to 2.0 at the January launch.
      { source: '/course-login', destination: 'https://aimomsfoundationscourse.netlify.app', permanent: false },
      { source: '/article', destination: '/theaim', permanent: true },
      { source: '/article.html', destination: '/theaim', permanent: true },
      { source: '/editorial.html', destination: '/theaim', permanent: true },
      // Nov 13: The AIM moved from /editorial to /theaim (photos stay at /editorial/img).
      { source: '/editorial', destination: '/theaim', permanent: true },
      { source: '/editorial/:slug([a-z0-9-]+)', destination: '/theaim/:slug', permanent: true },
    ];
  },
  async rewrites() {
    return {
      beforeFiles: [
        { source: '/', destination: '/home-v2.html' },
        { source: '/experience-thank-you', destination: '/experience-thank-you.html' },
        { source: '/nyc', destination: '/nyc.html' },
        // Private, unlisted (Jan 20 UES breakfast). Not in sitemap or any nav/footer.
        { source: '/aimomsues', destination: '/ues-jan20-fgs5eu.html' },
        { source: '/ues', destination: '/ues-jan20-fgs5eu.html' },
        { source: '/ues-jan20-thanks-oy7tl3vb', destination: '/ues-jan20-thanks-oy7tl3vb.html' },
        { source: '/ai-coaching-for-moms', destination: '/top3.html' },
        // Private, unlisted (The Mom Project webinar). Not in sitemap or any nav/footer.
        { source: '/themomproject', destination: '/themomproject.html' },
        { source: '/TheMomProject', destination: '/themomproject.html' },
        { source: '/the-mom-project', destination: '/themomproject.html' },
        { source: '/off-your-plate-thank-you', destination: '/off-your-plate-thank-you.html' },
        { source: '/foundations', destination: '/foundations-v2.html' },
        { source: '/build-aime', destination: '/build-aime.html' },
        { source: '/build-aime-thank-you', destination: '/build-aime-thank-you.html' },
        // Private, unlisted: the button in the Build Aime delivery email (Kit form 10361525) lands here.
        { source: '/aime-plugin/7c4e19a2b05d', destination: '/aime-plugin-7c4e19a2b05d.html' },
        // Private, unlisted: the link in the gift email her friend gets.
        { source: '/aime-gift/9d27c5e1a0b4', destination: '/aime-gift-9d27c5e1a0b4.html' },
        { source: '/skill-guide', destination: '/skill-guide.html' },
        // Jan 1: 2027 reading list with Amazon and Barnes & Noble links.
        { source: '/books-to-read-in-2027', destination: '/books-to-read-in-2027.html' },
        { source: '/assistant-builder', destination: '/assistant-builder.html' },
        // Private, unlisted (community copy of the 2027 Planner, Kit emails only). Not in sitemap or any nav/footer.
        { source: '/community-planner-c96c7dae97', destination: '/community-planner-c96c7dae97.html' },
        // Dec 25: the $27 version sold on Instagram, and the private page buyers land on after Stripe (also in their Kit email).
        { source: '/2027-planner', destination: '/2027-planner.html' },
        { source: '/my-2027-planner/09f08cd7efd6', destination: '/my-2027-planner-09f08cd7efd6.html' },
        { source: '/experiences', destination: '/experiences-v2.html' },
        { source: '/your-town', destination: '/your-town.html' },
        { source: '/claude-duet', destination: '/claude-duet.html' },
        { source: '/corporate', destination: '/corporate-v2.html' },
        { source: '/membership', destination: '/membership-v2.html' },
        // Hidden ERG pitch deck for corporate outreach emails (noindex, not linked from the site).
        { source: '/erg-workshop', destination: '/erg-workshop.html' },
        // Dec 16: Copilot version of the ERG deck (sent to LVMH). Private, unlisted.
        { source: '/erg-sessions', destination: '/erg-sessions.html' },
        // Public ERG deck for LinkedIn (no pricing, no brand partners).
        { source: '/erg', destination: '/erg.html' },
        { source: '/themomproject-deck', destination: '/themomproject-deck.html' },
        // Dec 13: Foundations 2.0 review copy. Hidden, password protected (Basic Auth on the Netlify host), noindex.
        { source: '/foundations-2', destination: 'https://aimoms-foundations2-preview.netlify.app/' },
        { source: '/foundations-2/:path*', destination: 'https://aimoms-foundations2-preview.netlify.app/:path*' },
        { source: '/theaim', destination: '/editorial/index.html' },
        { source: '/theaim/:slug([a-z0-9-]+)', destination: '/editorial/:slug.html' },
      ],
      afterFiles: [],
      fallback: [],
    };
  },
};

export default nextConfig;
