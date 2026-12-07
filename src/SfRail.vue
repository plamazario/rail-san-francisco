<script setup>
/**
 * SfRail — menú lateral angosto («rail») con panel flotante por grupo.
 *
 * Colapsado mide 56 px y muestra solo íconos; al pasar el mouse se ensancha a
 * 210 px y, en los grupos, abre un panel («flyout») con sus entradas. Se puede
 * fijar abierto con el alfiler. Ver docs/ARQUITECTURA.md para el porqué de cada
 * temporizador y de la forma de posicionar el panel.
 */
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue';

const props = defineProps({
  /** Secciones del rail. Ver README §«Forma de los datos». */
  sections: { type: Array, default: () => [] },
  /** Entradas fijas al pie (mensajes, ajustes…). Misma forma que una sección simple. */
  footer: { type: Array, default: () => [] },
  /** Marca: { logo, logoDark, text, to }. */
  brand: { type: Object, default: () => ({}) },
  /** Versión que se muestra al pie (corta en colapsado, completa al expandir). */
  version: { type: String, default: '' },
  /** Texto largo de la versión, para el tooltip. */
  versionDetail: { type: String, default: '' },
  /** Ruta actual. Marca la sección y la entrada activas (gana el prefijo más largo). */
  currentPath: { type: String, default: '' },
  /** Tema oscuro: elige `brand.logoDark`. Los colores los ponen las variables CSS. */
  dark: { type: Boolean, default: false },
  /** Flotante: al expandir por hover, el rail pasa POR ENCIMA del contenido sin empujarlo. */
  floating: { type: Boolean, default: true },
  /** Fijado abierto (v-model:pinned). `undefined` = lo maneja el componente. */
  pinned: { type: Boolean, default: undefined },
  /** Clave de localStorage para recordar el fijado. `null` = no se guarda. */
  persistKey: { type: String, default: 'sf-rail-pinned' },
  /** Escribe --sf-rail-width y --sf-rail-pad en <html> para que el layout se acomode. */
  rootVars: { type: Boolean, default: true },
  /** Textos accesibles. */
  labels: {
    type: Object,
    default: () => ({}),
  },
});

const emit = defineEmits(['navigate', 'update:pinned', 'expand']);

const t = computed(() => ({
  nav: 'Navegación principal',
  pin: 'Fijar el menú abierto',
  unpin: 'Soltar el menú',
  ...props.labels,
}));

const COLLAPSED = 56;
const EXPANDED = 210;
const GRACE_MS = 250; // al salir del rail, el panel espera al cursor este tiempo
const SWITCH_MS = 140; // pasar por encima de otro grupo no lo abre: hay que detenerse

const hasWindow = typeof window !== 'undefined';
const supportsPopover = hasWindow && typeof HTMLElement !== 'undefined'
  && typeof HTMLElement.prototype.showPopover === 'function';
const supportsAnchor = hasWindow && typeof CSS !== 'undefined' && typeof CSS.supports === 'function'
  && CSS.supports('anchor-name: --sf-x');

// ── Fijado y expansión ──────────────────────────────────────────────
const readPinned = () => {
  if (!props.persistKey || !hasWindow) return false;
  try { return window.localStorage.getItem(props.persistKey) === '1'; } catch { return false; }
};
const internalPinned = ref(props.pinned ?? readPinned());
const railPinned = computed(() => props.pinned ?? internalPinned.value);
const railHovered = ref(false);
const railExpanded = computed(() => railPinned.value || railHovered.value);

const togglePin = () => {
  const next = !railPinned.value;
  internalPinned.value = next;
  if (props.persistKey && hasWindow) {
    try { window.localStorage.setItem(props.persistKey, next ? '1' : '0'); } catch { /* sin almacenamiento */ }
  }
  emit('update:pinned', next);
};

const applyRootVars = () => {
  if (!props.rootVars || typeof document === 'undefined') return;
  const expanded = railExpanded.value;
  const root = document.documentElement;
  root.style.setProperty('--sf-rail-width', `${expanded ? EXPANDED : COLLAPSED}px`);
  // En flotante el hover NO empuja el contenido; el fijado sí.
  const pushes = !props.floating || railPinned.value;
  root.style.setProperty('--sf-rail-pad', `${pushes && expanded ? EXPANDED : COLLAPSED}px`);
};
const overlay = computed(() => props.floating && railExpanded.value && !railPinned.value);
watch([railExpanded, () => props.floating], () => { applyRootVars(); emit('expand', railExpanded.value); }, { immediate: true });

// ── Secciones normalizadas ──────────────────────────────────────────
const normItem = (i) => ({ ...i, items: undefined });
const withGroupLabels = (items) => {
  const out = [];
  let last = null;
  for (const item of items) {
    const g = item.group || '';
    if (g && g !== last) { out.push({ isGroupLabel: true, label: g }); last = g; }
    out.push(item);
  }
  return out;
};
const railSections = computed(() => props.sections.map((s, idx) => {
  const id = s.id || `${(s.label || 'seccion').toLowerCase().replace(/\s+/g, '-')}-${idx}`;
  if (s.items?.length) {
    return { id, type: 'group', label: s.label, icon: s.icon, badge: s.badge, divider: s.divider, items: withGroupLabels(s.items.map(normItem)) };
  }
  return { id, type: 'single', label: s.label, icon: s.icon, badge: s.badge, divider: s.divider, item: normItem(s) };
}));

// ── Activo: gana el prefijo más largo ───────────────────────────────
const matches = (to) => !!to && (props.currentPath === to || props.currentPath.startsWith(`${to}/`));
const activeSectionId = computed(() => {
  let best = null;
  let bestLen = -1;
  for (const s of railSections.value) {
    const candidates = s.type === 'single' ? [s.item] : s.items;
    for (const i of candidates) {
      if (!i.isGroupLabel && matches(i.to) && i.to.length > bestLen) { best = s.id; bestLen = i.to.length; }
    }
  }
  return best;
});
const isFooterActive = (item) => matches(item.to);

// ── Navegación ──────────────────────────────────────────────────────
const navigate = (item) => {
  if (!item) return;
  if (item.href && item.external && hasWindow) {
    window.open(item.href, '_blank', 'noopener,noreferrer');
  } else if (item.href && !item.to && hasWindow) {
    window.location.assign(item.href);
  }
  emit('navigate', item);
};

// ── Panel flotante (flyout) ─────────────────────────────────────────
const railEl = ref(null);
const flyoutRef = ref(null);
const hoveredSectionId = ref(null);
const isFlyoutOpen = ref(false);
let graceTimer = null;
let switchTimer = null;
const clearGrace = () => { if (graceTimer) { clearTimeout(graceTimer); graceTimer = null; } };
const clearSwitch = () => { if (switchTimer) { clearTimeout(switchTimer); switchTimer = null; } };

const hoveredSection = computed(() => railSections.value.find((s) => s.id === hoveredSectionId.value) || null);
const flyoutItems = computed(() => hoveredSection.value?.items || []);
const flyoutVisible = computed(() => isFlyoutOpen.value && flyoutItems.value.length > 0);
const flyoutActiveTo = computed(() => {
  let best = '';
  for (const e of flyoutItems.value) if (!e.isGroupLabel && matches(e.to) && e.to.length > best.length) best = e.to;
  return best;
});

const hideFlyout = () => {
  clearGrace();
  clearSwitch();
  isFlyoutOpen.value = false;
  hoveredSectionId.value = null;
  if (!railPinned.value) railHovered.value = false;
};
// Cierra SOLO el panel (el cursor sigue en el rail), con el mismo retardo que el
// cambio de grupo: una pasada en diagonal sobre una entrada simple no lo cierra.
const closeFlyout = () => {
  if (!isFlyoutOpen.value) return;
  clearSwitch();
  switchTimer = setTimeout(() => {
    clearGrace();
    isFlyoutOpen.value = false;
    hoveredSectionId.value = null;
  }, SWITCH_MS);
};
const showFlyout = (section) => {
  clearGrace();
  if (!isFlyoutOpen.value || !hoveredSectionId.value) {
    clearSwitch();
    hoveredSectionId.value = section.id;
    isFlyoutOpen.value = true;
    return;
  }
  if (hoveredSectionId.value === section.id) { clearSwitch(); return; }
  clearSwitch();
  switchTimer = setTimeout(() => {
    hoveredSectionId.value = section.id;
    isFlyoutOpen.value = true;
  }, SWITCH_MS);
};

const onRailMouseEnter = () => { clearGrace(); railHovered.value = true; };
const onRailMouseLeave = (e) => {
  clearSwitch();
  if (railPinned.value) return;
  if (flyoutRef.value && e.relatedTarget && flyoutRef.value.contains(e.relatedTarget)) return;
  if (!flyoutVisible.value) {
    railHovered.value = false;
    isFlyoutOpen.value = false;
    return;
  }
  clearGrace();
  graceTimer = setTimeout(hideFlyout, GRACE_MS);
};
const onFlyoutMouseEnter = () => { clearGrace(); clearSwitch(); };
const onFlyoutMouseLeave = (e) => {
  if (railEl.value && e.relatedTarget && railEl.value.contains(e.relatedTarget)) return;
  hideFlyout();
  hideFlyoutBlob();
};

// Posición: CSS Anchor Positioning cuando el navegador lo tiene; si no, se mide.
const fallbackPos = ref(null);
const placeWithoutAnchors = () => {
  if (supportsAnchor || !flyoutVisible.value) return;
  const rail = railEl.value?.getBoundingClientRect();
  const btn = railEl.value?.querySelector(`[data-section="${hoveredSectionId.value}"]`)?.getBoundingClientRect();
  const fly = flyoutRef.value?.getBoundingClientRect();
  if (!rail || !btn) return;
  const h = fly?.height || 0;
  const top = Math.max(8, Math.min(btn.top, window.innerHeight - h - 8));
  fallbackPos.value = { left: `${rail.right - 1}px`, top: `${top}px` };
};
const flyoutStyle = computed(() => {
  if (!supportsAnchor) return fallbackPos.value;
  const idx = railSections.value.findIndex((s) => s.id === hoveredSectionId.value);
  return idx >= 0 ? { 'position-anchor': `--sf-rail-item-${idx}` } : null;
});

// Abierto con el teclado, el foco pasa a la primera entrada recién cuando el
// panel ya se ve: un elemento oculto no puede recibir foco.
let focusOnOpen = false;
const focusFirstWhenOpen = () => {
  if (!focusOnOpen || !flyoutVisible.value) return;
  focusOnOpen = false;
  flyoutRef.value?.querySelector('.sf-rail-flyout__item')?.focus();
};

// El panel vive en la capa superior del navegador (popover="auto"): el clic
// afuera y Escape lo cierran solos, sin z-index.
watch(flyoutVisible, (v) => {
  nextTick(() => {
    const el = flyoutRef.value;
    if (!el) return;
    if (supportsPopover) {
      const open = el.matches(':popover-open');
      try {
        if (v && !open) el.showPopover();
        else if (!v && open) el.hidePopover();
      } catch { /* carrera abrir/cerrar: inofensiva */ }
    }
    if (v) requestAnimationFrame(placeWithoutAnchors);
    focusFirstWhenOpen();
  });
});
// Al cambiar de grupo con el panel abierto se cierra y se reabre tras DOS cuadros:
// Chrome solo vuelve a evaluar @position-try al mostrar el popover, y un solo
// cuadro cae en el mismo pintado (ver docs/ARQUITECTURA.md).
let reShowPending = false;
let reShowRaf = null;
watch(hoveredSectionId, (id, prev) => {
  flyoutBlobStyle.value = { opacity: 0 };
  if (!id || !prev || !isFlyoutOpen.value) return;
  nextTick(() => {
    const el = flyoutRef.value;
    if (!el) return;
    if (!supportsPopover || !el.matches(':popover-open')) { requestAnimationFrame(placeWithoutAnchors); return; }
    reShowPending = true;
    try { el.hidePopover(); } catch { /* inofensivo */ }
    if (reShowRaf) cancelAnimationFrame(reShowRaf);
    reShowRaf = requestAnimationFrame(() => {
      reShowRaf = requestAnimationFrame(() => {
        reShowRaf = null;
        reShowPending = false;
        if (!flyoutVisible.value) return;
        try { el.showPopover(); } catch { /* inofensivo */ }
      });
    });
  });
});
const onPopoverToggle = (e) => {
  if (reShowPending) return;
  if (e.newState === 'closed' && isFlyoutOpen.value && !flyoutRef.value?.matches(':popover-open')) {
    clearGrace();
    clearSwitch();
    isFlyoutOpen.value = false;
    hoveredSectionId.value = null;
  }
};

watch(() => props.currentPath, hideFlyout);

const onRailItemClick = (section) => {
  if (section.type === 'single') { navigate(section.item); hideFlyout(); return; }
  // En pantallas táctiles no hay hover: el toque abre el grupo. Con mouse el
  // hover ya lo abrió, y el clic no debe cerrarlo.
  clearGrace(); clearSwitch();
  hoveredSectionId.value = section.id;
  isFlyoutOpen.value = true;
};
const onFlyoutItemClick = (entry) => { navigate(entry); hideFlyout(); };

// ── Teclado: tabindex itinerante en el rail, flechas dentro del panel ──
const navIndex = ref(0);
const railButtons = () => [...(railEl.value?.querySelectorAll('.sf-rail__nav .sf-rail__item') || [])];
const focusRailItem = (idx) => { navIndex.value = idx; railButtons()[idx]?.focus(); };
const onRailKeydown = (event, section, index) => {
  const n = railSections.value.length;
  if (event.key === 'ArrowDown') { event.preventDefault(); focusRailItem((index + 1) % n); }
  else if (event.key === 'ArrowUp') { event.preventDefault(); focusRailItem((index - 1 + n) % n); }
  else if (event.key === 'Home') { event.preventDefault(); focusRailItem(0); }
  else if (event.key === 'End') { event.preventDefault(); focusRailItem(n - 1); }
  else if ((event.key === 'ArrowRight' || event.key === 'Enter' || event.key === ' ') && section.type === 'group') {
    event.preventDefault();
    navIndex.value = index;
    clearGrace(); clearSwitch();
    focusOnOpen = true;
    const yaAbierto = flyoutVisible.value;
    hoveredSectionId.value = section.id;
    isFlyoutOpen.value = true;
    // Si el panel ya estaba abierto (otro grupo), el watch de apertura no corre.
    if (yaAbierto) nextTick(() => requestAnimationFrame(() => requestAnimationFrame(focusFirstWhenOpen)));
  } else if (event.key === 'Escape') { event.preventDefault(); hideFlyout(); }
};
const onFlyoutKeydown = (event) => {
  const items = [...(flyoutRef.value?.querySelectorAll('.sf-rail-flyout__item') || [])];
  if (!items.length) return;
  const idx = items.indexOf(document.activeElement);
  if (event.key === 'ArrowDown') { event.preventDefault(); items[(idx + 1) % items.length]?.focus(); }
  else if (event.key === 'ArrowUp') { event.preventDefault(); items[(idx - 1 + items.length) % items.length]?.focus(); }
  else if (event.key === 'Home') { event.preventDefault(); items[0]?.focus(); }
  else if (event.key === 'End') { event.preventDefault(); items[items.length - 1]?.focus(); }
  else if (event.key === 'Escape' || event.key === 'ArrowLeft') {
    event.preventDefault();
    hideFlyout();
    railButtons()[navIndex.value]?.focus();
  }
};

// ── «Blob»: la marca de hover que se desliza entre entradas ─────────
const railBlobStyle = ref({ opacity: 0 });
const flyoutBlobStyle = ref({ opacity: 0 });
let railTransitioning = false;
let transitionTimer = null;
watch(railExpanded, () => {
  railTransitioning = true;
  railBlobStyle.value = { opacity: 0 };
  clearTimeout(transitionTimer);
  transitionTimer = setTimeout(() => { railTransitioning = false; }, 250);
});
const moveBlob = (el, container, target) => {
  if (!el || !container) return;
  const p = container.getBoundingClientRect();
  const r = el.getBoundingClientRect();
  target.value = {
    opacity: 1,
    width: `${r.width}px`,
    height: `${r.height}px`,
    transform: `translate(${r.left - p.left}px, ${r.top - p.top + container.scrollTop}px)`,
  };
};
const onRailItemHover = (e) => {
  if (railTransitioning) return;
  const el = e.currentTarget;
  if (el.classList.contains('is-active')) { railBlobStyle.value = { ...railBlobStyle.value, opacity: 0 }; return; }
  moveBlob(el, el.closest('.sf-rail__nav'), railBlobStyle);
};
const hideRailBlob = () => { railBlobStyle.value = { ...railBlobStyle.value, opacity: 0 }; };
const onFlyoutItemHover = (e) => {
  const el = e.currentTarget;
  if (el.classList.contains('is-active')) { flyoutBlobStyle.value = { ...flyoutBlobStyle.value, opacity: 0 }; return; }
  moveBlob(el, el.closest('.sf-rail-flyout'), flyoutBlobStyle);
};
const hideFlyoutBlob = () => { flyoutBlobStyle.value = { ...flyoutBlobStyle.value, opacity: 0 }; };

const badgeText = (n) => (typeof n === 'number' ? (n > 99 ? '99+' : String(n)) : String(n ?? ''));
const hasBadge = (b) => b !== undefined && b !== null && b !== 0 && b !== '';
const logo = computed(() => (props.dark && props.brand.logoDark) || props.brand.logo || '');

const onResize = () => placeWithoutAnchors();
onMounted(() => { if (!supportsAnchor && hasWindow) window.addEventListener('resize', onResize); });
onBeforeUnmount(() => {
  clearGrace(); clearSwitch(); clearTimeout(transitionTimer);
  if (reShowRaf) cancelAnimationFrame(reShowRaf);
  if (hasWindow) window.removeEventListener('resize', onResize);
  if (props.rootVars && typeof document !== 'undefined') {
    document.documentElement.style.removeProperty('--sf-rail-width');
    document.documentElement.style.removeProperty('--sf-rail-pad');
  }
});

defineExpose({ hideFlyout, togglePin });
</script>

<template>
  <aside
    ref="railEl"
    class="sf-rail"
    :class="{ 'sf-rail--expanded': railExpanded, 'sf-rail--overlay': overlay }"
    @mouseenter="onRailMouseEnter"
    @mouseleave="onRailMouseLeave"
  >
    <div class="sf-rail__head">
      <a
        class="sf-rail__brand"
        :href="brand.to || '#'"
        @click.prevent="brand.to && navigate({ label: brand.text, to: brand.to })"
      >
        <img v-if="logo" :src="logo" :alt="brand.text || ''" class="sf-rail__logo" />
        <span v-if="railExpanded && brand.text" class="sf-rail__brand-text">{{ brand.text }}</span>
      </a>
      <button
        v-if="railExpanded"
        class="sf-rail__pin"
        :class="{ 'is-pinned': railPinned }"
        type="button"
        :aria-pressed="railPinned"
        :aria-label="railPinned ? t.unpin : t.pin"
        :title="railPinned ? t.unpin : t.pin"
        @click.stop="togglePin"
      >
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 17v5" /><path d="M9 10.76a2 2 0 0 1-1.11 1.79l-1.78.9A2 2 0 0 0 5 15.24V16a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-.76a2 2 0 0 0-1.11-1.79l-1.78-.9A2 2 0 0 1 15 10.76V7a1 1 0 0 1 1-1 2 2 0 0 0 0-4H8a2 2 0 0 0 0 4 1 1 0 0 1 1 1z" /></svg>
      </button>
    </div>

    <nav class="sf-rail__nav" :aria-label="t.nav" @mouseleave="hideRailBlob">
      <div class="sf-rail__blob" :style="railBlobStyle" />
      <template v-for="(section, index) in railSections" :key="section.id">
        <template v-if="section.divider">
          <div class="sf-rail__divider" />
          <div v-if="railExpanded && typeof section.divider === 'string'" class="sf-rail__section-label">{{ section.divider }}</div>
        </template>
        <button
          class="sf-rail__item"
          :class="{ 'is-active': activeSectionId === section.id }"
          :style="{ 'anchor-name': '--sf-rail-item-' + index }"
          :data-section="section.id"
          :aria-label="section.label"
          :aria-haspopup="section.type === 'group' ? 'menu' : undefined"
          :aria-expanded="section.type === 'group' ? (hoveredSectionId === section.id && isFlyoutOpen) : undefined"
          :aria-current="section.type === 'single' && activeSectionId === section.id ? 'page' : undefined"
          :tabindex="index === navIndex ? 0 : -1"
          type="button"
          @click="onRailItemClick(section)"
          @mouseenter="onRailItemHover($event); section.type === 'group' ? showFlyout(section) : closeFlyout()"
          @keydown="onRailKeydown($event, section, index)"
        >
          <component :is="section.icon" v-if="section.icon" :size="20" class="sf-rail__item-icon" aria-hidden="true" />
          <span class="sf-rail__item-text">{{ section.label }}</span>
          <span v-if="hasBadge(section.badge)" class="sf-rail__badge">{{ badgeText(section.badge) }}</span>
          <svg v-if="railExpanded && section.type === 'group'" class="sf-rail__item-chevron" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m9 18 6-6-6-6" /></svg>
        </button>
      </template>
    </nav>

    <div v-if="footer.length || version" class="sf-rail__footer">
      <button
        v-for="item in footer"
        :key="item.id || item.label"
        class="sf-rail__item"
        :class="{ 'is-active': isFooterActive(item), 'has-unread': hasBadge(item.badge) }"
        :data-section="item.id || item.label"
        :aria-label="item.label"
        :aria-current="isFooterActive(item) ? 'page' : undefined"
        :title="item.title || item.label"
        type="button"
        @click="navigate(item); hideFlyout()"
      >
        <component :is="item.icon" v-if="item.icon" :size="20" class="sf-rail__item-icon" aria-hidden="true" />
        <span class="sf-rail__item-text">{{ item.label }}</span>
        <span v-if="hasBadge(item.badge)" class="sf-rail__badge" :class="item.badgeClass">{{ badgeText(item.badge) }}</span>
      </button>
      <div v-if="version" class="sf-rail__version" :title="versionDetail || version">{{ version }}</div>
    </div>
  </aside>

  <div
    ref="flyoutRef"
    :popover="supportsPopover ? 'auto' : undefined"
    class="sf-rail-flyout"
    :class="{ 'sf-rail-flyout--fallback': !supportsPopover, 'is-open': flyoutVisible }"
    role="menu"
    :style="flyoutStyle"
    :aria-label="hoveredSection?.label || ''"
    @toggle="onPopoverToggle"
    @mouseenter="onFlyoutMouseEnter"
    @mouseleave="onFlyoutMouseLeave"
    @keydown="onFlyoutKeydown"
  >
    <div class="sf-rail-flyout__blob" :style="flyoutBlobStyle" />
    <div class="sf-rail-flyout__head">
      <component :is="hoveredSection?.icon" v-if="hoveredSection?.icon" :size="16" class="sf-rail-flyout__head-icon" aria-hidden="true" />
      <span class="sf-rail-flyout__head-title">{{ hoveredSection?.label }}</span>
    </div>
    <template v-for="entry in flyoutItems" :key="entry.isGroupLabel ? 'g-' + entry.label : (entry.id || entry.label)">
      <div v-if="entry.isGroupLabel" class="sf-rail-flyout__group" role="presentation"><span>{{ entry.label }}</span></div>
      <button
        v-else
        class="sf-rail-flyout__item"
        :class="{ 'is-active': !!entry.to && entry.to === flyoutActiveTo }"
        :aria-current="!!entry.to && entry.to === flyoutActiveTo ? 'page' : undefined"
        role="menuitem"
        type="button"
        @click="onFlyoutItemClick(entry)"
        @mouseenter="onFlyoutItemHover($event)"
      >
        <component :is="entry.icon" v-if="entry.icon" :size="16" class="sf-rail-flyout__item-icon" aria-hidden="true" />
        <span class="sf-rail-flyout__item-label">{{ entry.label }}</span>
        <span v-if="hasBadge(entry.badge)" class="sf-rail__badge">{{ badgeText(entry.badge) }}</span>
      </button>
    </template>
  </div>
</template>
