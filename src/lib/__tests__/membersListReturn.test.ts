import { describe, it, expect, afterEach, vi } from 'vitest';
import { backToMembersList, rememberMembersList, savedMembersList, MEMBERS_LIST } from '@/lib/membersListReturn';

/**
 * "Back to members" (a member's page, Add member, Blast filtered members)
 * returns to the Members list as it was left: the same page, filter and
 * sort, remembered for the browser tab (Gil, Dec 2026).
 */

function fakeStorage() {
  const items = new Map<string, string>();
  return {
    getItem: (key: string) => items.get(key) ?? null,
    setItem: (key: string, value: string) => { items.set(key, String(value)); },
    removeItem: (key: string) => { items.delete(key); },
  };
}

afterEach(() => { vi.unstubAllGlobals(); });

describe('"Back to members"', () => {
  it('goes back to the list as it was left: same page, filter and sort', () => {
    vi.stubGlobal('sessionStorage', fakeStorage());
    rememberMembersList('/admin/members?gender=FEMALE&cityId=syd&sort=lastLogin&dir=desc&page=40');
    expect(backToMembersList(savedMembersList())).toBe('/admin/members?gender=FEMALE&cityId=syd&sort=lastLogin&dir=desc&page=40');
  });

  it('is the first page when nothing was remembered (a new tab) or storage is blocked', () => {
    vi.stubGlobal('sessionStorage', fakeStorage());
    expect(backToMembersList(savedMembersList())).toBe(MEMBERS_LIST);

    const blocked = () => { throw new Error('storage blocked'); };
    vi.stubGlobal('sessionStorage', { getItem: blocked, setItem: blocked, removeItem: blocked });
    expect(() => rememberMembersList('/admin/members?page=2')).not.toThrow();
    expect(savedMembersList()).toBeNull();
    expect(backToMembersList(savedMembersList())).toBe(MEMBERS_LIST);
  });

  it('only ever leads to the Members list itself', () => {
    for (const bad of [
      'https://evil.example/admin/members', '//evil.example', 'javascript:alert(1)',
      '/admin/members/cm123', '/admin/membersX', '/admin/events?page=2',
      '/admin/members?page=2#x', '/admin/members? page=2', '',
    ]) expect(backToMembersList(bad), bad).toBe(MEMBERS_LIST);

    vi.stubGlobal('sessionStorage', fakeStorage());
    rememberMembersList('https://evil.example/');
    expect(backToMembersList(savedMembersList())).toBe(MEMBERS_LIST);
  });

  it('from the blast page: the list that was left if it had the same filter, otherwise that filter\'s first page', () => {
    const left = '/admin/members?cityId=syd&gender=FEMALE&sort=lastLogin&dir=desc&page=3';
    expect(backToMembersList(left, 'gender=FEMALE&cityId=syd')).toBe(left);
    expect(backToMembersList(left, 'cityId=mel')).toBe('/admin/members?cityId=mel');
    expect(backToMembersList(left, '')).toBe(MEMBERS_LIST);
    expect(backToMembersList('/admin/members?page=4', '')).toBe('/admin/members?page=4');
    expect(backToMembersList(null, 'cityId=syd')).toBe('/admin/members?cityId=syd');
  });
});
