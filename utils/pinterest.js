// Pinterest image search: Pinterest ki apni website wali search (koi API key ya third-party server nahi).
// searchPinterest("cute cat", 10) -> ["https://i.pinimg.com/originals/...jpg", ...]
const axios = require("axios");

const UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36";

async function searchPinterest(query, limit = 25) {
	const data = JSON.stringify({ options: { query, scope: "pins", page_size: Math.min(Math.max(limit, 10), 50) }, context: {} });
	const url = "https://www.pinterest.com/resource/BaseSearchResource/get/"
		+ "?source_url=" + encodeURIComponent("/search/pins/?q=" + query)
		+ "&data=" + encodeURIComponent(data);
	const res = await axios.get(url, {
		timeout: 20000,
		headers: {
			"user-agent": UA,
			"accept": "application/json",
			"x-requested-with": "XMLHttpRequest",
			"x-pinterest-pws-handler": "www/search/[scope].js"
		}
	});
	const results = (((res.data || {}).resource_response || {}).data || {}).results || [];
	const urls = [];
	for (const pin of results) {
		const im = pin && pin.images;
		const best = im && (im.orig || im["736x"] || im["474x"]);
		if (best && best.url && !urls.includes(best.url)) urls.push(best.url);
	}
	return urls;
}

async function downloadImage(url) {
	const res = await axios.get(url, { responseType: "arraybuffer", timeout: 20000, headers: { "user-agent": UA } });
	return Buffer.from(res.data);
}

module.exports = { searchPinterest, downloadImage };
