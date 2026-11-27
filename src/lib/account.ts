import * as SecureStore from 'expo-secure-store';

export type Account = {
  pbx: string;
  extension: string;
  name: string;
  auth_id: string;
  password: string;
  host: string;
  fqdn: string;
  ports: { udp: number; tcp: number; tls: number };
  voicemail: string;
  device_token: string;
  app_login_url: string;
  softphone_url: string;
  logout_url: string;
};

/** Liste des comptes (JSON) dans le trousseau sécurisé. */
export const ACCOUNTS_KEY = 'callikoe.accounts';
/** Identifiant du compte actif. */
export const ACTIVE_KEY = 'callikoe.active';
/** Ancienne clé (v0.1 mono-compte), migrée automatiquement. */
const LEGACY_ACCOUNT_KEY = 'callikoe.account';

export type AccountsState = { accounts: Account[]; activeId: string | null };

/** Identifiant unique d'un compte : `201@test-greg.callikoe.fr`. */
export function accountId(account: Pick<Account, 'extension' | 'host'>): string {
  return `${account.extension}@${account.host}`;
}

function isAccount(v: unknown): v is Account {
  if (!v || typeof v !== 'object') return false;
  const a = v as Record<string, unknown>;
  return (
    typeof a.extension === 'string' &&
    typeof a.host === 'string' &&
    typeof a.device_token === 'string' &&
    typeof a.app_login_url === 'string'
  );
}

/** Ajoute le compte, ou remplace celui qui a le même identifiant (QR rescanné). */
export function upsertAccount(accounts: Account[], account: Account): Account[] {
  const id = accountId(account);
  const idx = accounts.findIndex((a) => accountId(a) === id);
  if (idx < 0) return [...accounts, account];
  const next = accounts.slice();
  next[idx] = account;
  return next;
}

export function removeAccountById(accounts: Account[], id: string): Account[] {
  return accounts.filter((a) => accountId(a) !== id);
}

/** Retourne un identifiant actif valide (le premier compte si l'actif n'existe plus). */
export function resolveActiveId(accounts: Account[], activeId: string | null): string | null {
  if (activeId && accounts.some((a) => accountId(a) === activeId)) return activeId;
  return accounts.length ? accountId(accounts[0]) : null;
}

export async function loadAccounts(): Promise<AccountsState> {
  let accounts: Account[] = [];
  let activeId: string | null = null;
  try {
    const raw = await SecureStore.getItemAsync(ACCOUNTS_KEY);
    const parsed: unknown = raw ? JSON.parse(raw) : [];
    if (Array.isArray(parsed)) accounts = parsed.filter(isAccount);
    activeId = await SecureStore.getItemAsync(ACTIVE_KEY);
  } catch {
    accounts = [];
  }
  if (!accounts.length) {
    try {
      const legacy = await SecureStore.getItemAsync(LEGACY_ACCOUNT_KEY);
      const acc: unknown = legacy ? JSON.parse(legacy) : null;
      if (isAccount(acc)) {
        accounts = [acc];
        activeId = accountId(acc);
        await saveAccounts({ accounts, activeId });
        await SecureStore.deleteItemAsync(LEGACY_ACCOUNT_KEY);
      }
    } catch {
      // pas d'ancien compte
    }
  }
  return { accounts, activeId: resolveActiveId(accounts, activeId) };
}

export async function saveAccounts({ accounts, activeId }: AccountsState): Promise<void> {
  if (!accounts.length) {
    await SecureStore.deleteItemAsync(ACCOUNTS_KEY);
    await SecureStore.deleteItemAsync(ACTIVE_KEY);
    return;
  }
  await SecureStore.setItemAsync(ACCOUNTS_KEY, JSON.stringify(accounts));
  const active = resolveActiveId(accounts, activeId);
  if (active) await SecureStore.setItemAsync(ACTIVE_KEY, active);
}

/** Prévient le PBX que ce téléphone n'utilise plus le compte (les erreurs réseau sont ignorées). */
export async function logoutDevice(account: Account, timeoutMs = 8000): Promise<void> {
  if (!account.logout_url) return;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    await fetch(account.logout_url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({ device_token: account.device_token }),
      signal: controller.signal,
    });
  } catch {
    // Ignoré : le compte est quand même supprimé du téléphone.
  } finally {
    clearTimeout(timer);
  }
}

/** Initiales pour l'avatar : « Marie Dupont » → « MD ». */
export function initials(account: Pick<Account, 'name' | 'extension'>): string {
  const words = account.name.trim().split(/\s+/).filter(Boolean);
  if (!words.length) return account.extension.slice(0, 3);
  const letters = words.length === 1 ? words[0].slice(0, 2) : words[0][0] + words[words.length - 1][0];
  return letters.toUpperCase();
}

// ---------------------------------------------------------------- Comptes déjà utilisés sur ce téléphone
/** Compte déconnecté gardé pour s'y reconnecter sans QR code (linked = le PBX garde le lien avec ce téléphone) */
export type PastAccount = Account & { linked: boolean; left_at: string };
export const PAST_KEY = 'callikoe.past';
/** Déconnexions à redire au PBX (réseau coupé au moment où on s'est déconnecté) */
export const PENDING_KEY = 'callikoe.pending';
export type PendingOp = { kind: 'pause' | 'logout'; id: string; url: string; device_token: string; tries: number };

const readJson = async <T,>(key: string, fallback: T): Promise<T> => {
  try { const raw = await SecureStore.getItemAsync(key); return raw ? (JSON.parse(raw) as T) : fallback; } catch { return fallback; }
};
const writeJson = async (key: string, v: unknown[]) => {
  try { if (v.length) await SecureStore.setItemAsync(key, JSON.stringify(v)); else await SecureStore.deleteItemAsync(key); } catch { /* trousseau indisponible */ }
};
export async function loadPast(): Promise<PastAccount[]> {
  const list = await readJson<unknown[]>(PAST_KEY, []);
  return (Array.isArray(list) ? list : []).filter(isAccount).map((a) => a as PastAccount);
}
export const savePast = (list: PastAccount[]) => writeJson(PAST_KEY, list.slice(0, 20));
/** Ajoute ou remplace un compte déjà utilisé (le plus récent en premier) */
export function upsertPast(list: PastAccount[], acc: PastAccount): PastAccount[] {
  return [acc, ...list.filter((a) => accountId(a) !== accountId(acc))];
}

/** Adresse d'une commande de l'appli sur le PBX du compte (…/app/logout → …/app/pause) */
export const appUrl = (account: Pick<Account, 'logout_url'>, path: 'pause' | 'logout') => account.logout_url ? account.logout_url.replace(/\/app\/logout$/, `/app/${path}`) : '';

/** Envoie une commande au PBX : ok, ancien PBX (adresse inconnue), ou réseau coupé */
async function postApp(url: string, device_token: string, timeoutMs = 8000): Promise<'ok' | 'old' | 'offline'> {
  if (!url) return 'old';
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const r = await fetch(url, {
      method: 'POST', signal: controller.signal,
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({ device_token }),
    });
    return r.status === 404 ? 'old' : r.ok || r.status === 401 ? 'ok' : 'offline';
  } catch { return 'offline'; } finally { clearTimeout(timer); }
}

async function queue(op: Omit<PendingOp, 'tries'>) {
  const list = (await readJson<PendingOp[]>(PENDING_KEY, [])).filter((o) => !(o.id === op.id && o.url === op.url));
  await writeJson(PENDING_KEY, [...list, { ...op, tries: 0 }].slice(-30));
}

/**
 * Se déconnecter d'un compte : le PBX ne fait plus sonner ce téléphone, le lien est gardé (reconnexion sans QR code).
 * Ancien PBX (sans « pause ») : on retire le lien complètement (il faudra rescanner le QR code). Réseau coupé : réessayé plus tard.
 */
export async function pauseDevice(account: Account): Promise<{ linked: boolean }> {
  const r = await postApp(appUrl(account, 'pause'), account.device_token);
  if (r === 'ok') return { linked: true };
  if (r === 'old') { await logoutDevice(account); return { linked: false }; }
  await queue({ kind: 'pause', id: accountId(account), url: appUrl(account, 'pause'), device_token: account.device_token });
  return { linked: true };
}
/** Oublier un compte : le lien avec le PBX est retiré (réessayé plus tard si le réseau est coupé) */
export async function forgetDevice(account: Account): Promise<void> {
  const r = await postApp(account.logout_url, account.device_token);
  if (r === 'offline') await queue({ kind: 'logout', id: accountId(account), url: account.logout_url, device_token: account.device_token });
}
/** Redit au PBX les déconnexions qui n'avaient pas abouti (au démarrage, au retour au premier plan, à un appel inattendu) */
export async function flushPending(skip: (id: string) => boolean = () => false): Promise<void> {
  const list = await readJson<PendingOp[]>(PENDING_KEY, []);
  if (!list.length) return;
  const rest: PendingOp[] = [];
  for (const op of list) {
    if (skip(op.id)) continue;   // compte reconnecté depuis : rien à redire
    const r = await postApp(op.url, op.device_token);
    if (r === 'offline' && op.tries < 50) rest.push({ ...op, tries: op.tries + 1 });
  }
  await writeJson(PENDING_KEY, rest);
}
