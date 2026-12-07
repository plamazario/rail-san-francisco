import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { mount } from '@vue/test-utils';
import { h, nextTick } from 'vue';
import SfRail from '../src/SfRail.vue';

const Icon = { props: ['size'], render: () => h('svg') };

const sections = [
  { id: 'inicio', label: 'Inicio', icon: Icon, to: '/inicio' },
  {
    id: 'operacion', label: 'Operación', icon: Icon,
    items: [
      { label: 'Viajes', icon: Icon, to: '/operacion', group: 'En curso' },
      { label: 'Flota', icon: Icon, to: '/operacion/flota', group: 'Recursos' },
    ],
  },
  { id: 'finanzas', label: 'Finanzas', icon: Icon, divider: 'Gestión', items: [{ label: 'Facturas', to: '/finanzas/facturas' }] },
  { id: 'externo', label: 'Sitio', icon: Icon, href: 'https://example.com', external: true },
];

const montar = (props = {}) => mount(SfRail, {
  props: { sections, currentPath: '/inicio', persistKey: null, ...props },
  attachTo: document.body,
});

beforeEach(() => { vi.useFakeTimers(); localStorage.clear(); });
afterEach(() => { vi.useRealTimers(); document.body.innerHTML = ''; });

describe('SfRail', () => {
  it('pinta una entrada por sección y un divisor donde se pide', () => {
    const w = montar();
    expect(w.findAll('.sf-rail__nav .sf-rail__item')).toHaveLength(4);
    expect(w.findAll('.sf-rail__divider')).toHaveLength(1);
  });

  it('una entrada simple avisa por navigate al hacer clic', async () => {
    const w = montar();
    await w.find('[data-section="inicio"]').trigger('click');
    expect(w.emitted('navigate')[0][0]).toMatchObject({ label: 'Inicio', to: '/inicio' });
  });

  it('un enlace externo se abre en otra pestaña', async () => {
    const open = vi.spyOn(window, 'open').mockImplementation(() => null);
    const w = montar();
    await w.find('[data-section="externo"]').trigger('click');
    expect(open).toHaveBeenCalledWith('https://example.com', '_blank', 'noopener,noreferrer');
  });

  it('marca activa la sección del prefijo MÁS LARGO', async () => {
    const w = montar({ currentPath: '/operacion/flota/12' });
    expect(w.find('[data-section="operacion"]').classes()).toContain('is-active');
    expect(w.find('[data-section="inicio"]').classes()).not.toContain('is-active');
  });

  it('el prefijo más largo gana aunque la sección más corta venga después', () => {
    const w = montar({
      currentPath: '/cobros/bancos',
      sections: [
        { id: 'tributario', label: 'Tributario', icon: Icon, items: [{ label: 'Bancos', to: '/cobros/bancos' }] },
        { id: 'cobros', label: 'Cobros', icon: Icon, to: '/cobros' },
      ],
    });
    expect(w.find('[data-section="tributario"]').classes()).toContain('is-active');
    expect(w.find('[data-section="cobros"]').classes()).not.toContain('is-active');
  });

  it('el hover en un grupo abre su panel con las etiquetas de subgrupo', async () => {
    const w = montar();
    await w.find('[data-section="operacion"]').trigger('mouseenter');
    await nextTick();
    const fly = document.querySelector('.sf-rail-flyout');
    expect(fly.classList.contains('is-open')).toBe(true);
    expect([...fly.querySelectorAll('.sf-rail-flyout__group')].map((e) => e.textContent.trim())).toEqual(['En curso', 'Recursos']);
    expect(fly.querySelectorAll('.sf-rail-flyout__item')).toHaveLength(2);
  });

  it('pasar de un grupo a otro espera 140 ms antes de cambiar el panel', async () => {
    const w = montar();
    await w.find('[data-section="operacion"]').trigger('mouseenter');
    await w.find('[data-section="finanzas"]').trigger('mouseenter');
    await nextTick();
    const titulo = () => document.querySelector('.sf-rail-flyout__head-title').textContent;
    expect(titulo()).toBe('Operación');
    vi.advanceTimersByTime(139);
    await nextTick();
    expect(titulo()).toBe('Operación');
    vi.advanceTimersByTime(1);
    await nextTick();
    expect(titulo()).toBe('Finanzas');
  });

  it('al salir del rail el panel espera 250 ms al cursor antes de cerrarse', async () => {
    const w = montar();
    await w.find('.sf-rail').trigger('mouseenter');
    await w.find('[data-section="operacion"]').trigger('mouseenter');
    await w.find('.sf-rail').trigger('mouseleave');
    await nextTick();
    const fly = () => document.querySelector('.sf-rail-flyout');
    expect(fly().classList.contains('is-open')).toBe(true);
    vi.advanceTimersByTime(249);
    await nextTick();
    expect(fly().classList.contains('is-open')).toBe(true);
    vi.advanceTimersByTime(1);
    await nextTick();
    expect(fly().classList.contains('is-open')).toBe(false);
  });

  it('una entrada del panel navega y cierra el panel', async () => {
    const w = montar();
    await w.find('[data-section="operacion"]').trigger('mouseenter');
    await nextTick();
    document.querySelectorAll('.sf-rail-flyout__item')[1].click();
    await nextTick();
    expect(w.emitted('navigate')[0][0]).toMatchObject({ label: 'Flota', to: '/operacion/flota' });
    expect(document.querySelector('.sf-rail-flyout').classList.contains('is-open')).toBe(false);
  });

  it('teclado: flechas recorren el rail y la flecha derecha abre el grupo', async () => {
    const w = montar();
    const botones = () => w.findAll('.sf-rail__nav .sf-rail__item');
    await botones()[0].trigger('keydown', { key: 'ArrowDown' });
    expect(document.activeElement).toBe(botones()[1].element);
    expect(botones()[1].attributes('tabindex')).toBe('0');
    await botones()[1].trigger('keydown', { key: 'ArrowRight' });
    await nextTick();
    await nextTick();
    expect(document.activeElement.classList.contains('sf-rail-flyout__item')).toBe(true);
    document.activeElement.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    await nextTick();
    expect(document.activeElement).toBe(botones()[1].element);
  });

  it('el alfiler fija el rail, avisa con update:pinned y lo recuerda', async () => {
    const w = montar({ persistKey: 'prueba-rail' });
    await w.find('.sf-rail').trigger('mouseenter');
    await w.find('.sf-rail__pin').trigger('click');
    expect(w.emitted('update:pinned')[0]).toEqual([true]);
    expect(localStorage.getItem('prueba-rail')).toBe('1');
    expect(w.find('.sf-rail').classes()).toContain('sf-rail--expanded');
  });

  it('flotante: el hover ensancha el rail pero no empuja el contenido', async () => {
    const w = montar({ floating: true });
    await w.find('.sf-rail').trigger('mouseenter');
    const root = document.documentElement.style;
    expect(root.getPropertyValue('--sf-rail-width')).toBe('210px');
    expect(root.getPropertyValue('--sf-rail-pad')).toBe('56px');
    await w.setProps({ floating: false });
    expect(root.getPropertyValue('--sf-rail-pad')).toBe('210px');
  });

  it('los contadores pasan de 99 a «99+» y el cero no se muestra', () => {
    const w = montar({ footer: [{ id: 'a', label: 'A', badge: 128 }, { id: 'b', label: 'B', badge: 0 }] });
    const badges = w.findAll('.sf-rail__footer .sf-rail__badge');
    expect(badges).toHaveLength(1);
    expect(badges[0].text()).toBe('99+');
  });
});
