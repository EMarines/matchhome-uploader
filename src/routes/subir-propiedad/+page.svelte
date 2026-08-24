<script>
  import { db, storage } from '$lib/firebase/client';
  import {
    collection,
    addDoc,
    serverTimestamp,
    query,
    where,
    getDocs,
  } from 'firebase/firestore';
  import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';
  import ImageUploader from '$lib/components/ImageUploader.svelte';
  import DropdownSelect from '$lib/components/DropdownSelect.svelte';

  let isSubmitting = $state(false);
  /** @type {string | null} */ let uploadStatus = $state(null);
  /** @type {string | null} */ let uploadError = $state(null);
  /** @type {File[]} */ let selectedImages = $state([]);
  /** @type {HTMLFormElement | null} */ let formElement = $state(null);

  /** @type {Record<string, any>} */
  const formData = $state({});

  const formSchema = {
    fields: [
      {
        name: 'tipoOperacion',
        label: 'Tipo de operación',
        type: 'radio',
        options: [
          { label: 'Venta', value: 'Venta' },
          { label: 'Renta', value: 'Renta' },
        ],
      },
      {
        name: 'tipoPropiedad',
        label: 'Tipo de propiedad',
        type: 'radio',
        options: [
          { label: 'Casa', value: 'Casa' },
          { label: 'Departamento', value: 'Departamento' },
          { label: 'Terreno', value: 'Terreno' },
          { label: 'Local Comercial', value: 'Local Comercial' },
          { label: 'Oficina', value: 'Oficina' },
          { label: 'Bodega', value: 'Bodega' },
          { label: 'Edificio', value: 'Edificio' },
          { label: 'Casa de Campo', value: 'Casa de Campo' },
          { label: 'Rancho', value: 'Rancho' },
          { label: 'Huerta', value: 'Huerta' },
        ],
      },
      {
        name: 'recamaras',
        label: 'Recámaras',
        type: 'radio',
        required: false,
        options: [
          { label: '1', value: 1 }, { label: '2', value: 2 }, { label: '3', value: 3 },
          { label: '4', value: 4 }, { label: '5', value: 5 }, { label: '+', value: 6 },
        ],
      },
      {
        name: 'banos',
        label: 'Baños',
        type: 'radio',
        required: false,
        options: [
          { label: '1', value: 1 }, { label: '2', value: 2 }, { label: '3', value: 3 },
          { label: '4', value: 4 }, { label: '5', value: 5 }, { label: '+', value: 6 },
        ],
      },
      {
        name: 'mediosBanos',
        label: 'Medios baños',
        type: 'radio',
        required: false,
        options: [
          { label: '1', value: 1 }, { label: '2', value: 2 }, { label: '3', value: 3 },
          { label: '4', value: 4 }, { label: '5', value: 5 }, { label: '+', value: 6 },
        ],
      },
      {
        name: 'estacionamientos',
        label: 'Estacionamientos',
        type: 'radio',
        required: false,
        options: [
          { label: '1', value: 1 }, { label: '2', value: 2 }, { label: '3', value: 3 },
          { label: '4', value: 4 }, { label: '5', value: 5 }, { label: '+', value: 6 },
        ],
      },
      { name: 'construccion', label: 'Construcción (m²)', type: 'number', required: false },
      { name: 'terreno', label: 'Terreno (m²)', type: 'number', required: false },
      { name: 'anioConstruccion', label: 'Año de construcción', type: 'number', required: false },
      { name: 'precio', label: 'Precio', type: 'number', required: false },
      {
        name: 'condicion',
        label: 'Condición',
        type: 'radio',
        required: false,
        options: [
          { label: 'Excelente', value: 'Excelente' },
          { label: 'Bueno', value: 'Bueno' },
          { label: 'Regular', value: 'Regular' },
          { label: 'Para remodelar', value: 'Para remodelar' },
        ],
      },
      { name: 'colonia', label: 'Colonia', type: 'text' },
      { name: 'codigoPostal', label: 'Código postal', type: 'text', required: false },
      {
        name: 'amenidades',
        label: 'Amenidades',
        type: 'checkbox',
        required: false,
        options: [
          { label: 'Una planta', value: 'Una planta' },
          { label: 'Recamara en planta baja', value: 'Recamara en planta baja' },
          { label: 'Frente a parque', value: 'Frente a parque' },
          { label: 'Fraccionamiento privado', value: 'Fraccionamiento privado' },
          { label: 'Nueva', value: 'Nueva' },
          { label: 'Lista para habitar', value: 'Lista para habitar' },
          { label: 'Oportunidad', value: 'Oportunidad' },
          { label: 'Alberca', value: 'Alberca' },
          { label: 'Sobre Avenida Principal', value: 'Sobre Avenida Principal' },
          { label: 'Patio amplio', value: 'Patio amplio' },
        ],
      },
      {
        name: 'ubicacion',
        label: 'Ubicación',
        type: 'radio',
        options: [
          { label: 'Norte', value: 'Norte' },
          { label: 'Noroeste', value: 'Noroeste' },
          { label: 'Noreste', value: 'Noreste' },
          { label: 'Centronorte', value: 'Centronorte' },
          { label: 'Centrosur', value: 'Centrosur' },
          { label: 'Suroeste', value: 'Suroeste' },
          { label: 'Sureste', value: 'Sureste' },
        ],
      },
      { name: 'descripcion', label: 'Descripción', type: 'textarea', maxLength: 1500 },
      { name: 'titulo', label: 'Título', type: 'text', maxLength: 70 },
    ],
  };

  // Initialize amenidades as an array
  formData.amenidades = [];

  /**
   * @param {string} field
   * @param {string | number} optionValue
   * @param {Event} event
   */
  function handleCheckboxChange(field, optionValue, event) {
    const target = /** @type {HTMLInputElement} */ (event.target);
    if (target.checked) {
      if (!formData[field]) formData[field] = [];
      formData[field] = [...formData[field], optionValue];
    } else {
      formData[field] = formData[field].filter((/** @type {any} */ v) => v !== optionValue);
    }
  }

  /** @returns {Promise<string>} */
  async function generatePropertyKey() {
    const letters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
    const maxAttempts = 10;
    for (let attempt = 0; attempt < maxAttempts; attempt++) {
      const l1 = letters[Math.floor(Math.random() * letters.length)];
      const l2 = letters[Math.floor(Math.random() * letters.length)];
      const nums = String(Math.floor(Math.random() * 10000)).padStart(4, '0');
      const key = `MH-${l1}${l2}${nums}`;
      const q = query(collection(db, 'properties'), where('clavePropiedad', '==', key));
      const snap = await getDocs(q);
      if (snap.empty) return key;
    }
    throw new Error('No se pudo generar una clave única. Intenta de nuevo.');
  }

  /** @param {Event} e */
  async function handleSubmit(e) {
    e.preventDefault();
    isSubmitting = true;
    uploadStatus = 'Iniciando subida...';
    uploadError = null;

    try {
      uploadStatus = 'Generando clave de propiedad...';
      const clavePropiedad = await generatePropertyKey();

      const imageUrls = [];
      if (selectedImages.length > 0) {
        uploadStatus = `Subiendo imágenes (0/${selectedImages.length})...`;
        for (let i = 0; i < selectedImages.length; i++) {
          const file = selectedImages[i];
          const fileRef = ref(storage, `properties/${Date.now()}_${file.name}`);
          const snapshot = await uploadBytes(fileRef, file);
          const url = await getDownloadURL(snapshot.ref);
          imageUrls.push(url);
          uploadStatus = `Subiendo imágenes (${i + 1}/${selectedImages.length})...`;
        }
      }

      const primaryImg = imageUrls[0] ?? '';
      const opType = formData.tipoOperacion ?? 'Venta';
      const isSale = String(opType).toLowerCase().includes('venta') || String(opType).toLowerCase() === 'sale';
      const numPrice = formData.precio ? Number(formData.precio) : null;
      const cur = formData.moneda || 'MXN';

      uploadStatus = 'Guardando datos de la propiedad...';
      await addDoc(collection(db, 'properties'), {
        ...formData,
        clavePropiedad,
        public_id: clavePropiedad,
        easybroker_id: clavePropiedad,
        source: 'manual',

        title: formData.titulo ?? '',
        description: formData.descripcion ?? '',
        property_type: formData.tipoPropiedad ?? '',
        operation_type: isSale ? 'sale' : 'rental',
        operations: numPrice ? [{
          type: isSale ? 'sale' : 'rental',
          amount: numPrice,
          currency: cur,
          formatted_amount: `$${numPrice.toLocaleString('es-MX')} ${cur}`,
          unit: 'total'
        }] : [],
        operaciones: numPrice ? [{
          type: isSale ? 'sale' : 'rental',
          amount: numPrice,
          currency: cur,
          formatted_amount: `$${numPrice.toLocaleString('es-MX')} ${cur}`,
          unit: 'total'
        }] : [],

        bedrooms: formData.recamaras ? Number(formData.recamaras) : null,
        bathrooms: formData.banos ? Number(formData.banos) : null,
        half_bathrooms: formData.mediosBanos ? Number(formData.mediosBanos) : null,
        parking_spaces: formData.estacionamientos ? Number(formData.estacionamientos) : null,
        lot_size: formData.terreno ? Number(formData.terreno) : null,
        construction_size: formData.construccion ? Number(formData.construccion) : null,

        price: numPrice,
        currency: cur,
        precioFormateado: numPrice ? `$${numPrice.toLocaleString('es-MX')} ${cur}` : '',

        location: formData.colonia ? { name: formData.colonia } : '',
        colonia: formData.colonia ?? '',
        ubicacion: formData.ubicacion ?? formData.colonia ?? '',

        imagenPrincipal: primaryImg,
        imagenMiniatura: primaryImg,
        title_image_full: primaryImg,
        title_image_thumb: primaryImg,
        images: imageUrls,
        property_images: imageUrls.map(url => ({ title: '', url })),

        tags: formData.amenidades ?? [],
        features: formData.amenidades ?? [],

        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
        syncedAt: serverTimestamp(),
      });

      uploadStatus = `✅ ¡Propiedad subida exitosamente! Clave: ${clavePropiedad}`;
      if (formElement) formElement.reset();
      Object.keys(formData).forEach((k) => (formData[k] = undefined));
      formData.amenidades = [];
      selectedImages = [];

      setTimeout(() => { uploadStatus = null; }, 10000);
    } catch (err) {
      console.error(err);
      const error = /** @type {Error} */ (err);
      uploadError = 'Error: ' + error.message;
      uploadStatus = null;
    } finally {
      isSubmitting = false;
    }
  }
</script>

<svelte:head>
  <title>Subir Propiedad – MatchHome Properties</title>
  <meta name="description" content="Sube una nueva propiedad manualmente al catálogo de MatchHome." />
</svelte:head>

<div class="page-container">
  <div class="page-header">
    <h1>Subir Propiedad</h1>
    <p>Completa el formulario para agregar una propiedad manualmente a la base de datos.</p>
  </div>

  <div class="form-wrapper glass">
    <form bind:this={formElement} onsubmit={handleSubmit}>
      <div class="form-grid">
        {#each formSchema.fields as field}
          <div
            class="form-group"
            class:full-width={field.type === 'textarea' || field.type === 'checkbox'}
          >
            <label for={field.name} class:required={field.required !== false}>{field.label}</label>

            {#if field.type === 'text' || field.type === 'number'}
              <input
                type={field.type}
                id={field.name}
                bind:value={formData[field.name]}
                maxlength={field.maxLength}
                placeholder={field.label}
                required={field.required !== false}
              />
            {:else if field.type === 'textarea'}
              <textarea
                id={field.name}
                bind:value={formData[field.name]}
                maxlength={field.maxLength}
                rows="4"
                placeholder={field.label}
                required={field.required !== false}
              ></textarea>
            {:else if field.type === 'radio'}
              <DropdownSelect
                options={field.options}
                bind:value={formData[field.name]}
                placeholder="Elige un(a) {field.label.toLowerCase()}"
                name={field.name}
                required={field.required !== false}
              />
            {:else if field.type === 'checkbox'}
              <div class="checkbox-group">
                {#each field.options as option}
                  <label class="checkbox-label">
                    <input
                      type="checkbox"
                      value={option.value}
                      onchange={(e) => handleCheckboxChange(field.name, option.value, e)}
                    />
                    <span>{option.label}</span>
                  </label>
                {/each}
              </div>
            {/if}
          </div>
        {/each}
      </div>

      <div class="divider"></div>

      <ImageUploader bind:files={selectedImages} />

      {#if uploadError}
        <div class="alert error">{uploadError}</div>
      {/if}

      {#if uploadStatus}
        <div class="alert success">{uploadStatus}</div>
      {/if}

      <div class="submit-actions">
        <button type="submit" class="btn-primary" disabled={isSubmitting}>
          {#if isSubmitting}
            <span class="btn-spinner"></span>
            Subiendo...
          {:else}
            🚀 Publicar Propiedad
          {/if}
        </button>
      </div>
    </form>
  </div>
</div>

<style>
  .btn-spinner {
    display: inline-block;
    width: 14px;
    height: 14px;
    border: 2px solid rgba(255,255,255,0.3);
    border-top-color: white;
    border-radius: 50%;
    animation: spin 0.7s linear infinite;
    margin-right: 0.5rem;
    vertical-align: middle;
  }

  @keyframes spin { to { transform: rotate(360deg); } }
</style>
