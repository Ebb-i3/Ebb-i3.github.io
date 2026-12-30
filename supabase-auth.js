// KWTP account forms — Supabase Auth (public browser configuration).
(() => {
    "use strict";
    const login = document.getElementById("login-form");
    const signup = document.getElementById("signup-form");
    const form = login || signup;

    function createAuthClient() {
        if (!window.supabase || typeof window.supabase.createClient !== "function") {
            throw new Error("Supabase Auth is unavailable");
        }
        return window.supabase.createClient(
            "https://nxqosclxrlcjlheeotfa.supabase.co",
            "sb_publishable_b93CcDuuIVKC8RkLuU7xUQ_Rny3Yq6_"
        );
    }

    function homeUrl() {
        return new URL("./", window.location.href).href;
    }

    function returnHome() {
        window.location.replace(homeUrl());
    }

    // Signed-in members continue to the five-step registration.
    function goToRegistration() {
        window.location.replace(new URL("register.html", window.location.href).href);
    }

    // The public homepage stays unchanged for visitors who are signed out.
    // The same button provides access to the account's sign-out screen after login.
    if (!form) {
        const join = document.getElementById("join-us-btn");
        if (!join) return;
        try {
            const homeClient = createAuthClient();
            homeClient.auth.onAuthStateChange((event, session) => {
                join.textContent = session ? "My Account" : "Join Us";
                join.href = session ? "login.html?account=1" : "signup.html";
            });
        } catch (error) {
            // Keep the original signup link usable if the SDK cannot load.
        }
        return;
    }

    const message = document.getElementById(login ? "login-message" : "signup-message");
    const submit = form.querySelector('button[type="submit"]');
    const email = document.getElementById(login ? "login-email" : "signup-email");
    const password = document.getElementById(login ? "login-password" : "signup-password");
    const forgot = document.getElementById("forgot-password");
    const label = login && form.querySelector('label[for="login-password"]');
    const emailGroup = email.closest(".auth-form-group");
    const passwordGroup = password.closest(".auth-form-group");
    const buttonLabel = submit.querySelector("span");
    const accountPrompt = login && document.querySelector(".auth-switch p");
    const accountLink = login && document.querySelector(".auth-switch a");
    const defaultLabel = login ? "Sign In" : "Create Account";
    const heading = login && document.querySelector(".auth-heading h1");
    const headingAccent = heading && heading.querySelector("span");
    const eyebrow = login && document.querySelector(".auth-heading .auth-eyebrow");
    const headingDescription = login && document.querySelector(".auth-heading p:last-child");
    const query = new URLSearchParams(window.location.search);
    const resetRequested = query.has("reset");
    const accountRequested = login && query.get("account") === "1";
    const confirmationPending = login && query.get("confirm") === "1";
    // Capture Supabase\'s implicit confirmation marker before the SDK clears the fragment.
    // The marker only changes the UI/sign-out flow; it cannot grant authentication.
    const fragment = new URLSearchParams(window.location.hash.slice(1));
    const confirmationType = fragment.get("type");
    const registrationLogin = login && !resetRequested && (query.get("registered") === "1" ||
        (fragment.has("access_token") && (confirmationType === "signup" || confirmationType === "email")));
    let mode = resetRequested && login ? "waiting" : registrationLogin ? "registration-waiting" : "normal";
    let registrationCleanupFailed = false;
    let client;
    let busy = false;

    function show(type, text) {
        message.className = "auth-message " + type;
        message.textContent = text;
        message.hidden = false;
    }

    function setLabel(text) {
        if (buttonLabel) buttonLabel.textContent = text;
        else submit.firstChild.textContent = text + " ";
    }

    function setBusy(value) {
        busy = value;
        submit.disabled = value || mode === "waiting" || mode === "registration-waiting" || !client;
        setLabel(value ? "Processing..." :
            mode === "recovery" ? "Update Password" :
            mode === "signed-in" ? "Sign Out" : defaultLabel);
        if (forgot) forgot.setAttribute("aria-disabled", String(value));
    }

    function setMode(next) {
        mode = next;
        if (login) {
            emailGroup.hidden = next === "recovery" || next === "signed-in";
            passwordGroup.hidden = next === "signed-in";
            email.disabled = next === "recovery" || next === "signed-in";
            password.disabled = next === "signed-in";
            forgot.hidden = next === "recovery" || next === "signed-in";
            // The existing flex styles override the hidden attribute on some controls.
            emailGroup.style.display = emailGroup.hidden ? "none" : "";
            passwordGroup.style.display = passwordGroup.hidden ? "none" : "";
            forgot.style.display = forgot.hidden ? "none" : "";
            label.textContent = next === "recovery" ? "New Password" : "Password";
            password.autocomplete = next === "recovery" ? "new-password" : "current-password";
            password.placeholder = next === "recovery" ? "Enter your new password" : "Enter your password";
            password.minLength = next === "recovery" ? 8 : 0;
            password.value = "";
            if (accountPrompt && accountLink) {
                accountPrompt.textContent = next === "signed-in" ? "Manage your active session." : "Don't have an account?";
                accountLink.textContent = next === "signed-in" ? "Return to website" : "Create an account";
                accountLink.href = next === "signed-in" ? homeUrl() : "signup.html";
            }
            if (heading && headingAccent && eyebrow && headingDescription) {
                heading.firstChild.textContent = next === "signed-in" ? "My " : "Welcome ";
                headingAccent.textContent = next === "signed-in" ? "account." : "back.";
                eyebrow.textContent = next === "signed-in" ? "MEMBER ACCOUNT" : "SIGN IN";
                headingDescription.textContent = next === "signed-in" ? "Manage your KWTP session." : "Sign in to KWTP.";
            }
        }
        setBusy(busy);
    }

    function errorMessage(error) {
        switch (error && error.code) {
            case "invalid_credentials": return "The email address or password is incorrect.";
            case "email_not_confirmed": return "Please confirm your email address before signing in.";
            case "weak_password": return "Please choose a stronger password.";
            case "same_password": return "Please choose a different password.";
            case "over_email_send_rate_limit":
            case "over_request_rate_limit": return "Too many requests. Please wait and try again.";
            default: return "We couldn't complete your request. Please try again.";
        }
    }

    function loginUrl(recovery = false, registered = false, confirm = false) {
        return new URL(recovery ? "login.html?reset=1" :
            registered ? "login.html?registered=1" + (confirm ? "&confirm=1" : "") : "login.html", window.location.href).href;
    }

    function showManualLogin() {
        window.history.replaceState(null, "", window.location.pathname);
        registrationCleanupFailed = false;
        setMode("normal");
        show("success", confirmationPending ?
            "If your registration is eligible, check your email for a confirmation link before signing in." :
            "Please sign in using the email and password you registered with.");
    }

    async function finishRegistrationSession(session) {
        setBusy(true);
        try {
            if (session) {
                const { error } = await client.auth.signOut({ scope: "local" });
                if (error) {
                    // Local sign-out may already have succeeded despite a network error.
                    const { data, error: sessionError } = await client.auth.getSession();
                    if (sessionError || data?.session) throw error;
                }
            }
            showManualLogin();
        } catch (error) {
            registrationCleanupFailed = true;
            setMode("signed-in");
            show("error", "An automatic registration session is still active. Select Sign Out to continue to the login form.");
        } finally {
            setBusy(false);
        }
    }

    // Prevent ordinary HTML submission even if initialization or the SDK fails.
    form.addEventListener("submit", async event => {
        event.preventDefault();
        if (busy || mode === "waiting" || mode === "registration-waiting") return;
        if (!client) {
            show("error", "Account services are temporarily unavailable. Please try again later.");
            return;
        }
        if (mode !== "signed-in" && (!form.checkValidity() ||
            (mode !== "recovery" && !email.value.trim()))) {
            form.reportValidity();
            return;
        }
        if (signup && (password.value.length < 8 ||
            password.value !== document.getElementById("confirm-password").value ||
            !document.getElementById("signup-name").value.trim() ||
            !document.getElementById("signup-terms").checked)) {
            show("error", "Please enter your full name, matching passwords of at least 8 characters, and accept the terms.");
            return;
        }
        if (mode === "recovery" && password.value.length < 8) {
            show("error", "Your new password must be at least 8 characters.");
            return;
        }

        setBusy(true);
        try {
            if (mode === "signed-in") {
                const { error } = await client.auth.signOut({ scope: "local" });
                if (error) throw error;
                if (registrationCleanupFailed) {
                    showManualLogin();
                } else {
                    setMode("normal");
                    show("success", "You have been signed out.");
                    returnHome();
                }
            } else if (mode === "recovery") {
                const { error } = await client.auth.updateUser({ password: password.value });
                if (error) throw error;
                // Remove the recovery marker after successful use.
                window.history.replaceState(null, "", window.location.pathname);
                setMode("signed-in");
                show("success", "Your password has been updated. You are signed in.");
            } else if (login) {
                const { data, error } = await client.auth.signInWithPassword({
                    email: email.value.trim(), password: password.value
                });
                if (error) throw error;
                if (!data?.session) throw new Error("Sign-in did not return a session");
                password.value = "";
                show("success", "You are signed in. Opening your registration...");
                goToRegistration();
            } else {
                const { data, error } = await client.auth.signUp({
                    email: email.value.trim(),
                    password: password.value,
                    options: {
                        data: { full_name: document.getElementById("signup-name").value.trim() },
                        emailRedirectTo: loginUrl()
                    }
                });
                if (error) throw error;
                password.value = "";
                document.getElementById("confirm-password").value = "";
                if (data.session) {
                    // Supabase may sign up and sign in at the same time. The login
                    // page ends that automatic session before offering manual login.
                    window.location.replace(loginUrl(false, true));
                } else {
                    window.location.replace(loginUrl(false, true, true));
                }
            }
        } catch (error) {
            show("error", errorMessage(error));
        } finally {
            setBusy(false);
        }
    });

    if (forgot) {
        forgot.addEventListener("click", async event => {
            if (mode === "waiting") return; // Existing link leads back to sign-in.
            event.preventDefault();
            if (busy || !client || mode !== "normal") return;
            if (!email.value.trim() || !email.checkValidity()) {
                email.reportValidity();
                show("error", "Enter your email address to reset your password.");
                email.focus();
                return;
            }
            setBusy(true);
            try {
                const { error } = await client.auth.resetPasswordForEmail(email.value.trim(), {
                    redirectTo: loginUrl(true)
                });
                if (error) throw error;
                show("success", "If an account exists for this email, a password reset link will be sent.");
            } catch (error) {
                show("error", errorMessage(error));
            } finally {
                setBusy(false);
            }
        });
    }

    function unavailable() {
        client = undefined;
        setBusy(false);
        show("error", "Account services are temporarily unavailable. Please try again later.");
    }

    try {
        client = createAuthClient();
        client.auth.onAuthStateChange((event, session) => {
            // PASSWORD_RECOVERY is emitted by the SDK after validating the reset link.
            // A query parameter alone must never authorize a password update.
            if (login && event === "PASSWORD_RECOVERY" && session) {
                setMode("recovery");
                show("success", "Enter a new password for your account.");
                password.focus();
            } else if (login && event === "INITIAL_SESSION" && mode === "registration-waiting") {
                // Run Supabase calls after this callback releases the auth lock.
                setTimeout(() => finishRegistrationSession(session), 0);
            } else if (event === "INITIAL_SESSION" && mode === "normal" && session) {
                if (login && accountRequested) {
                    setMode("signed-in");
                    show("success", "You are signed in.");
                } else if (!busy) {
                    goToRegistration();
                }
            } else if (login && event === "SIGNED_OUT" && mode === "signed-in" && !busy) {
                setMode("normal");
                show("success", "You have been signed out.");
            }
            // Do not await Supabase calls within this callback.
        });
        setBusy(false);
        if (mode === "registration-waiting") {
            show("success", "Preparing the login form...");
        } else if (mode === "waiting") {
            forgot.href = "login.html";
            forgot.textContent = "Return to sign in";
            show("error", "If this reset link is expired or invalid, return to the sign-in page and request a new one.");
        }
    } catch (error) {
        unavailable();
    }
})();
