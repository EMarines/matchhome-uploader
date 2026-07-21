<script>
  /** @type {{ files?: File[] }} */
  let { files = $bindable([]) } = $props();
  
  let isDragging = $state(false);
  let dragOverIndex = $state(-1);
  let draggingIndex = $state(-1);

  /** @param {DragEvent} e */
  function handleDragEnter(e) {
    e.preventDefault();
    isDragging = true;
  }

  /** @param {DragEvent} e */
  function handleDragLeave(e) {
    e.preventDefault();
    isDragging = false;
  }

  /** @param {DragEvent} e */
  function handleDragOver(e) {
    e.preventDefault();
    isDragging = true;
  }

  /** @param {DragEvent} e */
  function handleDrop(e) {
    e.preventDefault();
    isDragging = false;
    if (e.dataTransfer && e.dataTransfer.items) {
      addFiles(Array.from(e.dataTransfer.items).map(item => item.getAsFile()).filter(f => f && f.type.startsWith('image/')));
    } else if (e.dataTransfer && e.dataTransfer.files) {
      addFiles(Array.from(e.dataTransfer.files).filter(f => f && f.type.startsWith('image/')));
    }
  }

  /** @param {Event} e */
  function handleFileInput(e) {
    const target = /** @type {HTMLInputElement} */ (e.target);
    if (target.files) {
      addFiles(Array.from(target.files).filter(f => f.type.startsWith('image/')));
    }
  }

  /** @param {(File | null)[]} newFiles */
  function addFiles(newFiles) {
    const validFiles = /** @type {File[]} */ (newFiles.filter(f => f !== null));
    files = [...files, ...validFiles];
  }

  /** @param {number} index */
  function removeFile(index) {
    files = files.filter((_, i) => i !== index);
  }

  // --- Drag to reorder ---

  /** @param {DragEvent} e @param {number} index */
  function handleItemDragStart(e, index) {
    draggingIndex = index;
    if (e.dataTransfer) {
      e.dataTransfer.effectAllowed = 'move';
      e.dataTransfer.setData('text/plain', String(index));
    }
  }

  /** @param {DragEvent} e @param {number} index */
  function handleItemDragOver(e, index) {
    e.preventDefault();
    e.stopPropagation();
    if (e.dataTransfer) e.dataTransfer.dropEffect = 'move';
    if (index !== draggingIndex) {
      dragOverIndex = index;
    }
  }

  /** @param {DragEvent} e @param {number} index */
  function handleItemDrop(e, index) {
    e.preventDefault();
    e.stopPropagation();
    if (draggingIndex !== -1 && draggingIndex !== index) {
      const newFiles = [...files];
      const [moved] = newFiles.splice(draggingIndex, 1);
      newFiles.splice(index, 0, moved);
      files = newFiles;
    }
    draggingIndex = -1;
    dragOverIndex = -1;
  }

  function handleItemDragEnd() {
    draggingIndex = -1;
    dragOverIndex = -1;
  }
</script>

<div class="uploader-container">
  <label for="image-upload">Subir Imágenes de la Propiedad</label>
  <!-- svelte-ignore a11y_no_static_element_interactions -->
  <div 
    class="dropzone {isDragging ? 'dragging' : ''}"
    ondragenter={handleDragEnter}
    ondragleave={handleDragLeave}
    ondragover={handleDragOver}
    ondrop={handleDrop}
  >
    <div class="dropzone-content">
      <svg xmlns="http://www.w3.org/2000/svg" width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
        <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path>
        <polyline points="17 8 12 3 7 8"></polyline>
        <line x1="12" y1="3" x2="12" y2="15"></line>
      </svg>
      <p>Arrastra y suelta imágenes aquí</p>
      <p class="text-small">o</p>
      <button type="button" class="btn-secondary" onclick={() => document.getElementById('file-input')?.click()}>Explorar Archivos</button>
      <input id="file-input" type="file" multiple accept="image/*" onchange={handleFileInput} style="display: none;" />
    </div>
  </div>

  {#if files.length > 0}
    <p class="reorder-hint">
      <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="5 9 2 12 5 15"></polyline><polyline points="19 9 22 12 19 15"></polyline><line x1="2" y1="12" x2="22" y2="12"></line></svg>
      Arrastra las imágenes para reordenarlas
    </p>
    <div class="preview-grid">
      {#each files as file, i}
        <!-- svelte-ignore a11y_no_static_element_interactions -->
        <div
          class="preview-item
            {draggingIndex === i ? 'dragging-item' : ''}
            {dragOverIndex === i && draggingIndex !== i ? 'drop-target' : ''}"
          draggable="true"
          ondragstart={(e) => handleItemDragStart(e, i)}
          ondragover={(e) => handleItemDragOver(e, i)}
          ondrop={(e) => handleItemDrop(e, i)}
          ondragend={handleItemDragEnd}
        >
          <img src={URL.createObjectURL(file)} alt="Preview {i}" draggable="false" />
          <div class="drag-handle" aria-hidden="true">
            <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><circle cx="9" cy="5" r="1.5"/><circle cx="15" cy="5" r="1.5"/><circle cx="9" cy="12" r="1.5"/><circle cx="15" cy="12" r="1.5"/><circle cx="9" cy="19" r="1.5"/><circle cx="15" cy="19" r="1.5"/></svg>
          </div>
          {#if i === 0}
            <span class="badge-principal">Principal</span>
          {/if}
          <button type="button" class="remove-btn" aria-label="Remover" onclick={() => removeFile(i)}>×</button>
        </div>
      {/each}
    </div>
  {/if}
</div>

<style>
  .uploader-container {
    margin-bottom: 2rem;
  }
  
  label {
    display: block;
    margin-bottom: 0.5rem;
    font-weight: 600;
  }

  .dropzone {
    border: 2px dashed var(--border-color);
    border-radius: 1rem;
    padding: 3rem 1.5rem;
    text-align: center;
    background-color: rgba(15, 23, 42, 0.3);
    transition: all 0.3s ease;
    cursor: pointer;
  }

  .dropzone.dragging {
    border-color: var(--primary);
    background-color: rgba(79, 70, 229, 0.1);
  }

  .dropzone-content {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 1rem;
    color: var(--text-secondary);
  }

  .text-small {
    font-size: 0.875rem;
    opacity: 0.8;
  }

  .btn-secondary {
    background-color: transparent;
    border: 1px solid var(--primary);
    color: var(--primary);
    padding: 0.5rem 1rem;
    border-radius: 0.5rem;
    font-weight: 500;
  }

  .btn-secondary:hover {
    background-color: rgba(79, 70, 229, 0.1);
  }

  .reorder-hint {
    display: flex;
    align-items: center;
    gap: 0.4rem;
    font-size: 0.8rem;
    color: var(--text-secondary);
    opacity: 0.7;
    margin-top: 1rem;
    margin-bottom: 0.25rem;
  }

  .preview-grid {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(120px, 1fr));
    gap: 1rem;
    margin-top: 0.5rem;
  }

  .preview-item {
    position: relative;
    aspect-ratio: 1;
    border-radius: 0.5rem;
    overflow: hidden;
    border: 2px solid transparent;
    cursor: grab;
    transition: transform 0.15s ease, border-color 0.15s ease, opacity 0.15s ease, box-shadow 0.15s ease;
    user-select: none;
  }

  .preview-item:hover {
    border-color: var(--primary);
    box-shadow: 0 0 0 2px rgba(79, 70, 229, 0.25);
  }

  .preview-item:active {
    cursor: grabbing;
  }

  .preview-item.dragging-item {
    opacity: 0.35;
    transform: scale(0.96);
    border-color: var(--primary);
  }

  .preview-item.drop-target {
    border-color: var(--primary);
    box-shadow: 0 0 0 3px rgba(79, 70, 229, 0.5);
    transform: scale(1.04);
  }

  .preview-item img {
    width: 100%;
    height: 100%;
    object-fit: cover;
    pointer-events: none;
  }

  .drag-handle {
    position: absolute;
    bottom: 0.3rem;
    left: 50%;
    transform: translateX(-50%);
    color: white;
    opacity: 0;
    transition: opacity 0.2s;
    filter: drop-shadow(0 1px 2px rgba(0,0,0,0.8));
    pointer-events: none;
  }

  .preview-item:hover .drag-handle {
    opacity: 1;
  }

  .badge-principal {
    position: absolute;
    top: 0.3rem;
    left: 0.3rem;
    background-color: var(--primary);
    color: white;
    font-size: 0.6rem;
    font-weight: 700;
    padding: 0.15rem 0.4rem;
    border-radius: 0.25rem;
    text-transform: uppercase;
    letter-spacing: 0.05em;
    pointer-events: none;
  }

  .remove-btn {
    position: absolute;
    top: 0.25rem;
    right: 0.25rem;
    background-color: rgba(0, 0, 0, 0.6);
    color: white;
    border: none;
    border-radius: 50%;
    width: 24px;
    height: 24px;
    display: flex;
    align-items: center;
    justify-content: center;
    font-size: 1.25rem;
    line-height: 1;
    cursor: pointer;
    transition: background-color 0.2s;
  }

  .remove-btn:hover {
    background-color: var(--error);
  }
</style>
