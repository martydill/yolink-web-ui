<script>
  import { onMount } from 'svelte';
  import './app.css';
  import DeviceDetails from './DeviceDetails.svelte';
  
  let devices = [];
  let loading = false;
  let error = null;
  let selectedDevice = null;
  let searchTerm = '';
  let selectedDeviceType = 'all';
  let viewMode = 'grid'; // 'grid' or 'list'
  let theme = 'light';

  const THEME_KEY = 'yolink-theme';

  async function fetchDevices() {
    loading = true;
    error = null;
    try {
      const response = await fetch('/api/devices');
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }
      devices = await response.json();
    } catch (err) {
      error = err.message;
      console.error('Error:', err);
    }
    loading = false;
  }

  function handleDeviceClick(device) {
    selectedDevice = device;
  }

  function handleCloseDetails() {
    selectedDevice = null;
  }

  $: filteredDevices = devices.filter(device => {
    const searchLower = searchTerm.toLowerCase();
    const matchesSearch = (
      (device.name || '').toLowerCase().includes(searchLower) ||
      (device.type || '').toLowerCase().includes(searchLower) ||
      (device.modelName || '').toLowerCase().includes(searchLower)
    );
    
    const matchesType = selectedDeviceType === 'all' || device.type === selectedDeviceType;
    
    return matchesSearch && matchesType;
  });

  $: uniqueDeviceTypes = [...new Set(devices.map(d => d.type))].sort();

  function formatDeviceType(type) {
    if (!type || typeof type !== 'string') return 'Unknown Device';
    
    // Handle specific known mappings first
    const typeMap = {
      'smartremoter': 'Smart Remote',
      'leaksensor': 'Leak Sensor',
      'motionsensor': 'Motion Sensor',
      'doorwindowsensor': 'Door/Window Sensor',
      'doorsensor': 'Door Sensor',
      'windowsensor': 'Window Sensor',
      'vibrationsensor': 'Vibration Sensor',
      'temperaturesensor': 'Temperature Sensor',
      'thsensor': 'Temperature Sensor',
      'watersensor': 'Water Sensor',
      'smokesensor': 'Smoke Sensor',
      'cosensor': 'CO Sensor',
      'co2sensor': 'CO2 Sensor',
      'humiditysensor': 'Humidity Sensor',
      'lightsensor': 'Light Sensor',
      'presssensor': 'Pressure Sensor',
      'pressuresensor': 'Pressure Sensor',
      'airqualitysensor': 'Air Quality Sensor',
      'smartlock': 'Smart Lock',
      'smartswitch': 'Smart Switch',
      'smartplug': 'Smart Plug',
      'smartbulb': 'Smart Bulb',
      'smartthermostat': 'Smart Thermostat',
      'smartcamera': 'Smart Camera',
      'smartdoorbell': 'Smart Doorbell',
      'smartgarage': 'Smart Garage',
      'smartvalve': 'Smart Valve'
    };
    
    const lowerType = type.toLowerCase();
    if (typeMap[lowerType]) {
      return typeMap[lowerType];
    }
    
    // Generic conversion for camelCase/PascalCase to readable format
    return type
      .replace(/([a-z])([A-Z])/g, '$1 $2') // Insert space before capital letters
      .replace(/([A-Z])([A-Z][a-z])/g, '$1 $2') // Handle consecutive capitals
      .split(' ')
      .map(word => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
      .join(' ');
  }

  function getDeviceIcon(type) {
    if (!type || typeof type !== 'string') return '📱';
    switch (type.toLowerCase()) {
      case 'doorwindowsensor':
      case 'doorsensor':
      case 'door':
      case 'window':
      case 'windowsensor':
        return '🪟';
      case 'hub':
      case 'smarthub':
      case 'yolinkhub':
        return '🏠';
      case 'vibrationsensor':
      case 'vibration':
        return '📳';
      case 'motionsensor':
      case 'motion':
        return '🏃';
      case 'temperaturesensor':
      case 'temperature':
        return '🌡️';
      case 'leaksensor':
      case 'leak':
      case 'water':
      case 'watersensor':
        return '💧';
      case 'smartremoter':
      case 'smartremote':
      case 'remote':
        return '📱';
      case 'siren':
      case 'sirenspeaker':
      case 'alarm':
      case 'alarmsiren':
      case 'speaker':
        return '🚨';
      default:
        return '📱';
    }
  }

  function getDeviceStatus(device) {
    // Check multiple possible status fields
    if (device.online === true) return 'online';
    if (device.online === false) return 'offline';
    if (device.isOnline === true) return 'online';
    if (device.isOnline === false) return 'offline';
    if (typeof device.status === 'string') {
      const status = device.status.toLowerCase();
      if (status === 'online' || status === 'active' || status === 'connected') return 'online';
      if (status === 'offline' || status === 'inactive' || status === 'disconnected') return 'offline';
    }
    // For debugging - assume all devices are online for now
    return 'online';
  }

  function getDeviceCurrentState(device) {
    if (!device) return 'Unknown';
    
    const deviceType = device.type?.toLowerCase() || '';
    
    // Door/Window Sensors
    if (deviceType.includes('door') || deviceType.includes('window')) {
      if (device.state === 'open' || device.open === true) return 'Open';
      if (device.state === 'closed' || device.open === false) return 'Closed';
      // Fallback to online/offline if no specific state
      return getDeviceStatus(device) === 'online' ? 'Closed' : 'Offline';
    }
    
    // Water Leak Detectors
    if (deviceType.includes('leak') || deviceType.includes('water')) {
      if (device.leak === true || device.state === 'leak') return 'Leak';
      if (device.leak === false || device.state === 'no leak') return 'No Leak';
      return getDeviceStatus(device) === 'online' ? 'No Leak' : 'Offline';
    }
    
    // Vibration Sensors
    if (deviceType.includes('vibration')) {
      if (device.vibration === true || device.state === 'vibration') return 'Vibration';
      if (device.vibration === false || device.state === 'no vibration') return 'No Vibration';
      return getDeviceStatus(device) === 'online' ? 'No Vibration' : 'Offline';
    }
    
    // Motion Sensors
    if (deviceType.includes('motion')) {
      if (device.motion === true || device.state === 'motion') return 'Motion';
      if (device.motion === false || device.state === 'no motion') return 'No Motion';
      return getDeviceStatus(device) === 'online' ? 'No Motion' : 'Offline';
    }
    
    // Temperature Sensors
    if (deviceType.includes('temperature') || deviceType.includes('temp')) {
      if (device.temperature !== undefined) return `${device.temperature}°`;
      return getDeviceStatus(device) === 'online' ? 'Normal' : 'Offline';
    }
    
    // Default fallback to online/offline
    return getDeviceStatus(device) === 'online' ? 'Online' : 'Offline';
  }

  function getStateColor(device) {
    if (!device) return 'text-muted';
    
    const state = getDeviceCurrentState(device);
    const deviceType = device.type?.toLowerCase() || '';
    
    // Door/Window sensors - Open is typically an alert state
    if (deviceType.includes('door') || deviceType.includes('window')) {
      return state === 'Open' ? 'text-danger' : state === 'Closed' ? 'text-success' : 'text-muted';
    }
    
    // Leak sensors - Leak is an alert state
    if (deviceType.includes('leak') || deviceType.includes('water')) {
      return state === 'Leak' ? 'text-danger' : state === 'No Leak' ? 'text-success' : 'text-muted';
    }
    
    // Vibration sensors - Vibration is an alert state
    if (deviceType.includes('vibration')) {
      return state === 'Vibration' ? 'text-danger' : state === 'No Vibration' ? 'text-success' : 'text-muted';
    }
    
    // Motion sensors - Motion detected is an alert state
    if (deviceType.includes('motion')) {
      return state === 'Motion' ? 'text-danger' : state === 'No Motion' ? 'text-success' : 'text-muted';
    }
    
    // Temperature sensors - show in blue
    if (deviceType.includes('temperature') || deviceType.includes('temp')) {
      return 'text-info';
    }
    
    // Default online/offline colors
    return state === 'Online' ? 'text-success' : state === 'Offline' ? 'text-danger' : 'text-muted';
  }

  function getStatusColor(status) {
    if (!status || typeof status !== 'string') return 'status-warning';
    switch (status.toLowerCase()) {
      case 'online':
      case 'open':
      case 'active':
        return 'status-online';
      case 'offline':
      case 'closed':
      case 'inactive':
        return 'status-offline';
      default:
        return 'status-warning';
    }
  }

  function applyTheme(nextTheme, persist = true) {
    theme = nextTheme;
    if (typeof document !== 'undefined') {
      document.documentElement.dataset.theme = nextTheme;
    }
    if (persist && typeof localStorage !== 'undefined') {
      localStorage.setItem(THEME_KEY, nextTheme);
    }
  }

  function toggleTheme() {
    applyTheme(theme === 'dark' ? 'light' : 'dark', true);
  }

  onMount(() => {
    const stored = localStorage.getItem(THEME_KEY);
    if (stored === 'light' || stored === 'dark') {
      applyTheme(stored, false);
      return;
    }

    const media = window.matchMedia('(prefers-color-scheme: dark)');
    applyTheme(media.matches ? 'dark' : 'light', false);

    const handleChange = (event) => {
      if (!localStorage.getItem(THEME_KEY)) {
        applyTheme(event.matches ? 'dark' : 'light', false);
      }
    };

    if (media.addEventListener) {
      media.addEventListener('change', handleChange);
      return () => media.removeEventListener('change', handleChange);
    }

    media.addListener(handleChange);
    return () => media.removeListener(handleChange);
  });

  // Fetch devices when component mounts
  fetchDevices();
</script>

<div class="min-h-screen text-[color:var(--text)]">
  <!-- Header Section -->
  <div class="surface-glass border-b border-[color:var(--border)] sticky top-0 z-40">
    <div class="container mx-auto px-6 py-4">
      <div class="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div class="flex items-center space-x-4">
          <div class="w-11 h-11 rounded-lg flex items-center justify-center bg-[color:var(--accent)] text-white shadow-lg">
            <svg class="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z"/>
            </svg>
          </div>
          <div>
            <h1 class="text-2xl font-semibold tracking-tight">YoLink Control</h1>
            <p class="text-sm text-soft">Device fleet overview</p>
          </div>
        </div>
        <div class="flex flex-wrap items-center gap-3 w-full lg:w-auto">
          <div class="relative w-full sm:w-64 lg:w-72">
            <span class="absolute inset-y-0 left-0 flex items-center pl-3">
              <svg class="w-4 h-4 text-soft" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"/>
              </svg>
            </span>
            <input
              type="text"
              bind:value={searchTerm}
              placeholder="Search devices"
              class="input-shell w-full pl-9 pr-3 py-2 text-sm rounded-sm shadow-sm transition"
            />
          </div>
          <div class="relative w-full sm:w-48 lg:w-56">
            <select
              bind:value={selectedDeviceType}
              class="input-shell w-full appearance-none pl-3 pr-9 py-2 text-sm rounded-sm shadow-sm transition"
            >
              <option value="all">All Types</option>
              {#each uniqueDeviceTypes as deviceType}
                <option value={deviceType}>{formatDeviceType(deviceType)}</option>
              {/each}
            </select>
            <div class="absolute inset-y-0 right-0 flex items-center px-3 pointer-events-none">
              <svg class="w-4 h-4 text-soft" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 9l-7 7-7-7"/>
              </svg>
            </div>
          </div>
          <div class="segmented">
            <button
              on:click={() => viewMode = 'grid'}
              class={`segment ${viewMode === 'grid' ? 'segment-active' : ''}`}
              type="button"
            >
              <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2V6zM14 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2V6zM4 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2v-2zM14 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2v-2z"/>
              </svg>
            </button>
            <button
              on:click={() => viewMode = 'list'}
              class={`segment ${viewMode === 'list' ? 'segment-active' : ''}`}
              type="button"
            >
              <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 6h16M4 10h16M4 14h16M4 18h16"/>
              </svg>
            </button>
          </div>
          <button
            on:click={toggleTheme}
            class="btn-ghost rounded-sm px-3 py-2 text-sm flex items-center gap-2 transition"
            type="button"
            aria-label="Toggle theme"
          >
            {#if theme === 'dark'}
              <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 3v1m0 16v1m9-9h-1M4 12H3m15.364 6.364-.707-.707M6.343 6.343l-.707-.707m12.728 0-.707.707M6.343 17.657l-.707.707M16 12a4 4 0 11-8 0 4 4 0 018 0z"/>
              </svg>
              <span>Light</span>
            {:else}
              <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M20.354 15.354A9 9 0 018.646 3.646 9.003 9.003 0 0012 21a9.003 9.003 0 008.354-5.646z"/>
              </svg>
              <span>Dark</span>
            {/if}
          </button>
          <button
            on:click={fetchDevices}
            class="btn-primary rounded-sm px-4 sm:px-5 py-2 text-sm font-medium flex items-center gap-2 transition"
            type="button"
          >
            <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4 sm:h-5 sm:w-5" viewBox="0 0 20 20" fill="currentColor">
              <path fill-rule="evenodd" d="M4 2a1 1 0 011 1v2.101a7.002 7.002 0 0111.601 2.566 1 1 0 11-1.885.666A5.002 5.002 0 005.999 7H9a1 1 0 010 2H4a1 1 0 01-1-1V3a1 1 0 011-1zm.008 9.057a1 1 0 011.276.61A5.002 5.002 0 0014.001 13H11a1 1 0 110-2h5a1 1 0 011 1v5a1 1 0 11-2 0v-2.101a7.002 7.002 0 01-11.601-2.566 1 1 0 01.61-1.276z" clip-rule="evenodd" />
            </svg>
            <span>Refresh</span>
          </button>
        </div>
      </div>
    </div>
  </div>

  <!-- Main Content -->
  <main class="container mx-auto px-6 py-8 animate-float-in">
    {#if loading}
      <div class="flex flex-col justify-center items-center h-64">
        <div class="relative">
          <div class="w-16 h-16 border-4 border-[color:var(--border-strong)] border-t-[color:var(--accent)] rounded-full animate-spin"></div>
        </div>
        <p class="mt-4 text-muted animate-pulse">Loading your devices...</p>
      </div>
    {:else if error}
      <div class="max-w-md mx-auto">
        <div class="card-strong p-6">
          <div class="flex items-start space-x-4">
            <div class="flex-shrink-0">
              <div class="w-10 h-10 rounded-full flex items-center justify-center bg-[color:var(--danger)] text-white">
                <svg class="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"/>
                </svg>
              </div>
            </div>
            <div>
              <h3 class="text-lg font-semibold text-[color:var(--danger)] mb-2">Connection Error</h3>
              <p class="text-muted">{error}</p>
              <button
                on:click={fetchDevices}
                class="mt-4 btn-ghost px-4 py-2 rounded-sm transition"
                type="button"
              >
                Try Again
              </button>
            </div>
          </div>
        </div>
      </div>
    {:else if filteredDevices.length === 0 && devices.length > 0}
      <div class="text-center py-12">
        <div class="w-16 h-16 surface-muted rounded-full flex items-center justify-center mx-auto mb-4">
          <svg class="w-8 h-8 text-soft" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"/>
          </svg>
        </div>
        <h3 class="text-lg font-semibold">No devices found</h3>
        <p class="text-soft">Try adjusting your search terms</p>
      </div>
    {:else if devices.length === 0}
      <div class="text-center py-12">
        <div class="w-16 h-16 surface-muted rounded-full flex items-center justify-center mx-auto mb-4">
          <svg class="w-8 h-8 text-soft" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 6v6m0 0v6m0-6h6m-6 0H6"/>
          </svg>
        </div>
        <h3 class="text-lg font-semibold">No devices connected</h3>
        <p class="text-soft">Connect your YoLink devices to get started</p>
      </div>
    {:else}
      <!-- Device Stats -->
      <div class="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
        <div class="card p-6">
          <div class="flex items-center justify-between">
            <div>
              <p class="text-sm font-medium text-soft">Total Devices</p>
              <p class="text-2xl font-bold">{devices.length}</p>
            </div>
            <div class="w-12 h-12 rounded-lg flex items-center justify-center bg-[color:var(--accent-soft)] text-[color:var(--accent)]">
              <svg class="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z"/>
              </svg>
            </div>
          </div>
        </div>
        <div class="card p-6">
          <div class="flex items-center justify-between">
            <div>
              <p class="text-sm font-medium text-soft">Online</p>
              <p class="text-2xl font-bold text-success">{devices.filter(d => getDeviceStatus(d) === 'online').length}</p>
            </div>
            <div class="w-12 h-12 rounded-lg flex items-center justify-center bg-[color:var(--accent-soft)] text-[color:var(--success)]">
              <svg class="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 13l4 4L19 7"/>
              </svg>
            </div>
          </div>
        </div>
        <div class="card p-6">
          <div class="flex items-center justify-between">
            <div>
              <p class="text-sm font-medium text-soft">Offline</p>
              <p class="text-2xl font-bold text-danger">{devices.filter(d => getDeviceStatus(d) === 'offline').length}</p>
            </div>
            <div class="w-12 h-12 rounded-lg flex items-center justify-center bg-[color:var(--accent-soft)] text-[color:var(--danger)]">
              <svg class="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12"/>
              </svg>
            </div>
          </div>
        </div>
        <div class="card p-6">
          <div class="flex items-center justify-between">
            <div>
              <p class="text-sm font-medium text-soft">Device Types</p>
              <p class="text-2xl font-bold text-info">{new Set(devices.map(d => d.type)).size}</p>
            </div>
            <div class="w-12 h-12 rounded-lg flex items-center justify-center bg-[color:var(--accent-soft)] text-[color:var(--info)]">
              <svg class="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 18h.01M8 21h8a2 2 0 002-2V5a2 2 0 00-2-2H8a2 2 0 00-2 2v14a2 2 0 002 2z"/>
              </svg>
            </div>
          </div>
        </div>
      </div>

      <!-- Device Grid/List -->
      {#if viewMode === 'grid'}
        <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6 stagger">
          {#each filteredDevices as device, index}
            <div 
              role="button"
              tabindex="0"
              on:click={() => handleDeviceClick(device)}
              on:keydown={(e) => e.key === 'Enter' && handleDeviceClick(device)}
              class="card p-5 transition-all duration-300 cursor-pointer group hover:-translate-y-1 hover:shadow-xl"
              style="animation-delay: {index * 100}ms"
            >
              <div class="flex items-start justify-between mb-4">
                <div class="flex items-center space-x-2 min-w-0 flex-1">
                  <div class="text-2xl sm:text-3xl flex-shrink-0">{getDeviceIcon(device.type)}</div>
                  <div class="flex-1 min-w-0">
                    <h3 class="font-semibold truncate group-hover:text-[color:var(--accent)] transition-colors duration-200 text-sm sm:text-base">
                      {device.name}
                    </h3>
                    <p class="text-xs sm:text-sm text-soft truncate">{formatDeviceType(device.type)}</p>
                  </div>
                </div>
                <div class="flex items-center space-x-2 flex-shrink-0">
                  <div class="status-dot w-2 h-2 sm:w-3 sm:h-3 {getStatusColor(getDeviceStatus(device))}"></div>
                </div>
              </div>
              
              <div class="space-y-2 sm:space-y-3">
                <div class="flex items-center justify-between">
                  <span class="text-xs sm:text-sm text-soft flex-shrink-0">Model</span>
                  <span class="text-xs sm:text-sm font-medium truncate ml-2 min-w-0">{device.modelName}</span>
                </div>
                <div class="flex items-center justify-between">
                  <span class="text-xs sm:text-sm text-soft flex-shrink-0">State</span>
                  <span class="text-xs sm:text-sm font-medium {getStateColor(device)} truncate min-w-0">
                    {getDeviceCurrentState(device)}
                  </span>
                </div>
              </div>
              
              <div class="mt-3 sm:mt-4 pt-3 sm:pt-4 border-t border-[color:var(--border)]">
                <div class="flex items-center justify-between text-xs text-soft">
                  <span class="truncate min-w-0 flex-1">ID: {device.deviceId.slice(-8)}</span>
                  <svg class="w-3 h-3 sm:w-4 sm:h-4 text-soft group-hover:text-[color:var(--accent)] transition-colors duration-200 flex-shrink-0 ml-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 5l7 7-7 7"/>
                  </svg>
                </div>
              </div>
            </div>
          {/each}
        </div>
      {:else}
        <div class="card overflow-hidden">
          <div class="divide-y divide-[color:var(--border)]">
            {#each filteredDevices as device, index}
              <div 
                role="button"
                tabindex="0"
                on:click={() => handleDeviceClick(device)}
                on:keydown={(e) => e.key === 'Enter' && handleDeviceClick(device)}
                class="group p-5 hover:bg-[color:var(--bg-muted)] transition-all duration-200 cursor-pointer"
                style="animation-delay: {index * 50}ms"
              >
                <div class="flex items-center justify-between">
                  <div class="flex items-center space-x-3 sm:space-x-4 min-w-0 flex-1">
                    <div class="text-xl sm:text-2xl flex-shrink-0">{getDeviceIcon(device.type)}</div>
                    <div class="min-w-0 flex-1">
                      <h3 class="font-semibold group-hover:text-[color:var(--accent)] transition-colors duration-200 truncate text-sm sm:text-base">
                        {device.name}
                      </h3>
                      <p class="text-xs sm:text-sm text-soft truncate">{formatDeviceType(device.type)} • {device.modelName}</p>
                    </div>
                  </div>
                  <div class="flex items-center space-x-2 sm:space-x-6 flex-shrink-0">
                    <div class="flex items-center space-x-1 sm:space-x-2">
                      <div class="status-dot w-2 h-2 sm:w-3 sm:h-3 {getStatusColor(getDeviceStatus(device))}"></div>
                      <span class="text-xs sm:text-sm font-medium {getStateColor(device)} hidden sm:inline truncate">
                        {getDeviceCurrentState(device)}
                      </span>
                    </div>
                    <div class="text-xs text-soft hidden md:block">
                      ID: {device.deviceId.slice(-8)}
                    </div>
                    <svg class="w-4 h-4 sm:w-5 sm:h-5 text-soft group-hover:text-[color:var(--accent)] transition-colors duration-200" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 5l7 7-7 7"/>
                    </svg>
                  </div>
                </div>
              </div>
            {/each}
          </div>
        </div>
      {/if}
    {/if}
  </main>
</div>

{#if selectedDevice}
  <DeviceDetails 
    device={selectedDevice} 
    onClose={handleCloseDetails}
  />
{/if}
