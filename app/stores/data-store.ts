import { defineStore } from "pinia";
import type {
  AuthUser,
  UserRole,
} from "~/composables/types-auth/auth.interface";

// =============================================
// JWT DECODE HELPER
// =============================================
interface JwtPayload {
  id: string;
  identifier: string;
  role: string;
  entity_id: string;
  entity_type: string;
  iat: number;
  exp: number;
  [key: string]: any;
}

/**
 * Decode JWT token tanpa library eksternal.
 * CATATAN: Decode ini hanya untuk UX (display nama, route redirect).
 * Verifikasi keamanan sepenuhnya dilakukan di backend via signature check.
 * Tidak ada keputusan security yang boleh bergantung hanya pada hasil decode ini.
 */
function decodeJwt(token: string): JwtPayload | null {
  try {
    const parts = token.split(".");
    if (parts.length !== 3) return null;
    const base64 = parts[1].replace(/-/g, "+").replace(/_/g, "/");
    return JSON.parse(atob(base64));
  } catch {
    return null;
  }
}

/**
 * Cek apakah token sudah expired berdasarkan claim `exp`
 */
function isTokenExpired(payload: JwtPayload | null): boolean {
  if (!payload?.exp) return true;
  return Date.now() >= payload.exp * 1000;
}

export const useDataStore = defineStore("data", {
  state: () => ({
    // UI State
    isMinimized: false,
    isTemporarilyOpen: false,

    // ─────────────────────────────────────────────
    // Access Token — disimpan HANYA di memory (Pinia)
    // Tidak pernah disimpan di cookie atau localStorage.
    // Hilang saat page refresh → plugin auth.client.ts
    // akan melakukan silent refresh untuk mendapatkannya kembali.
    // ─────────────────────────────────────────────
    token: null as string | null,

    // User Profile — disimpan di cookie (non-sensitive, hanya untuk display)
    profile: null as AuthUser | null,

    // Decoded JWT payload untuk akses cepat tanpa decode ulang
    jwtPayload: null as JwtPayload | null,
  }),

  getters: {
    shouldExpand: (state) => !state.isMinimized || state.isTemporarilyOpen,

    isAuthenticated: (state) =>
      !!state.token && !isTokenExpired(state.jwtPayload),
    userRole: (state) => state.jwtPayload?.role as UserRole | undefined,
    userId: (state) => state.jwtPayload?.entity_id as string | undefined,
    userType: (state) => state.jwtPayload?.entity_type as string | undefined,

    isTokenExpiringSoon: (state) => {
      if (!state.jwtPayload?.exp) return true;
      const expiryTime = state.jwtPayload.exp * 1000;
      return Date.now() >= expiryTime - 5 * 60 * 1000;
    },
  },

  actions: {
    // =====================
    // UI HANDLER
    // =====================
    toggleSidebar() {
      this.isMinimized = !this.isMinimized;
    },
    openTemporarily() {
      this.isTemporarilyOpen = true;
    },
    closeTemporarily() {
      this.isTemporarilyOpen = false;
    },

    // =====================
    // PROFILE HANDLER
    // Profile disimpan di cookie biasa (non-httpOnly) karena hanya berisi
    // data display (nama, role) — bukan credential sensitif.
    // =====================
    setProfile(profile: AuthUser) {
      this.profile = profile;
      const profileCookie = useCookie("profile", {
        maxAge: 7 * 24 * 60 * 60,
        sameSite: "strict",
        secure: import.meta.server
          ? process.env.NODE_ENV === "production"
          : location.protocol === "https:",
      });
      profileCookie.value = JSON.stringify(profile);
    },
    clearProfile() {
      this.profile = null;
      const profileCookie = useCookie("profile");
      profileCookie.value = null;
    },

    // =====================
    // TOKEN HANDLER
    // Access token HANYA disimpan di Pinia memory.
    // Tidak ada cookie, tidak ada localStorage.
    // =====================
    setToken(token: string) {
      this.token = token;
      this.jwtPayload = decodeJwt(token);
    },
    clearToken() {
      this.token = null;
      this.jwtPayload = null;
    },

    // =====================
    // CLEAR ALL AUTH DATA
    // =====================
    clearAuth() {
      this.clearToken();
      this.clearProfile();
    },

    // =====================
    // INITIALIZATION
    // Dipanggil oleh auth.client.ts plugin saat boot.
    // Hanya mengembalikan profile dari cookie — token TIDAK dibaca dari cookie.
    // Token baru didapat via silent refresh di plugin.
    // =====================
    initializeProfile() {
      const savedProfile = useCookie("profile").value;
      if (savedProfile) {
        try {
          this.profile =
            typeof savedProfile === "string"
              ? JSON.parse(savedProfile)
              : savedProfile;
        } catch {
          this.profile = null;
        }
      }
    },

    /**
     * @deprecated Digantikan oleh initializeProfile() + auth.client.ts plugin.
     * Dipertahankan sementara agar tidak breaking code lain yang masih memanggilnya.
     */
    initializeFromLocalStorage() {
      this.initializeProfile();
    },

    // =====================
    // JWT HELPERS
    // =====================
    getUserFromToken(): { id: string; role: string; type: string } | null {
      if (!this.jwtPayload || isTokenExpired(this.jwtPayload)) {
        return null;
      }
      return {
        id: this.jwtPayload.entity_id,
        role: this.jwtPayload.role,
        type: this.jwtPayload.entity_type,
      };
    },
  },
});
