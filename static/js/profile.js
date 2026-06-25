const refreshBtn = document.getElementById('refresh-btn');
const toast = document.getElementById('toast');
const passwordForm = document.getElementById('password-form');
const errorEl = document.getElementById('password-error');
const saveBtn = document.getElementById('password-save-btn');

let toastTimer = null;

function showToast(message, type = 'success') {
    clearTimeout(toastTimer);
    toast.textContent = message;
    toast.className = `toast toast--${type}`;
    toast.hidden = false;
    toastTimer = setTimeout(() => {
        toast.hidden = true;
    }, 3000);
}

async function loadProfile() {
    try {
        const response = await fetch('/api/account/me');
        const data = await response.json();

        if (!data.success) {
            showToast(data.error || 'Failed to load account details.', 'error');
            return;
        }

        document.getElementById('profile-username').textContent = data.user.username || '—';
        document.getElementById('profile-email').textContent = data.user.email || '—';
        document.getElementById('profile-role').textContent = data.user.is_admin ? 'Admin' : 'User';
    } catch (error) {
        showToast('Network error while loading account details.', 'error');
    }
}

async function updatePassword(currentPassword, newPassword) {
    const response = await fetch('/api/account/change-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
            current_password: currentPassword,
            new_password: newPassword
        })
    });

    return response.json();
}

passwordForm.addEventListener('submit', async (event) => {
    event.preventDefault();
    errorEl.hidden = true;

    const currentPassword = document.getElementById('current-password').value;
    const newPassword = document.getElementById('new-password').value;
    const confirmPassword = document.getElementById('confirm-password').value;

    if (!currentPassword || !newPassword || !confirmPassword) {
        errorEl.textContent = 'All password fields are required.';
        errorEl.hidden = false;
        return;
    }

    if (newPassword.length < 6) {
        errorEl.textContent = 'New password must be at least 6 characters.';
        errorEl.hidden = false;
        return;
    }

    if (newPassword !== confirmPassword) {
        errorEl.textContent = 'New password and confirmation do not match.';
        errorEl.hidden = false;
        return;
    }

    saveBtn.disabled = true;
    saveBtn.textContent = 'Updating...';

    try {
        const data = await updatePassword(currentPassword, newPassword);

        if (!data.success) {
            errorEl.textContent = data.error || 'Failed to update password.';
            errorEl.hidden = false;
            return;
        }

        passwordForm.reset();
        showToast('Password updated successfully.');
    } catch (error) {
        errorEl.textContent = 'Network error. Please try again.';
        errorEl.hidden = false;
    } finally {
        saveBtn.disabled = false;
        saveBtn.textContent = 'Update Password';
    }
});

refreshBtn.addEventListener('click', loadProfile);

loadProfile();
