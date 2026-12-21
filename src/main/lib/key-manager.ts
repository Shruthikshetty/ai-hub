import { app, safeStorage } from 'electron'
import crypto from 'node:crypto'
import fs from 'node:fs'
import path from 'node:path'

// constants --------------------------------
const ENC_KEY_FILE = 'encryption.key.enc' // new safe storage encryption
const LEGACY_KEY_FILE = 'encryption.key' // older app key file - stored in plain text still used for migration and non supporting OS

// utils -------------------------------------

/**
 * Atomically writes an encrypted key by staging to a temp file,
 * verifying it decrypts back to the original key, and renaming into place.
 * placed here for rare edge case when the encryption gets corrupt
 */
function writeEncryptedKeyAtomically(encKeyPath: string, plainKey: string): void {
  const tmpPath = `${encKeyPath}.tmp`
  const encryptedKey = safeStorage.encryptString(plainKey)

  try {
    fs.writeFileSync(tmpPath, encryptedKey, { mode: 0o600 }) // Unix file permissions { mode: 0o600 } only the current user can read or write the key file
    if (safeStorage.decryptString(fs.readFileSync(tmpPath)) !== plainKey) {
      throw new Error('Decrypted key verification failed')
    }
    fs.renameSync(tmpPath, encKeyPath)
  } catch (error) {
    fs.rmSync(tmpPath, { force: true })
    throw error
  }
}

/**
 * Loads or creates a encryption key if not exits .
 * using electrons safeStorage
 * to be called in main pr
 */
export function getOrCreateEncryptionKey(): string {
  // if env is provided explicity
  if (process.env.ENCRYPTION_KEY) {
    return process.env.ENCRYPTION_KEY
  }

  // get path
  const userData = app.getPath('userData') // get userdata path
  const encKeyPath = path.join(userData, ENC_KEY_FILE) // get path for new enc file
  const legacyKeyPath = path.join(userData, LEGACY_KEY_FILE) // get path for legacy enc file

  // check if safe storage is available
  const canEncrypt = safeStorage.isEncryptionAvailable()

  // create user data directory if it doesn't exist
  fs.mkdirSync(userData, { recursive: true })

  // if safe storage encryption key exists, never fall through to generate a replacement key
  if (fs.existsSync(encKeyPath)) {
    if (!canEncrypt) {
      throw new Error(
        '[KeyManager] Encrypted key file exists, but OS safeStorage is unavailable. Refusing to generate a replacement key.'
      )
    }
    const encrypted = fs.readFileSync(encKeyPath)
    return safeStorage.decryptString(encrypted)
  }

  // if legacy key exists  then migrate it to the new safe storage encryption
  if (fs.existsSync(legacyKeyPath)) {
    // get the legacy key
    const plainKey = fs.readFileSync(legacyKeyPath, 'utf-8').trim()

    // if we can encrypt then encrypt and save it
    if (canEncrypt && plainKey) {
      try {
        writeEncryptedKeyAtomically(encKeyPath, plainKey)
        fs.unlinkSync(legacyKeyPath)
      } catch (error) {
        console.warn(
          '[KeyManager] Failed to migrate legacy encryption key; keeping existing key:',
          error
        )
      }
    }
    return plainKey // return the encryption key
  }

  // generate a new encryption key 32 bytes
  const generatedKey = crypto.randomBytes(32).toString('hex')

  if (canEncrypt) {
    writeEncryptedKeyAtomically(encKeyPath, generatedKey)
  } else {
    console.warn(
      '[KeyManager] safeStorage encryption unavailable; falling back to file-based key storage.'
    )
    try {
      fs.writeFileSync(legacyKeyPath, generatedKey, { flag: 'wx', mode: 0o600 }) // wx create new if not exist
    } catch (error) {
      // if multiple instances try to create key at same time (RARE)
      if ((error as NodeJS.ErrnoException)?.code === 'EEXIST') {
        console.warn('[KeyManager] Key already exists, using existing key:', legacyKeyPath)
        return fs.readFileSync(legacyKeyPath, 'utf-8').trim()
      }
      throw error
    }
  }

  return generatedKey
}
