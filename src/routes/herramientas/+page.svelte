<script>
  import { db } from '$lib/firebase/client';
  import { syncEasyBrokerProperties } from '$lib/easybroker';

  const WEBHOOK_CLEANUP = import.meta.env.VITE_N8N_WEBHOOK_CLEANUP ?? '';

  const LS_KEY_EB = 'mh_last_sync_easybroker';
  const LS_KEY_CL = 'mh_last_sync_cleanup';

  // ============================================================
  // EASYBROKER SYNC STATE
  // ============================================================
  /** @type {'idle'|'fetching'|'reading'|'writing'|'success'|'error'} */
  let statusEB = $state('idle');
  let errorEB = $state('');
  let lastSyncEB = $state(getLastSync(LS_KEY_EB));
  let syncResultEB = $state({ totalFetched: 0, added: 0, updated: 0, deleted: 0, unchanged: 0, totalInDb: 0 });
  let writeProgress = $state({ saved: 0, total: 0 });

  // ============================================================
  // CLEANUP STATE
  // ============================================================
  /** @type {'idle'|'loading'|'success'|'error'} */
  let statusCL = $state('idle');
  let errorCL = $state('');
  let lastSyncCL = $state(getLastSync(LS_KEY_CL));

  /** @param {string} key */
  function getLastSync(key) {
    if (typeof localStorage === 'undefined') return null;
    const val = localStorage.getItem(key);
    return val ? new Date(val) : null;
  }

  /** @param {Date | null} d */
  function formatSync(d) {
    if (!d) return 'Nunca';
    return d.toLocaleDateString('es-MX', {
      day: '2-digit', month: 'short', year: 'numeric',
      hour: '2-digit', minute: '2-digit'
    });
  }

  // ============================================================
  // SYNC EASYBROKER → FIREBASE (properties collection)
  // ============================================================
  async function syncEasyBroker() {
    statusEB = 'fetching';
    errorEB = '';
    writeProgress = { saved: 0, total: 0 };

    try {
      const result = await syncEasyBrokerProperties(db, (progress) => {
        if (progress.phase === 'fetching') {
          statusEB = 'fetching';
        } else if (progress.phase === 'reading') {
          statusEB = 'reading';
        } else if (progress.phase === 'writing') {
          statusEB = 'writing';
          if (progress.saved !== undefined && progress.total !== undefined) {
            writeProgress = { saved: progress.saved, total: progress.total };
          }
        }
      });

      syncResultEB = result;

      // Save last sync time
      const now = new Date();
      localStorage.setItem(LS_KEY_EB, now.toISOString());
      lastSyncEB = now;
      statusEB = 'success';

      setTimeout(() => { statusEB = 'idle'; }, 10000);
    } catch (err) {
      const error = /** @type {Error} */ (err);
      errorEB = error.message;
      statusEB = 'error';
    }
  }

  // ============================================================
  // CLEANUP
  // ============================================================
  async function triggerCleanup() {
    statusCL = 'loading';
    errorCL = '';
    try {
      if (!WEBHOOK_CLEANUP) {
        throw new Error('Webhook no configurado. Agrega VITE_N8N_WEBHOOK_CLEANUP al .env');
      }
      const res = await fetch(WEBHOOK_CLEANUP, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ triggeredAt: new Date().toISOString() }),
      });
      if (!res.ok) throw new Error(`Error del servidor: ${res.status}`);
      const now = new Date();
      localStorage.setItem(LS_KEY_CL, now.toISOString());
      lastSyncCL = now;
      statusCL = 'success';
      setTimeout(() => { statusCL = 'idle'; }, 6000);
    } catch (err) {
      const error = /** @type {Error} */ (err);
      errorCL = error.message;
      statusCL = 'error';
    }
  }
</script>

<svelte:head>
  <title>Herramientas – MatchHome Properties</title>
  <meta name="description" content="Herramientas de sincronización con EasyBroker y mantenimiento de datos." />
</svelte:head>

<div class="page-container">
  <div class="page-header">
    <h1>Herramientas</h1>
    <p>Acciones de sincronización y mantenimiento del inventario de propiedades.</p>
  </div>

  <div class="tools-grid">

    <!-- ===== EASYBROKER CARD ===== -->
    <div class="tool-card glass">
      <div class="tool-header">
        <div class="tool-icon-wrap" style="background: linear-gradient(135deg, #6366f1, #a78bfa);">
          <svg xmlns="http://www.w3.org/2000/svg" width="26" height="26" fill="none" viewBox="0 0 24 24" stroke-width="1.8" stroke="currentColor">
            <path stroke-linecap="round" stroke-linejoin="round" d="M16.023 9.348h4.992v-.001M2.985 19.644v-4.992m0 0h4.992m-4.993 0 3.181 3.183a8.25 8.25 0 0 0 13.803-3.7M4.031 9.865a8.25 8.25 0 0 1 13.803-3.7l3.181 3.182m0-4.991v4.99" />
          </svg>
        </div>
        <div>
          <h2>Sincronizar EasyBroker</h2>
          <p>Importa, actualiza y sincroniza las propiedades en la colección <code>properties</code></p>
        </div>
      </div>

      <div class="tool-body">
        <!-- Info rows -->
        <div class="info-rows">
          <div class="tool-info-row">
            <span class="info-label">Última sincronización</span>
            <span class="info-value" class:info-never={!lastSyncEB}>{formatSync(lastSyncEB)}</span>
          </div>

          {#if statusEB === 'success'}
            <div class="tool-info-row">
              <span class="info-label">Total en EasyBroker</span>
              <span class="info-value">{syncResultEB.totalFetched}</span>
            </div>
            <div class="tool-info-row">
              <span class="info-label">Nuevas agregadas</span>
              <span class="info-value" style="color: var(--success); font-weight: 700;">+{syncResultEB.added}</span>
            </div>
            <div class="tool-info-row">
              <span class="info-label">Modificadas</span>
              <span class="info-value" style="color: #60a5fa; font-weight: 700;">{syncResultEB.updated}</span>
            </div>
            <div class="tool-info-row">
              <span class="info-label">Eliminadas / Retiradas</span>
              <span class="info-value" style="color: var(--warning); font-weight: 700;">{syncResultEB.deleted}</span>
            </div>
            <div class="tool-info-row">
              <span class="info-label">Sin cambios</span>
              <span class="info-value" style="color: var(--text-muted);">{syncResultEB.unchanged}</span>
            </div>
          {/if}
        </div>

        <!-- Progress bar -->
        {#if statusEB === 'fetching' || statusEB === 'reading' || statusEB === 'writing'}
          <div class="progress-wrap">
            <div class="progress-label">
              <span>
                {#if statusEB === 'fetching'}
                  Consultando catálogo de EasyBroker...
                {:else if statusEB === 'reading'}
                  Comparando diferencias con Firebase...
                {:else}
                  Escribiendo cambios en Firebase ({writeProgress.saved}/{writeProgress.total})...
                {/if}
              </span>
            </div>
            <div class="progress-bar">
              <div
                class="progress-fill"
                style="width: {statusEB === 'writing' && writeProgress.total > 0 ? Math.round(writeProgress.saved / writeProgress.total * 100) : 35}%"
              ></div>
            </div>
          </div>
        {/if}

        {#if statusEB === 'success'}
          <div class="tool-alert success">
            ✅ Sincronización completada: <strong>{syncResultEB.added} agregadas</strong>, <strong>{syncResultEB.updated} modificadas</strong>, <strong>{syncResultEB.deleted} eliminadas</strong> en <code>properties</code>.
          </div>
        {:else if statusEB === 'error'}
          <div class="tool-alert error">❌ {errorEB}</div>
        {/if}

        <!-- Collection info -->
        <div class="collection-badge">
          <svg xmlns="http://www.w3.org/2000/svg" width="13" height="13" fill="none" viewBox="0 0 24 24" stroke-width="2" stroke="currentColor">
            <path stroke-linecap="round" stroke-linejoin="round" d="M4 7v10c0 2.21 3.582 4 8 4s8-1.79 8-4V7M4 7c0 2.21 3.582 4 8 4s8-1.79 8-4M4 7c0-2.21 3.582-4 8-4s8 1.79 8 4m0 5c0 2.21-3.582 4-8 4s-8-1.79-8-4" />
          </svg>
          Colección unificada Firebase: <code>properties</code>
        </div>

        <button
          class="btn-tool"
          style="--btn-color: #6366f1; --btn-glow: rgba(99,102,241,0.4);"
          onclick={syncEasyBroker}
          disabled={statusEB === 'fetching' || statusEB === 'reading' || statusEB === 'writing'}
        >
          {#if statusEB === 'fetching' || statusEB === 'reading' || statusEB === 'writing'}
            <span class="btn-spinner"></span>
            Sincronizando...
          {:else}
            <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" fill="none" viewBox="0 0 24 24" stroke-width="2.2" stroke="currentColor">
              <path stroke-linecap="round" stroke-linejoin="round" d="M16.023 9.348h4.992v-.001M2.985 19.644v-4.992m0 0h4.992m-4.993 0 3.181 3.183a8.25 8.25 0 0 0 13.803-3.7M4.031 9.865a8.25 8.25 0 0 1 13.803-3.7l3.181 3.182m0-4.991v4.99" />
            </svg>
            Sincronizar EasyBroker → Firebase
          {/if}
        </button>
      </div>
    </div>

    <!-- ===== CLEANUP CARD ===== -->
    <div class="tool-card glass">
      <div class="tool-header">
        <div class="tool-icon-wrap" style="background: linear-gradient(135deg, #f59e0b, #ef4444);">
          <svg xmlns="http://www.w3.org/2000/svg" width="26" height="26" fill="none" viewBox="0 0 24 24" stroke-width="1.8" stroke="currentColor">
            <path stroke-linecap="round" stroke-linejoin="round" d="m14.74 9-.346 9m-4.788 0L9.26 9m9.968-3.21c.342.052.682.107 1.022.166m-1.022-.165L18.16 19.673a2.25 2.25 0 0 1-2.244 2.077H8.084a2.25 2.25 0 0 1-2.244-2.077L4.772 5.79m14.456 0a48.108 48.108 0 0 0-3.478-.397m-12 .562c.34-.059.68-.114 1.022-.165m0 0a48.11 48.11 0 0 1 3.478-.397m7.5 0v-.916c0-1.18-.91-2.164-2.09-2.201a51.964 51.964 0 0 0-3.32 0c-1.18.037-2.09 1.022-2.09 2.201v.916m7.5 0a48.667 48.667 0 0 0-7.5 0" />
          </svg>
        </div>
        <div>
          <h2>Depurar Base de Datos</h2>
          <p>Elimina propiedades duplicadas o con datos incompletos vía n8n</p>
        </div>
      </div>

      <div class="tool-body">
        <div class="tool-info-row">
          <span class="info-label">Última ejecución</span>
          <span class="info-value" class:info-never={!lastSyncCL}>{formatSync(lastSyncCL)}</span>
        </div>

        <div class="warning-banner">
          <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" fill="none" viewBox="0 0 24 24" stroke-width="2" stroke="currentColor">
            <path stroke-linecap="round" stroke-linejoin="round" d="M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126ZM12 15.75h.007v.008H12v-.008Z" />
          </svg>
          Esta acción puede modificar datos. Asegúrate de tener un respaldo antes de ejecutar.
        </div>

        {#if statusCL === 'success'}
          <div class="tool-alert success">✅ Proceso de depuración iniciado en n8n.</div>
        {:else if statusCL === 'error'}
          <div class="tool-alert error">❌ {errorCL}</div>
        {/if}

        <button
          class="btn-tool"
          style="--btn-color: #f59e0b; --btn-glow: rgba(245,158,11,0.35);"
          onclick={triggerCleanup}
          disabled={statusCL === 'loading'}
        >
          {#if statusCL === 'loading'}
            <span class="btn-spinner" style="border-top-color: #f59e0b;"></span>
            Procesando...
          {:else}
            <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" fill="none" viewBox="0 0 24 24" stroke-width="2.2" stroke="currentColor">
              <path stroke-linecap="round" stroke-linejoin="round" d="m14.74 9-.346 9m-4.788 0L9.26 9m9.968-3.21c.342.052.682.107 1.022.166m-1.022-.165L18.16 19.673a2.25 2.25 0 0 1-2.244 2.077H8.084a2.25 2.25 0 0 1-2.244-2.077L4.772 5.79m14.456 0a48.108 48.108 0 0 0-3.478-.397m-12 .562c.34-.059.68-.114 1.022-.165m0 0a48.11 48.11 0 0 1 3.478-.397m7.5 0v-.916c0-1.18-.91-2.164-2.09-2.201a51.964 51.964 0 0 0-3.32 0c-1.18.037-2.09 1.022-2.09 2.201v.916m7.5 0a48.667 48.667 0 0 0-7.5 0" />
            </svg>
            Iniciar Depuración
          {/if}
        </button>
      </div>
    </div>
  </div>

  <!-- Info panel -->
  <div class="config-hint glass">
    <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" fill="none" viewBox="0 0 24 24" stroke-width="2" stroke="currentColor" style="color:var(--primary); flex-shrink:0;">
      <path stroke-linecap="round" stroke-linejoin="round" d="m11.25 11.25.041-.02a.75.75 0 0 1 1.063.852l-.708 2.836a.75.75 0 0 0 1.063.853l.041-.021M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Zm-9-3.75h.008v.008H12V8.25Z" />
    </svg>
    <div>
      <strong>Estructura de sincronización unificada</strong>
      <p>Todas las propiedades se guardan directamente en la colección <code>properties</code>. Las propiedades de EasyBroker utilizan su <code>public_id</code> (ej. <code>EB-WD1256</code>) como ID de documento con <code>source: 'easybroker'</code>, mientras que las propiedades manuales conservan <code>source: 'manual'</code>.</p>
    </div>
  </div>
</div>

<style>
  .tools-grid {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 1.25rem;
    margin-bottom: 1.25rem;
  }

  .tool-card {
    border-radius: var(--radius-xl);
    padding: 2rem;
    display: flex;
    flex-direction: column;
    gap: 1.5rem;
  }

  .tool-header {
    display: flex;
    align-items: flex-start;
    gap: 1.25rem;
  }

  .tool-icon-wrap {
    width: 56px;
    height: 56px;
    border-radius: var(--radius-lg);
    display: flex;
    align-items: center;
    justify-content: center;
    color: white;
    flex-shrink: 0;
    box-shadow: 0 8px 24px rgba(0,0,0,0.3);
  }

  .tool-header h2 { font-size: 1.1rem; margin-bottom: 0.3rem; }
  .tool-header p { font-size: 0.83rem; color: var(--text-muted); line-height: 1.4; }

  .tool-body {
    display: flex;
    flex-direction: column;
    gap: 0.875rem;
  }

  .info-rows { display: flex; flex-direction: column; gap: 0.375rem; }

  .tool-info-row {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 0.5rem 0.875rem;
    background: rgba(255,255,255,0.03);
    border: 1px solid var(--border-subtle);
    border-radius: var(--radius-sm);
  }

  .info-label { font-size: 0.78rem; color: var(--text-muted); }
  .info-value { font-size: 0.78rem; font-weight: 600; color: var(--text-secondary); }
  .info-never { color: var(--text-muted); font-style: italic; font-weight: 400; }

  /* Progress bar */
  .progress-wrap { display: flex; flex-direction: column; gap: 0.5rem; }

  .progress-label {
    font-size: 0.78rem;
    color: var(--text-muted);
    display: flex;
    justify-content: space-between;
  }

  .progress-bar {
    height: 6px;
    background: rgba(255,255,255,0.07);
    border-radius: 99px;
    overflow: hidden;
  }

  .progress-fill {
    height: 100%;
    background: var(--gradient-primary);
    border-radius: 99px;
    transition: width 0.4s ease;
    min-width: 8px;
  }

  /* Alerts */
  .tool-alert {
    display: flex;
    align-items: flex-start;
    gap: 0.5rem;
    padding: 0.75rem 1rem;
    border-radius: var(--radius-sm);
    font-size: 0.82rem;
    line-height: 1.5;
  }

  .tool-alert.success {
    background: var(--success-bg);
    border: 1px solid rgba(52,211,153,0.25);
    color: var(--success);
  }

  .tool-alert.error {
    background: var(--error-bg);
    border: 1px solid rgba(248,113,113,0.25);
    color: var(--error);
  }

  .tool-alert code {
    background: rgba(255,255,255,0.1);
    padding: 0.1rem 0.35rem;
    border-radius: 3px;
    font-family: monospace;
    font-size: 0.78rem;
  }

  /* Collection badge */
  .collection-badge {
    display: flex;
    align-items: center;
    gap: 0.375rem;
    font-size: 0.75rem;
    color: var(--text-muted);
    padding: 0.375rem 0.625rem;
    background: rgba(99,102,241,0.06);
    border: 1px solid rgba(99,102,241,0.15);
    border-radius: var(--radius-sm);
  }

  .collection-badge code {
    color: #a5b4fc;
    font-family: monospace;
    font-size: 0.78rem;
  }

  /* Warning */
  .warning-banner {
    display: flex;
    align-items: flex-start;
    gap: 0.625rem;
    padding: 0.75rem 1rem;
    border-radius: var(--radius-sm);
    background: rgba(245,158,11,0.08);
    border: 1px solid rgba(245,158,11,0.2);
    color: #fbbf24;
    font-size: 0.8rem;
    line-height: 1.4;
  }

  /* Button */
  .btn-tool {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 0.625rem;
    width: 100%;
    padding: 0.875rem 1.5rem;
    background: var(--btn-color, var(--primary));
    color: white;
    border: none;
    border-radius: var(--radius-sm);
    font-size: 0.9rem;
    font-weight: 600;
    font-family: inherit;
    cursor: pointer;
    transition: all 0.2s ease;
    box-shadow: 0 4px 15px var(--btn-glow, rgba(99,102,241,0.35));
    margin-top: auto;
  }

  .btn-tool:hover:not(:disabled) {
    transform: translateY(-2px);
    box-shadow: 0 8px 25px var(--btn-glow, rgba(99,102,241,0.5));
    filter: brightness(1.1);
  }

  .btn-tool:disabled { opacity: 0.6; cursor: not-allowed; transform: none; }

  .btn-spinner {
    display: inline-block;
    width: 15px;
    height: 15px;
    border: 2px solid rgba(255,255,255,0.25);
    border-top-color: white;
    border-radius: 50%;
    animation: spin 0.7s linear infinite;
  }

  @keyframes spin { to { transform: rotate(360deg); } }

  /* Config hint */
  .config-hint {
    display: flex;
    align-items: flex-start;
    gap: 1rem;
    padding: 1.25rem 1.5rem;
    border-radius: var(--radius-lg);
  }

  .config-hint strong { display: block; font-size: 0.88rem; margin-bottom: 0.375rem; }
  .config-hint p { font-size: 0.8rem; color: var(--text-muted); line-height: 1.5; }
  .config-hint code {
    background: rgba(99,102,241,0.12);
    color: #a5b4fc;
    padding: 0.1rem 0.35rem;
    border-radius: 3px;
    font-family: monospace;
    font-size: 0.8rem;
  }

  @media (max-width: 768px) {
    .tools-grid { grid-template-columns: 1fr; }
  }
</style>
