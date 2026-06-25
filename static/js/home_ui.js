// ── Floating Action Button UI logic ──

const fabMain     = document.getElementById("fab-main");
const fabContainer = document.querySelector(".fab-container");
const toggleUpload = document.getElementById("toggle-upload");
const toggleFolder = document.getElementById("toggle-folder");
const uploadPanel  = document.getElementById("upload-panel");
const folderPanel  = document.getElementById("folder-panel");
const iconPlus     = fabMain.querySelector(".fab-icon-plus");
const iconClose    = fabMain.querySelector(".fab-icon-close");

function openFab() {
    fabContainer.classList.add("open");
    iconPlus.style.display  = "none";
    iconClose.style.display = "block";
}

function closeFab() {
    fabContainer.classList.remove("open");
    iconPlus.style.display  = "block";
    iconClose.style.display = "none";
    uploadPanel.classList.remove("visible");
    folderPanel.classList.remove("visible");
}

fabMain.onclick = () => {
    fabContainer.classList.contains("open") ? closeFab() : openFab();
};

toggleUpload.onclick = () => {
    const isVisible = uploadPanel.classList.contains("visible");
    uploadPanel.classList.toggle("visible", !isVisible);
    folderPanel.classList.remove("visible");
};

toggleFolder.onclick = () => {
    const isVisible = folderPanel.classList.contains("visible");
    folderPanel.classList.toggle("visible", !isVisible);
    uploadPanel.classList.remove("visible");
};

// Close FAB when clicking outside
document.addEventListener("click", (e) => {
    if (!fabContainer.contains(e.target)) {
        closeFab();
    }
});
