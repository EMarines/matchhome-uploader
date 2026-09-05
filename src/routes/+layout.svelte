<script>
  import '../app.css';
  import { page } from '$app/stores';
  import { goto } from '$app/navigation';
  import { auth, isSandbox, currentProjectId } from '$lib/firebase/client';
  import {
    onAuthStateChanged,
    signOut,
    signInWithEmailAndPassword,
    GoogleAuthProvider,
    signInWithPopup,
  } from 'firebase/auth';

  let { children } = $props();

  /** @type {import('firebase/auth').User | null} */
  let user = $state(null);
  let isCheckingAuth = $state(true);
  let loginEmail = $state('');
  let loginPassword = $state('');
  let isLoggingIn = $state(false);
  /** @type {string | null} */
  let loginError = $state(null);

  $effect(() => {
    if (auth) {
      const unsubscribe = onAuthStateChanged(auth, (u) => {
        user = u;
        isCheckingAuth = false;
      });
      return unsubscribe;
    } else {
      isCheckingAuth = false;
    }
  });

  /** @param {Event} e */
  async function handleLogin(e) {
    e.preventDefault();
    isLoggingIn = true;
    loginError = null;
    try {
      await signInWithEmailAndPassword(auth, loginEmail, loginPassword);
    } catch (err) {
      const error = /** @type {Error} */ (err);
      loginError = 'Error al iniciar sesión: ' + error.message;
    } finally {
      isLoggingIn = false;
    }
  }

  async function handleGoogleLogin() {
    isLoggingIn = true;
    loginError = null;
    try {
      const provider = new GoogleAuthProvider();
      await signInWithPopup(auth, provider);
    } catch (err) {
      const error = /** @type {Error} */ (err);
      loginError = 'Error con Google: ' + error.message;
    } finally {
      isLoggingIn = false;
    }
  }

  async function handleLogout() {
    await signOut(auth);
  }

  /** @param {string} href */
  function isActive(href) {
    if (href === '/') return $page.url.pathname === '/';
    return $page.url.pathname.startsWith(href);
  }

  const navLinks = [
    {
      href: '/',
      label: 'Dashboard',
      icon: `<svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="1.8" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" d="M3.75 6A2.25 2.25 0 0 1 6 3.75h2.25A2.25 2.25 0 0 1 10.5 6v2.25a2.25 2.25 0 0 1-2.25 2.25H6a2.25 2.25 0 0 1-2.25-2.25V6ZM3.75 15.75A2.25 2.25 0 0 1 6 13.5h2.25a2.25 2.25 0 0 1 2.25 2.25V18a2.25 2.25 0 0 1-2.25 2.25H6A2.25 2.25 0 0 1 3.75 18v-2.25ZM13.5 6a2.25 2.25 0 0 1 2.25-2.25H18A2.25 2.25 0 0 1 20.25 6v2.25A2.25 2.25 0 0 1 18 10.5h-2.25a2.25 2.25 0 0 1-2.25-2.25V6ZM13.5 15.75a2.25 2.25 0 0 1 2.25-2.25H18a2.25 2.25 0 0 1 2.25 2.25V18A2.25 2.25 0 0 1 18 20.25h-2.25A2.25 2.25 0 0 1 13.5 18v-2.25Z" /></svg>`
    },
    {
      href: '/subir-propiedad',
      label: 'Subir Propiedad',
      icon: `<svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="1.8" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" d="M12 16.5V9.75m0 0 3 3m-3-3-3 3M6.75 19.5a4.5 4.5 0 0 1-1.41-8.775 5.25 5.25 0 0 1 10.338-2.32 5.25 5.25 0 0 1 1.284 10.595H6.75Z" /></svg>`
    },
    {
      href: '/subir-link',
      label: 'Subir por Link',
      icon: `<svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="1.8" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" d="M13.19 8.688a4.5 4.5 0 0 1 1.242 7.244l-4.5 4.5a4.5 4.5 0 0 1-6.364-6.364l1.757-1.757m13.35-.622 1.757-1.757a4.5 4.5 0 0 0-6.364-6.364l-4.5 4.5a4.5 4.5 0 0 0 1.242 7.244" /></svg>`
    },
    {
      href: '/herramientas',
      label: 'Herramientas',
      icon: `<svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="1.8" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" d="M11.42 15.17 17.25 21A2.652 2.652 0 0 0 21 17.25l-5.877-5.877M11.42 15.17l2.496-3.03c.317-.384.74-.626 1.208-.766M11.42 15.17l-4.655 5.653a2.548 2.548 0 1 1-3.586-3.586l6.837-5.63m5.108-.233c.55-.164 1.163-.188 1.743-.14a4.5 4.5 0 0 0 4.486-6.336l-3.276 3.277a3.004 3.004 0 0 1-2.25-2.25l3.276-3.276a4.5 4.5 0 0 0-6.336 4.486c.091 1.076-.071 2.264-.904 2.95l-.102.085m-1.745 1.437L5.909 7.5H4.5L2.25 3.75l1.5-1.5L7.5 4.5v1.409l4.26 4.26m-1.745 1.437 1.745-1.437m6.615 8.206L15.75 15.75M4.867 19.125h.008v.008h-.008v-.008Z" /></svg>`
    },
  ];
</script>

<svelte:head>
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin="anonymous">
  <link href="https://fonts.googleapis.com/css2?family=Inter:ital,opsz,wght@0,14..32,400;0,14..32,500;0,14..32,600;0,14..32,700;0,14..32,800&display=swap" rel="stylesheet">
  <link rel="icon" type="image/png" href="/logo.png">
</svelte:head>

{#if isCheckingAuth}
  <div class="loading-screen">
    <div class="loading-spinner"></div>
  </div>
{:else if !user}
  <!-- LOGIN SCREEN -->
  <div class="login-page">
    <div class="login-bg-orb orb-1"></div>
    <div class="login-bg-orb orb-2"></div>
    <div class="login-card glass">
      <div class="login-header">
        <img src="/logo.png" alt="MatchHome Logo" class="login-logo" />
        <h1>MatchHome</h1>
        <p>Panel de Administración</p>
      </div>

      <form onsubmit={handleLogin} class="login-form">
        <div class="login-field">
          <label for="login-email">Correo electrónico</label>
          <input
            type="email"
            id="login-email"
            bind:value={loginEmail}
            placeholder="tu@correo.com"
            required
          />
        </div>

        <div class="login-field">
          <label for="login-password">Contraseña</label>
          <input
            type="password"
            id="login-password"
            bind:value={loginPassword}
            placeholder="••••••••"
            required
          />
        </div>

        {#if loginError}
          <div class="alert error" style="margin-top: 0;">{loginError}</div>
        {/if}

        <button type="submit" class="btn-primary btn-full" disabled={isLoggingIn}>
          {isLoggingIn ? 'Verificando...' : 'Entrar'}
        </button>

        <div class="login-divider">
          <span>o continúa con</span>
        </div>

        <button
          type="button"
          class="btn-google"
          onclick={handleGoogleLogin}
          disabled={isLoggingIn}
        >
          <svg viewBox="0 0 24 24" width="18" height="18" xmlns="http://www.w3.org/2000/svg">
            <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4"/>
            <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/>
            <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05"/>
            <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335"/>
          </svg>
          Continuar con Google
        </button>
      </form>
    </div>
  </div>
{:else}
  <!-- AUTHENTICATED APP SHELL -->
  <div class="app-shell">
    <!-- SIDEBAR -->
    <aside class="sidebar">
      <div class="sidebar-logo">
        <img src="/logo.png" alt="MatchHome Logo" />
        <span class="sidebar-logo-text">MatchHome<br>Properties</span>
      </div>

      <nav class="sidebar-nav">
        <span class="nav-section-label">Principal</span>
        {#each navLinks as link}
          <a
            href={link.href}
            class="nav-link"
            class:active={isActive(link.href)}
          >
            {@html link.icon}
            {link.label}
          </a>
        {/each}
      </nav>

      <div class="sidebar-footer">
        <div class="user-info">
          <div class="user-avatar">
            {(user.email ?? 'U')[0].toUpperCase()}
          </div>
          <span class="user-email">{user.email}</span>
        </div>
        <button class="btn-logout" onclick={handleLogout}>
          <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" fill="none" viewBox="0 0 24 24" stroke-width="2" stroke="currentColor">
            <path stroke-linecap="round" stroke-linejoin="round" d="M15.75 9V5.25A2.25 2.25 0 0 0 13.5 3h-6a2.25 2.25 0 0 0-2.25 2.25v13.5A2.25 2.25 0 0 0 7.5 21h6a2.25 2.25 0 0 0 2.25-2.25V15m3 0 3-3m0 0-3-3m3 3H9" />
          </svg>
          Cerrar Sesión
        </button>
      </div>
    </aside>

    <!-- PAGE CONTENT -->
    <main class="main-content">
      {#if isSandbox}
        <div class="sandbox-banner">
          <div class="sandbox-left">
            <span class="sandbox-pill">🧪 MODO SANDBOX ACTIVO</span>
            <span class="sandbox-desc">
              Conectado a <strong>{currentProjectId}</strong>. Las propiedades creadas o editadas aquí no afectarán la base oficial de producción.
            </span>
          </div>
          <a href="/herramientas" class="sandbox-sync-link">
            🔄 Sincronizar Espejo
          </a>
        </div>
      {/if}
      {@render children()}
    </main>
  </div>
{/if}

<style>
  /* === LOADING SCREEN === */
  .loading-screen {
    min-height: 100vh;
    display: flex;
    align-items: center;
    justify-content: center;
    background: var(--bg-color);
  }

  .loading-spinner {
    width: 40px;
    height: 40px;
    border: 3px solid rgba(99, 102, 241, 0.2);
    border-top-color: var(--primary);
    border-radius: 50%;
    animation: spin 0.8s linear infinite;
  }

  @keyframes spin {
    to { transform: rotate(360deg); }
  }

  /* === LOGIN PAGE === */
  .login-page {
    min-height: 100vh;
    display: flex;
    align-items: center;
    justify-content: center;
    background: var(--bg-color);
    position: relative;
    overflow: hidden;
    padding: 1.5rem;
  }

  .login-bg-orb {
    position: absolute;
    border-radius: 50%;
    filter: blur(80px);
    pointer-events: none;
  }

  .orb-1 {
    width: 500px;
    height: 500px;
    background: radial-gradient(circle, rgba(99, 102, 241, 0.25) 0%, transparent 70%);
    top: -150px;
    left: -100px;
  }

  .orb-2 {
    width: 400px;
    height: 400px;
    background: radial-gradient(circle, rgba(167, 139, 250, 0.2) 0%, transparent 70%);
    bottom: -100px;
    right: -80px;
  }

  .login-card {
    width: 100%;
    max-width: 400px;
    border-radius: 1.5rem;
    padding: 2.5rem;
    position: relative;
    z-index: 1;
  }

  .login-header {
    text-align: center;
    margin-bottom: 2rem;
  }

  .login-logo {
    width: 64px;
    height: 64px;
    object-fit: contain;
    margin: 0 auto 1rem;
    display: block;
  }

  .login-header h1 {
    font-size: 1.5rem;
    background: var(--gradient-primary);
    background-clip: text;
    -webkit-background-clip: text;
    -webkit-text-fill-color: transparent;
    margin-bottom: 0.25rem;
  }

  .login-header p {
    color: var(--text-muted);
    font-size: 0.875rem;
  }

  .login-form {
    display: flex;
    flex-direction: column;
    gap: 1rem;
  }

  .login-field {
    display: flex;
    flex-direction: column;
    gap: 0.375rem;
  }

  .login-field label {
    font-size: 0.83rem;
    font-weight: 500;
    color: var(--text-secondary);
  }

  .btn-full {
    width: 100%;
    padding: 0.875rem;
    font-size: 0.95rem;
  }

  .login-divider {
    display: flex;
    align-items: center;
    gap: 1rem;
    color: var(--text-muted);
    font-size: 0.8rem;
  }

  .login-divider::before,
  .login-divider::after {
    content: '';
    flex: 1;
    height: 1px;
    background: var(--border-subtle);
  }

  .btn-google {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 0.625rem;
    width: 100%;
    padding: 0.75rem;
    background: rgba(255, 255, 255, 0.05);
    border: 1px solid var(--border-color);
    border-radius: var(--radius-sm);
    color: var(--text-primary);
    font-size: 0.9rem;
    font-weight: 500;
    font-family: inherit;
    transition: all 0.2s ease;
  }

  .btn-google:hover:not(:disabled) {
    background: rgba(255, 255, 255, 0.09);
    border-color: rgba(99, 102, 241, 0.4);
    transform: translateY(-1px);
  }

  /* === SANDBOX BANNER === */
  .sandbox-banner {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 1rem;
    padding: 0.65rem 1.25rem;
    margin-bottom: 1.5rem;
    background: linear-gradient(90deg, rgba(245, 158, 11, 0.15) 0%, rgba(217, 119, 6, 0.1) 100%);
    border: 1px solid rgba(245, 158, 11, 0.35);
    border-radius: var(--radius-md, 0.75rem);
    backdrop-filter: blur(10px);
    animation: fadeIn 0.3s ease-out;
  }

  .sandbox-left {
    display: flex;
    align-items: center;
    gap: 0.75rem;
    flex-wrap: wrap;
  }

  .sandbox-pill {
    background: #f59e0b;
    color: #1c1917;
    font-size: 0.72rem;
    font-weight: 800;
    padding: 0.2rem 0.6rem;
    border-radius: 9999px;
    letter-spacing: 0.04em;
    box-shadow: 0 2px 8px rgba(245, 158, 11, 0.4);
  }

  .sandbox-desc {
    color: #fde68a;
    font-size: 0.82rem;
  }

  .sandbox-desc strong {
    color: #ffffff;
    font-family: monospace;
    background: rgba(0, 0, 0, 0.25);
    padding: 0.1rem 0.35rem;
    border-radius: 4px;
  }

  .sandbox-sync-link {
    display: inline-flex;
    align-items: center;
    gap: 0.35rem;
    font-size: 0.78rem;
    font-weight: 600;
    color: #fde68a;
    background: rgba(245, 158, 11, 0.2);
    border: 1px solid rgba(245, 158, 11, 0.4);
    padding: 0.35rem 0.75rem;
    border-radius: var(--radius-sm, 0.45rem);
    text-decoration: none;
    white-space: nowrap;
    transition: all 0.2s ease;
  }

  .sandbox-sync-link:hover {
    background: #f59e0b;
    color: #1c1917;
    transform: translateY(-1px);
    box-shadow: 0 2px 10px rgba(245, 158, 11, 0.3);
  }

  @keyframes fadeIn {
    from { opacity: 0; transform: translateY(-4px); }
    to { opacity: 1; transform: translateY(0); }
  }
</style>
