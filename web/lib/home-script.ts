// The site has one public address. Anyone who opens the host's own address
// is sent to it, on the same page.
export const HOME_HOST = "basera.aman-raj.me";

export const homeScript = `(function(){var l=location;if(/\\.onrender\\.com$/.test(l.hostname)){l.replace("https://${HOME_HOST}"+l.pathname+l.search+l.hash)}})();`;
