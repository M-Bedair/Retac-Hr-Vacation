import { departmentName } from '../i18n/format'
import NumberField from '../components/NumberField'
import { useState } from 'react'
import { useApp } from '../state/AppContext'
import { useI18n } from '../i18n/I18nContext'
import { policyFor, weeklyRestAllowance, ANNUAL_BASE_DAYS, ANNUAL_SENIOR_DAYS } from '../lib/leaveRules'
import { formatDate } from '../lib/date'
import Card from './Card'
import DeleteAction from './DeleteAction'

export function Accounts({run,saving}) {
  const {accounts,employees,linkAccount,revokeAccount}=useApp()
  const {isRtl:ar,t}=useI18n()
  const [uid,setUid]=useState('')
  const [employeeId,choose]=useState('')
  const [role,setRole]=useState('profile')
  const labels={profile:ar?'ملفي فقط':'My profile only',history:ar?'ملفي وإجازاتي وملاحظاتها':'My profile, leaves and notes'}
  return <Card>
    <h2 className="font-bold">{t('settings.tabRoles')}</h2>
    <p>{ar?'أنشئ الحساب وتحقق من هوية صاحبه في Firebase Console، ثم اربط معرّفه بالموظف. الصلاحيات للقراءة فقط.':'Create and verify the account in Firebase Console first. Link its UID to the employee for read-only access.'}</p>
    <form className="my-4 grid gap-3" onSubmit={e=>{e.preventDefault();run(async()=>{
      await linkAccount(uid,{employeeId,role});setUid('');choose('')
    })}}>
      <label>Firebase UID<input dir="ltr" required pattern="[A-Za-z0-9_\-]+" maxLength={128} className="input" value={uid} onChange={e=>setUid(e.target.value.trim())}/></label>
      <label>{t('leaves.employee')}<select required className="input" value={employeeId} onChange={e=>choose(e.target.value)}>
        <option value="">{t('leaves.selectEmployee')}</option>
        {employees.map(e=><option key={e.id} value={e.id}>{e.code} · {e.name}</option>)}
      </select></label>
      <label>{t('settings.roleName')}<select className="input" value={role} onChange={e=>setRole(e.target.value)}>
        {Object.entries(labels).map(([id,name])=><option key={id} value={id}>{name}</option>)}
      </select></label>
      <button disabled={saving} className="btn-primary">{accounts.some(a=>a.id===uid)?(ar?'تحديث الربط':'Update link'):(ar?'ربط الحساب':'Link account')}</button>
    </form>
    {accounts.map(a=><div className="flex flex-wrap items-center gap-3 border-t border-line py-3" key={a.id}>
      <bdi className="break-all">{a.id}</bdi><strong>{employees.find(e=>e.id===a.employeeId)?.name}</strong>
      <span>{labels[a.role]}</span>
      <button className="btn-ghost" onClick={()=>{setUid(a.id);choose(a.employeeId);setRole(a.role)}}>{ar?'تعديل':'Edit'}</button>
      <DeleteAction disabled={saving} title={ar?'إلغاء الربط':'Revoke link'} item={a.id} onDelete={()=>run(()=>revokeAccount(a.id))}/>
    </div>)}
  </Card>
}

export function PersonalView(){
  const {employees:[e],leaves,signOut,role}=useApp()
  const {locale,t}=useI18n()
  return <main className="mx-auto max-w-xl space-y-4 p-4">
    <button className="btn-ghost" onClick={signOut}>{t('nav.signOut')}</button>
    <Card><h1 className="font-bold">{e.name}</h1>{e.code} · {e.jobTitle} · {departmentName(e.department)}</Card>
    {role==='history' && <Card><h2>{t('nav.leaves')}</h2>{leaves.map(l=><p className="my-3 break-words" key={l.id}>{t('leaveTypes.'+l.type)} {formatDate(l.from,{locale})} – {formatDate(l.to,{locale})} · {l.note}</p>)}</Card>}
  </main>
}

export function Audit(){
  const {audit}=useApp()
  const {isRtl:ar,locale,t}=useI18n()
  const names={create:'إنشاء',update:'تعديل',delete:'حذف',employees:'الموظفون',leaves:'الإجازات',departments:'الأقسام',roles:'الأدوار',settings:'الإعدادات',accounts:'الحسابات',credits:'التعويضات',policies:'القواعد'}
  return <Card><h2 className="font-bold">{t('settings.audit')}</h2>
    <p>{ar?'آخر ١٠٠ عملية، مع معرّف المنفذ والسجل':'Latest 100 events with actor and record IDs'}</p>
    {audit.map(a=><div className="break-all border-t border-line py-3" key={a.id}>
      <b>{ar?names[a.action]:a.action} · {ar?names[a.entity]:a.entity}</b> · {a.at?.toDate?.().toLocaleString(ar?'ar-EG':'en-GB')}
      <p>{ar?'المنفذ':'Actor'} <bdi>{a.actor}</bdi> · {ar?'السجل':'Record'} <bdi>{a.target}</bdi></p>
    </div>)}
  </Card>
}

export function Policy({saving,run}){
  const {settings,savePolicy}=useApp()
  const {isRtl:ar,t,num}=useI18n()
  const current=new Date().getFullYear()
  const [year,setYear]=useState(String(current))
  const [draft,setDraft]=useState({})
  const [saved,mark]=useState(false)
  const policy=policyFor(settings,year)
  const values={annual:policy?.annual??ANNUAL_BASE_DAYS,senior:policy?.senior??ANNUAL_SENIOR_DAYS,weekly:weeklyRestAllowance(settings,null,year),...draft}
  const labels={annual:'ruleAnnualFirst',senior:'ruleAnnualSenior',weekly:'ruleWeekly'}
  return <Card><h2 className="font-bold">{t('settings.leaveRules')}</h2>
    <p>{ar?'تطبق من السنة المحددة حتى استبدالها، مع حفظ الأرصدة المخصصة.':'Effective from the selected year until superseded. Individual overrides take priority.'}</p>
    <form className="grid gap-3" onSubmit={e=>{e.preventDefault();run(async()=>{
      await savePolicy(year,Object.fromEntries(Object.entries(values).map(([k,v])=>[k,Number(v)])));mark(true)
    })}}>
      <label>{ar?'سنة التطبيق':'Effective year'}<NumberField className="input"  required min={current} max="9999" value={year} onChange={e=>{setYear(e.target.value);setDraft({});mark(false)}}/></label>
      {Object.keys(labels).map(k=><label key={k}>{t('settings.'+labels[k])}<NumberField className="input" required  min="0" max="366" value={values[k]} onChange={e=>{setDraft({...draft,[k]:e.target.value});mark(false)}}/></label>)}
      <button className="btn-primary" disabled={saving}>{t('settings.saveRules')}</button>
      {saved&&<p role="status">{t('settings.rulesSaved')}</p>}
    </form>
    {settings.policies.map(p=><p key={p.id}>{num(p.id)} · {num(p.annual)} / {num(p.senior)} + {num(p.weekly)}</p>)}
  </Card>
}
