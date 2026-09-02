<script>
  import { db } from '$lib/firebase/client';
  import { collection, getDocs } from 'firebase/firestore';

  const PINNED_COMPANIES = [
    {
      id: 'pinned-mh',
      _fullName: 'Match Home',
      _company: 'Match Home',
      _notes: 'Procedencia directa Match Home',
      _procedencia: 'MH',
      _isAgent: true
    },
    {
      id: 'pinned-jgcapital',
      _fullName: 'JGCapital',
      _company: 'JGCapital',
      _notes: 'Alianza Sinergia 1 (S1)',
      _procedencia: 'S1',
      _isAgent: true
    },
    {
      id: 'pinned-agh',
      _fullName: 'AGH Inmobiliaria',
      _company: 'AGH Inmobiliaria',
      _notes: 'Alianza Sinergia 1 (S1)',
      _procedencia: 'S1',
      _isAgent: true
    }
  ];

  /**
   * @type {{
   *   value?: string;
   *   placeholder?: string;
   *   onSelectProcedencia?: (proc: string) => void;
   * }}
   */
  let {
    value = $bindable(),
    placeholder = 'Buscar agente o inmobiliaria...',
    onSelectProcedencia
  } = $props();

  let contacts = $state(/** @type {any[]} */ ([...PINNED_COMPANIES]));
  let isLoading = $state(false);
  let searchTerm = $state('');
  let isOpen = $state(false);
  let selectedContact = $state(/** @type {any | null} */ (null));
  let inputElement = $state(/** @type {HTMLInputElement | null} */ (null));

  // Load contacts from Firestore on mount
  $effect(() => {
    loadContacts();
  });

  // Sync initial or changed value to selectedContact
  $effect(() => {
    if (value && (!selectedContact || getContactLabel(selectedContact) !== value)) {
      const match = contacts.find(c => getContactLabel(c) === value || c._fullName === value || c.id === value);
      if (match) {
        selectedContact = match;
        if (match._procedencia && onSelectProcedencia) {
          onSelectProcedencia(match._procedencia);
        }
      } else if (!selectedContact) {
        selectedContact = {
          _fullName: value,
          _company: '',
          _procedencia: 'MH',
          _notes: 'Captador inicial'
        };
      }
    }
  });

  async function loadContacts() {
    isLoading = true;
    try {
      const snap = await getDocs(collection(db, 'contacts'));
      const firestoreList = snap.docs.map(d => {
        const data = d.data();
        const fullName = `${data.name || ''} ${data.lastname || ''}`.trim() || data.nombre || data.company || 'Sin nombre';
        const notes = data.notes || data.comContact || data.notas || '';
        const procedencia = extractProcedenciaFromNotes(notes);
        return {
          id: d.id,
          ...data,
          _fullName: fullName,
          _company: data.company || data.inmobiliaria || '',
          _notes: notes,
          _procedencia: procedencia,
          _isAgent: isAgentContact(data)
        };
      });

      // Pinned companies ALWAYS come first, followed by others without duplicating
      const combined = [...PINNED_COMPANIES];
      for (const fc of firestoreList) {
        const norm = (fc._company || fc._fullName || '').toLowerCase().replace(/\s+/g, '');
        const isPinned = PINNED_COMPANIES.some(p => norm.includes(p._fullName.toLowerCase().replace(/\s+/g, '')));
        if (!isPinned) {
          combined.push(fc);
        }
      }

      contacts = combined;
    } catch (e) {
      console.error('Error al cargar contactos:', e);
    } finally {
      isLoading = false;
    }
  }

  function isAgentContact(data) {
    const type = (data.typeContact || data.tipo || '').toLowerCase();
    return (
      type.includes('inmobiliaria') ||
      type.includes('agente') ||
      type.includes('colaborador') ||
      type.includes('asesor')
    );
  }

  function extractProcedenciaFromNotes(notes) {
    if (!notes || typeof notes !== 'string') return null;
    const n = notes.toLowerCase();
    if (n.includes('sinergia 1') || /\b(s1)\b/i.test(n)) return 'S1';
    if (n.includes('sinergia 2') || /\b(s2)\b/i.test(n)) return 'S2';
    if (n.includes('sinergia 3') || /\b(s3)\b/i.test(n)) return 'S3';
    if (n.includes('match home') || /\b(mh)\b/i.test(n)) return 'MH';
    return null;
  }

  function getContactLabel(contact) {
    if (!contact) return '';
    if (contact._company && contact._fullName && contact._company !== contact._fullName) {
      return `${contact._company} (${contact._fullName})`;
    }
    return contact._company || contact._fullName || '';
  }

  let filteredContacts = $derived.by(() => {
    const q = searchTerm.toLowerCase().trim();

    if (!q) {
      // First 3 pinned, then rest of agents
      return contacts.slice(0, 20);
    }

    return contacts.filter(c => {
      const name = c._fullName.toLowerCase();
      const comp = (c._company || '').toLowerCase();
      const notes = (c._notes || '').toLowerCase();
      const proc = (c._procedencia || '').toLowerCase();
      return name.includes(q) || comp.includes(q) || notes.includes(q) || proc.includes(q);
    }).slice(0, 20);
  });

  function selectContact(contact) {
    selectedContact = contact;
    value = getContactLabel(contact);

    if (onSelectProcedencia) {
      onSelectProcedencia(contact._procedencia || 'MH');
    }
    searchTerm = '';
    isOpen = false;
  }

  function setCustomValue(text) {
    const clean = text.trim();
    if (clean) {
      selectedContact = {
        _fullName: clean,
        _company: '',
        _procedencia: 'MH',
        _notes: 'Captador externo'
      };
      value = clean;
      if (onSelectProcedencia) {
        onSelectProcedencia('MH');
      }
    }
    searchTerm = '';
    isOpen = false;
  }

  function clearSelection() {
    selectedContact = null;
    value = '';
    searchTerm = '';
    isOpen = true;
    setTimeout(() => inputElement?.focus(), 50);
  }

  /** @param {KeyboardEvent} e */
  function handleKeyDown(e) {
    if (e.key === 'Enter') {
      e.preventDefault();
      if (filteredContacts.length > 0 && searchTerm) {
        selectContact(filteredContacts[0]);
      } else if (searchTerm.trim()) {
        setCustomValue(searchTerm);
      }
    } else if (e.key === 'Escape') {
      isOpen = false;
    }
  }

  /** @param {MouseEvent} e */
  function handleClickOutside(e) {
    const target = /** @type {HTMLElement} */ (e.target);
    if (!target.closest('.contact-selector-container')) {
      isOpen = false;
    }
  }
</script>

<svelte:window onclick={handleClickOutside} />

<div class="contact-selector-container">
  {#if selectedContact && !isOpen}
    <!-- Single Selected State -->
    <div class="selected-display">
      <div class="selected-avatar">
        {(getContactLabel(selectedContact) || 'C').charAt(0).toUpperCase()}
      </div>

      <div class="selected-info">
        <div class="selected-main-line">
          <span class="selected-title">{getContactLabel(selectedContact)}</span>
          {#if selectedContact._procedencia}
            <span class="proc-badge proc-{selectedContact._procedencia.toLowerCase()}">
              {selectedContact._procedencia}
            </span>
          {/if}
        </div>
        {#if selectedContact._notes}
          <span class="selected-sub">📝 {selectedContact._notes}</span>
        {/if}
      </div>

      <button
        type="button"
        class="btn-clear"
        onclick={clearSelection}
        aria-label="Cambiar captador"
        title="Cambiar captador"
      >
        ✕
      </button>
    </div>
  {:else}
    <!-- Search Input Box -->
    <!-- svelte-ignore a11y_click_events_have_key_events -->
    <!-- svelte-ignore a11y_no_static_element_interactions -->
    <div
      class="selector-box"
      class:focused={isOpen}
      onclick={() => { isOpen = true; inputElement?.focus(); }}
    >
      <input
        bind:this={inputElement}
        type="text"
        class="search-input"
        bind:value={searchTerm}
        placeholder={placeholder}
        onfocus={() => isOpen = true}
        onkeydown={handleKeyDown}
      />

      {#if isLoading}
        <span class="loading-indicator">⏳</span>
      {:else}
        <span class="search-indicator">🔍</span>
      {/if}
    </div>

    <!-- Dropdown Search Results -->
    {#if isOpen}
      <div class="dropdown-menu">
        {#if isLoading}
          <div class="dropdown-empty">Cargando agentes inmobiliarios...</div>
        {:else if filteredContacts.length === 0}
          <div class="dropdown-empty">
            <p>No se encontraron agentes con "{searchTerm}".</p>
            {#if searchTerm.trim()}
              <button
                type="button"
                class="btn-add-custom"
                onclick={() => setCustomValue(searchTerm)}
              >
                ➕ Usar "{searchTerm.trim()}" como compañía externa
              </button>
            {/if}
          </div>
        {:else}
          <div class="contacts-list">
            <div class="list-header">
              <span>Opciones Principales y Agentes ({filteredContacts.length})</span>
              {#if searchTerm.trim()}
                <button
                  type="button"
                  class="btn-quick-add"
                  onclick={() => setCustomValue(searchTerm)}
                >
                  + Usar "{searchTerm.trim()}"
                </button>
              {/if}
            </div>

            {#each filteredContacts as contact, i}
              <!-- svelte-ignore a11y_click_events_have_key_events -->
              <!-- svelte-ignore a11y_no_static_element_interactions -->
              <div
                class="contact-item"
                class:pinned-item={i < 3 && !searchTerm}
                onclick={() => selectContact(contact)}
              >
                <div class="contact-avatar">
                  {contact._fullName.charAt(0).toUpperCase()}
                </div>

                <div class="contact-info">
                  <div class="contact-main-row">
                    <span class="contact-name">{contact._fullName}</span>
                    {#if contact._company && contact._company !== contact._fullName}
                      <span class="contact-company">🏢 {contact._company}</span>
                    {/if}
                    {#if contact._procedencia}
                      <span class="proc-badge proc-{contact._procedencia.toLowerCase()}">
                        {contact._procedencia}
                      </span>
                    {/if}
                  </div>

                  {#if contact._notes}
                    <div class="contact-notes" title={contact._notes}>
                      📝 {contact._notes}
                    </div>
                  {/if}
                </div>
              </div>
            {/each}
          </div>
        {/if}
      </div>
    {/if}
  {/if}
</div>

<style>
  .contact-selector-container {
    position: relative;
    width: 100%;
  }

  /* Single Selected View */
  .selected-display {
    display: flex;
    align-items: center;
    gap: 0.75rem;
    padding: 0.65rem 0.85rem;
    background-color: #1e1e35;
    border: 1px solid var(--border-color, rgba(99, 102, 241, 0.2));
    border-radius: var(--radius-sm, 0.5rem);
    transition: border-color 0.2s ease, box-shadow 0.2s ease;
  }

  .selected-display:hover {
    border-color: rgba(99, 102, 241, 0.45);
  }

  .selected-avatar {
    width: 30px;
    height: 30px;
    border-radius: 50%;
    background: rgba(99, 102, 241, 0.25);
    color: #a5b4fc;
    display: flex;
    align-items: center;
    justify-content: center;
    font-weight: 700;
    font-size: 0.85rem;
    flex-shrink: 0;
  }

  .selected-info {
    flex: 1;
    min-width: 0;
  }

  .selected-main-line {
    display: flex;
    align-items: center;
    gap: 0.45rem;
    flex-wrap: wrap;
  }

  .selected-title {
    font-size: 0.92rem;
    font-weight: 500;
    color: var(--text-secondary, #94a3b8);
  }

  .selected-sub {
    font-size: 0.75rem;
    color: var(--text-muted, #64748b);
    display: block;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    margin-top: 0.1rem;
  }

  .btn-clear {
    background: transparent;
    border: none;
    color: var(--text-muted, #64748b);
    cursor: pointer;
    font-size: 0.95rem;
    padding: 0.25rem 0.5rem;
    border-radius: 0.25rem;
    transition: color 0.15s ease, background 0.15s ease;
  }

  .btn-clear:hover {
    color: var(--error, #f87171);
    background: rgba(248, 113, 113, 0.1);
  }

  /* Search Box */
  .selector-box {
    display: flex;
    align-items: center;
    padding: 0.75rem 1rem;
    background-color: #1e1e35;
    border: 1px solid var(--border-color, rgba(99, 102, 241, 0.2));
    border-radius: var(--radius-sm, 0.5rem);
    cursor: text;
    transition: border-color 0.2s ease, box-shadow 0.2s ease;
  }

  .selector-box:hover {
    border-color: rgba(99, 102, 241, 0.45);
  }

  .selector-box.focused {
    border-color: var(--primary, #6366f1);
    box-shadow: 0 0 0 2px rgba(99, 102, 241, 0.25);
  }

  .search-input {
    width: 100%;
    border: none !important;
    background: transparent !important;
    padding: 0 !important;
    color: var(--text-secondary, #94a3b8) !important;
    font-size: 0.92rem;
    outline: none !important;
    box-shadow: none !important;
  }

  .search-input::placeholder {
    color: var(--text-secondary, #94a3b8);
    opacity: 0.85;
  }

  .search-indicator, .loading-indicator {
    font-size: 0.85rem;
    opacity: 0.6;
    margin-left: auto;
    padding-left: 0.5rem;
    user-select: none;
  }

  /* Dropdown styling */
  .dropdown-menu {
    position: absolute;
    top: 100%;
    left: 0;
    right: 0;
    margin-top: 0.35rem;
    background-color: #1e1e35;
    border: 1px solid rgba(99, 102, 241, 0.25);
    border-radius: var(--radius-md, 0.75rem);
    box-shadow: 0 16px 36px rgba(0, 0, 0, 0.6), 0 4px 12px rgba(0, 0, 0, 0.3);
    z-index: 60;
    overflow: hidden;
    backdrop-filter: blur(12px);
  }

  .dropdown-empty {
    padding: 1.25rem;
    text-align: center;
    color: var(--text-muted, #64748b);
    font-size: 0.88rem;
  }

  .list-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding: 0.5rem 0.85rem;
    background: rgba(0, 0, 0, 0.2);
    border-bottom: 1px solid rgba(255, 255, 255, 0.05);
    font-size: 0.75rem;
    color: var(--text-muted, #64748b);
    font-weight: 600;
    text-transform: uppercase;
    letter-spacing: 0.04em;
  }

  .contacts-list {
    max-height: 270px;
    overflow-y: auto;
  }

  .contacts-list::-webkit-scrollbar {
    width: 6px;
  }
  .contacts-list::-webkit-scrollbar-thumb {
    background: rgba(99, 102, 241, 0.35);
    border-radius: 4px;
  }

  .contact-item {
    display: flex;
    align-items: center;
    gap: 0.75rem;
    padding: 0.65rem 0.85rem;
    cursor: pointer;
    border-bottom: 1px solid rgba(255, 255, 255, 0.03);
    transition: background-color 0.15s ease;
  }

  .contact-item:hover {
    background-color: rgba(99, 102, 241, 0.12);
  }

  .contact-item.pinned-item {
    background: rgba(99, 102, 241, 0.05);
  }

  .contact-item.pinned-item:hover {
    background: rgba(99, 102, 241, 0.15);
  }

  .contact-avatar {
    width: 28px;
    height: 28px;
    border-radius: 50%;
    background: rgba(99, 102, 241, 0.25);
    color: #a5b4fc;
    display: flex;
    align-items: center;
    justify-content: center;
    font-weight: 700;
    font-size: 0.8rem;
    flex-shrink: 0;
  }

  .contact-info {
    flex: 1;
    min-width: 0;
  }

  .contact-main-row {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 0.4rem;
  }

  .contact-name {
    font-size: 0.9rem;
    font-weight: 500;
    color: var(--text-secondary, #94a3b8);
  }

  .contact-company {
    font-size: 0.78rem;
    color: var(--text-muted, #64748b);
  }

  .proc-badge {
    font-size: 0.65rem;
    font-weight: 700;
    padding: 0.1rem 0.35rem;
    border-radius: 0.2rem;
    letter-spacing: 0.03em;
  }

  .proc-mh {
    background: rgba(99, 102, 241, 0.2);
    color: #818cf8;
    border: 1px solid rgba(99, 102, 241, 0.35);
  }

  .proc-s1 {
    background: rgba(16, 185, 129, 0.2);
    color: #34d399;
    border: 1px solid rgba(16, 185, 129, 0.35);
  }

  .proc-s2 {
    background: rgba(6, 182, 212, 0.2);
    color: #22d3ee;
    border: 1px solid rgba(6, 182, 212, 0.35);
  }

  .proc-s3 {
    background: rgba(245, 158, 11, 0.2);
    color: #fbbf24;
    border: 1px solid rgba(245, 158, 11, 0.35);
  }

  .contact-notes {
    font-size: 0.75rem;
    color: var(--text-muted, #64748b);
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    margin-top: 0.15rem;
  }

  .btn-add-custom, .btn-quick-add {
    background: transparent;
    border: 1px solid rgba(99, 102, 241, 0.3);
    color: #a5b4fc;
    padding: 0.3rem 0.6rem;
    border-radius: 0.35rem;
    font-size: 0.78rem;
    cursor: pointer;
    transition: all 0.15s ease;
  }

  .btn-add-custom:hover, .btn-quick-add:hover {
    background: rgba(99, 102, 241, 0.2);
    border-color: var(--primary, #6366f1);
  }
</style>
