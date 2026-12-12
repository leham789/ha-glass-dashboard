import { repeat } from 'lit/directives/repeat.js';
import '../../elements/glass-tile.js';
import { css, html, nothing, type PropertyValues } from 'lit';
import { heading } from '../../elements/type.js';
import { GlassElement } from '../../glass-element.js';
import { customElement, property, state } from 'lit/decorators.js';
import { tokens } from '../../tokens.js';
import { ensureFonts } from '../../fonts.js';
import { type HomeAssistant, type LovelaceCardConfig, isUnavailable, openMoreInfo, registerCard } from '../../ha.js';
import { brightnessPct, isLightOn } from '../../light-colour.js';
import { areaOf, shortName } from '../../rooms.js';
import type { IconName } from '../../icons.js';
import '../../elements/glass-icon.js';
import { haptic } from '../../motion.js';
import './favourites-editor.js';

export interface FavouritesConfig extends LovelaceCardConfig {
  /** Lights, switches, scenes, scripts… in the order you want them. */
  entities: string[];
  /** Tiles under a heading (default), or one row of pills. */
  style?: 'tiles' | 'pills';
  /** ring or plain (default): the icon in a ring, or on its own. */
  icon_style?: 'ring' | 'plain';
  /** The heading over the tiles (default: Favourites). */
  title?: string;
}

const TOGGLES = new Set(['light', 'switch', 'fan', 'input_boolean', 'media_player', 'climate']);
const ACTIONS = new Set(['scene', 'script', 'button', 'input_button']);
const HOLD_MS = 500;

const ICONS: Record<string, IconName> = {
  light: 'lightbulb',
  scene: 'sparkles',
  script: 'sparkles',
  switch: 'power',
  input_boolean: 'power',
  button: 'power',
  input_button: 'power',
  fan: 'fan',
  media_player: 'speaker',
  climate: 'thermometer',
};

/**
 * Home's favourites: the things you reach for most, as tiles three across
 * under a heading, the row running off the screen and scrolling sideways.
 * A light that's on takes the light tile's colour, anything else that's on
 * is ink, and off is glass. Or, set to pills, one row of chips. Tap to
 * switch it (or run a scene or script); hold for its pop-up.
 */
@customElement('glass-favourites')
export class GlassFavourites extends GlassElement {
  @property({ attribute: false }) hass?: HomeAssistant;
  @state() private config?: FavouritesConfig;
  private holdTimer?: number;
  private held = false;

  static getConfigElement() {
    return document.createElement('glass-favourites-editor');
  }

  static getStubConfig(hass: HomeAssistant): Partial<FavouritesConfig> {
    return {
      entities: Object.keys(hass.states)
        .filter((id) => id.startsWith('light.') || id.startsWith('scene.'))
        .slice(0, 4),
    };
  }

  setConfig(config: FavouritesConfig): void {

    this.needs = undefined;
    if (!Array.isArray(config.entities) || !config.entities.length) return this.setUp(config, 'Choose at least one favourite');
    this.config = config;
  }

  getCardSize(): number {
    return 1;
  }

  getGridOptions() {
    return { columns: 12, min_columns: 6 };
  }

  connectedCallback(): void {
    super.connectedCallback();
    ensureFonts();
  }

  protected shouldUpdate(changed: PropertyValues): boolean {
    if (this.needs) return true;
    if (!changed.has('hass') || changed.size > 1 || !this.config) return true;
    const old = changed.get('hass') as HomeAssistant | undefined;
    return !old || this.config.entities.some((id) => old.states[id] !== this.hass!.states[id]);
  }

  render() {
    if (this.needs) return this.renderSetup('lightbulb');
    if (!this.config || !this.hass) return nothing;
    if (this.config.style !== 'pills') return this.renderTiles();
    return html`<nav aria-label="Favourites">
      ${this.config.entities.map((id) => {
        const entity = this.hass!.states[id];
        if (!entity) return nothing;
        const domain = id.split('.')[0];
        const on = this.isOn(id);
        const label = entity.attributes.friendly_name ?? id;
        return html`<button
          type="button"
          class=${on ? 'on' : ''}
          ?disabled=${ACTIONS.has(domain) ? entity.state === 'unavailable' : isUnavailable(entity)}
          aria-pressed=${ACTIONS.has(domain) ? nothing : on ? 'true' : 'false'}
          @pointerdown=${(e: PointerEvent) => this.startHold(e, id)}
          @pointerup=${this.cancelHold}
          @pointerleave=${this.cancelHold}
          @pointercancel=${this.cancelHold}
          @contextmenu=${(e: Event) => e.preventDefault()}
          @click=${() => this.tap(id)}
        >
          ${label}
        </button>`;
      })}
    </nav>`;
  }

  private renderTiles() {
    const hass = this.hass!;
    const title = this.config!.title ?? 'Favourites';
    return html`<section aria-label=${title}>
      <h2>${title}</h2>
      <div class="tiles">
        ${repeat(
          this.config!.entities.filter((id) => hass.states[id]),
          (id) => id,
          (id) => html`<glass-tile .hass=${hass} entity=${id} tile-style=${this.narrow ? 'row' : 'small'} icon-style=${this.config!.icon_style ?? 'plain'}></glass-tile>`,
        )}
      </div>
    </section>`;
  }

  private isOn(id: string): boolean {
    const e = this.hass!.states[id];
    if (!e) return false;
    if (id.startsWith('light.')) return isLightOn(e, this.hass!.states);
    if (id.startsWith('media_player.')) return e.state === 'playing' || e.state === 'on';
    if (id.startsWith('climate.')) return e.state !== 'off';
    return e.state === 'on';
  }

  private tap(id: string) {
    if (this.held) {
      this.held = false;
      return;
    }
    const domain = id.split('.')[0];
    if (ACTIONS.has(domain)) {
      const service = domain === 'scene' || domain === 'script' ? 'turn_on' : 'press';
      haptic('success');
      this.hass!.callService(domain, service, { entity_id: id });
    } else if (TOGGLES.has(domain)) {
      haptic('light');
      this.hass!.callService(domain === 'media_player' || domain === 'climate' ? domain : 'homeassistant', this.isOn(id) ? 'turn_off' : 'turn_on', {
        entity_id: id,
      });
    } else {
      openMoreInfo(this, id);
    }
  }

  private startHold(e: PointerEvent, id: string) {
    if (e.button !== 0) return;
    this.held = false;
    this.holdTimer = window.setTimeout(() => {
      this.held = true;
      openMoreInfo(this, id);
    }, HOLD_MS);
  }

  private cancelHold() {
    window.clearTimeout(this.holdTimer);
  }

  static styles = [
    tokens,
    css`
      :host {
        display: block;
      }
      nav {
        display: flex;
        gap: var(--glass-space-chip);
        overflow-x: auto;
        scrollbar-width: none;
      }
      nav::-webkit-scrollbar {
        display: none;
      }
      button {
        all: unset;
        flex: none;
        box-sizing: border-box;
        height: 44px;
        padding: 0 20px;
        border-radius: 22px;
        border: 1px solid var(--glass-surface-border);
        background: rgba(var(--glass-surface-rgb), 0.7);
        font-size: var(--glass-text-body);
        display: flex;
        align-items: center;
        white-space: nowrap;
        cursor: pointer;
        user-select: none;
        -webkit-user-select: none;
        -webkit-tap-highlight-color: transparent;
      }
      button.on {
        background: var(--glass-ink);
        border-color: var(--glass-ink);
        color: var(--glass-on-ink);
      }
      button:disabled {
        opacity: 0.5;
        cursor: default;
      }
      button:focus-visible {
        outline: 2px solid var(--glass-ink);
        outline-offset: 2px;
      }
      section {
        display: flex;
        flex-direction: column;
        gap: 12px;
      }
      h2 {
        ${heading}
      }
      /* Runs to the screen's edges, so the next tile peeks in and the row reads as one that scrolls sideways.
         A scroller clips what spills out of it, so it reaches 16 above and 40 below the tiles (and gives the
         space back) for a lit tile's glow. Where the row stops short of the screen (a computer), its ends fade
         out across the edge gap rather than cutting a tile in half. */
      .tiles {
        display: flex;
        gap: 12px;
        margin: -16px calc(-1 * var(--glass-space-edge)) -40px;
        padding: 16px var(--glass-space-edge) 40px;
        -webkit-mask-image: linear-gradient(to right, transparent, #000 var(--glass-space-edge), #000 calc(100% - var(--glass-space-edge)), transparent);
        mask-image: linear-gradient(to right, transparent, #000 var(--glass-space-edge), #000 calc(100% - var(--glass-space-edge)), transparent);
        overflow-x: auto;
        scrollbar-width: none;
        scroll-snap-type: x mandatory;
        scroll-padding: 0 var(--glass-space-edge);
      }
      .tiles glass-tile {
        flex: none;
        width: 104px;
        scroll-snap-align: start;
      }
      .tiles::-webkit-scrollbar {
        display: none;
      }
      /* Half width: the Tile's row style, one per line, so none hide off the side. */
      :host([narrow]) .tiles {
        flex-direction: column;
        gap: 8px;
        margin: 0;
        padding: 0;
        overflow: visible;
        -webkit-mask-image: none;
        mask-image: none;
      }
      :host([narrow]) .tiles glass-tile {
        width: auto;
      }
      :host([narrow]) nav {
        flex-wrap: wrap;
        overflow: visible;
      }
      /* a light that's on: the light tile's colour, dark text in both themes */
    `,
  ];
}

registerCard({
  type: 'glass-favourites',
  name: 'Glass · Favourites',
  description: 'Tiles (or a row of pills) for the lights, switches and scenes you use most.',
});

declare global {
  interface HTMLElementTagNameMap {
    'glass-favourites': GlassFavourites;
  }
}
