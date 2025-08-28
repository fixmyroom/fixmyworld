/* main.js
   - Handles login and signup flows (if forms exist on the page).
   - After auth, routes user to role/profile/dashboard according to state.
*/

(() => {
  if (!window.pb || !window.PBAuth) {
    console.error("PocketBase config not loaded.");
    return;
  }

  const { getUser, isLoggedIn, redirect, redirectToDashboardByRole } = PBAuth;

  // ----- COMMON POST-AUTH ROUTING -----
  async function routeAfterAuth() {
    const user = getUser();
    if (!user) return redirect(ROUTES.index);

    if (!user.role) return redirect(ROUTES.role);
    if (!user.profileComplete) return redirect(ROUTES.profile);

    return redirectToDashboardByRole(user.role);
  }

  // ----- LOGIN -----
  const loginForm = document.querySelector("#login-form");
  if (loginForm) {
    loginForm.addEventListener("submit", async (e) => {
      e.preventDefault();
      const submitBtn = loginForm.querySelector("button[type=submit]");
      const email = loginForm.querySelector("input[name=email]").value.trim();
      const password = loginForm.querySelector("input[name=password]").value;

      try {
        submitBtn?.setAttribute("disabled", "true");
        await pb.collection("users").authWithPassword(email, password);
        await routeAfterAuth();
      } catch (err) {
        console.error(err);
        showFormError(loginForm, err?.message || "Login failed");
      } finally {
        submitBtn?.removeAttribute("disabled");
      }
    });
  }

  // ----- SIGNUP -----
  const signupForm = document.querySelector("#signup-form");
  if (signupForm) {
    signupForm.addEventListener("submit", async (e) => {
      e.preventDefault();
      const submitBtn = signupForm.querySelector("button[type=submit]");
      const email = signupForm.querySelector("input[name=email]").value.trim();
      const password = signupForm.querySelector("input[name=password]").value;
      const passwordConfirm = signupForm.querySelector("input[name=passwordConfirm]").value;

      if (password !== passwordConfirm) {
        return showFormError(signupForm, "Passwords do not match");
      }

      // Base user fields
      const data = {
        email,
        password,
        passwordConfirm,
        role: "", // role not selected yet
        profileComplete: false,
      };

      try {
        submitBtn?.setAttribute("disabled", "true");
        await pb.collection("users").create(data);
        await pb.collection("users").authWithPassword(email, password);
        await routeAfterAuth();
      } catch (err) {
        console.error(err);
        showFormError(signupForm, err?.message || "Signup failed");
      } finally {
        submitBtn?.removeAttribute("disabled");
      }
    });
  }

  // ----- AUTO-ROUTE IF ALREADY LOGGED IN ON ENTRY PAGES -----
  const isEntryPage = [ROUTES.index, ROUTES.signup].some((r) =>
    location.pathname.endsWith(r)
  );
  if (isEntryPage && isLoggedIn()) {
    routeAfterAuth();
  }

  // ----- UTIL -----
  function showFormError(form, msg) {
    let el = form.querySelector(".form-error");
    if (!el) {
      el = document.createElement("div");
      el.className = "form-error";
      el.style.color = "red";
      el.style.marginTop = "8px";
      form.appendChild(el);
    }
    el.textContent = msg;
  }
})();
