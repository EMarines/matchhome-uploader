<script>
  const N8N_WEBHOOK = import.meta.env.VITE_N8N_WEBHOOK_LINK ?? '';

  let url = $state('');
  let status = $state(/** @type {'idle' | 'sending' | 'success' | 'error'} */ ('idle'));
  let errorMsg = $state('');
  let lastUrl = $state('');

  /** @param {Event} e */
  async function handleSubmit(e) {
    e.preventDefault();
    if (!url.trim()) return;

    status = 'sending';
    errorMsg = '';
    lastUrl = url.trim();

    try {
      if (!N8N_WEBHOOK) {
        throw new Error('El webhook de n8n no está configurado. Agrega VITE_N8N_WEBHOOK_LINK al archivo .env');
      }

      const res = await fetch(N8N_WEBHOOK, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url: url.trim() }),
      });

      if (!res.ok) throw new Error(`Error del servidor: ${res.status} ${res.statusText}`);

      status = 'success';
      url = '';
      setTimeout(() => { status = 'idle'; }, 8000);
    } catch (err) {
      const error = /** @type {Error} */ (err);
      errorMsg = error.message;
      status = 'error';
    }
  }

  function reset() {
    status = 'idle';
    url = '';
    errorMsg = '';
    lastUrl = '';
  }
</script>

<svelte:head>
  <title>Subir por Link – MatchHome Properties</title>
  <meta name="description" content="Importa una propiedad desde un enlace externo usando automatización con n8n." />
</svelte:head>

<div class="page-container">
  <div class="page-header">
    <h1>Subir por Link</h1>
    <p>Pega el enlace de una propiedad y nuestro flujo de automatización se encargará del resto.</p>
  </div>

  <div class="link-grid">
    <!-- Main Card -->
    <div class="link-card glass">
      {#if status === 'success'}
        <!-- Success State -->
        <div class="result-state success-state">
          <div class="result-icon">✅</div>
          <h2>¡Enviado correctamente!</h2>
          <p>El enlace fue enviado a n8n para su procesamiento.</p>
          <div class="sent-url">
            <span class="sent-label">Enlace enviado:</span>
            <a href={lastUrl} target="_blank" rel="noopener noreferrer" class="sent-link">{lastUrl}</a>
          </div>
          <p class="hint-text">El proceso puede tardar unos momentos. La propiedad aparecerá en el Dashboard una vez completado.</p>
          <button class="btn-primary" onclick={reset}>
            Importar otro enlace
          </button>
        </div>
      {:else if status === 'error'}
        <!-- Error State -->
        <div class="result-state error-state">
          <div class="result-icon">❌</div>
          <h2>Error al enviar</h2>
          <p class="error-detail">{errorMsg}</p>
          <button class="btn-primary" onclick={reset}>
            Intentar de nuevo
          </button>
        </div>
      {:else}
        <!-- Input State -->
        <div class="link-form-wrapper">
          <div class="link-icon-header">
            <div class="link-icon-circle">
              <svg xmlns="http://www.w3.org/2000/svg" width="28" height="28" fill="none" viewBox="0 0 24 24" stroke-width="1.8" stroke="currentColor">
                <path stroke-linecap="round" stroke-linejoin="round" d="M13.19 8.688a4.5 4.5 0 0 1 1.242 7.244l-4.5 4.5a4.5 4.5 0 0 1-6.364-6.364l1.757-1.757m13.35-.622 1.757-1.757a4.5 4.5 0 0 0-6.364-6.364l-4.5 4.5a4.5 4.5 0 0 0 1.242 7.244" />
              </svg>
            </div>
            <div>
              <h2>Importar desde enlace</h2>
              <p>El enlace será procesado por n8n automáticamente</p>
            </div>
          </div>

          <form onsubmit={handleSubmit} class="link-form">
            <div class="url-input-wrapper">
              <span class="url-icon">🔗</span>
              <input
                type="url"
                id="property-url"
                bind:value={url}
                placeholder="https://www.inmuebles24.com/propiedad/..."
                required
                disabled={status === 'sending'}
                class="url-input"
              />
            </div>

            <button
              type="submit"
              class="btn-primary btn-import"
              disabled={status === 'sending' || !url.trim()}
            >
              {#if status === 'sending'}
                <span class="btn-spinner"></span>
                Enviando a n8n...
              {:else}
                <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" fill="none" viewBox="0 0 24 24" stroke-width="2" stroke="currentColor">
                  <path stroke-linecap="round" stroke-linejoin="round" d="M3 16.5v2.25A2.25 2.25 0 0 0 5.25 21h13.5A2.25 2.25 0 0 0 21 18.75V16.5m-13.5-9L12 3m0 0 4.5 4.5M12 3v13.5" />
                </svg>
                Importar Propiedad
              {/if}
            </button>
          </form>
        </div>
      {/if}
    </div>

    <!-- Info Panel -->
    <div class="info-panel">
      <div class="info-card glass">
        <h3>¿Cómo funciona?</h3>
        <ol class="steps-list">
          <li>
            <span class="step-num">1</span>
            <div>
              <strong>Pega el enlace</strong>
              <p>Copia la URL de la propiedad de cualquier portal inmobiliario.</p>
            </div>
          </li>
          <li>
            <span class="step-num">2</span>
            <div>
              <strong>n8n procesa</strong>
              <p>El flujo de automatización extrae los datos de la propiedad automáticamente.</p>
            </div>
          </li>
          <li>
            <span class="step-num">3</span>
            <div>
              <strong>Guardado en Firebase</strong>
              <p>La propiedad es guardada en la base de datos y aparece en el Dashboard.</p>
            </div>
          </li>
        </ol>
      </div>

      <div class="info-card glass portals-card">
        <h3>Portales compatibles</h3>
        <div class="portals-list">
          <span class="portal-tag">Inmuebles24</span>
          <span class="portal-tag">Lamudi</span>
          <span class="portal-tag">Propiedades.com</span>
          <span class="portal-tag">MercadoLibre</span>
          <span class="portal-tag">Vivanuncios</span>
          <span class="portal-tag">EasyBroker</span>
        </div>
        <p class="portals-note">La compatibilidad depende de la configuración de tu flujo en n8n.</p>
      </div>
    </div>
  </div>
</div>

<style>
  .link-grid {
    display: grid;
    grid-template-columns: 1fr 320px;
    gap: 1.25rem;
    align-items: start;
  }

  .link-card {
    border-radius: var(--radius-xl);
    padding: 2.5rem;
  }

  .link-icon-header {
    display: flex;
    align-items: center;
    gap: 1.25rem;
    margin-bottom: 2rem;
  }

  .link-icon-circle {
    width: 60px;
    height: 60px;
    border-radius: 50%;
    background: var(--gradient-primary);
    display: flex;
    align-items: center;
    justify-content: center;
    color: white;
    flex-shrink: 0;
    box-shadow: 0 8px 24px rgba(99, 102, 241, 0.4);
  }

  .link-icon-header h2 {
    font-size: 1.2rem;
    margin-bottom: 0.2rem;
  }

  .link-icon-header p {
    color: var(--text-muted);
    font-size: 0.85rem;
  }

  .link-form {
    display: flex;
    flex-direction: column;
    gap: 1rem;
  }

  .url-input-wrapper {
    position: relative;
    display: flex;
    align-items: center;
  }

  .url-icon {
    position: absolute;
    left: 1rem;
    font-size: 1rem;
    pointer-events: none;
    z-index: 1;
  }

  .url-input {
    padding-left: 2.75rem !important;
    font-size: 0.95rem;
  }

  .btn-import {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 0.625rem;
    padding: 0.875rem 2rem;
    font-size: 1rem;
    width: 100%;
  }

  .btn-spinner {
    display: inline-block;
    width: 16px;
    height: 16px;
    border: 2px solid rgba(255,255,255,0.3);
    border-top-color: white;
    border-radius: 50%;
    animation: spin 0.7s linear infinite;
  }

  @keyframes spin { to { transform: rotate(360deg); } }

  /* Result states */
  .result-state {
    display: flex;
    flex-direction: column;
    align-items: center;
    text-align: center;
    gap: 1rem;
    padding: 2rem 0;
  }

  .result-icon { font-size: 3rem; line-height: 1; }

  .success-state h2 { color: var(--success); }
  .success-state p { color: var(--text-secondary); font-size: 0.95rem; }

  .sent-url {
    display: flex;
    flex-direction: column;
    gap: 0.25rem;
    background: rgba(52,211,153,0.07);
    border: 1px solid rgba(52,211,153,0.2);
    border-radius: var(--radius-sm);
    padding: 0.875rem 1.25rem;
    width: 100%;
    text-align: left;
  }

  .sent-label {
    font-size: 0.72rem;
    color: var(--success);
    font-weight: 600;
    text-transform: uppercase;
    letter-spacing: 0.06em;
  }

  .sent-link {
    font-size: 0.82rem;
    color: var(--text-secondary);
    word-break: break-all;
    text-decoration: none;
  }

  .sent-link:hover { color: var(--text-primary); text-decoration: underline; }

  .hint-text {
    font-size: 0.8rem;
    color: var(--text-muted);
    max-width: 380px;
  }

  .error-state h2 { color: var(--error); }
  .error-detail {
    color: var(--text-secondary);
    font-size: 0.88rem;
    max-width: 380px;
    background: var(--error-bg);
    padding: 0.875rem 1.25rem;
    border-radius: var(--radius-sm);
    border: 1px solid rgba(248,113,113,0.2);
  }

  /* Info panel */
  .info-panel {
    display: flex;
    flex-direction: column;
    gap: 1rem;
  }

  .info-card {
    border-radius: var(--radius-lg);
    padding: 1.5rem;
  }

  .info-card h3 {
    font-size: 0.8rem;
    font-weight: 700;
    text-transform: uppercase;
    letter-spacing: 0.08em;
    color: var(--text-muted);
    margin-bottom: 1.25rem;
  }

  .steps-list {
    list-style: none;
    display: flex;
    flex-direction: column;
    gap: 1rem;
  }

  .steps-list li {
    display: flex;
    align-items: flex-start;
    gap: 0.875rem;
  }

  .step-num {
    width: 24px;
    height: 24px;
    border-radius: 50%;
    background: var(--gradient-primary);
    color: white;
    display: flex;
    align-items: center;
    justify-content: center;
    font-size: 0.72rem;
    font-weight: 700;
    flex-shrink: 0;
    margin-top: 1px;
  }

  .steps-list strong {
    font-size: 0.85rem;
    display: block;
    margin-bottom: 0.2rem;
  }

  .steps-list p {
    font-size: 0.78rem;
    color: var(--text-muted);
    line-height: 1.4;
  }

  .portals-list {
    display: flex;
    flex-wrap: wrap;
    gap: 0.5rem;
    margin-bottom: 0.875rem;
  }

  .portal-tag {
    font-size: 0.75rem;
    font-weight: 500;
    padding: 0.25rem 0.625rem;
    border-radius: 2rem;
    background: var(--primary-light);
    color: #a5b4fc;
    border: 1px solid rgba(99,102,241,0.2);
  }

  .portals-note {
    font-size: 0.75rem;
    color: var(--text-muted);
    line-height: 1.4;
  }

  @media (max-width: 900px) {
    .link-grid {
      grid-template-columns: 1fr;
    }
  }
</style>
