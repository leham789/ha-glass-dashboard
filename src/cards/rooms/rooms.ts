import { css, html, nothing, type PropertyValues } from 'lit';
import '../../elements/glass-button.js';
import type { GlassSegmented } from '../../elements/glass-button.js';
import { heading } from '../../elements/type.js';
import { GlassElement } from '../../glass-element.js';
import { customElement, property, state } from 'lit/decorators.js';
import { tokens } from '../../tokens.js';
import { ensureFonts } from '../../fonts.js';
import { type AreaRegistryEntry, type HomeAssistant, type LovelaceCardConfig, navigate, registerCard } from '../../ha.js';
import { roomSummary } from '../../rooms.js';
import { loadPrefs, onPrefsChange, prefs } from '../../prefs.js';
import { renderRoomTile, roomTileStyles, toggleRoomLights } from '../room-tile/room-tile.js';
import './rooms-editor.js';

export interface RoomsConfig extends LovelaceCardConfig {
  title?: string;
  exclude_areas?: string[];
  /** Areas for a Favourites tab, shown first, in this order. */
  favourites?: string[];
  /** A view to open per room, with {area} replaced by the area id, e.g. "/glass/{area}". */
  room_path?: string;
}

interface FloorTab {
  id: string;
  label: string;
  areas: AreaRegistryEntry[];
}

const NO_FLOOR = '__none__';
const FAVOURITES = '__favourites__';
const STORAGE_KEY = 'glass-rooms-floor';

/**
 * Home's Rooms section: every HA area as a room tile, grouped by HA floor
 * with a switcher. Nothing to set up; new areas and floors appear on their own.
 * `favourites` adds a Favourites tab first, its rooms in the order given.
 */
@customElement('glass-rooms')
export class GlassRooms extends GlassElement {
  @property({ attribute: false }) hass?: HomeAssistant;
  @state() private config?: RoomsConfig;
  @state() private floor?: string = readStoredFloor();

  private watched: string[] = [];
  private stopPrefs?: () => void;

  static getConfigElement() {
    return document.createElement('glass-rooms-editor');
  }

  static getStubConfig(): Partial<RoomsConfig> {
    return {};
  }

  setConfig(config: RoomsConfig): void {
    this.config = config;
  }

  getCardSize(): number {
    return 8;
  }

  getGridOptions() {
    return { columns: 12, min_columns: 6 };
  }

  connectedCallback(): void {
    super.connectedCallback();
    ensureFonts();
    this.stopPrefs = onPrefsChange(() => this.requestUpdate());
  }

  disconnectedCallback(): void {
    this.stopPrefs?.();
    super.disconnectedCallback();
  }

  protected shouldUpdate(changed: PropertyValues): boolean {
    if (this.hass) loadPrefs(this.hass);
    if (changed.has('config') || changed.has('floor') || !this.config) return true;
    const old = changed.get('hass') as HomeAssistant | undefined;
    if (!old || !this.hass) return true;
    if (old.areas !== this.hass.areas || old.floors !== this.hass.floors || old.entities !== this.hass.entities) return true;
    return this.watched.some((id) => old.states[id] !== this.hass!.states[id]);
  }

  render() {
    if (!this.config || !this.hass) return nothing;
    const hass = this.hass;
    const tabs = floorTabs(hass, this.config.exclude_areas ?? [], this.config.favourites ?? []);
    if (!tabs.length) return html`<p class="empty">No areas yet. Add some in Settings › Areas.</p>`;
    const current = tabs.find((t) => t.id === this.floor) ?? tabs[0];
    // Rooms pinned from Room options come first; Favourites keep the order they were given.
    const pinned = prefs().pinned;
    const areas =
      current.id === FAVOURITES
        ? current.areas
        : [...current.areas].sort((a, b) => Number(pinned.includes(b.area_id)) - Number(pinned.includes(a.area_id)));
    const rooms = areas.map((a) => roomSummary(hass, a.area_id, prefs().hidden[a.area_id]));
    this.watched = rooms.flatMap((r) => r.watch);
    const path = this.config.room_path;

    return html`
      <div class="header">
        <h2>${this.config.title ?? 'Rooms'}</h2>
        ${tabs.length > 1
          ? html`<glass-segmented
              class="floors"
              look="dark"
              label="Floor"
              .options=${tabs.map((t) => ({ value: t.id, label: t.label }))}
              .value=${current?.id ?? ''}
              @change=${(ev: Event) => this.pickFloor((ev.target as GlassSegmented).value)}
            ></glass-segmented>`
          : nothing}
      </div>
      <div class="grid">
        ${rooms.map((room) =>
          renderRoomTile(room, {
            onOpen: path ? () => navigate(path.replace('{area}', room.areaId)) : undefined,
            onToggle: () => toggleRoomLights(hass, room),
          }),
        )}
      </div>
    `;
  }

  private pickFloor(id: string) {
    this.floor = id;
    try {
      localStorage.setItem(STORAGE_KEY, id);
    } catch {
      // Private browsing: the choice just isn't remembered.
    }
  }

  static styles = [
    tokens,
    roomTileStyles(),
    css`
      :host {
        display: flex;
        flex-direction: column;
        gap: var(--glass-space-tile-gap);
      }
      .header {
        display: flex;
        justify-content: space-between;
        align-items: center;
        gap: 8px;
      }
      h2 {
        ${heading}
      }
      .grid {
        display: grid;
        /* Two across in a phone-width section, as in the design; more only when there's real room. */
        grid-template-columns: repeat(auto-fill, minmax(150px, 1fr));
        gap: var(--glass-space-tile-gap);
      }
      .empty {
        margin: 0;
        font-size: var(--glass-text-body);
        color: var(--glass-text-muted);
      }
    `,
  ];
}

/**
 * Favourites first (if set), then HA floors in level order (lowest first), each
 * with its areas; areas without a floor go last.
 */
function floorTabs(hass: HomeAssistant, exclude: string[], favourites: string[]): FloorTab[] {
  const areas = Object.values(hass.areas ?? {}).filter((a) => !exclude.includes(a.area_id));
  const floors = Object.values(hass.floors ?? {}).sort(
    (a, b) => (a.level ?? Number.MAX_SAFE_INTEGER) - (b.level ?? Number.MAX_SAFE_INTEGER),
  );
  const tabs: FloorTab[] = floors.map((f) => ({
    id: f.floor_id,
    label: shortFloorName(f.name),
    areas: areas.filter((a) => a.floor_id === f.floor_id),
  }));
  const loose = areas.filter((a) => !a.floor_id || !hass.floors?.[a.floor_id]);
  if (loose.length) tabs.push({ id: NO_FLOOR, label: tabs.length ? 'Other' : 'All', areas: loose });
  const favs = favourites.map((id) => hass.areas?.[id]).filter((a): a is AreaRegistryEntry => !!a);
  if (favs.length) tabs.unshift({ id: FAVOURITES, label: 'Favourites', areas: favs });
  return tabs.filter((t) => t.areas.length);
}

/** "Downstairs" → "Down", "Upstairs" → "Up", so three floors fit on a phone. */
function shortFloorName(name: string): string {
  return /^(up|down)stairs$/i.test(name) ? name.slice(0, -6) : name;
}

function readStoredFloor(): string | undefined {
  try {
    return localStorage.getItem(STORAGE_KEY) ?? undefined;
  } catch {
    return undefined;
  }
}

registerCard({
  type: 'glass-rooms',
  name: 'Glass · Rooms',
  description: 'Every area as a room tile, grouped by floor. Picks up new areas on its own.',
});

declare global {
  interface HTMLElementTagNameMap {
    'glass-rooms': GlassRooms;
  }
}
