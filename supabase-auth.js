// KWTP account forms — Supabase Auth (public browser configuration).
(() => {
    "use strict";
    const login = document.getElementById("login-form");
    const signup = document.getElementById("signup-form");
    const form = login || signup;
    if (!form) return;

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
    const resetRequested = new URLSearchParams(window.location.search).has("reset");
    let mode = resetRequested && login ? "waiting" : "normal";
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
        submit.disabled = value || mode === "waiting" || !client;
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
                accountPrompt.textContent = next === "signed-in" ? "You are signed in." : "Don't have an account?";
                accountLink.textContent = next === "signed-in" ? "Return to website" : "Create an account";
                accountLink.href = next === "signed-in" ? "index.html" : "signup.html";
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

    function loginUrl(recovery = false) {
        return new URL(recovery ? "login.html?reset=1" : "login.html", window.location.href).href;
    }

    // Prevent ordinary HTML submission even if initialization or the SDK fails.
    form.addEventListener("submit", async event => {
        event.preventDefault();
        if (busy || mode === "waiting") return;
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
                setMode("normal");
                show("success", "You have been signed out.");
            } else if (mode === "recovery") {
                const { error } = await client.auth.updateUser({ password: password.value });
                if (error) throw error;
                // Remove the recovery marker after successful use.
                window.history.replaceState(null, "", window.location.pathname);
                setMode("signed-in");
                show("success", "Your password has been updated. You are signed in.");
            } else if (login) {
                const { error } = await client.auth.signInWithPassword({
                    email: email.value.trim(), password: password.value
                });
                if (error) throw error;
                setMode("signed-in");
                show("success", "You are signed in.");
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
                    window.location.assign(loginUrl());
                } else {
                    show("success", "If your registration is eligible, check your email for a confirmation link, then sign in.");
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

    if (!window.supabase || typeof window.supabase.createClient !== "function") {
        unavailable();
        return;
    }

    try {
        client = window.supabase.createClient(
            "https://nxqosclxrlcjlheeotfa.supabase.co",
            "sb_publishable_b93CcDuuIVKC8RkLuU7xUQ_Rny3Yq6_"
        );
        client.auth.onAuthStateChange((event, session) => {
            // PASSWORD_RECOVERY is emitted by the SDK after validating the reset link.
            // A query parameter alone must never authorize a password update.
            if (login && event === "PASSWORD_RECOVERY" && session) {
                setMode("recovery");
                show("success", "Enter a new password for your account.");
                password.focus();
            } else if (login && event === "INITIAL_SESSION" && mode === "normal" && session) {
                setMode("signed-in");
                show("success", "You are signed in.");
            } else if (login && event === "SIGNED_OUT" && mode === "signed-in") {
                setMode("normal");
                show("success", "You have been signed out.");
            }
            // Do not await Supabase calls within this callback.
        });
        setBusy(false);
        if (mode === "waiting") {
            forgot.href = "login.html";
            forgot.textContent = "Return to sign in";
            show("error", "If this reset link is expired or invalid, return to the sign-in page and request a new one.");
        }
    } catch (error) {
        unavailable();
    }
})();
