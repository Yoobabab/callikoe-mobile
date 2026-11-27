#!/usr/bin/env node
/**
 * Ouvre la dernière version iPhone aux testeurs internes TestFlight, sans passer par App Store Connect :
 *  1. attend qu'Apple ait fini de la traiter (jusqu'à MAX_WAIT minutes) ;
 *  2. répond au chiffrement avec la déclaration déjà faite pour les versions précédentes (algorithmes standard) ;
 *  3. groupes internes : « distribution automatique » activée (chaque nouvelle version y arrive toute seule).
 * Clé App Store Connect : variables ASC_P8 (chemin du .p8), ASC_KEY_ID, ASC_ISSUER_ID (secrets GitHub, jamais dans le dépôt).
 */
import crypto from 'node:crypto';
import fs from 'node:fs';

const APP_ID = '6835084417';
const MAX_WAIT = Number(process.env.MAX_WAIT || 25);
const key = fs.readFileSync(process.env.ASC_P8, 'utf8');
const b64 = (o) => Buffer.from(typeof o === 'string' ? o : JSON.stringify(o)).toString('base64url');
function token() {
  const now = Math.floor(Date.now() / 1000);
  const head = b64({ alg: 'ES256', kid: process.env.ASC_KEY_ID, typ: 'JWT' });
  const body = b64({ iss: process.env.ASC_ISSUER_ID, iat: now, exp: now + 15 * 60, aud: 'appstoreconnect-v1' });
  const sig = crypto.sign('sha256', Buffer.from(`${head}.${body}`), { key, dsaEncoding: 'ieee-p1363' }).toString('base64url');
  return `${head}.${body}.${sig}`;
}
async function asc(method, path, data) {
  const r = await fetch(`https://api.appstoreconnect.apple.com${path}`, {
    method, headers: { authorization: `Bearer ${token()}`, 'content-type': 'application/json' }, body: data ? JSON.stringify({ data }) : undefined,
  });
  const text = await r.text();
  if (!r.ok) throw new Error(`${method} ${path} → ${r.status} ${text.slice(0, 500)}`);
  return text ? JSON.parse(text) : {};
}
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// 1. Dernière version envoyée, traitée par Apple
let build;
for (let i = 0; ; i++) {
  const { data } = await asc('GET', `/v1/builds?filter[app]=${APP_ID}&sort=-uploadedDate&limit=1`);
  build = data[0];
  if (!build) throw new Error('Aucune version sur App Store Connect');
  const st = build.attributes.processingState;
  console.log(`Version ${build.attributes.version} : ${st}`);
  const want = process.env.WANT_BUILD;
  if (want && build.attributes.version !== want) {
    if (i >= MAX_WAIT * 2) throw new Error(`Version ${want} pas encore reçue par Apple`);
    await sleep(30_000); continue;
  }
  if (st === 'VALID') break;
  if (st === 'FAILED' || st === 'INVALID') throw new Error(`Apple a refusé la version (${st})`);
  if (i >= MAX_WAIT * 2) throw new Error('Apple traite encore la version : relancer plus tard');
  await sleep(30_000);
}

// 2. Chiffrement : même déclaration que les versions précédentes
if (build.attributes.usesNonExemptEncryption == null) {
  const { data: decls } = await asc('GET', `/v1/appEncryptionDeclarations?filter[app]=${APP_ID}&limit=20`);
  const decl = decls.find((d) => d.attributes.appEncryptionDeclarationState === 'APPROVED') || decls[0];
  if (decl) {
    await asc('PATCH', `/v1/builds/${build.id}/relationships/appEncryptionDeclaration`, { type: 'appEncryptionDeclarations', id: decl.id }).catch((e) => console.log(`Déclaration non liée : ${e.message}`));
  }
  await asc('PATCH', `/v1/builds/${build.id}`, { type: 'builds', id: build.id, attributes: { usesNonExemptEncryption: !!decl } });
  console.log(`Chiffrement : répondu (${decl ? 'algorithmes standard, déclaration existante' : 'pas de chiffrement soumis à déclaration'})`);
} else console.log('Chiffrement : déjà répondu');

// 3. Groupes internes : distribution automatique, et la version ajoutée
const { data: groups } = await asc('GET', `/v1/betaGroups?filter[app]=${APP_ID}&limit=50`);
for (const g of groups.filter((x) => x.attributes.isInternalGroup)) {
  if (!g.attributes.hasAccessToAllBuilds) {
    await asc('PATCH', `/v1/betaGroups/${g.id}`, { type: 'betaGroups', id: g.id, attributes: { hasAccessToAllBuilds: true } })
      .then(() => console.log(`Groupe interne « ${g.attributes.name} » : distribution automatique activée`))
      .catch(async (e) => {
        console.log(`Distribution automatique impossible (${e.message.slice(0, 120)}) : ajout de la version au groupe`);
        await asc('POST', `/v1/betaGroups/${g.id}/relationships/builds`, [{ type: 'builds', id: build.id }]);
      });
  } else console.log(`Groupe interne « ${g.attributes.name} » : reçoit déjà toutes les versions`);
}
console.log(`Version ${build.attributes.version} disponible pour les testeurs internes`);
