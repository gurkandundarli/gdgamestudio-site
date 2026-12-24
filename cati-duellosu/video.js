// Device-specific drawing preferences never change the server's clock.
export function deviceVideo(){
 let saved;try{saved=JSON.parse(localStorage.getItem('sr.video'))}catch{}
 return {quality:[0,1,2,3].includes(saved?.quality)?saved.quality:2,
  fps:[30,60,90,120].includes(saved?.fps)?saved.fps:60,show:!!saved?.show,intro:saved?.intro!==false};
}
export function storeVideo(settings){try{localStorage.setItem('sr.video',JSON.stringify(settings))}catch{}}
