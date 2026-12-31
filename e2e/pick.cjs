// Chọn một mục trong ô chọn GameSelect. at là chỗ chứa ô chọn, label là chữ của mục hoặc số thứ tự.
module.exports=async(page,at,label)=>{
  const button=page.locator(at).first()
  await button.click()
  const options=page.locator('.gs-menu [role=option]')
  await (typeof label==='number'?options.nth(label):options.filter({hasText:label}).first()).click()
}
