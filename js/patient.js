/* patient.js
   - Guard: patient role + profile complete
   - Features:
     * Submit progress updates
     * List your recent progress
   - Collections expected:
     * progress — fields: patient (relation->users), status (text), note (text), created
*/

(() => {
  (async () => {
    const ok = await Dashboard.guardDashboard("patient");
    if (!ok) return;

    const user = PBAuth.getUser();
    const form = document.querySelector("#progress-form");
    const listEl = document.querySelector("#progress-list");

    // ----- SUBMIT PROGRESS -----
    if (form) {
      form.addEventListener("submit", async (e) => {
        e.preventDefault();

        const submitBtn = form.querySelector("button[type=submit]");
        const status =
          form.querySelector('input[name="status"]')?.value.trim() ||
          form.querySelector('select[name="status"]')?.value ||
          "";
        const note = form.querySelector('textarea[name="note"]')?.value.trim() || "";

        if (!status) return showFormMsg(form, "Status is required");

        try {
          submitBtn?.setAttribute("disabled", "true");
          await pb.collection("progress").create({
            patient: user.id,
            status,
            note,
          });
          form.reset();
          await loadProgress();
        } catch (err) {
          console.error(err);
          showFormMsg(form, err?.message || "Failed to submit progress");
        } finally {
          submitBtn?.removeAttribute("disabled");
        }
      });
    }

    // ----- LOAD RECENT PROGRESS -----
    async function loadProgress() {
      try {
        const res = await pb.collection("progress").getList(1, 20, {
          filter: `patient="${user.id}"`,
          sort: "-created",
        });
        renderProgress(listEl, res?.items || []);
      } catch (err) {
        console.error(err);
        renderProgress(listEl, []);
      }
    }

    function renderProgress(container, items) {
      if (!container) return;
      container.innerHTML = "";

      if (!items.length) {
        container.innerHTML = `<div class="empty">No progress yet</div>`;
        return;
      }

      items.forEach((r) => {
        const el = document.createElement("div");
        el.className = "progress-item";
        el.innerHTML = `
          <div class="status">${escapeHTML(r.status)}</div>
          <div class="note">${escapeHTML(r.note || "")}</div>
          <div class="time">${new Date(r.created).toLocaleString()}</div>
        `;
        container.appendChild(el);
      });
    }

    // ----- UTIL: FORM MESSAGES -----
    function showFormMsg(form, msg) {
      let el = form.querySelector(".form-msg");
      if (!el) {
        el = document.createElement("div");
        el.className = "form-msg";
        el.style.color = "red";
        el.style.marginTop = "6px";
        form.appendChild(el);
      }
      el.textContent = msg;
    }

    // ----- UTIL: ESCAPE HTML -----
    function escapeHTML(str) {
      return String(str)
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;");
    }

    await loadProgress();
  })();
})();
