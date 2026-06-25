// Only runs on pages that have loadFiles (home page)
const trashBtn = document.getElementById("trash-btn");
if (trashBtn && typeof loadFiles !== "undefined") {
    trashBtn.addEventListener("click", (e) => {
        e.preventDefault();
        loadFiles("Trash");
    });
}