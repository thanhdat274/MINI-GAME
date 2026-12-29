import {read,save} from './storage'
export function lightMode(){
  const mode=read('cv-quality')
  if(mode==='light'||mode==='full')return mode==='light'
  return navigator.deviceMemory<=4||navigator.hardwareConcurrency<=4
}
export function quality(){return read('cv-quality')||'auto'}
export function setQuality(value){
  save('cv-quality',value)
  document.documentElement.classList.toggle('cv-light',lightMode())
}
document.documentElement.classList.toggle('cv-light',lightMode())
