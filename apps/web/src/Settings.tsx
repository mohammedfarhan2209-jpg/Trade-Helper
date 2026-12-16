import { zones } from '../../../packages/calendar'
import { intervals, type Preferences } from './preferences'
export type Controls = { prefs: Preferences; update: (patch: Partial<Preferences>) => void }
export function Settings({ prefs, update }: Controls) {
  return (
    <div className="settings">
      <label>
        Appearance
        <select
          value={prefs.theme}
          onChange={(e) => update({ theme: e.target.value as Preferences['theme'] })}
        >
          <option value="dark">Dark</option>
          <option value="light">Light</option>
        </select>
      </label>
      <label>
        Calendar and news time zone
        <select
          value={prefs.zone}
          onChange={(e) => update({ zone: e.target.value as Preferences['zone'] })}
        >
          {Object.keys(zones).map((z) => (
            <option key={z}>{z}</option>
          ))}
        </select>
      </label>
      <label>
        Chart opening interval
        <select
          value={prefs.interval}
          onChange={(e) => update({ interval: e.target.value as Preferences['interval'] })}
        >
          {Object.keys(intervals).map((i) => (
            <option key={i}>{i}</option>
          ))}
        </select>
      </label>
      <p>
        Chart times use UTC. Changes made inside TradingView do not update these preferences. Custom EMA
        and drawing preferences belong to the separate local editor.
      </p>
      <h3>Data sources</h3>
      <p>
        TradingView provides indicative Binance and ICE charts and delayed Cboe One stocks. Gold API
        provides spot metal quotes. The calendar links to official sources.
      </p>
      <h3>Privacy</h3>
      <p>
        This browser saves your watchlist, last selected chart and preferences, plus selected BLS data
        and request times. They do not sync between devices. Clear site data to erase them. Cloudflare
        serves the site. TradingView, Gold API and the US Bureau of Labor Statistics receive normal
        connection details when their content loads. TradingView also receives requested symbols.
      </p>
      <h3>Financial information</h3>
      <p>
        For information only. Prices and news may be delayed or incomplete. Verify information with the
        original source before making financial decisions. Trade Helper gives no investment advice and
        places no orders.
      </p>
      <small>Trade Helper · v0.4.0 preview</small>
    </div>
  )
}
