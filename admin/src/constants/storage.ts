// Mirrored to a cookie because proxy.ts can't read localStorage.
export const SESSION_TOKEN_KEY = "store_admin_session_token";

// Cookie Max-Age only; the backend decides session validity.
export const SESSION_COOKIE_MAX_AGE_SECONDS = 60 * 60 * 24 * 7;
export const SIDEBAR_COLLAPSED_KEY = "store_admin_sidebar_collapsed";
export const SIDEBAR_COLLAPSED_EVENT = "store:sidebar-collapsed";
// Last query string each page had in this tab, so the breadcrumb returns to a list as it was left.
export const RETURN_QUERIES_KEY = "store_admin_return_queries";
// This tab's in-app pages, oldest first, so "back" knows where the person really came from.
export const NAV_HISTORY_KEY = "store_admin_nav_history";
// The key each browser history entry carries its position under.
export const NAV_HISTORY_INDEX_STATE = "__storeNavIndex";
// Section cards the reader folded away, by their test-selector name; per browser, never synced.
export const COLLAPSED_SECTIONS_KEY = "store_admin_collapsed_sections";
export const COLLAPSED_SECTIONS_EVENT = "store:collapsed-sections";
