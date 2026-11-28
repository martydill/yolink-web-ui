<script>
  import { onDestroy, onMount } from 'svelte';
  import { fly, fade } from 'svelte/transition';
  import { cubicOut } from 'svelte/easing';
  import Icon from './lib/Icon.svelte';
  import {
    formatDeviceType,
    getDeviceIcon,
    describeState,
    getHumidity,
    getBatteryPercent,
    formatRelativeTime,
  } from './lib/devices.js';

  export let device;
  export let onClose;

  let deviceState = null;
  let loading = false;
  let error = null;
  let ws = null;
  let live = false;
  let copied = false;
  let panel;

  $: state = describeState(device, deviceState);
  $: humidity = getHumidity(device, deviceState);
  $: battery = getBatteryPercent(deviceState);
  $: online = deviceState ? deviceState.online !== false : null;
  $: lastReport = formatRelativeTime(deviceState?.reportAt);
  $: rawJson = deviceState
    ? JSON.stringify(
        Object.fromEntries(Object.entries(deviceState).filter(([k]) => !['deviceId', 'online', 'reportAt'].includes(k))),
        null,
        2
      )
    : '';

  async function fetchDeviceState() {
    loading = true;
    error = null;
    try {
      const params = new URLSearchParams({ deviceId: device.deviceId, deviceType: device.type });
      const response = await fetch(`/api/devices/state?${params}`);
      if (!response.ok) throw new Error(`The server responded with ${response.status}.`);
      deviceState = await response.json();
    } catch (err) {
      error = err.message;
      console.error('Error:', err);
    }
    loading = false;
  }

  function setupWebSocket() {
    if (ws) ws.close();

    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    // In Docker the frontend (port 3000) proxies /ws; in development connect to the backend directly.
    const wsUrl =
      window.location.port === '3000'
        ? `${protocol}//${window.location.host}/ws`
        : `${protocol}//${window.location.hostname}:8080/ws`;

    ws = new WebSocket(wsUrl);
    ws.onopen = () => (live = true);
    ws.onclose = () => (live = false);
    ws.onerror = (e) => console.warn('WebSocket connection failed:', e);
    ws.onmessage = (event) => {
      try {
        const update = JSON.parse(event.data);
        if (update.deviceId === device.deviceId) deviceState = { ...deviceState, ...update };
      } catch (err) {
        console.error('WebSocket message parse error:', err);
      }
    };
  }

  async function copyId() {
    try {
      await navigator.clipboard.writeText(device.deviceId);
      copied = true;
      setTimeout(() => (copied = false), 1500);
    } catch {
      /* clipboard unavailable */
    }
  }

  function handleKeydown(event) {
    if (event.key === 'Escape') {
      event.preventDefault();
      onClose();
    }
  }

  $: if (device) {
    fetchDeviceState();
    setupWebSocket();
  }

  onMount(() => {
    const previous = document.activeElement;
    document.body.style.overflow = 'hidden';
    panel?.focus();
    return () => {
      document.body.style.overflow = '';
      previous?.focus?.();
    };
  });

  onDestroy(() => ws?.close());
</script>

<svelte:window on:keydown={handleKeydown} />

<div class="fixed inset-0 z-40 bg-black/30 dark:bg-black/50" transition:fade={{ duration: 150 }} on:click={onClose} aria-hidden="true"></div>

<aside
  bind:this={panel}
  tabindex="-1"
  role="dialog"
  aria-modal="true"
  aria-labelledby="device-title"
  class="fixed inset-y-0 right-0 z-50 flex w-full max-w-md flex-col border-l border-line bg-surface shadow-2xl outline-none"
  transition:fly={{ x: 40, duration: 200, easing: cubicOut }}
>
  <header class="flex items-start gap-3 border-b border-line px-5 py-4">
    <span class="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-subtle text-muted">
      <Icon name={getDeviceIcon(device.type)} size={20} />
    </span>
    <div class="min-w-0 flex-1">
      <h2 id="device-title" class="truncate text-base font-semibold tracking-tight">{device.name}</h2>
      <p class="truncate text-sm text-faint">{formatDeviceType(device.type)}</p>
    </div>
    <button type="button" class="icon-btn -mr-2 -mt-1" on:click={onClose} aria-label="Close">
      <Icon name="close" size={18} />
    </button>
  </header>

  <div class="flex-1 overflow-y-auto">
    {#if loading && !deviceState}
      <div class="space-y-3 p-5">
        <div class="h-24 animate-pulse rounded-xl bg-subtle"></div>
        <div class="h-40 animate-pulse rounded-xl bg-subtle"></div>
      </div>
    {:else if error}
      <div class="m-5 flex items-start gap-3 rounded-xl border border-line p-4">
        <Icon name="alert" size={18} class="mt-0.5 shrink-0 text-alert" />
        <div class="min-w-0 flex-1">
          <p class="text-sm font-medium">Couldn't load device state</p>
          <p class="mt-1 text-sm text-muted">{error}</p>
          <button type="button" class="mt-3 text-sm font-medium text-info hover:underline" on:click={fetchDeviceState}>
            Try again
          </button>
        </div>
      </div>
    {:else}
      <section class="px-5 pb-6 pt-6">
        <p class="text-2xs font-medium uppercase tracking-wide text-faint">Current state</p>
        <p class="mt-1 text-4xl font-semibold tracking-tight tone-{state.tone}">{state.label}</p>
        {#if humidity}
          <p class="mt-1 text-sm text-muted">{humidity} humidity</p>
        {/if}
        {#if lastReport}
          <p class="mt-2 text-[13px] text-faint">Reported {lastReport}</p>
        {/if}
      </section>

      <section class="grid grid-cols-2 border-y border-line">
        <div class="border-r border-line px-5 py-4">
          <p class="text-2xs font-medium uppercase tracking-wide text-faint">Connection</p>
          <p class="mt-1.5 flex items-center gap-2 text-sm font-medium">
            {#if online === null}
              <span class="text-muted">—</span>
            {:else}
              <span class="dot {online ? 'bg-ok' : 'bg-alert'}"></span>
              {online ? 'Online' : 'Offline'}
            {/if}
          </p>
        </div>
        <div class="px-5 py-4">
          <p class="text-2xs font-medium uppercase tracking-wide text-faint">Battery</p>
          {#if battery === null}
            <p class="mt-1.5 text-sm text-muted">—</p>
          {:else}
            <div class="mt-1.5 flex items-center gap-2.5">
              <span class="text-sm font-medium tabular-nums {battery <= 25 ? 'text-alert' : ''}">{battery}%</span>
              <span class="h-1.5 flex-1 overflow-hidden rounded-full bg-subtle">
                <span
                  class="block h-full rounded-full {battery <= 25 ? 'bg-alert' : battery <= 50 ? 'bg-warn' : 'bg-ok'}"
                  style="width: {battery}%"
                ></span>
              </span>
            </div>
          {/if}
        </div>
      </section>

      <section class="px-5 py-5">
        <h3 class="mb-2 text-2xs font-medium uppercase tracking-wide text-faint">Details</h3>
        <dl class="divide-y divide-line text-sm">
          <div class="flex justify-between gap-4 py-2.5">
            <dt class="text-muted">Model</dt>
            <dd class="font-mono text-[13px]">{device.modelName || '—'}</dd>
          </div>
          <div class="flex justify-between gap-4 py-2.5">
            <dt class="text-muted">Type</dt>
            <dd>{formatDeviceType(device.type)}</dd>
          </div>
          <div class="flex items-center justify-between gap-4 py-2.5">
            <dt class="shrink-0 text-muted">Device ID</dt>
            <dd class="flex min-w-0 items-center gap-1.5">
              <span class="truncate font-mono text-[13px]">{device.deviceId}</span>
              <button
                type="button"
                class="shrink-0 rounded p-1 text-faint transition-colors hover:bg-subtle hover:text-fg"
                on:click={copyId}
                aria-label="Copy device ID"
                title={copied ? 'Copied' : 'Copy'}
              >
                <Icon name="copy" size={14} />
              </button>
            </dd>
          </div>
        </dl>
      </section>

      {#if deviceState}
        <details class="group mx-5 mb-6 rounded-lg border border-line">
          <summary class="flex cursor-pointer list-none items-center justify-between px-3.5 py-2.5 text-sm font-medium text-muted hover:text-fg [&::-webkit-details-marker]:hidden">
            Raw data
            <Icon name="chevron" size={15} class="transition-transform group-open:rotate-90" />
          </summary>
          <pre class="overflow-x-auto border-t border-line bg-subtle/50 px-3.5 py-3 font-mono text-xs leading-relaxed text-muted">{rawJson}</pre>
        </details>
      {/if}
    {/if}
  </div>

  <footer class="flex items-center gap-2 border-t border-line px-5 py-3 text-[13px] text-faint">
    <span class="dot {live ? 'bg-ok' : 'bg-faint'}"></span>
    {live ? 'Live updates connected' : 'Live updates unavailable'}
  </footer>
</aside>
