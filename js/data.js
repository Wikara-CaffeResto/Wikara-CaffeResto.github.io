/**
 * WIKARA CAFFE & RESTO — DATA LAYER (READ-ONLY GOOGLE SHEETS CATALOG)
 * File: js/data.js
 */
window.WikaraWebData = {
    formatRupiah(nominal) {
        const num = Number(nominal) || 0;
        return "Rp " + num.toLocaleString("id-ID");
    },

    formatAddonPrice(harga) {
        const num = Number(harga) || 0;
        return num === 0 ? "Gratis" : "+ Rp " + num.toLocaleString("id-ID");
    },

    getFallbackImage(title = "Wikara") {
        const clean = encodeURIComponent(title);
        return `https://placehold.co/600x450/1c1917/a67b4f?text=${clean}`;
    },

    readCache() {
        try {
            const raw = sessionStorage.getItem(window.WikaraWebConfig.CACHE_KEY);
            if (!raw) return null;
            const parsed = JSON.parse(raw);
            if (Date.now() - parsed.timestamp > window.WikaraWebConfig.CACHE_TTL_MS) {
                sessionStorage.removeItem(window.WikaraWebConfig.CACHE_KEY);
                return null;
            }
            return parsed.data;
        } catch (_) {
            return null;
        }
    },

    writeCache(data) {
        try {
            sessionStorage.setItem(
                window.WikaraWebConfig.CACHE_KEY,
                JSON.stringify({ timestamp: Date.now(), data })
            );
        } catch (_) {}
    },

    async fetchCatalog(forceRefresh = false) {
        if (!forceRefresh) {
            const cached = this.readCache();
            if (cached) return cached;
        }

        const apiUrl = window.WikaraWebConfig.GAS_API_URL;
        if (!apiUrl || apiUrl.includes("PASTE_URL")) {
            throw new Error("URL GAS_API_URL di js/config.js belum diisi.");
        }

        const sep = apiUrl.includes("?") ? "&" : "?";
        const response = await fetch(`${apiUrl}${sep}action=getMenuCatalog`, {
            method: "GET",
            redirect: "follow"
        });

        if (!response.ok) {
            throw new Error(`HTTP Error ${response.status}`);
        }

        const json = await response.json();
        if (!json || json.status !== "success" || !json.data) {
            throw new Error(json?.message || "Format respons katalog tidak valid.");
        }

        const normalized = this.normalizeCatalog(json.data);
        this.writeCache(normalized);
        return normalized;
    },

    normalizeCatalog(raw) {
        const categories = (raw.categories || [])
            .filter((c) => String(c["Status"] || "Aktif").trim() === "Aktif")
            .sort((a, b) => Number(a["Urutan"] || 99) - Number(b["Urutan"] || 99));

        const addonsMap = {};
        (raw.addons || [])
            .filter((a) => String(a["Status"] || "Aktif").trim() === "Aktif")
            .forEach((a) => {
                addonsMap[a["Addon ID"]] = {
                    id: a["Addon ID"],
                    name: a["Nama Addon"],
                    priceNum: Number(a["Harga Tambahan"]) || 0,
                    priceLabel: this.formatAddonPrice(a["Harga Tambahan"])
                };
            });

        const menus = (raw.menus || []).map((m) => {
            const stok = Number(m["Stok"]) || 0;
            const status = String(m["Status"] || "Tersedia").trim();
            const isOutOfStock = status === "Habis" || stok <= 0;
            const isBestSeller = String(m["Is Best Seller"] || "Tidak").trim() === "Ya";
            const linkedAddons = (Array.isArray(m.addonIds) ? m.addonIds : [])
                .map((id) => addonsMap[id])
                .filter(Boolean);

            return {
                id: m["Menu ID"],
                categoryId: m["Category ID"],
                name: m["Nama Menu"] || "Menu Wikara",
                priceNum: Number(m["Harga"]) || 0,
                priceLabel: this.formatRupiah(m["Harga"]),
                stok,
                status,
                isOutOfStock,
                isBestSeller,
                desc:
                    String(m["Deskripsi"] || "").trim() ||
                    "Hidangan spesial dari koki kami, dimasak dengan bahan pilihan dan bumbu otentik untuk memberikan pengalaman rasa terbaik.",
                img: String(m["Gambar URL"] || "").trim() || this.getFallbackImage(m["Nama Menu"]),
                addons: linkedAddons
            };
        });

        return { categories, menus };
    }
};