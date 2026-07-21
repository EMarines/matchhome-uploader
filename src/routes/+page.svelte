<script>
  import { db, storage, auth } from "$lib/firebase/client";
  import {
    collection,
    addDoc,
    serverTimestamp,
    query,
    where,
    getDocs,
  } from "firebase/firestore";
  import { ref, uploadBytes, getDownloadURL } from "firebase/storage";
  import {
    signInWithEmailAndPassword,
    onAuthStateChanged,
    signOut,
    GoogleAuthProvider,
    signInWithPopup,
  } from "firebase/auth";
  import ImageUploader from "$lib/components/ImageUploader.svelte";
  import DropdownSelect from "$lib/components/DropdownSelect.svelte";

  /** @type {import('firebase/auth').User | null} */ let user = $state(null);
  let isCheckingAuth = $state(true);

  let loginEmail = $state("");
  let loginPassword = $state("");
  let isLoggingIn = $state(false);
  /** @type {string | null} */ let loginError = $state(null);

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
      loginError = "Error al iniciar sesión: " + error.message;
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
      loginError = "Error con Google: " + error.message;
    } finally {
      isLoggingIn = false;
    }
  }

  async function handleLogout() {
    await signOut(auth);
  }

  let isSubmitting = $state(false);
  /** @type {string | null} */ let uploadStatus = $state(null);
  /** @type {string | null} */ let uploadError = $state(null);
  /** @type {File[]} */ let selectedImages = $state([]);
  /** @type {HTMLFormElement | null} */ let formElement = $state(null);

  /** @type {Record<string, any>} */ const formData = $state({});

  const formSchema = {
    fields: [
      {
        name: "tipoOperacion",
        label: "Tipo de operación",
        type: "radio",
        options: [
          { label: "Venta", value: "Venta" },
          { label: "Renta", value: "Renta" },
        ],
      },
      {
        name: "tipoPropiedad",
        label: "Tipo de propiedad",
        type: "radio",
        options: [
          { label: "Casa", value: "Casa" },
          { label: "Departamento", value: "Departamento" },
          { label: "Terreno", value: "Terreno" },
          { label: "Local Comercial", value: "Local Comercial" },
          { label: "Oficina", value: "Oficina" },
          { label: "Bodega", value: "Bodega" },
          { label: "Edificio", value: "Edificio" },
          { label: "Casa de Campo", value: "Casa de Campo" },
          { label: "Rancho", value: "Rancho" },
          { label: "Huerta", value: "Huerta" },
        ],
      },
      {
        name: "recamaras",
        label: "Recámaras",
        type: "radio",
        required: false,
        options: [
          { label: "1", value: 1 },
          { label: "2", value: 2 },
          { label: "3", value: 3 },
          { label: "4", value: 4 },
          { label: "5", value: 5 },
          { label: "+", value: 6 },
        ],
      },
      {
        name: "banos",
        label: "Baños",
        type: "radio",
        required: false,
        options: [
          { label: "1", value: 1 },
          { label: "2", value: 2 },
          { label: "3", value: 3 },
          { label: "4", value: 4 },
          { label: "5", value: 5 },
          { label: "+", value: 6 },
        ],
      },
      {
        name: "mediosBanos",
        label: "Medios baños",
        type: "radio",
        required: false,
        options: [
          { label: "1", value: 1 },
          { label: "2", value: 2 },
          { label: "3", value: 3 },
          { label: "4", value: 4 },
          { label: "5", value: 5 },
          { label: "+", value: 6 },
        ],
      },
      {
        name: "estacionamientos",
        label: "Estacionamientos",
        type: "radio",
        required: false,
        options: [
          { label: "1", value: 1 },
          { label: "2", value: 2 },
          { label: "3", value: 3 },
          { label: "4", value: 4 },
          { label: "5", value: 5 },
          { label: "+", value: 6 },
        ],
      },
      {
        name: "construccion",
        label: "Construcción (m²)",
        type: "number",
        required: false,
      },
      {
        name: "terreno",
        label: "Terreno (m²)",
        type: "number",
        required: false,
      },
      {
        name: "anioConstruccion",
        label: "Año de construcción",
        type: "number",
        required: false,
      },
      {
        name: "precio",
        label: "Precio",
        type: "number",
        required: false,
      },
      {
        name: "condicion",
        label: "Condición",
        type: "radio",
        required: false,
        options: [
          { label: "Excelente", value: "Excelente" },
          { label: "Bueno", value: "Bueno" },
          { label: "Regular", value: "Regular" },
          { label: "Para remodelar", value: "Para remodelar" },
        ],
      },
      {
        name: "colonia",
        label: "Colonia",
        type: "text",
      },
      {
        name: "codigoPostal",
        label: "Código postal",
        type: "text",
        required: false,
      },
      {
        name: "amenidades",
        label: "Amenidades",
        type: "checkbox",
        required: false,
        options: [
          { label: "Una planta", value: "Una planta" },
          {
            label: "Recamara en planta baja",
            value: "Recamara en planta baja",
          },
          { label: "Frente a parque", value: "Frente a parque" },
          {
            label: "Fraccionamiento privado",
            value: "Fraccionamiento privado",
          },
          { label: "Nueva", value: "Nueva" },
          { label: "Lista para habitar", value: "Lista para habitar" },
          { label: "Oportunidad", value: "Oportunidad" },
          { label: "Alberca", value: "Alberca" },
          {
            label: "Sobre Avenida Principal",
            value: "Sobre Avenida Principal",
          },
          { label: "Patio amplio", value: "Patio amplio" },
        ],
      },
      {
        name: "ubicacion",
        label: "Ubicación",
        type: "radio",
        options: [
          { label: "Norte", value: "Norte" },
          { label: "Noroeste", value: "Noroeste" },
          { label: "Noreste", value: "Noreste" },
          { label: "Centronorte", value: "Centronorte" },
          { label: "Centrosur", value: "Centrosur" },
          { label: "Suroeste", value: "Suroeste" },
          { label: "Sureste", value: "Sureste" },
        ],
      },
      {
        name: "descripcion",
        label: "Descripción",
        type: "textarea",
        maxLength: 1500,
      },
      {
        name: "titulo",
        label: "Título",
        type: "text",
        maxLength: 70,
      },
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
      formData[field] = formData[field].filter(
        (/** @type {any} */ v) => v !== optionValue,
      );
    }
  }

  /**
   * Genera una clave única con formato MH-XX1234.
   * Verifica en Firestore que no exista antes de retornarla.
   * @returns {Promise<string>}
   */
  async function generatePropertyKey() {
    const letters = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
    const maxAttempts = 10;

    for (let attempt = 0; attempt < maxAttempts; attempt++) {
      const l1 = letters[Math.floor(Math.random() * letters.length)];
      const l2 = letters[Math.floor(Math.random() * letters.length)];
      const nums = String(Math.floor(Math.random() * 10000)).padStart(4, "0");
      const key = `MH-${l1}${l2}${nums}`;

      const q = query(
        collection(db, "properties"),
        where("clavePropiedad", "==", key),
      );
      const snap = await getDocs(q);

      if (snap.empty) return key;
    }

    throw new Error("No se pudo generar una clave única. Intenta de nuevo.");
  }

  /** @param {Event} e */
  async function handleSubmit(e) {
    e.preventDefault();
    isSubmitting = true;
    uploadStatus = "Iniciando subida...";
    uploadError = null;

    try {
      // Generar clave única de propiedad
      uploadStatus = "Generando clave de propiedad...";
      const clavePropiedad = await generatePropertyKey();

      const imageUrls = [];
      if (selectedImages.length > 0) {
        uploadStatus = "Subiendo imágenes a Firebase Storage...";
        for (const file of selectedImages) {
          const fileRef = ref(storage, `properties/${Date.now()}_${file.name}`);
          const snapshot = await uploadBytes(fileRef, file);
          const url = await getDownloadURL(snapshot.ref);
          imageUrls.push(url);
        }
      }

      uploadStatus = "Guardando datos de la propiedad...";
      await addDoc(collection(db, "properties"), {
        ...formData,
        clavePropiedad,
        images: imageUrls,
        createdAt: serverTimestamp(),
      });

      uploadStatus = `¡Propiedad subida exitosamente! Clave: ${clavePropiedad}`;
      if (formElement) formElement.reset();
      Object.keys(formData).forEach((k) => (formData[k] = undefined));
      formData.amenidades = [];
      selectedImages = [];

      setTimeout(() => {
        uploadStatus = null;
      }, 8000);
    } catch (err) {
      console.error(err);
      const error = /** @type {Error} */ (err);
      uploadError = "Error: " + error.message;
      uploadStatus = null;
    } finally {
      isSubmitting = false;
    }
  }
</script>

{#if isCheckingAuth}
  <div class="page-container">
    <div class="header-section">
      <h2>Verificando sesión...</h2>
    </div>
  </div>
{:else if !user}
  <div class="page-container" style="max-width: 500px;">
    <div class="header-section">
      <img
        src="/logo.png"
        alt="MatchHome Properties Logo"
        class="header-logo"
      />
      <h1>Iniciar Sesión</h1>
      <p>Ingresa para poder subir propiedades.</p>
    </div>

    <div class="form-wrapper glass">
      <form onsubmit={handleLogin}>
        <div class="form-group" style="grid-template-columns: 1fr;">
          <label for="email">Correo electrónico</label>
          <input type="email" id="email" bind:value={loginEmail} required />
        </div>

        <div
          class="form-group"
          style="grid-template-columns: 1fr; margin-top: 1rem;"
        >
          <label for="password">Contraseña</label>
          <input
            type="password"
            id="password"
            bind:value={loginPassword}
            required
          />
        </div>

        {#if loginError}
          <div class="alert error">{loginError}</div>
        {/if}

        <div
          class="submit-actions"
          style="flex-direction: column; gap: 1rem; align-items: stretch;"
        >
          <button type="submit" class="btn-primary" disabled={isLoggingIn}>
            {isLoggingIn ? "Verificando..." : "Entrar con Correo"}
          </button>

          <button
            type="button"
            class="btn-secondary"
            onclick={handleGoogleLogin}
            disabled={isLoggingIn}
            style="display: flex; align-items: center; justify-content: center; gap: 0.5rem; border: 1px solid var(--border-color); background: white; color: var(--text-primary); padding: 0.75rem 1.5rem; border-radius: 0.5rem; font-weight: 600;"
          >
            <svg
              viewBox="0 0 24 24"
              width="20"
              height="20"
              xmlns="http://www.w3.org/2000/svg"
            >
              <path
                d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                fill="#4285F4"
              />
              <path
                d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                fill="#34A853"
              />
              <path
                d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
                fill="#FBBC05"
              />
              <path
                d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                fill="#EA4335"
              />
            </svg>
            Entrar con Google
          </button>
        </div>
      </form>
    </div>
  </div>
{:else}
  <div class="page-container">
    <div class="header-section">
      <img
        src="/logo.png"
        alt="MatchHome Properties Logo"
        class="header-logo"
      />
      <h1>Publicar Nueva Propiedad</h1>
      <p>
        Sube los detalles e imágenes de la propiedad para agregarla a la base de
        datos.
      </p>
      <button type="button" class="btn-logout" onclick={handleLogout}
        >Cerrar Sesión</button
      >
    </div>

    <div class="form-wrapper glass">
      <form bind:this={formElement} onsubmit={handleSubmit}>
        <div class="form-grid">
          {#each formSchema.fields as field}
            <div
              class="form-group"
              class:full-width={field.type === "textarea" ||
                field.type === "checkbox"}
            >
              <label for={field.name} class:required={field.required !== false}
                >{field.label}</label
              >

              {#if field.type === "text" || field.type === "number"}
                <input
                  type={field.type}
                  id={field.name}
                  bind:value={formData[field.name]}
                  maxlength={field.maxLength}
                  placeholder={field.label}
                  required={field.required !== false}
                />
              {:else if field.type === "textarea"}
                <textarea
                  id={field.name}
                  bind:value={formData[field.name]}
                  maxlength={field.maxLength}
                  rows="4"
                  placeholder={field.label}
                  required={field.required !== false}
                ></textarea>
              {:else if field.type === "radio"}
                <DropdownSelect
                  options={field.options}
                  bind:value={formData[field.name]}
                  placeholder="Elige un(a) {field.label.toLowerCase()}"
                  name={field.name}
                  required={field.required !== false}
                />
              {:else if field.type === "checkbox"}
                <div class="checkbox-group">
                  {#each field.options as option}
                    <label class="checkbox-label">
                      <input
                        type="checkbox"
                        value={option.value}
                        onchange={(e) =>
                          handleCheckboxChange(field.name, option.value, e)}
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
            {isSubmitting ? "Subiendo..." : "Publicar Propiedad"}
          </button>
        </div>
      </form>
    </div>
  </div>
{/if}

<style>
  .page-container {
    max-width: 1000px;
    margin: 0 auto;
    padding: 3rem 1.5rem;
  }

  .header-section {
    text-align: center;
    margin-bottom: 3rem;
  }

  .header-section h1 {
    font-size: 2.5rem;
    margin-bottom: 0.5rem;
    background: linear-gradient(to right, #818cf8, #c084fc);
    background-clip: text;
    -webkit-background-clip: text;
    -webkit-text-fill-color: transparent;
  }

  .header-section p {
    color: var(--text-secondary);
    font-size: 1.1rem;
    margin-bottom: 1rem;
  }

  .header-logo {
    max-width: 200px;
    height: auto;
    margin: 0 auto 1.5rem auto;
    display: block;
  }

  .btn-logout {
    background-color: transparent;
    border: 1px solid var(--border-color);
    color: var(--text-secondary);
    padding: 0.5rem 1rem;
    border-radius: 0.5rem;
    font-size: 0.9rem;
  }

  .btn-logout:hover {
    background-color: rgba(239, 68, 68, 0.1);
    color: var(--error);
    border-color: var(--error);
  }

  .form-wrapper {
    padding: 2.5rem;
    border-radius: 1.5rem;
  }

  .form-grid {
    display: flex;
    flex-direction: column;
    gap: 1.5rem;
  }

  .form-group {
    display: grid;
    grid-template-columns: 1fr;
    gap: 0.5rem;
  }

  @media (min-width: 768px) {
    .form-group {
      grid-template-columns: 200px 1fr;
      align-items: center;
      gap: 2rem;
    }

    .form-group.full-width {
      align-items: flex-start;
    }
  }

  label {
    font-weight: 500;
    font-size: 0.95rem;
    color: var(--text-secondary);
  }

  label.required:after {
    content: "*";
    color: var(--error);
    margin-left: 4px;
  }

  .checkbox-group {
    display: flex;
    flex-wrap: wrap;
    gap: 1rem;
    padding: 0.5rem 0;
  }

  .checkbox-label {
    display: flex;
    align-items: center;
    gap: 0.5rem;
    font-weight: 400;
    cursor: pointer;
    background: #ffffff;
    padding: 0.5rem 1rem;
    border-radius: 2rem;
    border: 1px solid var(--border-color);
    transition: all 0.2s;
  }

  .checkbox-label:hover {
    border-color: var(--primary);
    background-color: #e5e7eb;
  }

  .divider {
    height: 1px;
    background-color: var(--border-color);
    margin: 2.5rem 0;
  }

  .submit-actions {
    display: flex;
    justify-content: flex-end;
    margin-top: 2rem;
  }

  .alert {
    padding: 1rem;
    border-radius: 0.5rem;
    margin-top: 1.5rem;
    font-weight: 500;
    text-align: center;
  }

  .alert.error {
    background-color: rgba(239, 68, 68, 0.1);
    color: #fca5a5;
    border: 1px solid var(--error);
  }

  .alert.success {
    background-color: rgba(34, 197, 94, 0.1);
    color: #86efac;
    border: 1px solid var(--success);
  }

  button:disabled {
    opacity: 0.7;
    cursor: not-allowed;
  }
</style>
