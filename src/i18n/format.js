export const digits = (v, locale) => locale === 'ar' ? String(v).replace(/[0-9]/g, n => '٠١٢٣٤٥٦٧٨٩'[n]) : String(v)
export const latin = v => v.replace(/[٠-٩]/g, n => '٠١٢٣٤٥٦٧٨٩'.indexOf(n))
export const departmentName = name => name?.trim() === 'اللإدارة الماليه' ? 'الإدارة المالية' : name
const forms = {
  أيام: ['يوم','يومان','أيام','يومًا'],
  سنوات: ['سنة','سنتان','سنوات','سنة'],
  أشخاص: ['شخص','شخصان','أشخاص','شخصًا'],
  موظفون: ['موظف','موظفان','موظفين','موظفًا'],
  أقسام: ['قسم','قسمان','أقسام','قسمًا'],
  سجلات: ['سجل','سجلان','سجلات','سجلًا'],
  أدوار: ['دور','دوران','أدوار','دورًا'],
}
const plurals = new Intl.PluralRules('ar')
export function quantity(value, noun='أيام') {
  const [one,two,few,many] = forms[noun]
  const n = Number(value)
  if (n === 1) return one + (noun === 'سنوات' ? ' واحدة' : ' واحد')
  if (n === 2) return two
  return digits(n, 'ar') + ' ' + ({few,many}[plurals.select(n)] || one)
}
export function localTemplate(raw, vars, locale) {
  if (locale !== 'ar') return raw
  return digits(raw,'ar').replace(/\{(\w+)\} (أيام|سنوات|أشخاص|موظفون|أقسام|سجلات|أدوار|سجل|سنة|يومًا|يوم|\{unit\})(?![ء-ي])/g,
    (s,key,noun) => vars?.[key] == null ? s : quantity(vars[key],({سجل:'سجلات',سنة:'سنوات',يوم:'أيام','يومًا':'أيام','{unit}':'أيام'})[noun]||noun))
}
