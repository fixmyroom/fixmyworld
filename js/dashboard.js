/* dashboard.js
   - Shared helpers for all dashboards:
     * Auth + role + profile guards
     * Logout binding
     * Minimal realtime helper
*/

(() => {
  if (!window.PBAuth || !window.pb) {
    console.error("PocketBase not ready in dashboard.js");
    return;
  }

  // --- Attach logout buttons ---
  document.querySelectorAll(".logout-btn").forEach((btn) => {
    btn.addEventListener("click", async (e) => {
      e.preventDefault();
      try {
        await PBAuth.signOut();
        window.location.href = "index.html"; // redirect after logout
      } catch (err) {
        console.error("Logout failed:", err);
      }
    });
  });

  // --- Guard: ensure dashboard access ---
  async function guardDashboard(expectedRole) {
    // Require user login
    if (!PBAuth.requireAuth()) return false;
    // Require role selected
    if (!PBAuth.requireRoleSelected()) return false;
    // Require profile completed
    if (!PBAuth.requireProfileComplete()) return false;

    const user = PBAuth.getUser();
    if (expectedRole && user.role !== expectedRole) {
      // Redirect to profile page if role mismatch
      PBAuth.redirect(ROUTES.profile);
      return false;
    }
    return true;
  }

  // --- Basic realtime subscription helper ---
  async function subscribe(collection, filter, handler) {
    if (!collection || typeof handler !== "function") return null;

    // Subscribe to all changes in the collection
    const unsubscribeFn = pb.collection(collection).subscribe("*", (e) => {
      try {
        // Apply optional filter function
        if (!filter || filter(e.record)) handler(e);
      } catch (err) {
        console.error("Realtime handler error:", err);
      }
    });

    return unsubscribeFn;
  }

  // --- Unsubscribe helper ---
  function unsubscribe(collection) {
    try {
      if (collection) pb.collection(collection).unsubscribe("*");
    } catch (err) {
      // silently ignore
    }
  }

  // --- Expose globally ---
  window.Dashboard = { guardDashboard, subscribe, unsubscribe };
})();
