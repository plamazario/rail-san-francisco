import SfRail from './SfRail.vue';
import './sf-rail.css';

export { SfRail };
export default SfRail;

/** Plugin opcional: `app.use(RailSanFrancisco)` registra <SfRail> en toda la app. */
export const RailSanFrancisco = {
  install(app) {
    app.component('SfRail', SfRail);
  },
};
