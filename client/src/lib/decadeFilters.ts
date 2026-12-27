export interface DecadePreset {
  id: string;
  label: string;
  minYear: number | null;
  maxYear: number | null;
}

export const DECADE_PRESETS: DecadePreset[] = [
  { id: 'all', label: 'Todas las épocas', minYear: null, maxYear: null },
  { id: '70s_80s', label: '70s – 80s', minYear: 1970, maxYear: 1989 },
  { id: '90s_00s', label: '90s – 2000s', minYear: 1990, maxYear: 2009 },
  { id: '2010s_now', label: '2010s – Hoy', minYear: 2010, maxYear: 2026 },
  { id: 'classics', label: 'Clásicos (<2000)', minYear: 1950, maxYear: 1999 },
  { id: 'modern', label: 'Modernos (2000+)', minYear: 2000, maxYear: 2026 },
];

export function getDecadePreset(id: string): DecadePreset {
  return DECADE_PRESETS.find((d) => d.id === id) || DECADE_PRESETS[0];
}
