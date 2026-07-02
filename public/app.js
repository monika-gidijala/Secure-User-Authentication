// State Management
let currentUser = null;

// DOM View Elements
const views = {
  welcome: document.getElementById('view-welcome'),
  login: document.getElementById('view-login'),
  register: document.getElementById('view-register'),
  dashboard: document.getElementById('view-dashboard'),
  admin: document.getElementById('view-admin')
};

// Navigation Elements
const navActions = document.getElementById('nav-actions');
const navProfile = document.getElementById('nav-profile');
const profileName = document.getElementById('profile-name');
const profileRole = document.getElementById('profile-role');
const profileAvatar = document.getElementById('profile-avatar');

// Navigation Buttons
const navLogo = document.getElementById('nav-logo-btn');
const headerLoginBtn = document.getElementById('header-login-btn');
const headerRegisterBtn = document.getElementById('header-register-btn');
const headerLogoutBtn = document.getElementById('header-logout-btn');

// View Transition Switcher
function showView(viewName) {
  // Hide all views
  Object.values(views).forEach(view => {
    view.classList.remove('active');
  });
  
  // Show target view
  if (views[viewName]) {
    views[viewName].classList.add('active');
  }

  // Handle header state
  if (currentUser) {
    navActions.classList.add('hidden');
    navProfile.classList.remove('hidden');
    
    // Update profile displays
    profileName.textContent = currentUser.name;
    profileRole.textContent = currentUser.role;
    profileAvatar.textContent = currentUser.name.charAt(0).toUpperCase();
    
    if (currentUser.role === 'admin') {
      profileRole.classList.add('admin-role');
    } else {
      profileRole.classList.remove('admin-role');
    }
  } else {
    navActions.classList.remove('hidden');
    navProfile.classList.add('hidden');
  }
}

// ================= TOAST NOTIFICATION SYSTEM =================
function showToast(message, type = 'success') {
  const container = document.getElementById('toast-container');
  const toast = document.createElement('div');
  toast.className = `toast toast-${type}`;
  
  toast.innerHTML = `
    <span>${escapeHTML(message)}</span>
    <button class="toast-close">
      <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2">
        <line x1="18" y1="6" x2="6" y2="18"></line>
        <line x1="6" y1="6" x2="18" y2="18"></line>
      </svg>
    </button>
  `;
  
  container.appendChild(toast);
  
  // Setup auto-close
  const timeoutId = setTimeout(() => {
    toast.style.opacity = '0';
    toast.style.transform = 'translateY(10px) scale(0.9)';
    setTimeout(() => toast.remove(), 300);
  }, 4000);

  // Setup manual close
  toast.querySelector('.toast-close').addEventListener('click', () => {
    clearTimeout(timeoutId);
    toast.remove();
  });
}

function escapeHTML(str) {
  return str.replace(/[&<>'"]/g, 
    tag => ({
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      "'": '&#39;',
      '"': '&quot;'
    }[tag] || tag)
  );
}

// ================= SESSION CHECKING =================
async function checkSession(silent = false) {
  try {
    const res = await fetch('/api/auth/me');
    if (res.ok) {
      const data = await res.json();
      currentUser = data.user;
      updateDashboardUI();
      showView('dashboard');
      if (!silent) showToast(`Welcome back, ${currentUser.name}!`, 'success');
    } else {
      currentUser = null;
      showView('welcome');
    }
  } catch (error) {
    console.error('Session check failed:', error);
    currentUser = null;
    showView('welcome');
  }
}

// Update the user dashboard details
function updateDashboardUI() {
  if (!currentUser) return;
  
  document.getElementById('dashboard-welcome-name').textContent = `Hello, ${currentUser.name}!`;
  document.getElementById('dash-meta-id').textContent = currentUser.id;
  document.getElementById('dash-meta-email').textContent = currentUser.email;
  
  const roleBadge = document.getElementById('dash-meta-role');
  roleBadge.textContent = currentUser.role;
  if (currentUser.role === 'admin') {
    roleBadge.className = 'role-tag role-tag-large admin-role';
    document.getElementById('dashboard-admin-btn').classList.remove('hidden');
  } else {
    roleBadge.className = 'role-tag role-tag-large';
    document.getElementById('dashboard-admin-btn').classList.add('hidden');
  }
  
  const createdDate = new Date(currentUser.createdAt);
  document.getElementById('dash-meta-created').textContent = createdDate.toLocaleString();
}

// ================= ROUTING NAVIGATION EVENT LISTENERS =================
navLogo.addEventListener('click', () => {
  if (currentUser) {
    showView('dashboard');
  } else {
    showView('welcome');
  }
});

headerLoginBtn.addEventListener('click', () => showView('login'));
headerRegisterBtn.addEventListener('click', () => showView('register'));
document.getElementById('welcome-get-started-btn').addEventListener('click', () => showView('login'));
document.getElementById('goto-register-btn').addEventListener('click', () => showView('register'));
document.getElementById('goto-login-btn').addEventListener('click', () => showView('login'));
document.getElementById('welcome-learn-more-btn').addEventListener('click', (e) => {
  e.preventDefault();
  showToast('ShieldAuth runs an Express backend. It uses bcryptjs to store passwords cryptographically and JWT HttpOnly cookies for session state.', 'warning');
});

// Logout Action
async function handleLogout() {
  try {
    const res = await fetch('/api/auth/logout', { method: 'POST' });
    const data = await res.json();
    currentUser = null;
    showView('welcome');
    showToast(data.message || 'Logged out successfully.', 'success');
  } catch (error) {
    showToast('Failed to log out correctly.', 'error');
  }
}
headerLogoutBtn.addEventListener('click', handleLogout);

// ================= PASSWORD STRENGTH METER =================
const regPassword = document.getElementById('register-password');
const strengthBar = document.getElementById('strength-bar');
const strengthText = document.getElementById('strength-text');

regPassword.addEventListener('input', () => {
  const val = regPassword.value;
  
  strengthBar.className = 'meter-fill';
  
  if (!val) {
    strengthText.textContent = 'Password Strength';
    return;
  }
  
  let score = 0;
  if (val.length >= 6) score++;
  if (val.length >= 8) score++;
  if (/[0-9]/.test(val)) score++;
  if (/[A-Z]/.test(val)) score++;
  if (/[^A-Za-z0-9]/.test(val)) score++;
  
  if (score <= 1) {
    strengthBar.classList.add('strength-weak');
    strengthText.textContent = 'Weak Password (Must be 6+ chars)';
  } else if (score <= 3) {
    strengthBar.classList.add('strength-medium');
    strengthText.textContent = 'Medium Password';
  } else {
    strengthBar.classList.add('strength-strong');
    strengthText.textContent = 'Strong Password';
  }
});

// ================= REGISTER SUBMISSION =================
const registerForm = document.getElementById('register-form');
const registerSubmit = document.getElementById('register-submit-btn');
const registerSpinner = document.getElementById('register-spinner');

registerForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  
  const name = document.getElementById('register-name').value;
  const email = document.getElementById('register-email').value;
  const password = regPassword.value;
  const confirm = document.getElementById('register-confirm').value;
  
  if (password !== confirm) {
    showToast('Passwords do not match.', 'error');
    return;
  }
  
  if (password.length < 6) {
    showToast('Password must be at least 6 characters.', 'error');
    return;
  }

  // Set Loading UI
  registerSubmit.disabled = true;
  registerSpinner.classList.remove('hidden');
  
  try {
    const res = await fetch('/api/auth/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, email, password })
    });
    
    const data = await res.json();
    
    if (res.ok) {
      currentUser = data.user;
      showToast(data.message, 'success');
      updateDashboardUI();
      showView('dashboard');
      registerForm.reset();
      strengthBar.className = 'meter-fill';
      strengthText.textContent = 'Password Strength';
    } else {
      showToast(data.error || 'Registration failed.', 'error');
    }
  } catch (error) {
    showToast('Network error during registration.', 'error');
  } finally {
    registerSubmit.disabled = false;
    registerSpinner.classList.add('hidden');
  }
});

// ================= LOGIN SUBMISSION =================
const loginForm = document.getElementById('login-form');
const loginSubmit = document.getElementById('login-submit-btn');
const loginSpinner = document.getElementById('login-spinner');

loginForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  
  const email = document.getElementById('login-email').value;
  const password = document.getElementById('login-password').value;
  
  loginSubmit.disabled = true;
  loginSpinner.classList.remove('hidden');
  
  try {
    const res = await fetch('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password })
    });
    
    const data = await res.json();
    
    if (res.ok) {
      currentUser = data.user;
      showToast(data.message, 'success');
      updateDashboardUI();
      showView('dashboard');
      loginForm.reset();
    } else {
      showToast(data.error || 'Login failed.', 'error');
    }
  } catch (error) {
    showToast('Network error during login.', 'error');
  } finally {
    loginSubmit.disabled = false;
    loginSpinner.classList.add('hidden');
  }
});

// ================= PROTECTED ROUTE TESTING =================
const testBtn = document.getElementById('test-session-btn');
const testLog = document.getElementById('session-test-log');

testBtn.addEventListener('click', async () => {
  testLog.innerHTML = `<div class="log-entry log-loading">[${new Date().toLocaleTimeString()}] Querying secure route...</div>`;
  
  try {
    const res = await fetch('/api/auth/me');
    const data = await res.json();
    
    if (res.ok) {
      testLog.innerHTML = `
        <div class="log-entry log-success">[${new Date().toLocaleTimeString()}] HTTP Status: 200 OK</div>
        <div class="log-entry log-success">[${new Date().toLocaleTimeString()}] payload: { role: "${data.user.role}", email: "${data.user.email}" }</div>
        <div class="log-entry log-success">[${new Date().toLocaleTimeString()}] Session is valid.</div>
      `;
    } else {
      testLog.innerHTML = `
        <div class="log-entry log-error">[${new Date().toLocaleTimeString()}] HTTP Status: ${res.status} ${res.statusText}</div>
        <div class="log-entry log-error">[${new Date().toLocaleTimeString()}] error: "${data.error}"</div>
      `;
      // Check if session is expired, redirect
      setTimeout(() => checkSession(true), 1500);
    }
  } catch (error) {
    testLog.innerHTML = `<div class="log-entry log-error">[${new Date().toLocaleTimeString()}] Network failed: ${error.message}</div>`;
  }
});

// ================= ADMINISTRATOR OPERATIONS =================
const dashboardAdminBtn = document.getElementById('dashboard-admin-btn');
const adminBackBtn = document.getElementById('admin-back-btn');
const adminRefreshBtn = document.getElementById('admin-refresh-btn');
const usersTableBody = document.getElementById('users-table-body');

async function loadAdminConsole() {
  usersTableBody.innerHTML = `<tr><td colspan="4" class="table-loading">Refreshing users database...</td></tr>`;
  
  try {
    const res = await fetch('/api/admin/users');
    const data = await res.json();
    
    if (res.ok) {
      renderUsersTable(data.users);
    } else {
      showToast(data.error || 'Failed to fetch users.', 'error');
      showView('dashboard');
    }
  } catch (error) {
    showToast('Network error fetching users list.', 'error');
    showView('dashboard');
  }
}

function renderUsersTable(users) {
  if (users.length === 0) {
    usersTableBody.innerHTML = `<tr><td colspan="4" class="table-loading">No users registered in system.</td></tr>`;
    return;
  }
  
  usersTableBody.innerHTML = '';
  
  users.forEach(user => {
    const tr = document.createElement('tr');
    
    const isSelf = user.id === currentUser.id;
    const userCreated = new Date(user.createdAt).toLocaleDateString();
    
    tr.innerHTML = `
      <td>
        <div class="table-user-info">
          <span class="table-user-name">${escapeHTML(user.name)} ${isSelf ? '<span class="role-tag" style="margin-left:5px">You</span>' : ''}</span>
          <span class="table-user-email">${escapeHTML(user.email)}</span>
          <span class="table-user-id">ID: ${user.id}</span>
        </div>
      </td>
      <td>
        <span class="table-date">${userCreated}</span>
      </td>
      <td>
        <select class="role-select" data-user-id="${user.id}" ${isSelf ? 'disabled' : ''}>
          <option value="user" ${user.role === 'user' ? 'selected' : ''}>User</option>
          <option value="admin" ${user.role === 'admin' ? 'selected' : ''}>Admin</option>
        </select>
      </td>
      <td>
        <button class="btn-danger-sm" data-user-id="${user.id}" ${isSelf ? 'disabled style="opacity: 0.5; cursor: not-allowed;"' : ''}>
          Delete
        </button>
      </td>
    `;
    
    // Hook up role change event
    if (!isSelf) {
      const select = tr.querySelector('.role-select');
      select.addEventListener('change', async (e) => {
        const newRole = e.target.value;
        const userId = e.target.getAttribute('data-user-id');
        await updateRole(userId, newRole);
      });
      
      const deleteBtn = tr.querySelector('.btn-danger-sm');
      deleteBtn.addEventListener('click', async (e) => {
        const userId = e.target.getAttribute('data-user-id');
        if (confirm(`Are you sure you want to delete user "${user.name}"?`)) {
          await deleteUser(userId);
        }
      });
    }
    
    usersTableBody.appendChild(tr);
  });
}

// API: Update user role
async function updateRole(userId, newRole) {
  try {
    const res = await fetch(`/api/admin/users/${userId}/role`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ role: newRole })
    });
    const data = await res.json();
    
    if (res.ok) {
      showToast(data.message || 'User role updated successfully.', 'success');
      loadAdminConsole();
    } else {
      showToast(data.error || 'Failed to update user role.', 'error');
      loadAdminConsole(); // Reload to revert selected option
    }
  } catch (error) {
    showToast('Network error updating user role.', 'error');
    loadAdminConsole();
  }
}

// API: Delete user
async function deleteUser(userId) {
  try {
    const res = await fetch(`/api/admin/users/${userId}`, {
      method: 'DELETE'
    });
    const data = await res.json();
    
    if (res.ok) {
      showToast(data.message || 'User deleted successfully.', 'success');
      loadAdminConsole();
    } else {
      showToast(data.error || 'Failed to delete user.', 'error');
    }
  } catch (error) {
    showToast('Network error deleting user.', 'error');
  }
}

// Admin Navigation Event Listeners
dashboardAdminBtn.addEventListener('click', () => {
  if (currentUser && currentUser.role === 'admin') {
    showView('admin');
    loadAdminConsole();
  }
});

adminBackBtn.addEventListener('click', () => showView('dashboard'));
adminRefreshBtn.addEventListener('click', loadAdminConsole);

// ================= APP INITIALIZATION =================
// Perform silent session check on load to auto-login if token is valid
document.addEventListener('DOMContentLoaded', () => {
  checkSession(true);
});
