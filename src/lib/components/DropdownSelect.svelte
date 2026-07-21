<script>
  let { 
    options, 
    value = $bindable(), 
    placeholder, 
    name, 
    required = false 
  } = $props();

  let isOpen = $state(false);

  /** @param {Event} e */
  function handleClickOutside(e) {
    const target = /** @type {HTMLElement} */ (e.target);
    if (!target.closest(`.dropdown-${name}`)) {
      isOpen = false;
    }
  }

  /** @param {Event} e */
  function toggle(e) {
    e.stopPropagation();
    isOpen = !isOpen;
  }

  /** @param {any} val */
  function selectOption(val) {
    value = val;
    isOpen = false;
  }

  let selectedLabel = $derived(options.find((/** @type {any} */ o) => `${o.value}` === `${value}`)?.label || placeholder);
</script>

<svelte:window onclick={handleClickOutside} />

<div class="dropdown-container dropdown-{name}">
  <button type="button" class="dropdown-button" class:open={isOpen} onclick={toggle}>
    <span class="label-text" class:is-placeholder={!value}>{selectedLabel}</span>
    <svg class="chevron" class:up={isOpen} viewBox="0 0 24 24" width="16" height="16" stroke="currentColor" stroke-width="2" fill="none" stroke-linecap="round" stroke-linejoin="round">
      <polyline points="6 9 12 15 18 9"></polyline>
    </svg>
  </button>
  
  {#if isOpen}
    <div class="dropdown-menu">
      <div class="options-list">
        {#each options as option}
          <!-- svelte-ignore a11y_click_events_have_key_events -->
          <!-- svelte-ignore a11y_no_noninteractive_element_interactions -->
          <label class="option-label" onclick={() => selectOption(option.value)}>
            <span class="option-text">{option.label}</span>
            <input 
              type="radio" 
              {name}
              value={option.value}
              bind:group={value}
              {required}
              class="hidden-radio"
            />
            <span class="custom-radio"></span>
          </label>
        {/each}
      </div>
    </div>
  {/if}
</div>

<style>
  .dropdown-container {
    position: relative;
    width: 100%;
  }

  .dropdown-button {
    width: 100%;
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding: 0.75rem 1rem;
    background-color: #ffffff;
    border: 1px solid #d1d5db;
    border-radius: 0.5rem;
    color: #374151;
    font-size: 1rem;
    text-align: left;
    cursor: pointer;
    transition: all 0.2s ease;
  }

  .dropdown-button:hover {
    border-color: #9ca3af;
  }

  .dropdown-button:focus {
    outline: none;
    border-color: var(--primary);
    box-shadow: 0 0 0 1px var(--primary);
  }

  .label-text.is-placeholder {
    color: #9ca3af;
  }

  .chevron {
    transition: transform 0.2s ease;
    color: #6b7280;
  }

  .chevron.up {
    transform: rotate(180deg);
  }

  .dropdown-menu {
    position: absolute;
    top: 100%;
    left: 0;
    right: 0;
    margin-top: 0.25rem;
    background-color: #ffffff;
    border: 1px solid #e5e7eb;
    border-radius: 0.75rem;
    box-shadow: 0 10px 15px -3px rgba(0, 0, 0, 0.1), 0 4px 6px -2px rgba(0, 0, 0, 0.05);
    z-index: 50;
    overflow: hidden;
  }

  .options-list {
    max-height: 250px;
    overflow-y: auto;
    padding: 0.5rem 0;
  }
  
  /* Scrollbar styles for the dropdown */
  .options-list::-webkit-scrollbar {
    width: 6px;
  }
  .options-list::-webkit-scrollbar-track {
    background: transparent;
    margin: 4px 0;
  }
  .options-list::-webkit-scrollbar-thumb {
    background: #d1d5db;
    border-radius: 4px;
  }

  .option-label {
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding: 0.75rem 1.25rem;
    cursor: pointer;
    transition: background-color 0.2s;
  }

  .option-label:hover {
    background-color: #e5e7eb;
  }

  .option-text {
    color: #374151;
    font-size: 0.95rem;
  }

  .hidden-radio {
    position: absolute;
    opacity: 0;
    width: 0;
    height: 0;
  }

  .custom-radio {
    width: 1.25rem;
    height: 1.25rem;
    border-radius: 50%;
    border: 1px solid #d1d5db;
    display: flex;
    align-items: center;
    justify-content: center;
    transition: all 0.2s;
  }

  .hidden-radio:checked + .custom-radio {
    border-color: var(--primary);
  }

  .hidden-radio:checked + .custom-radio::after {
    content: '';
    width: 0.625rem;
    height: 0.625rem;
    border-radius: 50%;
    background-color: var(--primary);
  }

  .hidden-radio:focus-visible + .custom-radio {
    box-shadow: 0 0 0 2px rgba(79, 70, 229, 0.2);
  }
</style>
