import React,{useState} from 'react'
import SegmentedControl from '../../ui/SegmentedControl'
// Máy tính hiện đủ các phần cạnh nhau; điện thoại xem từng phần bằng thanh chọn.
export default function Views({label,names,children}){
 const [on,show]=useState(0)
 return <>
 <SegmentedControl className="tw-tabs tw-pick" size="sm" fullWidth ariaLabel={label} value={on} onChange={show} options={names.map((v,k)=>[k,v])}/>
 <div className="tw-views">{React.Children.toArray(children).map((v,k)=><section key={k} className={k===on?'tw-on':''}>{v}</section>)}</div>
 </>
}
