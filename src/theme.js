try{var p=JSON.parse(localStorage.getItem('seifcut.prefs.v1')||'null');if(p&&(p.theme==='dark'||p.theme==='light'))document.documentElement.setAttribute('data-user-theme',p.theme);}catch(e){}
