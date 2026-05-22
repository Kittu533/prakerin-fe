/**
 * Test Suite: Access Token in Memory Security
 *
 * Memverifikasi bahwa strategi "Access Token in Memory" berjalan dengan benar:
 * 1. Access token TIDAK tersimpan di cookie atau localStorage setelah login
 * 2. Access token di-restore via silent refresh saat page reload
 * 3. Tanpa refresh token yang valid → user redirect ke login
 * 4. Cookie token lama tidak lagi dipakai sebagai auth
 *
 * ─── Batasan yang perlu dipahami ─────────────────────────────────────────────
 * Cypress TIDAK bisa membaca httpOnly cookie dari browser (by design).
 * Kita tidak bisa verifikasi refresh token cookie secara langsung.
 * Yang bisa ditest:
 *   ✅ Token TIDAK ada di accessible cookies (non-httpOnly)
 *   ✅ Token TIDAK ada di localStorage
 *   ✅ Plugin auth.client.ts memanggil /auth/refresh saat boot
 *   ✅ Tanpa stub refresh → user ke-redirect ke login
 *   ✅ Dengan stub refresh valid → user tetap login setelah reload
 *   ✅ Token "token" cookie lama tidak lagi digunakan untuk auth
 * ─────────────────────────────────────────────────────────────────────────────
 */

describe("Token Security: Access Token in Memory", () => {
  // ─── 1. Token tidak tersimpan di cookie atau localStorage ────────────────
  describe("Setelah login", () => {
    beforeEach(() => {
      cy.loginAs("admin");
    });

    it("access token TIDAK tersimpan di cookie yang bisa dibaca JS", () => {
      cy.getCookies().then((cookies) => {
        const tokenCookie = cookies.find((c) => c.name === "token");
        expect(tokenCookie, "cookie 'token' tidak boleh ada").to.be.undefined;
      });
    });

    it("access token TIDAK tersimpan di localStorage", () => {
      cy.window().then((win) => {
        const tokenInStorage = win.localStorage.getItem("token");
        expect(tokenInStorage, "token tidak boleh ada di localStorage").to.be.null;
      });
    });

    it("hanya profile cookie yang boleh ada (bukan credential)", () => {
      cy.getCookies().then((cookies) => {
        const cookieNames = cookies.map((c) => c.name);
        // Profile cookie boleh ada (data display, bukan token)
        expect(cookieNames).to.include("profile");
        // Token cookie tidak boleh ada
        expect(cookieNames).not.to.include("token");
        expect(cookieNames).not.to.include("tokenSignature");
      });
    });
  });

  // ─── 2. Silent refresh saat page reload ─────────────────────────────────
  describe("Silent refresh saat page reload", () => {
    it("plugin memanggil /auth/refresh saat boot di halaman protected", () => {
      // Intercept refresh sebelum visit — plugin akan memanggilnya saat boot
      cy.intercept("POST", "**/auth/refresh").as("silentRefresh");

      // Kunjungi halaman protected (bukan login/publik)
      cy.visit("/admin");

      cy.wait("@silentRefresh").then((interception) => {
        expect(interception.request.url).to.include("/auth/refresh");
      });
    });

    it("plugin TIDAK memanggil /auth/refresh di halaman login", () => {
      cy.intercept("POST", "**/auth/refresh").as("refreshCall");

      cy.visit("/login");
      cy.waitForHydration();

      // Tidak boleh ada call ke /auth/refresh dari halaman publik
      cy.get("@refreshCall.all").should("have.length", 0);
    });

    it("user tetap terauthentikasi setelah reload dengan refresh token valid", () => {
      // Setup: stub refresh dengan token valid
      cy.loginAs("admin");
      cy.url().should("include", "/admin");

      // Stub refresh untuk simulasi reload
      cy.stubDashboard("admin");
      cy.intercept("POST", "**/auth/refresh", {
        statusCode: 200,
        body: {
          success: true,
          message: "Token refreshed",
          data: {
            accessToken: (() => {
              // Buat token baru yang valid
              const nowInSeconds = Math.floor(Date.now() / 1000);
              const header = Cypress.Buffer.from(
                JSON.stringify({ alg: "HS256", typ: "JWT" }),
              )
                .toString("base64")
                .replace(/\+/g, "-")
                .replace(/\//g, "_")
                .replace(/=+$/g, "");
              const payload = Cypress.Buffer.from(
                JSON.stringify({
                  id: "auth-admin-debug",
                  identifier: "admin",
                  role: "admin",
                  entity_id: "ADMIN-SYSTEM-DEFAULT",
                  entity_type: "admin",
                  iat: nowInSeconds,
                  exp: nowInSeconds + 3600,
                }),
              )
                .toString("base64")
                .replace(/\+/g, "-")
                .replace(/\//g, "_")
                .replace(/=+$/g, "");
              return `${header}.${payload}.reload-signature`;
            })(),
            refreshToken: "refresh-admin-reload-stub",
          },
        },
      }).as("refreshOnReload");

      cy.reload();
      cy.wait("@refreshOnReload");
      cy.url().should("include", "/admin");
    });
  });

  // ─── 3. Tanpa refresh token → redirect ke login ──────────────────────────
  describe("Tanpa refresh token yang valid", () => {
    it("akses halaman protected tanpa refresh token → redirect ke /login", () => {
      // Stub refresh agar return 401 (tidak ada refresh token)
      cy.intercept("POST", "**/auth/refresh", {
        statusCode: 401,
        body: { success: false, message: "Refresh token tidak ditemukan" },
      }).as("refreshFailed");

      // Pastikan tidak ada cookie yang tersisa
      cy.clearCookies();

      cy.visit("/admin");
      cy.wait("@refreshFailed");
      cy.url().should("include", "/login");
    });

    it("setelah logout, akses halaman protected → redirect ke /login", () => {
      cy.loginAs("admin");
      cy.url().should("include", "/admin");

      // Stub logout dan refresh gagal
      cy.intercept("POST", "**/auth/logout", {
        statusCode: 200,
        body: { success: true, message: "Logout berhasil" },
      }).as("logout");

      cy.intercept("POST", "**/auth/refresh", {
        statusCode: 401,
        body: { success: false, message: "Refresh token tidak valid" },
      }).as("refreshAfterLogout");

      // Hapus profile cookie untuk simulasi logout bersih
      cy.clearCookies();
      cy.visit("/admin");

      cy.url().should("include", "/login");
    });
  });

  // ─── 4. Cookie "token" lama tidak dipakai untuk auth ────────────────────
  describe("Cookie token lama tidak bisa digunakan", () => {
    it("set cookie 'token' lama secara manual tidak memberi akses", () => {
      // Stub refresh agar gagal (tidak ada httpOnly refresh token)
      cy.intercept("POST", "**/auth/refresh", {
        statusCode: 401,
        body: { success: false, message: "Refresh token tidak ditemukan" },
      }).as("refreshFailed");

      // Coba set cookie "token" seperti behavior lama
      const fakeToken = "eyJhbGciOiJIUzI1NiJ9.eyJyb2xlIjoiYWRtaW4ifQ.fake";
      cy.setCookie("token", fakeToken);
      cy.setCookie("tokenSignature", "fake-sig");

      cy.visit("/admin");
      cy.wait("@refreshFailed");

      // Harus tetap ke-redirect ke login karena app tidak baca cookie token lagi
      cy.url().should("include", "/login");
    });
  });
});

/**
 * Test Suite: Auth Guard Role Protection
 * (Diupdate untuk kompatibilitas dengan flow baru seedSession)
 */
describe("Auth Guard: Role Protection", () => {
  it("tata usaha tidak boleh akses halaman admin", () => {
    cy.seedSession("tata_usaha");
    cy.visit("/admin");
    cy.url().should("include", "/tata-usaha");
  });

  it("admin tidak boleh akses halaman tata usaha", () => {
    cy.seedSession("admin");
    cy.visit("/tata-usaha");
    cy.url().should("include", "/admin");
  });

  it("siswa tidak boleh akses halaman guru", () => {
    cy.seedSession("siswa");
    cy.visit("/guru");
    cy.url().should("include", "/siswa");
  });

  it("guru tidak boleh akses halaman admin", () => {
    cy.seedSession("guru");
    cy.visit("/admin");
    cy.url().should("include", "/guru");
  });
});
