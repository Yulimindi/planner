/**
 * 관리자용 비밀번호 재설정
 *
 *   node server/reset-password.ts <아이디> [새 비밀번호]
 *
 * - 새 비밀번호를 생략하면 임시 비밀번호를 만들어 출력한다
 * - 그 사용자의 기존 로그인 세션은 모두 끊긴다
 * - 배포 DB에 적용하려면 TURSO_DATABASE_URL, TURSO_AUTH_TOKEN 을 설정하고 실행
 *   (없으면 로컬 server/data/archive.db 에 적용)
 */
import { randomBytes } from 'node:crypto'
import { findUserByName, setPassword } from './auth.ts'
import { closeDb, DB_URL, isRemote } from './db.ts'

const [username, given] = process.argv.slice(2)

if (!username) {
  console.error('사용법: node server/reset-password.ts <아이디> [새 비밀번호]')
  process.exit(1)
}
if (given !== undefined && (given.length < 6 || given.length > 100)) {
  console.error('비밀번호는 6~100자여야 해요.')
  process.exit(1)
}

// 헷갈리기 쉬운 문자(0/O, 1/l/I)는 뺀 10자리 임시 비밀번호
const ALPHABET = 'abcdefghjkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789'
const tempPassword = () => Array.from(randomBytes(10), (b) => ALPHABET[b % ALPHABET.length]).join('')

try {
  console.log(`DB: ${isRemote ? DB_URL : '로컬 파일'}`)
  const user = await findUserByName(username.trim())
  if (!user) {
    console.error(`'${username}' 아이디를 찾을 수 없어요.`)
    process.exitCode = 1
  } else {
    const password = given ?? tempPassword()
    await setPassword(user.id, password)
    console.log(`'${user.username}' 비밀번호를 재설정했어요. 기존 로그인은 모두 끊겼어요.`)
    if (!given) console.log(`임시 비밀번호: ${password}`)
  }
} finally {
  closeDb()
}
