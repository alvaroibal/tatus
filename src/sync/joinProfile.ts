import { db } from '../db/db'

// appConfig no se sincroniza (es de cada móvil): tras unirse hay que decirle a
// este móvil qué perfil abrir, o la app mandaría a la Bienvenida.

/** uids de los perfiles que ya había en este móvil antes de unirse. */
export async function localProfileUids(): Promise<Set<string | undefined>> {
  return new Set((await db.profiles.toArray()).map(p => p.uid))
}

/**
 * Fija appConfig.activeProfileId al primer perfil recibido (el de menor id que no
 * estaba antes). Devuelve su id, o null si aún no ha llegado ninguno.
 */
export async function activateReceivedProfile(before: Set<string | undefined>): Promise<number | null> {
  return db.transaction('rw', db.profiles, db.appConfig, async () => {
    const profiles = await db.profiles.orderBy('id').toArray()
    const received = profiles.find(p => !before.has(p.uid)) ?? profiles[0]
    if (received?.id === undefined) return null
    const config = await db.appConfig.get(1)
    if (config) await db.appConfig.update(1, { activeProfileId: received.id })
    else await db.appConfig.put({ id: 1, activeProfileId: received.id })
    return received.id
  })
}
