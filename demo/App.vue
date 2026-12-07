<script setup>
import { computed, ref, watch } from 'vue';
import {
  LayoutDashboard, CalendarDays, Users, Truck, FileText, Wallet, BarChart3,
  Wrench, Settings, MessageCircle, Bell, Map, ClipboardList, Receipt, Landmark,
} from '@lucide/vue';
import { SfRail } from '../src/index.js';

// Logo de ejemplo: un monograma dibujado acá, sin archivos externos.
const monograma = (fondo, letra) => `data:image/svg+xml,${encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 40 40"><rect width="40" height="40" rx="9" fill="${fondo}"/><text x="20" y="26" font-family="system-ui,sans-serif" font-size="16" font-weight="700" text-anchor="middle" fill="${letra}">SF</text></svg>`,
)}`;

const brand = {
  logo: monograma('#2563eb', '#ffffff'),
  logoDark: monograma('#60a5fa', '#0b1220'),
  text: 'Mi aplicación',
  to: '/inicio',
};

const sections = [
  { id: 'inicio', label: 'Inicio', icon: LayoutDashboard, to: '/inicio' },
  { id: 'agenda', label: 'Agenda', icon: CalendarDays, to: '/agenda', badge: 3 },
  {
    id: 'operacion', label: 'Operación', icon: Truck,
    items: [
      { label: 'Viajes del día', icon: Map, to: '/operacion/viajes', group: 'En curso' },
      { label: 'Asignaciones', icon: ClipboardList, to: '/operacion/asignaciones', group: 'En curso', badge: 12 },
      { label: 'Flota', icon: Truck, to: '/operacion/flota', group: 'Recursos' },
      { label: 'Personas', icon: Users, to: '/operacion/personas', group: 'Recursos' },
    ],
  },
  {
    id: 'finanzas', label: 'Finanzas', icon: Wallet, divider: 'Gestión',
    items: [
      { label: 'Facturas', icon: Receipt, to: '/finanzas/facturas' },
      { label: 'Cobranza', icon: Landmark, to: '/finanzas/cobranza' },
      { label: 'Documentos', icon: FileText, to: '/finanzas/documentos' },
    ],
  },
  { id: 'informes', label: 'Informes', icon: BarChart3, to: '/informes' },
  {
    id: 'mantenedores', label: 'Mantenedores', icon: Wrench, divider: 'Sistema',
    items: [
      { label: 'Clientes', icon: Users, to: '/mantenedores/clientes' },
      { label: 'Tarifas', icon: Receipt, to: '/mantenedores/tarifas' },
      { label: 'Proyecto en GitHub', icon: FileText, href: 'https://github.com/plamazario/rail-san-francisco', external: true },
    ],
  },
];

const footer = [
  { id: 'avisos', label: 'Avisos', icon: Bell, to: '/avisos', badge: 5 },
  { id: 'mensajes', label: 'Mensajes', icon: MessageCircle, to: '/mensajes', badge: 128 },
  { id: 'ajustes', label: 'Ajustes', icon: Settings, to: '/ajustes' },
];

const currentPath = ref(location.hash.slice(1) || '/inicio');
const onNavigate = (item) => {
  if (item.to) { location.hash = item.to; currentPath.value = item.to; }
};
window.addEventListener('hashchange', () => { currentPath.value = location.hash.slice(1) || '/inicio'; });

const dark = ref(window.matchMedia?.('(prefers-color-scheme: dark)').matches ?? false);
watch(dark, (v) => document.documentElement.classList.toggle('dark', v), { immediate: true });
const floating = ref(true);
const pinned = ref(false);

const titulo = computed(() => {
  const all = sections.flatMap((s) => (s.items ? s.items : [s])).concat(footer);
  return all.find((i) => i.to === currentPath.value)?.label || 'Inicio';
});
</script>

<template>
  <SfRail
    v-model:pinned="pinned"
    :sections="sections"
    :footer="footer"
    :brand="brand"
    :current-path="currentPath"
    :dark="dark"
    :floating="floating"
    version="v0.1.0"
    version-detail="Rail San Francisco 0.1.0"
    @navigate="onNavigate"
  />
  <main class="demo">
    <h1>{{ titulo }}</h1>
    <p>Ruta actual: <code>{{ currentPath }}</code></p>
    <p>
      Pasa el mouse por el rail de la izquierda: se ensancha y los grupos abren su panel.
      Con el alfiler queda fijo. Con el teclado: Tab hasta el rail, flechas arriba y abajo,
      flecha derecha o Enter para abrir un grupo, Escape para volver.
    </p>
    <div class="demo__controles">
      <label><input v-model="dark" type="checkbox" /> Tema oscuro</label>
      <label><input v-model="floating" type="checkbox" /> Flotante (el hover no empuja el contenido)</label>
      <label><input v-model="pinned" type="checkbox" /> Fijado abierto</label>
    </div>
  </main>
</template>

<style>
html { color-scheme: light; }
html.dark { color-scheme: dark; }
body {
  margin: 0;
  font-family: system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif;
  background: #ffffff;
  color: #1f2328;
}
html.dark body { background: #111113; color: #f4f4f5; }
.demo { padding: 32px 40px; max-width: 760px; line-height: 1.6; }
@media (min-width: 1024px) {
  .demo { margin-left: var(--sf-rail-pad); transition: margin-left 0.45s cubic-bezier(0.22, 1, 0.36, 1); }
}
.demo__controles { display: flex; flex-direction: column; gap: 8px; margin-top: 24px; }
code { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; }
</style>
