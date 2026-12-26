import { useState,useEffect,useRef } from 'react'
import { useI18n } from '../i18n/I18nContext'
import { latin } from '../i18n/format'
import { parseDate } from '../lib/date'

export default function DateField({value,onChange,min='1000-01-01',max='9999-12-31',...props}) {
  const {num,isRtl}=useI18n()
  const display=iso=>iso?.split('-').reverse().join('/')||''
  const [draft,setDraft]=useState(display(value))
  const ref=useRef(null)
  useEffect(()=>{if(value)setDraft(display(value))},[value])
  useEffect(()=>{
    const iso=draft.split('/').reverse().join('-')
    const valid=(!draft&&!props.required)||(parseDate(iso)&&iso>=min&&iso<=max)
    ref.current.setCustomValidity(valid?'':isRtl?'أدخل تاريخًا صحيحًا بصيغة يوم/شهر/سنة':'Enter a valid date as DD/MM/YYYY')
  },[draft,min,max,props.required,isRtl])
  return <input ref={ref} {...props} data-date="" dir="ltr" type="text" placeholder="DD/MM/YYYY" maxLength={10}
    value={num(draft)} onChange={event=>{
      const raw=latin(event.target.value)
      const iso=raw.split('/').reverse().join('-')
      const valid=parseDate(iso)&&iso>=min&&iso<=max
      setDraft(raw)
      onChange({target:{value:valid?iso:''}})
    }}/>
}
