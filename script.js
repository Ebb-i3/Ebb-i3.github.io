
console.log("KWTP JavaScript is connected!");

// =====================================
// 1. MOBILE NAVIGATION
// =====================================

const menuToggle = document.getElementById("menu-toggle");
const navbar = document.getElementById("navbar");
const navLinks = document.querySelectorAll(".nav-links a");

if (menuToggle && navbar) {

    menuToggle.addEventListener("click", () => {

        const isOpen = navbar.classList.toggle("show");

        menuToggle.setAttribute("aria-expanded", isOpen);
        menuToggle.setAttribute(
            "aria-label",
            isOpen ? "Close navigation menu" : "Open navigation menu"
        );

    });

    // Close menu after clicking a link
    navLinks.forEach(link => {

        link.addEventListener("click", () => {

            navbar.classList.remove("show");

            menuToggle.setAttribute("aria-expanded", "false");
            menuToggle.setAttribute("aria-label", "Open navigation menu");

        });

    });

    // Close menu when clicking outside
    document.addEventListener("click", (event) => {

        const clickedInsideMenu = navbar.contains(event.target);
        const clickedToggle = menuToggle.contains(event.target);

        if (!clickedInsideMenu && !clickedToggle) {

            navbar.classList.remove("show");

            menuToggle.setAttribute("aria-expanded", "false");
            menuToggle.setAttribute("aria-label", "Open navigation menu");

        }

    });

}

// =====================================
// 2. ACTIVE NAVIGATION ON SCROLL
// =====================================

const pageSections = document.querySelectorAll(
    "#home, #about, #mission, #vision, #program, #contact, #news"
);

const navigationLinks = document.querySelectorAll(
    '.nav-links a[href^="#"]'
);

if ("IntersectionObserver" in window) {

    const activeSectionObserver = new IntersectionObserver(
        (entries) => {

            entries.forEach((entry) => {

                if (entry.isIntersecting) {

                    const sectionId = entry.target.id;

                    navigationLinks.forEach((link) => {

                        link.classList.toggle(
                            "active",
                            link.getAttribute("href") === `#${sectionId}`
                        );

                    });

                }

            });

        },
        {
            rootMargin: "-30% 0px -60% 0px"
        }
    );

    pageSections.forEach((section) => {
        activeSectionObserver.observe(section);
    });

}

// =====================================
// 3. AUTOMATIC COPYRIGHT YEAR
// =====================================

const currentYear = document.getElementById("current-year");

if (currentYear) {
    currentYear.textContent = new Date().getFullYear();
}

// =====================================
// 4. SCROLL REVEAL ANIMATIONS
// =====================================

const animatedSections = document.querySelectorAll(
    ".about-section, .mission-section, .vision-section, .program-section, .contact-section"
);

if ("IntersectionObserver" in window) {

    const sectionObserver = new IntersectionObserver((entries) => {

        entries.forEach(entry => {

            if (entry.isIntersecting) {

                entry.target.classList.add("show-section");

                sectionObserver.unobserve(entry.target);

            }

        });

    }, {
        threshold: 0.12
    });

    animatedSections.forEach(section => {
        sectionObserver.observe(section);
    });

} else {

    animatedSections.forEach(section => {
        section.classList.add("show-section");
    });

}


// =====================================
// 5. KWTP CONTACT FORM (GITHUB PAGES)
// =====================================

const contactForm = document.getElementById("contact-form");

if (contactForm) {
    const submitBtn = document.getElementById("submit-btn");
    const formStatus = document.getElementById("form-status");
    const formStatusText = document.getElementById("form-status-text");
    const formStatusIcon = document.getElementById("form-status-icon");

    function showFormStatus(type, message) {
        if (!formStatus || !formStatusText || !formStatusIcon) return;
        formStatus.hidden = false;
        formStatus.className = `form-status ${type}`;
        formStatusText.textContent = message;
        formStatusIcon.className = type === "success"
            ? "fa-solid fa-circle-check"
            : "fa-solid fa-circle-exclamation";
    }

    contactForm.addEventListener("submit", function (event) {
        event.preventDefault();
        if (formStatus) formStatus.hidden = true;

        if (!contactForm.checkValidity()) {
            contactForm.reportValidity();
            return;
        }

        const name = document.getElementById("name").value.trim();
        const email = document.getElementById("email").value.trim();
        const subject = document.getElementById("subject").value.trim();
        const message = document.getElementById("message").value.trim();

        if (!name || !email || !subject || !message) {
            showFormStatus("error", "Please complete all fields.");
            return;
        }

        // GitHub Pages cannot accept form POSTs. Prepare a draft instead,
        // using the organisation's existing published contact address.
        const cleanSubject = subject.replace(/[\r\n]+/g, " ");
        const body = [
            "Full name: " + name,
            "Email: " + email,
            "",
            message
        ].join("\r\n");
        const mailto = "mailto:johnmaxy019@gmail.com?subject=" +
            encodeURIComponent(cleanSubject) + "&body=" + encodeURIComponent(body);

        try {
            // Keep the form values so the visitor can retry or copy them
            // if no email application is configured.
            window.location.href = mailto;
            showFormStatus("success",
                "Your email app should open with a draft. Please review and send it there. " +
                "If nothing opens, use the KWTP email link in Contact Information.");
        } catch (error) {
            showFormStatus("error",
                "Could not open an email draft. Please use the KWTP email link in Contact Information.");
        }
    });

    if (submitBtn) submitBtn.disabled = false;
}

// PASSWORD VISIBILITY — LOGIN AND SIGNUP

const passwordToggles = document.querySelectorAll(
    "[data-password-toggle]"
);

passwordToggles.forEach((toggle) => {

    toggle.addEventListener("click", () => {

        const inputId = toggle.dataset.passwordToggle;
        const input = document.getElementById(inputId);

        if (!input) return;

        const showPassword = input.type === "password";

        input.type = showPassword ? "text" : "password";

        toggle.innerHTML = showPassword
            ? '<i class="fa-regular fa-eye-slash"></i>'
            : '<i class="fa-regular fa-eye"></i>';

        toggle.setAttribute(
            "aria-label",
            showPassword ? "Hide password" : "Show password"
        );

    });

});
