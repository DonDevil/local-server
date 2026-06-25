// ── accounts.js ──────────────────────────────────────────────────────────────

const tbody   = document.getElementById('users-tbody');
const toast   = document.getElementById('toast');
const modal   = document.getElementById('create-modal');
const fabBtn  = document.getElementById('fab-btn');
const refreshBtn = document.getElementById('refresh-btn');

let toastTimer = null;

// ── Toast ─────────────────────────────────────────────────────────────────────
function showToast(msg, type = 'success') {
    clearTimeout(toastTimer);
    toast.textContent = msg;
    toast.className = `toast toast--${type}`;
    toast.hidden = false;
    toastTimer = setTimeout(() => { toast.hidden = true; }, 3000);
}

// ── Format date ───────────────────────────────────────────────────────────────
function formatDate(iso) {
    if (!iso) return '—';
    const d = new Date(iso);
    if (isNaN(d)) return iso;
    return d.toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' });
}

// ── Render table ──────────────────────────────────────────────────────────────
function renderUsers(users) {
    if (!users || users.length === 0) {
        tbody.innerHTML = '<tr class="table-empty-row"><td colspan="6">No accounts found.</td></tr>';
        return;
    }

    // Current user id stored server-side; we'll disable self-actions client-side
    // by checking if delete/disable fail with the "cannot disable yourself" error.

    tbody.innerHTML = users.map(u => {
        const roleBadge = u.is_admin
            ? '<span class="badge badge--admin"><i class="fas fa-shield-alt" style="font-size:9px"></i> Admin</span>'
            : '<span class="badge badge--user">User</span>';

        const statusBadge = u.is_active
            ? '<span class="badge badge--active">Active</span>'
            : '<span class="badge badge--inactive">Inactive</span>';

        const toggleBtn = u.is_active
            ? `<button class="row-btn row-btn--disable" data-id="${u.id}" data-action="disable">Disable</button>`
            : `<button class="row-btn row-btn--enable"  data-id="${u.id}" data-action="enable">Enable</button>`;

        return `
        <tr data-uid="${u.id}">
            <td><strong>${escapeHtml(u.username)}</strong></td>
            <td style="color:rgba(255,255,255,0.5)">${escapeHtml(u.email)}</td>
            <td>${roleBadge}</td>
            <td style="color:rgba(255,255,255,0.45);font-size:12px">${formatDate(u.created_at)}</td>
            <td>${statusBadge}</td>
            <td>
                <div class="row-actions">
                    ${toggleBtn}
                    <button class="row-btn row-btn--delete" data-id="${u.id}" data-action="delete">Delete</button>
                </div>
            </td>
        </tr>`;
    }).join('');
}

// ── Escape HTML ───────────────────────────────────────────────────────────────
function escapeHtml(str) {
    return String(str)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;');
}

// ── Load users ────────────────────────────────────────────────────────────────
async function loadUsers() {
    tbody.innerHTML = '<tr class="table-loading-row"><td colspan="6">Loading users…</td></tr>';
    try {
        const res = await fetch('/api/users');
        const data = await res.json();
        if (data.success) {
            renderUsers(data.users);
        } else {
            tbody.innerHTML = `<tr class="table-empty-row"><td colspan="6">Error: ${data.error || 'Failed to load users'}</td></tr>`;
        }
    } catch (e) {
        tbody.innerHTML = '<tr class="table-empty-row"><td colspan="6">Network error. Please refresh.</td></tr>';
    }
}

// ── Set active ────────────────────────────────────────────────────────────────
async function setActive(userId, active) {
    const res = await fetch('/api/users/set-active', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ user_id: userId, active })
    });
    return res.json();
}

// ── Delete user ───────────────────────────────────────────────────────────────
async function deleteUser(userId) {
    const res = await fetch('/api/users/delete', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ user_id: userId })
    });
    return res.json();
}

// ── Table action delegation ───────────────────────────────────────────────────
tbody.addEventListener('click', async (e) => {
    const btn = e.target.closest('[data-action]');
    if (!btn) return;

    const action = btn.dataset.action;
    const userId = parseInt(btn.dataset.id, 10);

    btn.disabled = true;

    if (action === 'enable' || action === 'disable') {
        const active = action === 'enable';
        const data = await setActive(userId, active);
        if (data.success) {
            showToast(`User ${active ? 'enabled' : 'disabled'} successfully.`);
            loadUsers();
        } else {
            showToast(data.error || 'Failed to update user.', 'error');
            btn.disabled = false;
        }
    }

    if (action === 'delete') {
        if (!confirm('Delete this account permanently? This cannot be undone.')) {
            btn.disabled = false;
            return;
        }
        const data = await deleteUser(userId);
        if (data.success) {
            showToast('Account deleted.');
            loadUsers();
        } else {
            showToast(data.error || 'Failed to delete user.', 'error');
            btn.disabled = false;
        }
    }
});

// ── Refresh ───────────────────────────────────────────────────────────────────
refreshBtn.addEventListener('click', loadUsers);

// ── Create modal ──────────────────────────────────────────────────────────────
function openModal() {
    document.getElementById('new-username').value = '';
    document.getElementById('new-email').value = '';
    document.getElementById('new-password').value = '';
    document.getElementById('new-is-admin').checked = false;
    const errEl = document.getElementById('create-error');
    errEl.hidden = true;
    modal.hidden = false;
    document.getElementById('new-username').focus();
}

function closeModal() {
    modal.hidden = true;
}

fabBtn.addEventListener('click', openModal);
document.getElementById('modal-close-btn').addEventListener('click', closeModal);
document.getElementById('modal-cancel-btn').addEventListener('click', closeModal);

// Close on backdrop click
modal.addEventListener('click', (e) => {
    if (e.target === modal) closeModal();
});

// Confirm create
document.getElementById('modal-confirm-btn').addEventListener('click', async () => {
    const username = document.getElementById('new-username').value.trim();
    const email    = document.getElementById('new-email').value.trim();
    const password = document.getElementById('new-password').value;
    const isAdmin  = document.getElementById('new-is-admin').checked;
    const errEl    = document.getElementById('create-error');
    const confirmBtn = document.getElementById('modal-confirm-btn');

    errEl.hidden = true;

    if (!username || !email || !password) {
        errEl.textContent = 'All fields are required.';
        errEl.hidden = false;
        return;
    }

    if (password.length < 6) {
        errEl.textContent = 'Password must be at least 6 characters.';
        errEl.hidden = false;
        return;
    }

    confirmBtn.disabled = true;
    confirmBtn.textContent = 'Creating…';

    try {
        const res = await fetch('/api/users/create', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ username, email, password, is_admin: isAdmin })
        });
        const data = await res.json();

        if (data.success) {
            closeModal();
            showToast(`Account "${username}" created.`);
            loadUsers();
        } else {
            errEl.textContent = data.error || 'Failed to create account.';
            errEl.hidden = false;
        }
    } catch (e) {
        errEl.textContent = 'Network error. Please try again.';
        errEl.hidden = false;
    } finally {
        confirmBtn.disabled = false;
        confirmBtn.textContent = 'Create Account';
    }
});

// ── Init ──────────────────────────────────────────────────────────────────────
loadUsers();
