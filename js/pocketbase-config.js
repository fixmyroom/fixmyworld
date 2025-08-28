/* pocketbase-config.js
   - Creates a single PocketBase client and persists auth in localStorage.
   - Exposes tiny helpers and route constants for the whole app.
   - REQUIREMENT: include PocketBase UMD before this file:
     <script src="https://unpkg.com/pocketbase/dist/pocketbase.umd.js"></script>
*/

(() => {
  // ----- CONFIG -----
  const PB_URL = window.PB_URL || "http://127.0.0.1:8090";

  // ----- CLIENT -----
  if (!window.PocketBase) {
    console.error("PocketBase SDK not found. Include the UMD script before pocketbase-config.js");
    return;
  }

  const pb = new PocketBase(PB_URL);

  // ----- AUTH STATE PERSISTENCE -----
  const AUTH_KEY = "pb_auth";

  try {
    const saved = localStorage.getItem(AUTH_KEY);
    if (saved) {
      const data = JSON.parse(saved);
      pb.authStore.save(data.token, data.model);
    }
  } catch (e) {
    console.warn("Auth restore failed:", e);
  }

  pb.authStore.onChange(() => {
    try {
      const state = JSON.stringify({ token: pb.authStore.token, model: pb.authStore.model });
      localStorage.setItem(AUTH_KEY, state);
    } catch (e) {
      console.warn("Auth persist failed:", e);
    }
  });

  // ----- ROUTES -----
  const ROUTES = Object.freeze({
    index: "index.html",
    signup: "signup.html",
    role: "role.html",
    profile: "profile.html",
    sponsor: "sponsor-dashboard.html",
    patient: "patient-dashboard.html",
    center: "center-dashboard.html",
  });

  // ----- HELPERS -----
  function getUser() {
    return pb.authStore.model || null;
  }

  function isLoggedIn() {
    return pb.authStore.isValid && !!getUser();
  }

  function signOut() {
    pb.authStore.clear();
    localStorage.removeItem(AUTH_KEY);
    redirect(ROUTES.index);
  }

  function redirect(path) {
    if (!path) return;
    if (location.pathname.endsWith(path)) return;
    location.href = path;
  }

  function redirectToDashboardByRole(role) {
    switch (role) {
      case "sponsor": return redirect(ROUTES.sponsor);
      case "patient": return redirect(ROUTES.patient);
      case "center":  return redirect(ROUTES.center);
      default:       return redirect(ROUTES.role);
    }
  }

  // ----- GUARDS -----
  function requireAuth() {
    if (!isLoggedIn()) {
      redirect(ROUTES.index);
      return false;
    }
    return true;
  }

  function requireRoleSelected() {
    const user = getUser();
    if (!user?.role) {
      redirect(ROUTES.role);
      return false;
    }
    return true;
  }

  function requireProfileComplete() {
    const user = getUser();
    if (!user?.profileComplete) {
      redirect(ROUTES.profile);
      return false;
    }
    return true;
  }

  // ----- EXPOSE GLOBALS -----
  window.pb = pb;
  window.ROUTES = ROUTES;
  window.PBAuth = {
    getUser,
    isLoggedIn,
    signOut,
    redirect,
    redirectToDashboardByRole,
    requireAuth,
    requireRoleSelected,
    requireProfileComplete,
  };
})();
