/**
 * WIKARA CAFFE & RESTO — GLOBAL UI & NAVIGATION ENGINE
 * File: js/app.js
 */
window.WikaraWebApp = {
    revealObserver: null,

    init() {
        this.initTheme();
        this.initPageTransitions();
        this.initScrollReveal();
        this.initMobileMenu();
        this.initClipboardButtons();
        this.initPageModules();
    },

    /* --- 1. THEME SYNC & DYNAMIC FAVICON --- */
    initTheme() {
        const htmlElement = document.documentElement;
        const favicon = document.getElementById("dynamic-favicon");
        const metaTheme = document.getElementById("meta-theme-color");
        const themeToggleBtn = document.getElementById("theme-toggle");
        const darkIcon = document.getElementById("theme-toggle-dark-icon");
        const lightIcon = document.getElementById("theme-toggle-light-icon");

        const syncThemeUI = () => {
            const isDark = htmlElement.classList.contains("dark");
            if (isDark) {
                if (lightIcon) lightIcon.classList.remove("hidden");
                if (darkIcon) darkIcon.classList.add("hidden");
                if (favicon) favicon.setAttribute("href", "assets/WIKARA_FAVICON-WHITE.png");
                if (metaTheme) metaTheme.setAttribute("content", "#0a0a0a");
            } else {
                if (darkIcon) darkIcon.classList.remove("hidden");
                if (lightIcon) lightIcon.classList.add("hidden");
                if (favicon) favicon.setAttribute("href", "assets/WIKARA_FAVICON-BLACK.png");
                if (metaTheme) metaTheme.setAttribute("content", "#fafaf9");
            }
        };

        syncThemeUI();

        if (themeToggleBtn) {
            themeToggleBtn.addEventListener("click", () => {
                const isDark = htmlElement.classList.contains("dark");
                htmlElement.classList.toggle("dark", !isDark);
                htmlElement.classList.toggle("light", isDark);
                localStorage.setItem("color-theme", isDark ? "light" : "dark");
                syncThemeUI();
            });
        }
    },

    /* --- 2. RESOLVE CLEAN URL (GITHUB PAGES & LIVE SERVER SAFE) --- */
    resolveCleanUrl(rawHref) {
        const isLocalDev =
            window.location.hostname === "127.0.0.1" ||
            window.location.hostname === "localhost" ||
            window.location.protocol === "file:";

        if (!isLocalDev) return rawHref;

        // Di Live Server lokal, ubah "./food" atau "./food?menu=..." menjadi "./food.html?menu=..."
        const [pathPart, queryPart] = rawHref.split("?");
        if (pathPart === "./" || pathPart === ".") {
            return queryPart ? `./index.html?${queryPart}` : "./index.html";
        }
        if (/^\.\/(about|food|location)$/.test(pathPart)) {
            return queryPart ? `${pathPart}.html?${queryPart}` : `${pathPart}.html`;
        }
        return rawHref;
    },

    /* --- 3. SMOOTH PAGE TRANSITION + BFCACHE FIX --- */
    initPageTransitions() {
        const overlay = document.getElementById("page-transition-overlay");

        const hideLoadingOverlay = () => {
            if (!overlay) return;
            setTimeout(() => {
                overlay.classList.remove("opacity-100");
                overlay.classList.add("opacity-0");
                setTimeout(() => {
                    overlay.classList.add("hidden");
                }, 500);
            }, 100);
        };

        hideLoadingOverlay();

        window.addEventListener("pageshow", (event) => {
            if (event.persisted) hideLoadingOverlay();
        });

        this.bindPageLinks(document);
    },

    bindPageLinks(root = document) {
        const overlay = document.getElementById("page-transition-overlay");
        root.querySelectorAll(".page-link").forEach((link) => {
            if (link.dataset.linkBound === "1") return;
            link.dataset.linkBound = "1";

            link.addEventListener("click", (e) => {
                const rawHref = link.getAttribute("href");
                if (
                    !rawHref ||
                    rawHref.startsWith("#") ||
                    e.metaKey ||
                    e.ctrlKey ||
                    e.shiftKey ||
                    e.button === 1
                ) {
                    return;
                }

                e.preventDefault();
                const targetUrl = this.resolveCleanUrl(rawHref);

                if (overlay) {
                    overlay.classList.remove("hidden");
                    setTimeout(() => {
                        overlay.classList.remove("opacity-0");
                        overlay.classList.add("opacity-100");
                        setTimeout(() => {
                            window.location.href = targetUrl;
                        }, 500);
                    }, 10);
                } else {
                    window.location.href = targetUrl;
                }
            });
        });
    },

    /* --- 4. INTERSECTION OBSERVER SCROLL REVEAL --- */
    initScrollReveal() {
        this.revealObserver = new IntersectionObserver(
            (entries, obs) => {
                entries.forEach((entry) => {
                    if (entry.isIntersecting) {
                        entry.target.classList.add("reveal-visible");
                        obs.unobserve(entry.target);
                    }
                });
            },
            { root: null, rootMargin: "0px 0px -50px 0px", threshold: 0.1 }
        );

        this.observeReveals(document);
    },

    observeReveals(root = document) {
        if (!this.revealObserver) return;
        root.querySelectorAll(".reveal-hidden:not(.reveal-visible)").forEach((el) => {
            this.revealObserver.observe(el);
        });
    },

    /* --- 5. MOBILE DROPDOWN NAVIGATION --- */
    initMobileMenu() {
        const menuButton = document.getElementById("mobile-menu-button");
        const mobileMenu = document.getElementById("mobile-menu");
        if (!menuButton || !mobileMenu) return;

        const closeMobileMenu = () => {
            if (!mobileMenu.classList.contains("hidden")) {
                mobileMenu.classList.add("hidden");
                menuButton.setAttribute("aria-expanded", "false");
            }
        };

        menuButton.addEventListener("click", (e) => {
            e.stopPropagation();
            const isHidden = mobileMenu.classList.toggle("hidden");
            menuButton.setAttribute("aria-expanded", String(!isHidden));
        });

        document.addEventListener("click", (e) => {
            if (!menuButton.contains(e.target) && !mobileMenu.contains(e.target)) {
                closeMobileMenu();
            }
        });

        document.addEventListener("keydown", (e) => {
            if (e.key === "Escape") closeMobileMenu();
        });
    },

    /* --- 6. CLIPBOARD HELPERS (HALAMAN LOCATION) --- */
    initClipboardButtons() {
        const copyTextToClipboard = async (text) => {
            try {
                await navigator.clipboard.writeText(text);
            } catch {
                const textarea = document.createElement("textarea");
                textarea.value = text;
                document.body.appendChild(textarea);
                textarea.select();
                document.execCommand("copy");
                document.body.removeChild(textarea);
            }
        };

        const copyBtn = document.getElementById("copy-address-btn");
        const copyText = document.getElementById("copy-address-text");
        const addressEl = document.getElementById("restaurant-address");

        if (copyBtn && copyText && addressEl) {
            copyBtn.addEventListener("click", async () => {
                const cleanAddress = addressEl.innerText.replace(/\s+/g, " ").trim();
                await copyTextToClipboard(cleanAddress);
                copyText.textContent = "Tersalin!";
                copyBtn.classList.add("border-wood", "text-wood");
                setTimeout(() => {
                    copyText.textContent = "Salin Alamat";
                    copyBtn.classList.remove("border-wood", "text-wood");
                }, 2000);
            });
        }

        const copyEmailBtn = document.getElementById("copy-email-btn");
        const copyEmailText = document.getElementById("copy-email-text");
        const copyEmailIcon = document.getElementById("copy-email-icon");
        const copyEmailCheckIcon = document.getElementById("copy-email-check-icon");
        let copyEmailTimeout;

        if (copyEmailBtn && copyEmailText) {
            copyEmailBtn.addEventListener("click", async (e) => {
                e.stopPropagation();
                await copyTextToClipboard("Wikara.business@gmail.com");

                copyEmailText.textContent = "Tersalin!";
                if (copyEmailIcon) copyEmailIcon.classList.add("hidden");
                if (copyEmailCheckIcon) copyEmailCheckIcon.classList.remove("hidden");
                copyEmailBtn.classList.add("text-emerald-600", "dark:text-emerald-400", "bg-emerald-500/10");

                clearTimeout(copyEmailTimeout);
                copyEmailTimeout = setTimeout(() => {
                    copyEmailText.textContent = "Salin";
                    if (copyEmailIcon) copyEmailIcon.classList.remove("hidden");
                    if (copyEmailCheckIcon) copyEmailCheckIcon.classList.add("hidden");
                    copyEmailBtn.classList.remove("text-emerald-600", "dark:text-emerald-400", "bg-emerald-500/10");
                }, 2000);
            });
        }
    },

    /* --- 7. ROUTER MODUL PER HALAMAN --- */
    initPageModules() {
        const page = document.body.dataset.page;
        if (page === "home" && window.WikaraWebMenu) {
            window.WikaraWebMenu.initHomeHighlights();
        } else if (page === "food" && window.WikaraWebMenu) {
            window.WikaraWebMenu.initFoodPage();
        }
    }
};

document.addEventListener("DOMContentLoaded", () => {
    window.WikaraWebApp.init();
});