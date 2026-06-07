// ─────────────────────────────────────────────
//  weatherSystem.js
//  Fetches weather via Open-Meteo (no API key).
//  Caches for 25 minutes. Applies mood/energy modifiers.
// ─────────────────────────────────────────────

const WeatherSystem = (() => {

  const FETCH_INTERVAL_MS = 25 * 60 * 1000; // 25 minutes

  // WMO weather code → simplified condition
  // https://open-meteo.com/en/docs#weathervariables
  function decodeWMO(code) {
    if (code === 0)                   return 'clear';
    if (code <= 3)                    return 'cloudy';
    if (code >= 51 && code <= 67)     return 'rain';
    if (code >= 71 && code <= 77)     return 'snow';
    if (code >= 80 && code <= 82)     return 'rain';
    if (code >= 95 && code <= 99)     return 'storm';
    return 'cloudy';
  }

  async function fetchWeather() {
    try {
      // Use IP geolocation to get approximate lat/lon
      const geoRes  = await fetch('https://ipapi.co/json/');
      const geo     = await geoRes.json();
      const lat     = geo.latitude  || 27.7;
      const lon     = geo.longitude || 85.3;

      const url = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}`
        + `&current_weather=true&temperature_unit=celsius`;

      const res  = await fetch(url);
      const data = await res.json();

      const cw = data.current_weather;
      PetState.weather.condition = decodeWMO(cw.weathercode);
      PetState.weather.temp      = Math.round(cw.temperature);
      PetState.weather.lastFetch = Date.now();
      PetState.weather.cached    = { condition: PetState.weather.condition, temp: PetState.weather.temp };

      applyWeatherEffects();

    } catch (_) {
      // Silently fail — keep last cached weather
    }
  }

  function applyWeatherEffects() {
    const w = PetState.weather.condition;

    // Reset any previous weather modifiers
    PetState.glowBoost = 0;

    switch (w) {
      case 'clear':
        // Energetic, bright
        PetState.mood      = Math.min(100, PetState.mood   + 8);
        PetState.energy    = Math.min(100, PetState.energy + 6);
        PetState.glowBoost = 0.15;
        break;

      case 'rain':
        // Sleepy, cozy
        PetState.sleepy = Math.min(100, PetState.sleepy + 12);
        PetState.mood   = Math.max(  0, PetState.mood   - 5);
        break;

      case 'snow':
        // Cold and slow
        PetState.energy = Math.max(0, PetState.energy - 8);
        break;

      case 'storm':
        // Startled, clingy
        PetState.mood      = Math.max(  0, PetState.mood   - 12);
        PetState.affection = Math.min(100, PetState.affection + 10);
        SoundSystem.speak('surprised');
        break;

      case 'cloudy':
        // Neutral
        PetState.mood = Math.max(0, PetState.mood - 2);
        break;
    }
  }

  function maybeFetch() {
    const now     = Date.now();
    const elapsed = now - PetState.weather.lastFetch;
    if (elapsed > FETCH_INTERVAL_MS || PetState.weather.lastFetch === 0) {
      fetchWeather();
    }
  }

  // Returns a tint modifier for the renderer based on weather
  function getWeatherTint() {
    switch (PetState.weather.condition) {
      case 'clear':  return  0.10;
      case 'rain':   return -0.10;
      case 'snow':   return  0.05;
      case 'storm':  return -0.15;
      default:       return  0;
    }
  }

  return { maybeFetch, applyWeatherEffects, getWeatherTint };
})();