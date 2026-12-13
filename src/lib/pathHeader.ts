/**
 * The address asked for, set by middleware on every page request, for the
 * layouts, which can't otherwise see it: the admin's (a session that turns
 * out to be expired goes back to login with it), Log in and Sign up's, which
 * send on someone already logged in to its ?next= (alreadyLoggedIn.ts), and
 * the root one, for an event's old address (eventAddress.ts). A value sent
 * by the browser is always replaced.
 */
export const PATH_HEADER = 'x-fm-path';
