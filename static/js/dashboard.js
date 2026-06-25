let currentPath = "";

async function verifySession() {
    const response = await fetch("/auth/me");
    const data = await response.json();
    if (!data.authenticated) {
        window.location = "/";
        return false;
    }
    return true;
}

async function init() {
    const valid = await verifySession();
    if (!valid) return;
    loadFiles();
}

function getFileIcon(filename) {
    const ext = filename.split('.').pop().toLowerCase();
    const icons = {
        pdf: '📄', doc: '📝', docx: '📝', txt: '📝',
        xls: '📊', xlsx: '📊', csv: '📊',
        ppt: '📑', pptx: '📑',
        jpg: '🖼️', jpeg: '🖼️', png: '🖼️', gif: '🖼️', webp: '🖼️', svg: '🖼️',
        mp4: '🎬', mov: '🎬', avi: '🎬', mkv: '🎬',
        mp3: '🎵', wav: '🎵', flac: '🎵',
        zip: '🗜️', rar: '🗜️', '7z': '🗜️', tar: '🗜️',
        py: '🐍', js: '📜', html: '🌐', css: '🎨', json: '📋',
    };
    return icons[ext] || '📃';
}

function renderFolders(folders) {

    const visibleFolders = folders.filter(f => f.name !== "Trash");

    const container = document.getElementById("folder-list");
    container.innerHTML = "";

    const isTrashView = currentPath === "Trash" || currentPath.startsWith("Trash/");
    const protectedFolders = ["Trash"];

    visibleFolders.forEach(folder => {
        const div = document.createElement("div");
        div.className = "folder-item";

        const isProtected = protectedFolders.includes(folder.name);
        const folderIcon = folder.name === "Trash" ? "♻️" : "📂";

        let actionBtns = "";
        if (isProtected) {
            actionBtns = `<button class="protected-btn" title="Protected">🔒</button>`;
        } else if (isTrashView) {
            actionBtns = `
                <div class="card-actions">
                    <button class="card-btn restore-folder-btn" title="Restore">↩</button>
                    <button class="card-btn delete-folder-btn" title="Delete permanently">❌</button>
                </div>`;
        } else {
            actionBtns = `
                <div class="card-actions">
                    <button class="card-btn delete-folder-btn" title="Move to Trash">🗑️</button>
                </div>`;
        }

        div.innerHTML = `
            ${actionBtns}
            <div class="folder-icon">${folderIcon}</div>
            <span class="folder-name">${folder.name}</span>
        `;

        div.onclick = () => loadFiles(folder.path);

        const restoreBtn = div.querySelector(".restore-folder-btn");
        if (restoreBtn) {
            restoreBtn.onclick = async (e) => {
                e.stopPropagation();
                try {
                    const res = await fetch("/api/restore", {
                        method: "POST",
                        headers: { "Content-Type": "application/json" },
                        body: JSON.stringify({ path: folder.path })
                    });
                    const data = await res.json();
                    if (data.success) loadFiles(currentPath);
                    else alert(data.error);
                } catch (err) { console.error(err); }
            };
        }

        const deleteBtn = div.querySelector(".delete-folder-btn");
        if (deleteBtn) {
            deleteBtn.onclick = async (e) => {
                e.stopPropagation();
                const msg = isTrashView
                    ? `Permanently delete "${folder.name}"?`
                    : `Move "${folder.name}" to Trash?`;
                if (!confirm(msg)) return;
                try {
                    const res = await fetch("/api/delete", {
                        method: "POST",
                        headers: { "Content-Type": "application/json" },
                        body: JSON.stringify({ path: folder.path })
                    });
                    const data = await res.json();
                    if (data.success) loadFiles(currentPath);
                    else alert(data.error);
                } catch (err) { console.error(err); }
            };
        }

        container.appendChild(div);
    });
}

function renderFiles(files) {
    const container = document.getElementById("file-list");
    container.innerHTML = "";

    const isTrashView = currentPath === "Trash" || currentPath.startsWith("Trash/");

    files.forEach(file => {
        const div = document.createElement("div");
        div.className = "file-item";

        const sizeMB = (file.size / (1024 * 1024)).toFixed(2);
        const icon = getFileIcon(file.name);

        let actionBtns = isTrashView
            ? `<div class="card-actions">
                    <button class="card-btn restore-btn" title="Restore">↩</button>
                    <button class="card-btn delete-btn" title="Delete permanently">❌</button>
               </div>`
            : `<div class="card-actions">
                    <button class="card-btn delete-btn" title="Move to Trash">🗑️</button>
               </div>`;

        div.innerHTML = `
            ${actionBtns}
            <div class="file-icon">${icon}</div>
            <span class="file-name">${file.name}</span>
            <span class="file-size">${sizeMB} MB</span>
        `;

        div.onclick = () => {
            window.open(`/api/download?path=${encodeURIComponent(file.path)}`, "_blank");
        };

        if (isTrashView) {
            div.querySelector(".restore-btn").onclick = async (e) => {
                e.stopPropagation();
                try {
                    const res = await fetch("/api/restore", {
                        method: "POST",
                        headers: { "Content-Type": "application/json" },
                        body: JSON.stringify({ path: file.path })
                    });
                    const data = await res.json();
                    if (data.success) loadFiles(currentPath);
                    else alert(data.error);
                } catch (err) { console.error(err); }
            };
        }

        div.querySelector(".delete-btn").onclick = async (e) => {
            e.stopPropagation();
            const msg = isTrashView
                ? `Permanently delete "${file.name}"?`
                : `Move "${file.name}" to Trash?`;
            if (!confirm(msg)) return;
            try {
                const res = await fetch("/api/delete", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ path: file.path })
                });
                const data = await res.json();
                if (data.success) loadFiles(currentPath);
                else alert(data.error);
            } catch (err) { console.error(err); }
        };

        container.appendChild(div);
    });
}

function renderBreadcrumbs(path) {
    const container = document.getElementById("breadcrumbs");
    container.innerHTML = "";

    const home = document.createElement("span");
    home.textContent = "Home";
    home.classList.add("breadcrumb");
    home.onclick = () => loadFiles("");
    container.appendChild(home);

    if (!path) return;

    const parts = path.split("/");
    let accumulatedPath = "";

    parts.forEach(part => {
        const sep = document.createElement("span");
        sep.textContent = " › ";
        sep.style.color = "rgba(255,255,255,0.25)";
        container.appendChild(sep);

        accumulatedPath = accumulatedPath ? accumulatedPath + "/" + part : part;

        const crumb = document.createElement("span");
        crumb.textContent = part;
        crumb.classList.add("breadcrumb");
        const targetPath = accumulatedPath;
        crumb.onclick = () => loadFiles(targetPath);
        container.appendChild(crumb);
    });
}

async function loadFiles(path = "") {
    try {
        const response = await fetch(`/api/files?path=${encodeURIComponent(path)}`);
        if (response.status === 401) { window.location = "/"; return; }

        const data = await response.json();
        currentPath = data.current_path;

        renderBreadcrumbs(currentPath);
        renderFolders(data.folders);
        renderFiles(data.files);

        // show/hide empty state
        const isEmpty = data.folders.length === 0 && data.files.length === 0;
        document.getElementById("empty-state").style.display = isEmpty ? "flex" : "none";

    } catch (err) { console.error(err); }
}

async function uploadFile() {
    const input = document.getElementById("file-input");
    if (input.files.length === 0) { alert("Select a file first"); return; }

    const file = input.files[0];
    const formData = new FormData();
    formData.append("file", file);
    formData.append("path", currentPath);

    try {
        const res = await fetch("/api/upload", { method: "POST", body: formData });
        const data = await res.json();
        if (data.success) {
            input.value = "";
            document.getElementById("file-label").textContent = "Click to choose a file";
            loadFiles(currentPath);
        } else { alert(data.error); }
    } catch (err) { console.error(err); alert("Upload failed"); }
}

async function createFolder() {
    const input = document.getElementById("new-folder-name");
    const folderName = input.value.trim();
    if (!folderName) { alert("Enter a folder name"); return; }
    if (/[<>:"/\\|?*]/.test(folderName)) { alert("Invalid folder name"); return; }

    try {
        const res = await fetch("/api/mkdir", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ parent_path: currentPath, folder_name: folderName })
        });
        const data = await res.json();
        if (data.success) { input.value = ""; loadFiles(currentPath); }
        else { alert(data.error); }
    } catch (err) { console.error(err); }
}

// ── Event listeners ──
document.getElementById("back-btn").onclick = () => {
    if (!currentPath) return;
    const parts = currentPath.split("/");
    parts.pop();
    loadFiles(parts.join("/"));
};

document.getElementById("refresh-btn").onclick = () => loadFiles(currentPath);
document.getElementById("upload-btn").onclick = uploadFile;
document.getElementById("create-folder-btn").onclick = createFolder;

// Update file label when file is chosen
document.getElementById("file-input").addEventListener("change", (e) => {
    const label = document.getElementById("file-label");
    label.textContent = e.target.files[0]?.name || "Click to choose a file";
});

init();
