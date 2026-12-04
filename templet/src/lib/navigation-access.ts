import type { NavItem } from "@/data/navigation";
import type { UserProfile } from "@/lib/api";

/**
 * Single source of truth for navbar visibility.
 *
 * Decisions come from the authenticated backend profile (`is_admin`,
 * `is_supervisor`) — never from a value the browser can set on its own.
 * This only hides links; every admin API/page is additionally protected by
 * Laravel middleware and the admin layout guard.
 */
export function canSeeNavItem(item: NavItem, user: UserProfile | null): boolean {
  if (item.requiresAdmin) return Boolean(user?.is_admin);
  if (item.requiresAuth) return Boolean(user);
  return true;
}

export function filterNavigationItems(items: NavItem[], user: UserProfile | null): NavItem[] {
  return items.reduce<NavItem[]>((visible, item) => {
    if (!canSeeNavItem(item, user)) return visible;

    if (item.children) {
      const children = filterNavigationItems(item.children, user);
      // A dropdown with nothing visible inside is not rendered at all.
      if (children.length === 0) return visible;
      visible.push({ ...item, children });
      return visible;
    }

    visible.push(item);
    return visible;
  }, []);
}
