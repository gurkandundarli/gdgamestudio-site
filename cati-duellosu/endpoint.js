// The GD Games web build shares the live game service with the Android app.
const gdSites=['https://gdgamestudio.com','https://www.gdgamestudio.com'];
const origin=gdSites.includes(location.origin)?'https://cati-duellosu-34.focalcloud64.chatgpt.site':'';
export const apiURL=path=>origin+path;
