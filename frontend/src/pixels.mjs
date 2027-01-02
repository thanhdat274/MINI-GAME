// Giới hạn số điểm ảnh của bộ đệm vẽ, giữ kích thước CSS và tọa độ chạm.
export function pixelRatio(w,h,requested,light){
  const budget=light?540000:2073600
  return Math.min(requested,light?1:2,Math.sqrt(budget/Math.max(1,w*h)))
}

// Đổi kích thước và mật độ cùng lúc để không cấp lại bộ đệm hai lần khi xoay máy.
export function resizeSurface(renderer,w,h,requested,light){
  const ratio=pixelRatio(w,h,requested,light)
  const canvas=renderer.domElement
  if(canvas.width===Math.floor(w*ratio) && canvas.height===Math.floor(h*ratio)
    && renderer.getPixelRatio()===ratio && canvas.style.width===w+'px' && canvas.style.height===h+'px')return
  renderer.setDrawingBufferSize(w,h,ratio)
  canvas.style.width=w+'px'
  canvas.style.height=h+'px'
}
