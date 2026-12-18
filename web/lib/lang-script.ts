// The saved language, applied to <html> before paint so a Hindi reader never
// sees English first. Kept apart from lang.ts so the server layout can use it.
export const langScript = `try{if(localStorage.getItem("lang")==="hi"){var r=document.documentElement;r.dataset.lang="hi";r.lang="hi"}}catch(e){}`;
