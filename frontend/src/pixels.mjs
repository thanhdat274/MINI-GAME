// Giới hạn số điểm ảnh của bộ đệm vẽ, giữ kích thước CSS và tọa độ chạm.
export function pixelRatio(w,h,requested,light){
  const budget=light?540000:2073600
  return Math.min(requested,light?1:2,Math.sqrt(budget/Math.max(1,w*h)))
}
