/* sponsor.js
   - Guard: sponsor role + profile complete
   - Features:
     * Link a patient by email
     * List linked patients
     * Listen to alerts for linked patients
   - Collections expected:
     * users (auth) — fields: role, profileComplete, fullName, etc.
     * links — fields: sponsor (relation->users), patient (relation->users)
     * alerts — fields: patient (relation->users), type, message, created
*/

(() => {
  (async () => {
    const ok = await Dashboard.guardDashboard("sponsor");
    if (!ok) return;

    const user = PBAuth.getUser();
    const linkForm = document.querySelector("#link-patient-form");
    const linkInput = linkForm?.querySelector('input[name="patientEmail"]');
    const listEl = document.querySelector("#linked-patients");
    const alertsEl = document.querySelector("#alerts");

    // ----- LINK PATIENT -----
    if (linkForm) {
      linkForm.addEventListener("submit", async (e) => {
        e.preventDefault();
        const email = linkInput?.value.trim();
        if (!email) return showFormMsg(linkForm, "Enter patient email");

        try {
          linkForm.querySelector("button[type=submit]")?.setAttribute("disabled", "true");

          const patient = await pb.collection("users").getFirstListItem(
            `email="${escapeFilter(email)}" && role="patient"`
          );

          // Check if link already exists
          const existing = await pb.collection("links").getList(1, 1, {
            filter: `sponsor="${user.id}" && patient="${patient.id}"`,
          });

          if (existing?.items?.length) {
            showFormMsg(linkForm, "Already linked to this patient");
          } else {
            await pb.collection("links").create({ sponsor: user.id, patient: patient.id });
            showFormMsg(linkForm, "Linked successfully");
            await loadLinkedPatients();
          }
        } catch (err) {
          console.error(err);
          showFormMsg(linkForm, err?.message || "Failed to link patient");
        } finally {
          linkForm.querySelector("button[type=submit]")?.removeAttribute("disabled");
        }
      });
    }

    // ----- LIST LINKED PATIENTS -----
    async function loadLinkedPatients() {
      try {
        const res = await pb.collection("links").getFullList({
          filter: `sponsor="${user.id}"`,
          expand: "patient",
          sort: "-created",
        });

        renderList(
          listEl,
          res.map((r) => r.expand?.patient).filter(Boolean),
          (p) => `${p.fullName || p.email} — ${p.email}`
        );

        // Re-bind alerts subscription
        alertsUnsub?.(); // cleanup previous
        alertsUnsub = await bindAlerts(res.map((r) => r.patient));
      } catch (err) {
        console.error(err);
        renderList(listEl, [], () => "Failed to load patients");
      }
    }

    // ----- ALERTS SUBSCRIPTION -----
    let alertsUnsub = null;
    async function bindAlerts(patientIds) {
      if (!patientIds?.length) return () => {};
      const set = new Set(patientIds);
      const handler = (e) => {
        const rec = e.record;
        if (rec?.patient && set.has(rec.patient)) {
          appendAlert(alertsEl, rec);
        }
      };
      await Dashboard.subscribe("alerts", null, handler);
      return () => Dashboard.unsubscribe("alerts");
    }

    function appendAlert(container, rec) {
      if (!container) return;
      const el = document.createElement("div");
      el.className = "alert";
      el.innerHTML = `
        <div class="alert-type">${escapeHTML(rec.type || "Alert")}</div>
        <div class="alert-msg">${escapeHTML(rec.message || "")}</div>
        <div class="alert-time">${new Date(rec.created).toLocaleString()}</div>
      `;
      container.prepend(el);
    }

    // ----- UTIL -----
    function renderList(container, items, toText) {
      if (!container) return;
      container.innerHTML = "";
      if (!items?.length) {
        container.innerHTML = `<div class="empty">No patients linked yet</div>`;
        return;
      }
      items.forEach((item) => {
        const li = document.createElement("div");
        li.className = "list-item";
        li.textContent = toText(item);
        container.appendChild(li);
      });
    }

    function showFormMsg(form, msg) {
      let el = form.querySelector(".form-msg");
      if (!el) {
        el = document.createElement("div");
        el.className = "form-msg";
        form.appendChild(el);
      }
      el.textContent = msg;
    }

    function escapeFilter(v) {
      return String(v).replace(/"/g, '\\"');
    }

    function escapeHTML(str) {
      return String(str)
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;");
    }

    // ----- INIT -----
    await loadLinkedPatients();
  })();
})();
