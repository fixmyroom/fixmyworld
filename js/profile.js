/* profile.js
   - Ensures auth + role exists.
   - Shows a single profile form; fields can be conditional by role.
   - Saves fields on the auth user record and marks profileComplete = true.
*/

(() => {
  if (!PBAuth.requireAuth()) return;
  if (!PBAuth.requireRoleSelected()) return;

  const user = PBAuth.getUser();
  const form = document.querySelector("#profile-form");
  const roleLabel = document.querySelector("[data-role-label]");
  if (roleLabel) roleLabel.textContent = user.role;

  // Toggle field groups by role
  toggleRoleFields(user.role);

  // Pre-fill form if data exists
  prefillForm(form, user);

  if (form) {
    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      const submitBtn = form.querySelector("button[type=submit]");
      const payload = collectForm(form);

      try {
        submitBtn?.setAttribute("disabled", "true");
        const updated = await pb.collection("users").update(user.id, {
          ...payload,
          profileComplete: true,
        });
        // Update authStore with latest user
        pb.authStore.save(pb.authStore.token, updated);
        PBAuth.redirectToDashboardByRole(updated.role);
      } catch (err) {
        console.error(err);
        showError(form, err?.message || "Failed to save profile");
      } finally {
        submitBtn?.removeAttribute("disabled");
      }
    });
  }

  // ----- UTILITIES -----
  function prefillForm(form, u) {
    if (!form) return;
    const map = {
      fullName: u.fullName || "",
      phone: u.phone || "",
      // sponsor fields
      orgName: u.orgName || "",
      // patient fields
      age: u.age || "",
      emergencyContact: u.emergencyContact || "",
      // center fields
      centerName: u.centerName || "",
      centerAddress: u.centerAddress || "",
    };
    Object.keys(map).forEach((name) => {
      const input = form.querySelector(`[name="${name}"]`);
      if (input) input.value = map[name];
    });
  }

  function collectForm(form) {
    const fd = new FormData(form);
    const obj = Object.fromEntries(fd.entries());
    // Convert numeric fields
    if (obj.age) obj.age = Number(obj.age) || null;
    return obj;
  }

  function toggleRoleFields(role) {
    document.querySelectorAll("[data-role-group]").forEach((el) => {
      const target = el.getAttribute("data-role-group");
      el.style.display = target === role ? "" : "none";
    });
  }

  function showError(form, msg) {
    let el = form.querySelector(".form-error");
    if (!el) {
      el = document.createElement("div");
      el.className = "form-error";
      form.prepend(el);
    }
    el.textContent = msg;
  }
})();
