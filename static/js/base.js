// Only runs on pages that have loadFiles (home page)
const trashBtn = document.getElementById("trash-btn");
if (trashBtn) {
    trashBtn.addEventListener("click", (e) => {
        if (typeof loadFiles === "undefined") return; // not on a page with loadFiles
        e.preventDefault();
        loadFiles("Trash");
    });
}