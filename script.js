const form = document.querySelector("#search-form");
const cityInput = document.querySelector("#city-input");
const statusMessage = document.querySelector("#status-message");

const weatherInfo = {
  0: ["Clear sky", "☀️"], 1: ["Mainly clear", "🌤️"], 2: ["Partly cloudy", "⛅"],
  3: ["Overcast", "☁️"], 45: ["Foggy", "🌫️"], 48: ["Rime fog", "🌫️"],
  51: ["Light drizzle", "🌦️"], 53: ["Drizzle", "🌦️"], 55: ["Heavy drizzle", "🌧️"],
  61: ["Light rain", "🌦️"], 63: ["Rain", "🌧️"], 65: ["Heavy rain", "🌧️"],
  71: ["Light snow", "🌨️"], 73: ["Snow", "❄️"], 75: ["Heavy snow", "❄️"],
  80: ["Rain showers", "🌦️"], 81: ["Showers", "🌧️"], 82: ["Heavy showers", "⛈️"],
  95: ["Thunderstorm", "⛈️"], 96: ["Hail storm", "⛈️"], 99: ["Heavy hail storm", "⛈️"]
};

function getWeather(code) {
  return weatherInfo[code] || ["Variable conditions", "🌥️"];
}

function formatDay(dateString, index) {
  if (index === 0) return "Today";
  return new Date(`${dateString}T12:00:00`).toLocaleDateString("en-US", { weekday: "short" });
}

function renderForecast(daily) {
  const forecastList = document.querySelector("#forecast-list");
  forecastList.innerHTML = "";
  daily.time.forEach((date, index) => {
    const [condition, icon] = getWeather(daily.weather_code[index]);
    const card = document.createElement("article");
    card.className = "forecast-card";
    card.innerHTML = `
      <span class="day">${formatDay(date, index)}</span>
      <span class="forecast-icon" aria-hidden="true">${icon}</span>
      <span class="forecast-condition">${condition}</span>
      <strong>${Math.round(daily.temperature_2m_max[index])}° <span>/ ${Math.round(daily.temperature_2m_min[index])}°</span></strong>
    `;
    forecastList.appendChild(card);
  });
}

async function searchWeather(city) {
  statusMessage.textContent = "Searching for city...";
  try {
    const geoUrl = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(city)}&count=1&language=en&format=json`;
    const geoResponse = await fetch(geoUrl);
    if (!geoResponse.ok) throw new Error("Could not search for the city.");
    const geoData = await geoResponse.json();
    if (!geoData.results || geoData.results.length === 0) throw new Error("City not found. Check the spelling and try again.");

    const place = geoData.results[0];
    const placeName = [place.name, place.admin1, place.country_code].filter(Boolean).join(", ");
    statusMessage.textContent = `Loading weather for ${placeName}...`;

    const params = new URLSearchParams({
      latitude: place.latitude,
      longitude: place.longitude,
      current: "temperature_2m,relative_humidity_2m,apparent_temperature,is_day,precipitation,weather_code,wind_speed_10m",
      daily: "weather_code,temperature_2m_max,temperature_2m_min",
      forecast_days: "7",
      timezone: "auto"
    });
    const response = await fetch(`https://api.open-meteo.com/v1/forecast?${params}`);
    if (!response.ok) throw new Error("Weather data is temporarily unavailable.");
    const data = await response.json();
    updateCurrentWeather(placeName, data.current);
    renderForecast(data.daily);
    statusMessage.textContent = `Live weather loaded for ${placeName}.`;
  } catch (error) {
    statusMessage.textContent = error.message || "Something went wrong. Please try again.";
  }
}

function updateCurrentWeather(placeName, current) {
  const [condition, icon] = getWeather(current.weather_code);
  document.querySelector("#current-heading").textContent = placeName;
  document.querySelector("#current-date").textContent = new Date().toLocaleDateString("en-US", {
    weekday: "long", month: "long", day: "numeric"
  });
  document.querySelector("#current-condition").textContent = condition;
  document.querySelector("#current-icon").textContent = icon;
  document.querySelector("#current-temp").textContent = `${Math.round(current.temperature_2m)}°`;
  document.querySelector("#feels-like").textContent = `Feels like ${Math.round(current.apparent_temperature)}°`;
  document.querySelector("#wind-speed").textContent = `${Math.round(current.wind_speed_10m)} km/h`;
  document.querySelector("#humidity").textContent = `${current.relative_humidity_2m}%`;
  document.querySelector("#detail-feels").textContent = `${Math.round(current.apparent_temperature)}°`;
}

form.addEventListener("submit", (event) => {
  event.preventDefault();
  const city = cityInput.value.trim();
  if (city) searchWeather(city);
});

// Load live weather for Hyderabad when the page opens.
searchWeather("Hyderabad");
