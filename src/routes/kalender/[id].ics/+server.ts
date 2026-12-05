// Old feed URL, kept for existing calendar subscriptions: served directly, not redirected,
// because not every calendar app follows redirects when it refreshes a feed.
export { GET } from '../../calendar/[id].ics/+server.ts';
