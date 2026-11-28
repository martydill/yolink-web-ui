<script>
  /** Minimal stroke icon set (24px grid, 1.75 stroke). */
  export let name;
  export let size = 18;
  export let strokeWidth = 1.75;

  const paths = {
    door: ['M5 21V4a1 1 0 0 1 1-1h12a1 1 0 0 1 1 1v17', 'M3 21h18', 'M15 12h.01'],
    hub: ['M4 13a8 8 0 0 1 16 0', 'M7.5 13a4.5 4.5 0 0 1 9 0', 'M3 17h18v3H3z'],
    vibration: ['M9 4h6a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1H9a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1z', 'M4 8v8', 'M20 8v8', 'M1.5 10v4', 'M22.5 10v4'],
    motion: ['M13 4a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3z', 'M7 22l3-6 3 2v4', 'M10 16l1-6-3 1-2 3', 'M11 10l4 3h3'],
    thermometer: ['M14 14.76V4a2 2 0 0 0-4 0v10.76a4 4 0 1 0 4 0z'],
    droplet: ['M12 2.7 6.3 9.2a7.5 7.5 0 1 0 11.4 0z'],
    siren: ['M7 18v-6a5 5 0 0 1 10 0v6', 'M5 21h14v-3H5z', 'M12 2v2', 'M4.2 5.2l1.4 1.4', 'M19.8 5.2l-1.4 1.4'],
    lock: ['M6 11h12v10H6z', 'M8 11V7a4 4 0 0 1 8 0v4'],
    plug: ['M9 2v6', 'M15 2v6', 'M6 8h12v4a6 6 0 0 1-12 0z', 'M12 18v4'],
    remote: ['M8 2h8a1 1 0 0 1 1 1v18a1 1 0 0 1-1 1H8a1 1 0 0 1-1-1V3a1 1 0 0 1 1-1z', 'M12 7h.01', 'M10 12h4', 'M10 16h4'],
    sensor: ['M12 12h.01', 'M8.5 8.5a5 5 0 0 0 0 7', 'M15.5 8.5a5 5 0 0 1 0 7', 'M5.6 5.6a9 9 0 0 0 0 12.8', 'M18.4 5.6a9 9 0 0 1 0 12.8'],
    search: ['M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14z', 'M20 20l-4-4'],
    refresh: ['M20 11a8 8 0 0 0-14.9-3.5', 'M4 4v4h4', 'M4 13a8 8 0 0 0 14.9 3.5', 'M20 20v-4h-4'],
    sun: ['M12 16a4 4 0 1 0 0-8 4 4 0 0 0 0 8z', 'M12 2v2', 'M12 20v2', 'M4.9 4.9l1.4 1.4', 'M17.7 17.7l1.4 1.4', 'M2 12h2', 'M20 12h2', 'M4.9 19.1l1.4-1.4', 'M17.7 6.3l1.4-1.4'],
    moon: ['M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z'],
    grid: ['M4 4h6v6H4z', 'M14 4h6v6h-6z', 'M4 14h6v6H4z', 'M14 14h6v6h-6z'],
    list: ['M8 6h12', 'M8 12h12', 'M8 18h12', 'M4 6h.01', 'M4 12h.01', 'M4 18h.01'],
    close: ['M6 6l12 12', 'M18 6 6 18'],
    chevron: ['M9 6l6 6-6 6'],
    alert: ['M12 8v5', 'M12 16.5h.01', 'M10.3 3.9 2.4 17.5A2 2 0 0 0 4.1 20.5h15.8a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z'],
    copy: ['M9 9h11v11H9z', 'M5 15H4V4h11v1'],
  };
</script>

<svg
  width={size}
  height={size}
  viewBox="0 0 24 24"
  fill="none"
  stroke="currentColor"
  stroke-width={strokeWidth}
  stroke-linecap="round"
  stroke-linejoin="round"
  aria-hidden="true"
  class={$$props.class}
>
  {#each paths[name] || paths.sensor as d}
    <path {d} />
  {/each}
</svg>
