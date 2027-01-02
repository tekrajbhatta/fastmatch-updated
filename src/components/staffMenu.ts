/** The admin's menu, for its header (SiteChrome) and the Ad Maker's, which draws its own (app/admin/ad-maker/route.ts). */

// Gil's order, and Social Ads (the user, 2 January 2027) beside Discount codes, as on the dashboard, which has them in the design's groups.
export const ADMIN_MENU = [
  { href: '/admin', label: 'Dashboard' },
  { href: '/admin/events', label: 'Events' },
  { href: '/admin/blasts', label: 'Blasts' },
  { href: '/admin/members', label: 'Members' },
  { href: '/admin/venues', label: 'Venues' },
  { href: '/admin/social-ads', label: 'Social Ads' },
  { href: '/admin/discounts', label: 'Discount codes' },
  { href: '/admin/affiliates', label: 'Affiliates' },
  { href: '/admin/franchises', label: 'Franchises' },
  { href: '/admin/event-types', label: 'Event Types' },
  { href: '/admin/seo', label: 'SEO' },
  { href: '/admin/feedback', label: 'Member Feedback' },
  { href: '/admin/reports', label: 'Reports' },
];

// Gil's list for franchisees (Nov), in his menu's order, plus Members to
// search (his answer 3) and Social Ads (the user, 2 January 2027).
export const FRANCHISEE_MENU = [
  { href: '/admin', label: 'Dashboard' },
  { href: '/admin/events', label: 'Events' },
  { href: '/admin/members', label: 'Members' },
  { href: '/admin/venues', label: 'Venues' },
  { href: '/admin/social-ads', label: 'Social Ads' },
  { href: '/admin/discounts', label: 'Discount codes' },
  { href: '/admin/reports', label: 'Reports' },
];

// The footer's, which have to stay reachable from anywhere.
export const LEGAL_LINKS = [
  { href: '/contact', label: 'Contact' },
  { href: '/terms', label: 'Terms & Conditions' },
  { href: '/privacy', label: 'Privacy Policy' },
];
