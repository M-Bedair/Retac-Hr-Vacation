import {useRef,useLayoutEffect} from 'react'
import {useI18n} from '../i18n/I18nContext'
import {latin} from '../i18n/format'
export default function NumberField({value,onChange,min=0,max=366,...props}){
  const {num,isRtl}=useI18n()
  const ref=useRef(null)
  useLayoutEffect(()=>{
    const valid=/^\d+$/.test(value)&&Number(value)>=min&&Number(value)<=max
    ref.current?.setCustomValidity(valid||value===''?'':'أدخل عددًا صحيحًا من '+num(min)+' إلى '+num(max))
  },[value,min,max,num])
  if(!isRtl)return <input {...props} data-number="" type="number" min={min} max={max} value={value} onChange={onChange}/>
  return <input {...props} data-number="" ref={ref} type="text" dir="ltr" inputMode="numeric" pattern="[٠-٩0-9]+"
    value={num(value)} onChange={e=>{
      const raw=latin(e.target.value)
      onChange?.({target:{value:raw}})
    }}/>
}
