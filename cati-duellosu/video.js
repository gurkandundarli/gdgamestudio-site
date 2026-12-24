// Device-specific drawing preferences never change the server's clock.
export function deviceVideo(){
 let saved;try{saved=JSON.parse(localStorage.getItem('sr.video'))}catch{}
 return {quality:[0,1,2,3,4].includes(saved?.quality)?saved.quality:autoQuality(),
  fps:[30,60,90,120].includes(saved?.fps)?saved.fps:60,show:!!saved?.show,intro:saved?.intro!==false};
}
export function storeVideo(settings){try{localStorage.setItem('sr.video',JSON.stringify(settings))}catch{}}

// Choose a conservative first-run resolution. Manual choices always take priority.
export function autoQuality(hw=globalThis.navigator){
 const cores=hw?.hardwareConcurrency||0,mem=hw?.deviceMemory||0;
 if(hw?.connection?.saveData||mem&&mem<=2||cores&&cores<=2)return 0;
 if(mem&&mem<=4||cores&&cores<=4)return 1;
 return 2;
}
