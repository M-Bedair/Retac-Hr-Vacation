import { collection, doc, serverTimestamp, writeBatch } from 'firebase/firestore'

// A fresh append-only event and its per-document pointer accompany every mutation.
export async function auditedWrite(db, uid, ref, action, fields) {
  const batch = writeBatch(db)
  const entity = ref.parent.id
  const event = doc(collection(db, 'audit'))
  batch.set(event, { entity, target: ref.id, action, actor: uid, at: serverTimestamp() })
  batch.set(doc(db,'auditHeads',entity + '_' + ref.id), {eventId:event.id})
  if (action === 'delete') batch.delete(ref)
  else if (action === 'update') batch.update(ref, fields)
  else batch.set(ref, fields)
  await batch.commit()
  return { ...fields, id:ref.id }
}
