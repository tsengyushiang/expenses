// `icon` is SVG path data on a 24x24 grid, drawn as a 2px stroke.
export const NAV_ITEMS = [
  { to: '/', label: 'nav.add', exact: true, icon: 'M12 5v14M5 12h14' },
  { to: '/records', label: 'nav.records', exact: false, icon: 'M4 6h16M4 12h16M4 18h16' },
  { to: '/split', label: 'nav.split', badge: 'split', exact: false, icon: 'M16 3h5v5M4 20 21 3M21 16v5h-5M15 15l6 6M4 4l5 5' },
  { to: '/search', label: 'nav.search', exact: false, icon: 'M21 21l-4.3-4.3M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14z' },
]
