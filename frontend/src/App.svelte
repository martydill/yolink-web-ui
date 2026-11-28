<script>
  import { onMount } from 'svelte';
  import './app.css';
  import DeviceDetails from './DeviceDetails.svelte';
  import Icon from './lib/Icon.svelte';
  import { formatDeviceType, getDeviceIcon, getDeviceStatus, describeState } from './lib/devices.js';

  const THEME_KEY = 'yolink-theme';
  const VIEW_KEY = 'yolink-view';

  let devices = [];
  let loading = false;
  let error = null;
  let selectedDevice = null;
  let searchTerm = '';
  let selectedType = 'all';
  let viewMode = readPref(VIEW_KEY, ['grid', 'list'], 'grid');
  let theme = 'light';
  let searchInput;

  function readPref(key, allowed, fallback) {
    try {
      const v = localStorage.getItem(key);
      return allowed.includes(v) ? v : fallback;
    } catch {
      return fallback;
    }
  }

  function writePref(key, value) {
    try {
      localStorage.setItem(key, value);
    } catch {
      /* storage unavailable */
    }
  }

  async function fetchDevices() {
    loading = true;
    error = null;
    try {
      const response = await fetch('/api/devices');
      if (!response.ok) throw new Error(`The server responded with ${response.status}.`);
      devices = await response.json();
    } catch (err) {
      error = err.message;
      console.error('Error:', err);
    }
    loading = false;
  }

  $: rows = devices
    .map((d) => ({
      device: d,
      status: getDeviceStatus(d),
      state: describeState(d),
      icon: getDeviceIcon(d.type),
      typeLabel: formatDeviceType(d.type),
    }))
    .sort((a, b) => (a.device.name || '').localeCompare(b.device.name || ''));

  $: typeCounts = rows.reduce((acc, r) => {
    acc[r.device.type] = (acc[r.device.type] || 0) + 1;
    return acc;
  }, {});
  $: types = Object.keys(typeCounts).sort((a, b) => formatDeviceType(a).localeCompare(formatDeviceType(b)));

  $: query = searchTerm.trim().toLowerCase();
  $: visible = rows.filter((r) => {
    if (selectedType !== 'all' && r.device.type !== selectedType) return false;
    if (!query) return true;
    return [r.device.name, r.typeLabel, r.device.modelName].some((v) => (v || '').toLowerCase().includes(query));
  });

  $: onlineCount = rows.filter((r) => r.status === 'online').length;
  $: offlineCount = rows.length - onlineCount;
  $: alertCount = rows.filter((r) => r.state.tone === 'alert').length;

  function setView(mode) {
    viewMode = mode;
    writePref(VIEW_KEY, mode);
  }

  function applyTheme(next, persist) {
    theme = next;
    document.documentElement.dataset.theme = next;
    if (persist) writePref(THEME_KEY, next);
  }

  function handleGlobalKeydown(e) {
    if (e.key === '/' && !selectedDevice && document.activeElement?.tagName !== 'INPUT') {
      e.preventDefault();
      searchInput?.focus();
    }
  }

  onMount(() => {
    const stored = readPref(THEME_KEY, ['light', 'dark'], null);
    const media = window.matchMedia('(prefers-color-scheme: dark)');
    applyTheme(stored || (media.matches ? 'dark' : 'light'), false);

    const onChange = (e) => {
      if (!readPref(THEME_KEY, ['light', 'dark'], null)) applyTheme(e.matches ? 'dark' : 'light', false);
    };
    media.addEventListener?.('change', onChange);
    return () => media.removeEventListener?.('change', onChange);
  });

  fetchDevices();
</script>

<svelte:window on:keydown={handleGlobalKeydown} />

<header class="sticky top-0 z-30 border-b border-line bg-canvas/85 backdrop-blur">
  <div class="mx-auto flex h-14 max-w-6xl items-center gap-3 px-4 sm:px-6">
    <a href="/" class="flex items-center gap-2.5 text-[15px] font-semibold tracking-tight">
      <span class="flex h-7 w-7 items-center justify-center rounded-lg bg-fg text-canvas">
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" aria-hidden="true">
          <circle cx="12" cy="12" r="7" />
        </svg>
      </span>
      YoLink
    </a>

    <div class="relative ml-auto w-full max-w-xs">
      <Icon name="search" size={16} class="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-faint" />
      <input
        bind:this={searchInput}
        bind:value={searchTerm}
        type="search"
        placeholder="Search devices"
        aria-label="Search devices"
        class="field w-full pl-9 pr-9"
      />
      <kbd class="pointer-events-none absolute right-2.5 top-1/2 hidden -translate-y-1/2 rounded border border-line px-1.5 font-mono text-2xs text-faint sm:block">/</kbd>
    </div>

    <div class="flex items-center">
      <button
        type="button"
        class="icon-btn"
        on:click={fetchDevices}
        disabled={loading}
        aria-label="Refresh devices"
        title="Refresh"
      >
        <Icon name="refresh" size={17} class={loading ? 'animate-spin' : ''} />
      </button>
      <button
        type="button"
        class="icon-btn"
        on:click={() => applyTheme(theme === 'dark' ? 'light' : 'dark', true)}
        aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
        title="Toggle theme"
      >
        <Icon name={theme === 'dark' ? 'sun' : 'moon'} size={17} />
      </button>
    </div>
  </div>
</header>

<main class="mx-auto max-w-6xl px-4 pb-16 pt-8 sm:px-6">
  <div class="mb-6 flex flex-wrap items-end justify-between gap-4">
    <div>
      <h1 class="text-2xl font-semibold tracking-tight">Devices</h1>
      {#if devices.length}
        <p class="mt-1 text-sm text-muted">
          {devices.length} total
          <span class="mx-1.5 text-faint">·</span>{onlineCount} online
          {#if offlineCount}
            <span class="mx-1.5 text-faint">·</span><span class="text-alert">{offlineCount} offline</span>
          {/if}
          {#if alertCount}
            <span class="mx-1.5 text-faint">·</span><span class="text-alert">{alertCount} need attention</span>
          {/if}
        </p>
      {/if}
    </div>

    {#if devices.length}
      <div class="flex rounded-lg border border-line bg-subtle p-0.5" role="group" aria-label="Layout">
        <button
          type="button"
          class="flex h-7 w-8 items-center justify-center rounded-md transition-colors {viewMode === 'grid' ? 'bg-surface text-fg shadow-sm' : 'text-faint hover:text-fg'}"
          aria-pressed={viewMode === 'grid'}
          aria-label="Grid view"
          on:click={() => setView('grid')}
        >
          <Icon name="grid" size={15} />
        </button>
        <button
          type="button"
          class="flex h-7 w-8 items-center justify-center rounded-md transition-colors {viewMode === 'list' ? 'bg-surface text-fg shadow-sm' : 'text-faint hover:text-fg'}"
          aria-pressed={viewMode === 'list'}
          aria-label="List view"
          on:click={() => setView('list')}
        >
          <Icon name="list" size={15} />
        </button>
      </div>
    {/if}
  </div>

  {#if types.length > 1}
    <nav class="-mx-4 mb-6 flex gap-1 overflow-x-auto px-4 pb-1 sm:mx-0 sm:px-0" aria-label="Filter by type">
      <button type="button" class="chip {selectedType === 'all' ? 'chip-active' : ''}" on:click={() => (selectedType = 'all')}>
        All <span class="text-faint">{devices.length}</span>
      </button>
      {#each types as type}
        <button type="button" class="chip {selectedType === type ? 'chip-active' : ''}" on:click={() => (selectedType = type)}>
          {formatDeviceType(type)} <span class="text-faint">{typeCounts[type]}</span>
        </button>
      {/each}
    </nav>
  {/if}

  {#if loading && !devices.length}
    <div class="grid grid-cols-2 gap-2.5 sm:gap-3 md:grid-cols-3 lg:grid-cols-4">
      {#each Array(8) as _}
        <div class="h-[132px] animate-pulse rounded-xl border border-line bg-surface"></div>
      {/each}
    </div>
  {:else if error}
    <div class="flex items-start gap-3 rounded-xl border border-line bg-surface p-5">
      <Icon name="alert" size={18} class="mt-0.5 shrink-0 text-alert" />
      <div class="min-w-0 flex-1">
        <p class="font-medium">Couldn't load devices</p>
        <p class="mt-1 text-sm text-muted">{error} Check that the backend is running and your YoLink credentials are set.</p>
      </div>
      <button
        type="button"
        class="h-8 shrink-0 rounded-lg border border-line px-3 text-sm font-medium transition-colors hover:bg-subtle"
        on:click={fetchDevices}
      >
        Retry
      </button>
    </div>
  {:else if !devices.length}
    <div class="rounded-xl border border-dashed border-line px-6 py-16 text-center">
      <p class="font-medium">No devices yet</p>
      <p class="mt-1 text-sm text-muted">Devices added to your YoLink account will appear here.</p>
    </div>
  {:else if !visible.length}
    <div class="rounded-xl border border-dashed border-line px-6 py-16 text-center">
      <p class="font-medium">No matches</p>
      <p class="mt-1 text-sm text-muted">Nothing matches “{searchTerm}”{selectedType !== 'all' ? ` in ${formatDeviceType(selectedType)}` : ''}.</p>
      <button
        type="button"
        class="mt-4 text-sm font-medium text-info hover:underline"
        on:click={() => { searchTerm = ''; selectedType = 'all'; }}
      >
        Clear filters
      </button>
    </div>
  {:else if viewMode === 'grid'}
    <ul class="grid grid-cols-2 gap-2.5 sm:gap-3 md:grid-cols-3 lg:grid-cols-4">
      {#each visible as row (row.device.deviceId)}
        <li>
          <button
            type="button"
            on:click={() => (selectedDevice = row.device)}
            class="group flex h-full w-full flex-col rounded-xl border bg-surface p-3.5 text-left sm:p-4 transition-colors hover:border-faint/60
              {row.state.tone === 'alert' ? 'border-alert/40' : 'border-line'}"
          >
            <div class="flex items-start justify-between gap-3">
              <span class="flex h-9 w-9 items-center justify-center rounded-lg bg-subtle text-muted transition-colors group-hover:text-fg">
                <Icon name={row.icon} size={18} />
              </span>
              {#if row.status === 'offline' && row.state.label !== 'Offline'}
                <span class="inline-flex items-center gap-1.5 text-2xs font-medium uppercase tracking-wide text-alert">
                  <span class="dot bg-alert"></span>Offline
                </span>
              {/if}
            </div>
            <div class="mt-3 min-w-0 sm:mt-4">
              <p class="truncate text-[15px] font-medium">{row.device.name}</p>
              <p class="truncate text-[13px] text-faint">{row.typeLabel}</p>
            </div>
            <p class="mt-3 text-lg font-medium tracking-tight tone-{row.state.tone}">{row.state.label}</p>
          </button>
        </li>
      {/each}
    </ul>
  {:else}
    <div class="overflow-hidden rounded-xl border border-line bg-surface">
      <table class="w-full text-left text-sm">
        <thead class="border-b border-line text-2xs font-medium uppercase tracking-wide text-faint">
          <tr>
            <th class="px-4 py-2.5 font-medium">Name</th>
            <th class="hidden px-4 py-2.5 font-medium md:table-cell">Model</th>
            <th class="px-4 py-2.5 font-medium">State</th>
            <th class="hidden px-4 py-2.5 font-medium sm:table-cell">Connection</th>
            <th class="w-8"><span class="sr-only">Open</span></th>
          </tr>
        </thead>
        <tbody class="divide-y divide-line">
          {#each visible as row (row.device.deviceId)}
            <tr
              class="group cursor-pointer transition-colors hover:bg-subtle/60"
              on:click={() => (selectedDevice = row.device)}
            >
              <td class="px-4 py-3">
                <button type="button" class="flex min-w-0 items-center gap-3 text-left" on:click|stopPropagation={() => (selectedDevice = row.device)}>
                  <Icon name={row.icon} size={17} class="shrink-0 text-faint" />
                  <span class="min-w-0">
                    <span class="block truncate font-medium">{row.device.name}</span>
                    <span class="block truncate text-[13px] text-faint">{row.typeLabel}</span>
                  </span>
                </button>
              </td>
              <td class="hidden px-4 py-3 font-mono text-[13px] text-muted md:table-cell">{row.device.modelName || '—'}</td>
              <td class="px-4 py-3 font-medium tone-{row.state.tone}">{row.state.label}</td>
              <td class="hidden px-4 py-3 sm:table-cell">
                <span class="inline-flex items-center gap-2 text-muted">
                  <span class="dot {row.status === 'online' ? 'bg-ok' : 'bg-alert'}"></span>
                  {row.status === 'online' ? 'Online' : 'Offline'}
                </span>
              </td>
              <td class="pr-3 text-faint">
                <Icon name="chevron" size={16} class="transition-transform group-hover:translate-x-0.5" />
              </td>
            </tr>
          {/each}
        </tbody>
      </table>
    </div>
  {/if}
</main>

{#if selectedDevice}
  <DeviceDetails device={selectedDevice} onClose={() => (selectedDevice = null)} />
{/if}
