/**
 * WIKARA CAFFE & RESTO — KATALOG MENU & MODAL DETAIL CONTROLLER
 * File: js/menu.js
 */
window.WikaraWebMenu = {
    catalog: { categories: [], menus: [] },
    searchQuery: "",

    escapeHtml(str) {
        return String(str ?? "")
            .replace(/&/g, "&amp;")
            .replace(/</g, "&lt;")
            .replace(/>/g, "&gt;")
            .replace(/"/g, "&quot;")
            .replace(/'/g, "&#39;");
    },

    /* ========================================================================
       1. INISIALISASI HALAMAN HOME (SECTION MENU ANDALAN)
       ======================================================================== */
    async initHomeHighlights() {
        const grid = document.getElementById("home-highlight-grid");
        if (!grid) return;

        try {
            this.catalog = await window.WikaraWebData.fetchCatalog();
            let highlights = this.catalog.menus.filter((m) => m.isBestSeller && !m.isOutOfStock);
            if (highlights.length === 0) {
                highlights = this.catalog.menus.filter((m) => !m.isOutOfStock);
            }
            const top3 = highlights.slice(0, 3);

            if (top3.length === 0) {
                grid.innerHTML = `<div class="col-span-full text-center py-10 text-zinc-500">Daftar menu sedang diperbarui.</div>`;
                return;
            }

            grid.innerHTML = top3
                .map((m, idx) => {
                    const encodedName = encodeURIComponent(m.name);
                    return `
                    <article style="transition-delay:${idx * 110}ms" class="menu-card theme-transition group bg-white dark:bg-[#1c1917] rounded-2xl overflow-hidden shadow-[0_4px_20px_rgba(0,0,0,0.03)] dark:shadow-none border border-zinc-100 dark:border-zinc-800 transition-all duration-500 ease-out hover:-translate-y-3 hover:shadow-[0_20px_40px_rgba(0,0,0,0.1)] dark:hover:shadow-[0_20px_40px_rgba(0,0,0,0.4)] reveal-hidden flex flex-col">
                        <div class="h-56 sm:h-72 w-full overflow-hidden relative bg-zinc-200 dark:bg-zinc-800">
                            <img src="${this.escapeHtml(m.img)}"
                                 alt="${this.escapeHtml(m.name)}"
                                 loading="lazy"
                                 decoding="async"
                                 onerror="this.src='${window.WikaraWebData.getFallbackImage(m.name)}'"
                                 class="w-full h-full object-cover transition-transform duration-700 ease-out group-hover:scale-110">
                            <div class="absolute top-4 right-4 bg-white/90 dark:bg-black/80 backdrop-blur-md text-dark dark:text-white font-bold px-3.5 py-1.5 rounded-full text-xs sm:text-sm shadow-sm">
                                ${this.escapeHtml(m.priceLabel)}
                            </div>
                        </div>
                        <div class="p-5 sm:p-8 flex flex-col flex-grow">
                            <h3 class="font-serif text-xl sm:text-2xl font-bold mb-3 group-hover:text-wood dark:group-hover:text-[#a67b4f] transition-colors">${this.escapeHtml(m.name)}</h3>
                            <p class="text-zinc-500 dark:text-zinc-400 mb-6 flex-grow line-clamp-3">${this.escapeHtml(m.desc)}</p>
                            <a href="./food?menu=${encodedName}" class="page-link block text-center w-full py-3 border border-zinc-300 dark:border-zinc-700 text-dark dark:text-white font-medium rounded-xl group-hover:border-wood group-hover:bg-wood group-hover:text-white dark:group-hover:bg-wood dark:group-hover:border-wood transition-all duration-300">
                                Detail Menu
                            </a>
                        </div>
                    </article>
                `;
                })
                .join("");

            if (window.WikaraWebApp) {
                window.WikaraWebApp.bindPageLinks(grid);
                window.WikaraWebApp.observeReveals(grid);
            }
        } catch (err) {
            console.error("Gagal memuat highlight menu:", err);
            grid.innerHTML = `<div class="col-span-full text-center py-10 text-zinc-500">Gagal memuat menu andalan. Silakan cek halaman <a href="food/" class="text-wood underline">Food</a>.</div>`;
        }
    },

    /* ========================================================================
       2. INISIALISASI HALAMAN FOOD (BEST SELLER + KATEGORI DINAMIS)
       ======================================================================== */
    async initFoodPage() {
        const bestSellerGrid = document.getElementById("food-bestseller-grid");
        const categoriesWrap = document.getElementById("food-categories-container");
        const searchInput = document.getElementById("food-search-input");
        if (!bestSellerGrid || !categoriesWrap) return;

        this.bindModalEvents();

        if (searchInput) {
            searchInput.addEventListener("input", (e) => {
                this.searchQuery = e.target.value.trim().toLowerCase();
                this.renderFoodSections();
            });
        }

        try {
            this.catalog = await window.WikaraWebData.fetchCatalog();
            this.renderFoodSections();
            this.handleUrlMenuParam();
        } catch (err) {
            console.error("Gagal memuat katalog menu:", err);
            const errorHtml = `
                <div class="col-span-full text-center py-12 px-4 rounded-2xl bg-zinc-50 dark:bg-darker border border-zinc-200 dark:border-zinc-800">
                    <p class="text-zinc-600 dark:text-zinc-400 mb-4">Tidak dapat terhubung ke database menu saat ini.</p>
                    <button type="button" onclick="WikaraWebMenu.reloadCatalog()" class="px-5 py-2.5 bg-wood text-white rounded-xl text-sm font-medium hover:bg-wood-dark transition">
                        Muat Ulang Menu
                    </button>
                </div>
            `;
            bestSellerGrid.innerHTML = errorHtml;
            categoriesWrap.innerHTML = "";
        }
    },

    async reloadCatalog() {
        this.catalog = await window.WikaraWebData.fetchCatalog(true);
        this.renderFoodSections();
    },

    renderFoodSections() {
        const bestSellerGrid = document.getElementById("food-bestseller-grid");
        const bestSellerSection = document.getElementById("section-01");
        const categoriesWrap = document.getElementById("food-categories-container");
        if (!bestSellerGrid || !categoriesWrap) return;

        const q = this.searchQuery;
        const filteredMenus = q
            ? this.catalog.menus.filter(
                  (m) =>
                      m.name.toLowerCase().includes(q) ||
                      m.desc.toLowerCase().includes(q)
              )
            : this.catalog.menus;

        // A. Render Best Seller (Sembunyikan section Best Seller jika sedang mengetik pencarian)
        const bestSellers = filteredMenus.filter((m) => m.isBestSeller);
        if (bestSellers.length === 0 || q) {
            bestSellerGrid.innerHTML =
                bestSellers.length === 0 && !q
                    ? `<div class="col-span-full text-center py-8 text-zinc-500">Belum ada menu Best Seller yang ditandai.</div>`
                    : "";
            if (bestSellerGrid.parentElement) {
                bestSellerGrid.classList.toggle("hidden", Boolean(q));
            }
        } else {
            bestSellerGrid.classList.remove("hidden");
            bestSellerGrid.innerHTML = bestSellers
                .map((m) => this.renderBestSellerCard(m))
                .join("");
        }

        // B. Render Kategori Accordion dari Database
        if (this.catalog.categories.length === 0) {
            categoriesWrap.innerHTML = `<div class="text-center py-12 text-zinc-500">Kategori menu belum tersedia.</div>`;
            return;
        }

        const categoryBlocks = this.catalog.categories
            .map((cat, idx) => {
                const catId = cat["Category ID"];
                const catName = cat["Nama Kategori"];
                const itemsInCat = filteredMenus.filter((m) => m.categoryId === catId);

                // Jika sedang mencari dan kategori ini tidak punya hasil, lewati
                if (q && itemsInCat.length === 0) return "";

                const isExpanded = idx === 0 || Boolean(q);
                return `
                <div class="mb-8 reveal-hidden">
                    <button type="button" aria-expanded="${isExpanded}" class="accordion-btn theme-transition w-full flex justify-between items-center bg-white dark:bg-[#1c1917] px-6 py-4 rounded-2xl shadow-sm border border-zinc-200 dark:border-zinc-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-wood hover:border-wood">
                        <div class="flex items-center gap-3">
                            <span class="font-serif text-xl sm:text-2xl font-bold">${this.escapeHtml(catName)}</span>
                            <span class="text-xs px-2.5 py-0.5 rounded-full bg-zinc-100 dark:bg-zinc-800 text-zinc-500 dark:text-zinc-400 font-medium">${itemsInCat.length}</span>
                        </div>
                        <svg class="category-icon ${isExpanded ? "expanded-icon" : ""} w-6 h-6 text-zinc-500" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 9l-7 7-7-7"></path>
                        </svg>
                    </button>

                    <div class="category-content ${isExpanded ? "expanded" : ""}">
                        <div class="pt-6">
                            ${
                                itemsInCat.length === 0
                                    ? `<div class="text-center py-8 text-sm text-zinc-500 bg-white/60 dark:bg-[#1c1917]/60 rounded-xl">Belum ada menu pada kategori ini.</div>`
                                    : `<div class="grid grid-cols-2 md:grid-cols-4 gap-4 sm:gap-6">
                                        ${itemsInCat.map((m) => this.renderCategoryMenuCard(m)).join("")}
                                       </div>`
                            }
                        </div>
                    </div>
                </div>
                `;
            })
            .filter(Boolean)
            .join("");

        categoriesWrap.innerHTML =
            categoryBlocks ||
            `<div class="text-center py-12 text-zinc-500">Menu dengan kata kunci "<strong>${this.escapeHtml(this.searchQuery)}</strong>" tidak ditemukan.</div>`;

        this.bindCatalogInteractions(document);
        if (window.WikaraWebApp) {
            window.WikaraWebApp.observeReveals(document);
        }
    },

    renderBestSellerCard(m) {
        return `
            <article role="button" tabindex="0" data-menu-id="${this.escapeHtml(m.id)}"
                class="menu-item-trigger menu-card theme-transition group cursor-pointer bg-zinc-50 dark:bg-darker rounded-2xl overflow-hidden shadow-sm border border-zinc-100 dark:border-zinc-800 hover:border-wood/60 reveal-hidden flex flex-col focus:outline-none focus-visible:ring-2 focus-visible:ring-wood ${m.isOutOfStock ? "opacity-75" : ""}">
                <div class="h-48 sm:h-64 w-full overflow-hidden relative bg-zinc-200 dark:bg-zinc-800">
                    <img src="${this.escapeHtml(m.img)}"
                         alt="${this.escapeHtml(m.name)}"
                         loading="lazy"
                         decoding="async"
                         onerror="this.src='${window.WikaraWebData.getFallbackImage(m.name)}'"
                         class="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105 ${m.isOutOfStock ? "grayscale" : ""}">
                    ${
                        m.isOutOfStock
                            ? `<span class="absolute top-3 left-3 bg-red-600/95 text-white text-[11px] font-bold uppercase tracking-wider px-3 py-1 rounded-full shadow">Habis</span>`
                            : `<span class="absolute top-3 left-3 bg-wood/95 text-white text-[11px] font-bold uppercase tracking-wider px-3 py-1 rounded-full shadow">Best Seller</span>`
                    }
                </div>
                <div class="p-5 flex flex-col flex-grow text-center">
                    <h2 class="font-serif text-xl font-bold mb-2 group-hover:text-wood dark:group-hover:text-[#a67b4f] transition-colors">${this.escapeHtml(m.name)}</h2>
                    <p class="text-wood font-semibold mb-4">${this.escapeHtml(m.priceLabel)}</p>
                    <span class="theme-transition mt-auto w-full py-2.5 border-2 border-wood text-wood dark:text-[#a67b4f] dark:border-[#a67b4f] font-medium rounded-xl group-hover:bg-wood group-hover:text-white dark:group-hover:bg-[#a67b4f] dark:group-hover:text-white">
                        Detail Menu
                    </span>
                </div>
            </article>
        `;
    },

    renderCategoryMenuCard(m) {
        return `
            <article role="button" tabindex="0" data-menu-id="${this.escapeHtml(m.id)}"
                class="menu-item-trigger theme-transition cursor-pointer bg-white dark:bg-[#1c1917] rounded-xl overflow-hidden shadow-sm border border-zinc-100 dark:border-zinc-800 hover:border-wood/60 flex flex-col group focus:outline-none focus-visible:ring-2 focus-visible:ring-wood ${m.isOutOfStock ? "opacity-75" : ""}">
                <div class="h-32 sm:h-40 w-full overflow-hidden relative bg-zinc-200 dark:bg-zinc-800">
                    <img src="${this.escapeHtml(m.img)}"
                         alt="${this.escapeHtml(m.name)}"
                         loading="lazy"
                         decoding="async"
                         onerror="this.src='${window.WikaraWebData.getFallbackImage(m.name)}'"
                         class="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500 ${m.isOutOfStock ? "grayscale" : ""}">
                    ${
                        m.isOutOfStock
                            ? `<span class="absolute top-2 left-2 bg-red-600/95 text-white text-[10px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full">Habis</span>`
                            : m.isBestSeller
                              ? `<span class="absolute top-2 left-2 bg-wood/95 text-white text-[10px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full">Best Seller</span>`
                              : ""
                    }
                </div>
                <div class="p-3 text-center flex flex-col flex-grow">
                    <h3 class="font-serif font-bold text-sm sm:text-base truncate group-hover:text-wood dark:group-hover:text-[#a67b4f] transition-colors">${this.escapeHtml(m.name)}</h3>
                    <p class="text-wood text-xs sm:text-sm mb-3">${this.escapeHtml(m.priceLabel)}</p>
                    <span class="theme-transition mt-auto text-xs py-1.5 border border-wood text-wood dark:border-[#a67b4f] dark:text-[#a67b4f] rounded-lg group-hover:bg-wood group-hover:text-white">Detail Menu</span>
                </div>
            </article>
        `;
    },

    bindCatalogInteractions(root = document) {
        const categoriesContainer = document.getElementById("food-categories-container");
        if (categoriesContainer && categoriesContainer.dataset.accordionBound !== "1") {
            categoriesContainer.dataset.accordionBound = "1";
            categoriesContainer.addEventListener("click", (e) => {
                const btn = e.target.closest(".accordion-btn");
                if (!btn) return;
                const content = btn.nextElementSibling;
                if (!content) return;
                const icon = btn.querySelector(".category-icon");
                const isExpanded = content.classList.toggle("expanded");
                if (icon) icon.classList.toggle("expanded-icon", isExpanded);
                btn.setAttribute("aria-expanded", String(isExpanded));
            });
        }

        root.querySelectorAll(".menu-item-trigger").forEach((card) => {
            if (card.dataset.bound === "1") return;
            card.dataset.bound = "1";
            card.addEventListener("click", () => this.openMenuDetailById(card.dataset.menuId));
            card.addEventListener("keydown", (e) => {
                if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    this.openMenuDetailById(card.dataset.menuId);
                }
            });
        });
    },

    /* ========================================================================
       3. POPUP MODAL DETAIL MENU (READ-ONLY INFO & ADD-ONS)
       ======================================================================== */
    bindModalEvents() {
        const modal = document.getElementById("menu-detail-modal");
        const closeBtn = document.getElementById("close-modal");
        if (!modal || modal.dataset.bound === "1") return;
        modal.dataset.bound = "1";

        if (closeBtn) closeBtn.addEventListener("click", () => this.closeModal());
        modal.addEventListener("click", (e) => {
            if (e.target === modal) this.closeModal();
        });
        document.addEventListener("keydown", (e) => {
            if (e.key === "Escape") this.closeModal();
        });
    },

    openMenuDetailById(menuId) {
        const menu = this.catalog.menus.find((m) => m.id === menuId);
        if (!menu) return;

        const modal = document.getElementById("menu-detail-modal");
        const modalTitle = document.getElementById("modal-title");
        const modalPrice = document.getElementById("modal-price");
        const modalDesc = document.getElementById("modal-desc");
        const modalImg = document.getElementById("modal-img");
        const modalStatusBadge = document.getElementById("modal-status-badge");
        const modalAddonsSection = document.getElementById("modal-addons-section");
        const modalAddonsList = document.getElementById("modal-addons-list");

        if (!modal) return;

        modalTitle.textContent = menu.name;
        modalPrice.textContent = menu.priceLabel;
        modalDesc.textContent = menu.desc;
        modalImg.src = menu.img;
        modalImg.alt = menu.name;
        modalImg.onerror = () => {
            modalImg.src = window.WikaraWebData.getFallbackImage(menu.name);
        };

        if (modalStatusBadge) {
            if (menu.isOutOfStock) {
                modalStatusBadge.textContent = "Stok Habis";
                modalStatusBadge.className =
                    "inline-block mb-2 px-3 py-1 rounded-full text-xs font-semibold bg-red-500/15 text-red-600 dark:text-red-400";
            } else {
                modalStatusBadge.textContent = "Tersedia";
                modalStatusBadge.className =
                    "inline-block mb-2 px-3 py-1 rounded-full text-xs font-semibold bg-emerald-500/15 text-emerald-700 dark:text-emerald-400";
            }
        }

        if (menu.addons && menu.addons.length > 0) {
            modalAddonsSection.classList.remove("hidden");
            modalAddonsList.innerHTML = menu.addons
                .map((addon) => {
                    const isFree = addon.priceNum === 0;
                    const priceClass = isFree
                        ? "text-zinc-500 dark:text-zinc-400 text-xs font-medium"
                        : "text-wood dark:text-[#a67b4f] font-semibold text-xs";
                    return `
                        <div class="theme-transition flex items-center justify-between gap-3 p-3 bg-white dark:bg-[#1c1917] border border-zinc-200 dark:border-zinc-700 rounded-xl">
                            <span class="text-sm font-medium text-dark dark:text-zinc-200">${this.escapeHtml(addon.name)}</span>
                            <span class="${priceClass} whitespace-nowrap">${this.escapeHtml(addon.priceLabel)}</span>
                        </div>
                    `;
                })
                .join("");
        } else {
            modalAddonsSection.classList.add("hidden");
        }

        modal.classList.remove("modal-hidden");
        modal.classList.add("modal-visible");
        document.body.style.overflow = "hidden";
    },

    closeModal() {
        const modal = document.getElementById("menu-detail-modal");
        if (!modal) return;
        modal.classList.remove("modal-visible");
        modal.classList.add("modal-hidden");
        document.body.style.overflow = "";
    },

    handleUrlMenuParam() {
        const urlParams = new URLSearchParams(window.location.search);
        const targetMenuParam = urlParams.get("menu");
        if (!targetMenuParam) return;

        const normalizedTarget = targetMenuParam.trim().toLowerCase();
        const matched = this.catalog.menus.find(
            (m) => m.name.trim().toLowerCase() === normalizedTarget
        );

        if (matched) {
            setTimeout(() => {
                this.openMenuDetailById(matched.id);
                const cleanUrl = window.location.pathname + window.location.hash;
                window.history.replaceState({}, document.title, cleanUrl);
            }, 180);
        }
    }
};