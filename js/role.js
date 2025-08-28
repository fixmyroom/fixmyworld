/* role.js
   - Lets a logged-in user pick a role: sponsor | patient | center
   - Updates the user record, then sends them to profile completion.
*/

(() => {
  if (!PBAuth.requireAuth()) return;

  const form = document.querySelector("#role-form");
  const radios = document.querySelectorAll("input[name=role]");

  // If user already has a role, redirect to profile completion
  const user = PBAuth.getUser();
  if (user?.role) {
    PBAuth.redirect(ROUTES.profile);
    return;
  }

  if (form) {
    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      const submitBtn = form.querySelector("button[type=submit]");
      const chosen = [...radios].find((r) => r.checked)?.value;

      if (!chosen) {
        showError("Please select a role.");
        return;
      }

      try {
        submitBtn?.setAttribute("disabled", "true");
        const updated = await pb.collection("users").update(user.id, {
          role: chosen, // 'sponsor' | 'patient' | 'center'
        });

        // Persist updated user in authStore
        pb.authStore.save(pb.authStore.token, updated);

        // Redirect to profile completion
        PBAuth.redirect(ROUTES.profile);
      } catch (err) {
        console.error(err);
        showError(err?.message || "Failed to update role");
      } finally {
        submitBtn?.removeAttribute("disabled");
      }
    });
  }

  // Utility to show error messages
  function showError(msg) {
    let el = document.querySelector(".form-error");
    if (!el) {
      el = document.createElement("div");
      el.className = "form-error";
      form?.prepend(el);
    }
    el.textContent = msg;
  }
})();
