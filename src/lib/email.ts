const EMAIL_LOCAL_PART = /^[a-zA-Z0-9._%+-]+$/
const EMAIL_DOMAIN = /^[a-zA-Z0-9-]+(?:\.[a-zA-Z0-9-]+)*$/

/** Common and country-code TLDs — blocks obvious typos like .cowddm */
const COMMON_TLDS = new Set([
  'com',
  'org',
  'net',
  'edu',
  'gov',
  'mil',
  'int',
  'io',
  'co',
  'uk',
  'us',
  'ca',
  'au',
  'in',
  'de',
  'fr',
  'es',
  'it',
  'nl',
  'br',
  'mx',
  'jp',
  'kr',
  'cn',
  'ru',
  'za',
  'nz',
  'sg',
  'hk',
  'ae',
  'ch',
  'se',
  'no',
  'fi',
  'dk',
  'pl',
  'pt',
  'ie',
  'at',
  'be',
  'cz',
  'gr',
  'il',
  'my',
  'ph',
  'th',
  'vn',
  'id',
  'pk',
  'bd',
  'ng',
  'ke',
  'eg',
  'app',
  'dev',
  'me',
  'info',
  'biz',
  'xyz',
  'tech',
  'online',
  'store',
  'live',
  'pro',
  'cloud',
  'email',
  'ai',
  'tv',
  'cc',
  'ws',
  'name',
  'mobi',
  'asia',
  'jobs',
  'travel',
  'museum',
  'coop',
  'aero',
])

function isValidTld(tld: string): boolean {
  const lower = tld.toLowerCase()
  return COMMON_TLDS.has(lower) || /^[a-z]{2}$/.test(lower)
}

export function getEmailError(email: string): string | null {
  const trimmed = email.trim()
  if (!trimmed) return 'Email is required'

  const atIndex = trimmed.indexOf('@')
  if (atIndex <= 0) {
    return 'Enter an address like you@example.com'
  }

  const local = trimmed.slice(0, atIndex)
  const domain = trimmed.slice(atIndex + 1)

  if (!local || !EMAIL_LOCAL_PART.test(local)) {
    return 'The part before @ contains invalid characters'
  }

  if (!domain) {
    return 'Enter a domain after @ (e.g. example.com)'
  }

  if (!domain.includes('.')) {
    return 'Email must include a domain extension like .com or .org'
  }

  if (!EMAIL_DOMAIN.test(domain)) {
    return 'Enter a valid domain (e.g. example.com)'
  }

  const tld = domain.split('.').pop()
  if (!tld || !/^[a-zA-Z]{2,63}$/.test(tld)) {
    return 'Use a valid domain extension like .com, .org, or .io'
  }

  if (!isValidTld(tld)) {
    return 'Check the domain extension — use .com, .org, .io, or similar'
  }

  return null
}

export function isEmailValid(email: string): boolean {
  return getEmailError(email) === null
}
