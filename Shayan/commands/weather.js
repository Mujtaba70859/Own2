module.exports.config = {
	name: "weather",
	version: "1.0.1",
	hasPermssion: 0,
	credits: "𝐒𝐡𝐚𝐲𝐚𝐧 𝐁𝐮𝐓𝐭",
	description: "See weather information in the area",
	commandCategory: "other",
	usages: "[Location]",
	cooldowns: 5,
	dependencies: {
		"moment-timezone": "",
		"request": ""
	},
	envConfig: {
		"OPEN_WEATHER": "b7f1db5959a1f5b2a079912b03f0cd96"
	}
};

module.exports.languages = {

	"en": {
		"locationNotExist": "Can't find %1.",
		"returnResult": "🌡 Temp: %1℃\n🌡 Feels like: %2℃\n☁️ Sky: %3\n💦 Humidity: %4%\n💨 Wind speed: %5km/h\n🌅 Sun rises: %6\n🌄 Sun sets: %7"
	}
}

module.exports.run = async ({ api, event, args, getText }) => {
	const request = global.nodemodule["request"];
	const moment = global.nodemodule["moment-timezone"];
	const { threadID, messageID } = event;

	var city = args.join(" ").trim();
	if (city.length == 0) return api.sendMessage("🌦 Please mention a city with the command.\nExample: " + (global.config.PREFIX || "#") + "weather Lahore", threadID, messageID);
	const key = (global.configModule[this.config.name] || {}).OPEN_WEATHER || this.config.envConfig.OPEN_WEATHER;
	return request(encodeURI("https://api.openweathermap.org/data/2.5/weather?q=" + city + "&appid=" + key + "&units=metric&lang=" + (global.config.language || "en")), (err, response, body) => {
		if (err) return api.sendMessage("⚠️ Weather service se connect nahi ho saka, thori der baad try karein.", threadID, messageID);
		let weatherData;
		try { weatherData = JSON.parse(body); } catch (e) { return api.sendMessage("⚠️ Weather service ka jawab samajh nahi aaya.", threadID, messageID); }
		if (weatherData.cod != 200) return api.sendMessage(getText("locationNotExist", city), threadID, messageID);
		var sunrise_date = moment.unix(weatherData.sys.sunrise).tz("Asia/Karachi");
		var sunset_date = moment.unix(weatherData.sys.sunset).tz("Asia/Karachi");
		var windKmh = Math.round(weatherData.wind.speed * 3.6 * 10) / 10; // API m/s deta hai
		return api.sendMessage("📍 " + weatherData.name + "\n" + getText("returnResult", weatherData.main.temp, weatherData.main.feels_like, weatherData.weather[0].description, weatherData.main.humidity, windKmh, sunrise_date.format('HH:mm:ss'), sunset_date.format('HH:mm:ss')), threadID, messageID);
	});
}