// Only runs on pages that have loadFiles (home page)
const trashBtn = document.getElementById("trash-btn");
if (trashBtn) {
    trashBtn.addEventListener("click", (e) => {
        if (typeof loadFiles === "undefined") return; // not on a page with loadFiles
        e.preventDefault();
        loadFiles("Trash");
    });
}

const logoutBtn = document.getElementById("logout-btn");
if (logoutBtn) {
    logoutBtn.addEventListener("click", async (e) => {
        e.preventDefault();

        try {
            await fetch("/auth/logout", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                }
            });
        } catch (error) {
            console.error("Logout request failed", error);
        } finally {
            window.location.href = "/";
        }
    });
}