<script>
  /** @type {{ files?: File[] }} */
  let { files = $bindable([]) } = $props();
  
  let isDragging = $state(false);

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
    <div class="preview-grid">
      {#each files as file, i}
        <div class="preview-item">
          <img src={URL.createObjectURL(file)} alt="Preview {i}" />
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

  .preview-grid {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(120px, 1fr));
    gap: 1rem;
    margin-top: 1.5rem;
  }

  .preview-item {
    position: relative;
    aspect-ratio: 1;
    border-radius: 0.5rem;
    overflow: hidden;
    border: 1px solid var(--border-color);
  }

  .preview-item img {
    width: 100%;
    height: 100%;
    object-fit: cover;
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
