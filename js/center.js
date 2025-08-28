/* center.js
   - Guard: center role + profile complete
   - Features:
     * Overview: latest patients, sponsors, alerts
     * Resolve alerts
   - Collections expected:
     * users (auth) — filter by role
     * alerts — fields: patient (relation->users), type, message, created, resolved (bool)
*/

(() => {
  (async () => {
    // 1️⃣ Guard access to center dashboard
    const ok = await Dashboard.guardDashboard("center");
    if (!ok) return;

    const patientsEl = document.querySelector("#patients-list");
    const sponsorsEl = document.querySelector("#sponsors-list");
    const alertsEl = document.querySelector("#alerts-list");

    // 2️⃣ Load initial data
    await Promise.all([
      loadPeople("patient", patientsEl),
      loadPeople("sponsor", sponsorsEl)
    ]);
    await loadAlerts();

    // 3️⃣ Realtime alerts subscription
    await Dashboard.subscribe("alerts", null, async (e) => {
      await loadAlerts();
    });

    // --- Load users by role ---
    async function loadPeople(role, container) {
      if (!container) return;
      try {
        const res = await pb.collection("users").getList(1, 20, {
          filter: `role="${role}"`,
          sort: "-created"
        });
        renderUsers(container, res?.items || []);
      } catch (err) {
        console.error(err);
        renderUsers(container, []);
      }
    }

    function renderUsers(container, items) {
      container.innerHTML = "";
      if (!items.length) {
        container.innerHTML = `<div class="empty">No records found</div>`;
        return;
      }
      items.forEach((u) => {
        const el = document.createElement("div");
        el.className = "user-item";
        el.innerHTML = `
          <div class="name">${escapeHTML(u.fullName || u.email)}</div>
          <div class="meta">${escapeHTML(u.email)}</div>
        `;
        container.appendChild(el);
      });
    }

    // --- Load alerts ---
    async function loadAlerts() {
      if (!alertsEl) return;
      try {
        const res = await pb.collection("alerts").getList(1, 50, {
          sort: "-created",
          expand: "patient"
        });
        renderAlerts(alertsEl, res?.items || []);
      } catch (err) {
        console.error(err);
        renderAlerts(alertsEl, []);
      }
    }

    function renderAlerts(container, items) {
      container.innerHTML = "";
      if (!items.length) {
        container.innerHTML = `<div class="empty">No alerts</div>`;
        return;
      }

      items.forEach((a) => {
        const el = document.createElement("div");
        el.className = "alert-card";
        el.innerHTML = `
          <div class="alert-card-type">${escapeHTML(a.type || "Alert")}</div>
          <div class="alert-card-msg">${escapeHTML(a.message || "")}</div>
          <div class="alert-card-meta">
            <span class="alert-card-source">${escapeHTML(a.expand?.patient?.fullName || a.expand?.patient?.email || "")}</span>
            <span class="alert-card-time">${new Date(a.created).toLocaleString()}</span>
          </div>
          <button class="resolve-btn" data-id="${a.id}" ${a.resolved ? "disabled" : ""}>
            ${a.resolved ? "Resolved" : "Resolve"}
          </button>
        `;
        container.appendChild(el);
      });

      // Add resolve button listeners
      container.querySelectorAll(".resolve-btn").forEach((btn) => {
        btn.addEventListener("click", async () => {
          const id = btn.getAttribute("data-id");
          try {
            btn.setAttribute("disabled", "true");
            await pb.collection("alerts").update(id, { resolved: true });
            await loadAlerts();
          } catch (err) {
            console.error(err);
            btn.removeAttribute("disabled");
          }
        });
      });
    }

    // --- Utility: escape HTML ---
    function escapeHTML(str) {
      return String(str || "")
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;");
    }
  })();
})();
