import { useEffect, useRef, useState } from 'react';
import { createClient } from '@supabase/supabase-js';
import { Capacitor } from '@capacitor/core';
import { App } from '@capacitor/app';
import { Browser } from '@capacitor/browser';
import { readBackup } from './transfer';
import { currentLocale } from './i18n';

const native = Capacitor.isNativePlatform();
const redirect = native ? 'de.setwright.training://auth/callback' : 'https://ubshf.github.io/setwright-legal/';
const { VITE_SUPABASE_URL: url, VITE_SUPABASE_PUBLISHABLE_KEY: key } = import.meta.env;
export const accountClient = url && key ? createClient(url, key, {
  auth: { flowType: 'pkce', detectSessionInUrl: !native, storageKey: 'satzwerk-auth' },
}) : null;
export const privacyUrl = import.meta.env.VITE_PRIVACY_URL || '';
export const termsUrl = import.meta.env.VITE_TERMS_URL || '';
export const termsVersion = import.meta.env.VITE_TERMS_VERSION || '';
export const accountDeletionRequested = new URLSearchParams(location.search).get('account') === 'delete';

export const appleEnabled = import.meta.env.VITE_APPLE_SIGN_IN === 'true';

export async function enabledProviders(signal) {
  if (!accountClient) return {};
  const endpoint = new URL('/auth/v1/settings', url);
  const response = await fetch(endpoint, { headers: { apikey: key }, signal });
  if (!response.ok) throw Error('Die Anmeldeoptionen konnten nicht geladen werden.');
  return (await response.json()).external ?? {};
}

export async function oauth(provider, acceptedTerms = false) {
  if (acceptedTerms && termsUrl && privacyUrl && termsVersion) {
    localStorage.setItem('setwright-terms-acceptance', JSON.stringify({ version: termsVersion, acceptedAt: new Date().toISOString(), expiresAt: Date.now() + 15 * 60_000 }));
  }
  const { data, error } = await accountClient.auth.signInWithOAuth({
    provider, options: { redirectTo: redirect, skipBrowserRedirect: native },
  });
  if (error) { localStorage.removeItem('setwright-terms-acceptance'); throw error; }
  if (native) await Browser.open({ url: data.url });
}

export async function emailAuth(email, password, register, username) {
  const input = { email, password };
  const { data, error } = register
    ? await accountClient.auth.signUp({ ...input, options: { emailRedirectTo: import.meta.env.VITE_AUTH_EMAIL_REDIRECT_URL || redirect, data: { username: username?.trim().toLowerCase(), ...(termsUrl&&privacyUrl&&termsVersion ? { terms_version: termsVersion, terms_accepted_at: new Date().toISOString() } : {}) } } })
    : await accountClient.auth.signInWithPassword(input);
  if (error?.code === 'invalid_credentials') throw Error('E-Mail oder Passwort ist falsch. Hast du deine E-Mail schon bestätigt?');
  if (error?.code === 'over_email_send_rate_limit') throw Error(currentLocale()==='en-US'
    ? 'The sign-up email service reached its hourly sending limit. Please try again later. To send confirmation emails to other addresses, the project needs custom SMTP.'
    : 'Der Bestätigungsversand hat das stündliche Limit erreicht. Bitte versuche es später erneut. Für andere E-Mail-Adressen muss ein eigener SMTP-Maildienst eingerichtet sein.');
  if (error?.code === 'email_address_not_authorized') throw Error(currentLocale()==='en-US'
    ? 'The default email service cannot send to this address. The project needs custom SMTP for public sign-ups.'
    : 'Der Standard-E-Maildienst darf an diese Adresse nicht senden. Für öffentliche Registrierungen braucht das Projekt einen eigenen SMTP-Maildienst.');
  if (error) throw error;
  return Boolean(data.session);
}

const snapshotOf = data => ({ format: 'satzwerk-backup-v1', data });
const fingerprint = async data => {
  const canonical = JSON.stringify(data, (_, value) =>
    value && typeof value === 'object' && !Array.isArray(value)
      ? Object.fromEntries(Object.keys(value).sort().map(key => [key, value[key]]))
      : value);
  const bytes = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(canonical));
  return Array.from(new Uint8Array(bytes), value => value.toString(16).padStart(2, '0')).join('');
};

export function useAccount(data, restore) {
  const [user, setUser] = useState(null);
  const [username,setUsername]=useState(null);
  const [usernameReady,setUsernameReady]=useState(false);
  const [usernameReadyFor,setUsernameReadyFor]=useState(null);
  const [usernameError,setUsernameError]=useState('');

  async function claimUsername(value) {
    const name=value.trim().toLowerCase();
    if(!/^[a-z0-9_]{3,24}$/.test(name)){
      const message='Nutze 3 bis 24 Buchstaben, Zahlen oder Unterstriche.';
      setUsernameError(message);
      throw Error(message);
    }
    setUsernameError('');
    const table=accountClient.from('setwright_usernames');
    const result=username
      ? await table.update({username:name}).eq('user_id',user.id).select('username').single()
      : await table.insert({user_id:user.id,username:name}).select('username').single();
    const { error }=result;
    if(error?.code==='23505'){
      const message='Der Benutzername ist bereits vergeben.';
      setUsernameError(message);
      throw Error(message);
    }
    if(error){
      const message='Der Benutzername konnte nicht gespeichert werden. Bitte versuche es erneut.';
      setUsernameError(message);
      throw Error(message);
    }
    setUsername(name);
    setUsernameError('');
  }

  useEffect(()=>{
    setUsername(null);
    setUsernameError('');
    setUsernameReadyFor(null);
    if(!user||!accountClient){setUsernameReady(true);return;}
    setUsernameReady(false);
    let active=true;
    const finishLoading=()=>{setUsernameReadyFor(user.id);setUsernameReady(true);};
    async function loadUsername(){
      const table=accountClient.from('setwright_usernames');
      const {data,error}=await table.select('username').eq('user_id',user.id).maybeSingle();
      if(!active)return;
      if(error){setUsernameError('Der Benutzername konnte nicht geladen werden. Bitte versuche es erneut.');finishLoading();return;}
      if(data){setUsername(data.username);finishLoading();return;}
      const requested=user.user_metadata?.username?.trim().toLowerCase();
      if(/^[a-z0-9_]{3,24}$/.test(requested??'')){
        const result=await table.insert({user_id:user.id,username:requested});
        if(!active)return;
        if(!result.error){setUsername(requested);finishLoading();return;}
        setUsernameError(result.error.code==='23505'?'Der Benutzername ist bereits vergeben.':'Der Benutzername konnte nicht gespeichert werden. Bitte wähle ihn erneut.');
      }
      if(active)finishLoading();
    }
    loadUsername().catch(()=>{
      if(active){
        setUsernameError('Der Benutzername konnte nicht geladen werden. Bitte versuche es erneut.');
        finishLoading();
      }
    });
    return ()=>{active=false;};
  },[user?.id]);
  const [status, setStatus] = useState('');
  const [syncedAt, setSyncedAt] = useState(null);
  const [choice, setChoice] = useState(null);
  const [busy, setBusy] = useState(false);
  const current = useRef(data);
  const lock = useRef(false);
  const retry = useRef(false);
  const [generation, refresh] = useState(0);
  current.current = data;

  useEffect(() => {
    if (!accountClient) return;
    const { data: { subscription } } = accountClient.auth.onAuthStateChange((_, session) => {
      setUser(session?.user ?? null);
      if (session?.user && termsUrl && privacyUrl && termsVersion) {
        try {
          const acceptance = JSON.parse(localStorage.getItem('setwright-terms-acceptance') || 'null');
          if (acceptance?.version === termsVersion && acceptance.expiresAt > Date.now()) {
            localStorage.removeItem('setwright-terms-acceptance');
            queueMicrotask(() => accountClient.auth.updateUser({ data: { terms_version: termsVersion, terms_accepted_at: acceptance.acceptedAt } }).catch(() => {}));
          }
        } catch { localStorage.removeItem('setwright-terms-acceptance'); }
      }
    });
    let lastCode;
    const receive = async ({ url }) => {
      if (!url?.startsWith(redirect + '?')) return;
      const code = new URL(url).searchParams.get('code');
      if (!code || code === lastCode) return;
      lastCode = code;
      const { error } = await accountClient.auth.exchangeCodeForSession(code);
      if (error) setStatus(error.message);
      await Browser.close().catch(() => {});
    };
    const listener = native ? App.addListener('appUrlOpen', receive) : null;
    if (native) App.getLaunchUrl().then(value => value && receive(value)).catch(() => {});
    return () => {
      subscription.unsubscribe();
      listener?.then(handle => handle.remove());
    };
  }, []);

  useEffect(() => {
    const reconnect = () => refresh(value => value + 1);
    window.addEventListener('online', reconnect);
    return () => window.removeEventListener('online', reconnect);
  }, []);

  const run = async decision => {
    if (!user || !accountClient) return;
    if (lock.current) { retry.current = true; return; }
    if (!navigator.onLine) { setStatus('Offline · Änderungen bleiben auf diesem Gerät.'); return; }
    lock.current = true;
    setBusy(true);
    const userId = user.id;
    const markerKey = 'satzwerk-sync:' + userId;
    try {
      const marker = JSON.parse(localStorage.getItem(markerKey) || 'null');
      const startedData = current.current;
      const hash = await fingerprint(startedData);
      const table = accountClient.from('satzwerk_backups');
      const { data: remote, error: loadError } = await table.select('revision, updated_at, snapshot')
        .eq('user_id', userId).maybeSingle();
      if (loadError) throw loadError;
      const remoteData = remote ? readBackup(JSON.stringify(remote.snapshot)) : null;
      const remoteHash = remoteData ? await fingerprint(remoteData) : null;
      const remember = (revision, updatedAt, dataHash) => {
        localStorage.setItem(markerKey, JSON.stringify({ revision, hash: dataHash }));
        setSyncedAt(updatedAt);
        setStatus('Cloud-Sicherung aktuell');
        setChoice(null);
      };
      if (remote && remoteHash === hash) {
        remember(remote.revision, remote.updated_at, hash);
        return;
      }
      if (decision && (decision.revision !== (remote?.revision ?? null) || current.current !== startedData)) {
        setChoice({ revision: remote?.revision ?? null, updatedAt: remote?.updated_at });
        setStatus('Der Datenstand hat sich geändert. Bitte erneut auswählen.');
        return;
      }
      const localChanged = hash !== marker?.hash;
      const remoteChanged = (remote?.revision ?? null) !== marker?.revision;
      if (decision?.kind === 'restore' || (!localChanged && remoteChanged && remote)) {
        if (current.current !== startedData) { retry.current = true; return; }
        localStorage.setItem('satzwerk-before-restore:' + userId, JSON.stringify(snapshotOf(startedData)));
        remember(remote.revision, remote.updated_at, remoteHash);
        restore(remoteData);
        return;
      }
      if (!decision && (!marker || remoteChanged)) {
        setChoice({ revision: remote?.revision ?? null, updatedAt: remote?.updated_at });
        setStatus(remote ? 'Wähle, welchen Stand du verwenden möchtest.' : 'Lokale Daten erstmals im Konto sichern?');
        return;
      }
      const revision = crypto.randomUUID();
      const updatedAt = new Date().toISOString();
      const payload = { revision, updated_at: updatedAt, snapshot: snapshotOf(startedData) };
      const result = remote
        ? await table.update(payload).eq('user_id', userId).eq('revision', remote.revision).select('revision').maybeSingle()
        : await table.insert({ ...payload, user_id: userId }).select('revision').single();
      if (result.error?.code === '23505' || (!result.error && !result.data)) {
        setChoice(null);
        retry.current = true;
        return;
      }
      if (result.error) throw result.error;
      remember(revision, updatedAt, hash);
    } catch (error) {
      setStatus('Sicherung ausstehend · ' + (error.message ?? 'Verbindung fehlgeschlagen'));
    } finally {
      lock.current = false;
      setBusy(false);
      if (retry.current) { retry.current = false; refresh(value => value + 1); }
    }
  };

  useEffect(() => {
    setChoice(null);
    setSyncedAt(null);
    setStatus('');
  }, [user?.id]);

  useEffect(() => {
    if (!user) return;
    const timer = setTimeout(() => run(), 700);
    const interval = setInterval(() => fireRetry(), 45000);
    function fireRetry() { if (!choice) refresh(value => value + 1); }
    return () => { clearTimeout(timer); clearInterval(interval); };
  }, [data, user?.id, generation]);

  return {
    user, username, usernameReady, usernameReadyFor, usernameError, claimUsername, status, syncedAt, choice, busy,
    sync: kind => run(kind ? { ...choice, kind } : null),
    deleteAccount: async () => {
      if (!user || lock.current) throw Error('Warte, bis die aktuelle Sicherung abgeschlossen ist.');
      lock.current = true;
      setBusy(true);
      try {
        const mediaBucket=accountClient.storage.from('social-profile-media');
        const {data:profileMedia,error:mediaListError}=await mediaBucket.list(user.id,{limit:1000});
        if(mediaListError)throw mediaListError;
        if(profileMedia?.length){
          const {error:mediaRemoveError}=await mediaBucket.remove(profileMedia.map(file=>`${user.id}/${file.name}`));
          if(mediaRemoveError)throw mediaRemoveError;
        }
        const { data, error } = await accountClient.functions.invoke('delete-setwright-account', {
          body: { confirmation: 'DELETE' },
        });
        if (error || !data?.deleted) throw Error('Das Konto konnte nicht gelöscht werden. Melde dich erneut an und versuche es noch einmal.');
        localStorage.removeItem('satzwerk-sync:' + user.id);
        localStorage.removeItem('satzwerk-before-restore:' + user.id);
        await accountClient.auth.signOut({ scope: 'local' });
        setUser(null);
      } finally {
        lock.current = false;
        setBusy(false);
      }
    },
    signOut: async () => {
      if (lock.current) return;
      const { error } = await accountClient.auth.signOut({ scope: 'local' });
      if (error) setStatus(error.message);
    },
  };
}
