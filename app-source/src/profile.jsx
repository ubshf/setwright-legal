import { Capacitor, registerPlugin } from '@capacitor/core';
import React, { useEffect, useRef, useState } from 'react';
import { Pencil, Settings, UserRound, X } from 'lucide-react';
import { accountClient, accountDeletionRequested, appleEnabled, emailAuth, enabledProviders, oauth, privacyUrl, termsUrl, termsVersion } from './account';
import { BottomSheet } from './sheet';
import { downloadBackup } from './transfer';
import { currentLocale } from './i18n';

const banners = [
  ['fjord', 'Fjord'],
  ['amber', 'Bernstein'],
  ['violet', 'Violett'],
  ['forest', 'Wald'],
];

export function Avatar({ profile }) {
  const [staticAvatar,setStaticAvatar]=useState(null);
  const source=profile?.avatar||'';
  const animated=/^data:image\/gif/i.test(source)||/\.gif(?:[?#]|$)/i.test(source);
  useEffect(()=>{
    let active=true;
    if(!animated){setStaticAvatar(source||null);return()=>{active=false;};}
    const image=new Image();
    if(/^https:\/\//i.test(source))image.crossOrigin='anonymous';
    image.onload=()=>{try{const scale=Math.min(1,320/Math.max(image.naturalWidth,image.naturalHeight));const canvas=document.createElement('canvas');canvas.width=Math.max(1,Math.round(image.naturalWidth*scale));canvas.height=Math.max(1,Math.round(image.naturalHeight*scale));canvas.getContext('2d').drawImage(image,0,0,canvas.width,canvas.height);if(active)setStaticAvatar(canvas.toDataURL('image/webp',.82));}catch{if(active)setStaticAvatar(null);}};
    image.onerror=()=>{if(active)setStaticAvatar(null);};
    image.src=source;
    return()=>{active=false;image.onload=null;image.onerror=null;};
  },[source,animated]);
  return staticAvatar
    ? <img className="profile-avatar-image" src={staticAvatar} alt="" />
    : <UserRound aria-hidden="true" size={23} />;
}

const nativePicker=registerPlugin('ProfileImagePicker');
const useNativePicker=Capacitor.getPlatform()==='android';
const usernameErrorText=(value,english)=>english?({
  'Der Benutzername ist bereits vergeben.':'That username is already taken. Please choose another one.',
  'Nutze 3 bis 24 Buchstaben, Zahlen oder Unterstriche.':'Use 3 to 24 letters, numbers, or underscores.',
  'Der Benutzername konnte nicht gespeichert werden. Bitte versuche es erneut.':'The username could not be saved. Please try again.',
  'Der Benutzername konnte nicht geladen werden. Bitte versuche es erneut.':'Your username could not be loaded. Please try again.',
  'Der Benutzername konnte nicht gespeichert werden. Bitte wähle ihn erneut.':'The username could not be saved. Please choose it again.',
}[value]??value):value;

const acceptedImages = 'image/jpeg,image/png,image/webp,image/avif,image/heic,image/heif,.heic,.heif';
const acceptedBannerImages = acceptedImages + ',image/gif,.gif';

function loadImage(url) {
  return new Promise((resolve,reject)=>{
    const image=new Image();
    image.onload=()=>resolve(image);
    image.onerror=()=>reject(Error('Das Bild konnte nicht geöffnet werden.'));
    image.src=url;
  });
}

function readDataUrl(file) {
  return new Promise((resolve,reject)=>{
    const reader=new FileReader();
    reader.onload=()=>resolve(String(reader.result));
    reader.onerror=()=>reject(Error('Das Bild konnte nicht gelesen werden.'));
    reader.readAsDataURL(file);
  });
}

async function resizeImage(file, width) {
  if (!file?.size || file.size > 12_000_000) {
    throw Error('Wähle ein Bild mit höchstens 12 MB.');
  }
  let url=URL.createObjectURL(file);
  try {
    let image;
    try {
      image=await loadImage(url);
    } catch {
      const { isHeic, heicTo }=await import('heic-to');
      if(!await isHeic(file))throw Error('Das Bild konnte nicht geöffnet werden. Wähle JPEG, PNG, WebP oder ein HEIC-Foto.');
      const converted=await heicTo({blob:file,type:'image/jpeg',quality:.9});
      URL.revokeObjectURL(url);
      url=URL.createObjectURL(converted);
      image=await loadImage(url);
    }
    const scale=Math.min(1,width/Math.max(image.naturalWidth,image.naturalHeight));
    const canvas=document.createElement('canvas');
    canvas.width=Math.max(1,Math.round(image.naturalWidth*scale));
    canvas.height=Math.max(1,Math.round(image.naturalHeight*scale));
    const context=canvas.getContext('2d');
    context.drawImage(image,0,0,canvas.width,canvas.height);
    return canvas.toDataURL('image/webp',.82);
  } finally { URL.revokeObjectURL(url); }
}

function ProfileEditor({ profile, account, onClose, onSave }) {
  const [draft, setDraft] = useState(profile);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [pendingImages, setPendingImages] = useState({});
  const [previewUrls, setPreviewUrls] = useState({});
  const previewUrlsRef=useRef(previewUrls);
  useEffect(()=>{previewUrlsRef.current=previewUrls;},[previewUrls]);
  useEffect(()=>()=>Object.values(previewUrlsRef.current).forEach(url=>URL.revokeObjectURL(url)),[]);
  const field = (name, value) => setDraft(current => ({ ...current, [name]: value }));
  async function image(name, file) {
    if (!useNativePicker && !file) return;
    setLoading(true);
    setError('');
    try {
      let imageFile=file;
      if(useNativePicker){
        const result=await nativePicker.pick();
        if(result.cancelled)return;
        imageFile=new Blob([Uint8Array.from(atob(result.data),char=>char.charCodeAt(0))],{type:result.mime??''});
      } else {
        imageFile=new Blob([await file.arrayBuffer()],{type:file.type});
      }
      const isGif=imageFile.type==='image/gif'||file?.name?.toLowerCase().endsWith('.gif');
      if(isGif){
        if(name==='avatar')throw Error('Profilbilder bleiben statisch. Animierte GIFs kannst du als Banner verwenden.');
        if(imageFile.size>3_000_000)throw Error('Wähle ein GIF mit höchstens 3 MB.');
        if(!account?.user?.id&&imageFile.size>1_000_000)throw Error('Für ein lokales Profil muss das GIF höchstens 1 MB groß sein. Melde dich an, um größere GIFs zu teilen.');
        const preview=URL.createObjectURL(imageFile);
        setPreviewUrls(current=>{if(current[name])URL.revokeObjectURL(current[name]);return {...current,[name]:preview};});
        setPendingImages(current=>({...current,[name]:imageFile}));
        if(account?.user?.id){field(name,preview);}
        else {
          field(name,await readDataUrl(imageFile));
        }
      }else{
        setPendingImages(current=>{const next={...current};delete next[name];return next;});
        setPreviewUrls(current=>{if(current[name])URL.revokeObjectURL(current[name]);const next={...current};delete next[name];return next;});
        field(name,await resizeImage(imageFile,name==='avatar'?320:1000));
      }
    } catch (error) {
      setError(error.name==='NotReadableError'?'Das Bild konnte nicht gelesen werden. Wähle eine lokal verfügbare Datei.':error.message);
    } finally { setLoading(false); }
  }
  const imageField=(label,name)=>useNativePicker
    ? <button className="outline" type="button" disabled={loading} onClick={()=>image(name)}>{label} auswählen</button>
    : <label>{label}<input disabled={loading} type="file" accept={name==='banner'?acceptedBannerImages:acceptedImages} onChange={event=>image(name,event.currentTarget.files?.[0])}/></label>;
  return <BottomSheet title="Profil bearbeiten" onClose={onClose} tall>
    <form className="simple-form" onSubmit={async event => {
      event.preventDefault();
      setLoading(true);setError('');
      try{
        const value={...draft};
        for(const [name,file] of Object.entries(pendingImages)){
          if(!account?.user?.id)continue;
          const extension=file.type==='image/gif'?'gif':'webp';
          const path=`${account.user.id}/${name}-${crypto.randomUUID()}.${extension}`;
          const {error:uploadError}=await accountClient.storage.from('social-profile-media').upload(path,file,{contentType:file.type||'image/gif',cacheControl:'31536000',upsert:false});
          if(uploadError)throw uploadError;
          value[name]=accountClient.storage.from('social-profile-media').getPublicUrl(path).data.publicUrl;
        }
        onSave(value);
      }catch(error){setError(error.message||'Das Bild konnte nicht gespeichert werden.');setLoading(false);}
    }}>
      <label>Anzeigename<input value={draft.name ?? ''} maxLength={32} onChange={event=>field('name',event.target.value)}/></label>
      <label>Biografie<textarea value={draft.bio ?? ''} maxLength={140} rows={3} onChange={event=>field('bio',event.target.value)}/></label>
      {imageField('Profilbild','avatar')}
      {draft.avatar&&<button type="button" className="quiet" onClick={()=>field('avatar',null)}>Profilbild entfernen</button>}
      <div className="profile-banner-options" role="group" aria-labelledby="profile-standard-banner">
        <span id="profile-standard-banner">Standardbanner</span>
        {banners.map(([id,label])=><button key={id} type="button" className="profile-banner-option" data-banner={id}
          aria-pressed={!draft.banner&&(draft.bannerPreset??'fjord')===id}
          onClick={()=>setDraft(current=>({...current,banner:null,bannerPreset:id}))}>{label}</button>)}
      </div>
      {imageField('Eigenes Banner','banner')}
      {draft.banner&&<button type="button" className="quiet" onClick={()=>field('banner',null)}>Banner entfernen</button>}
      {error&&<p role="alert">{error}</p>}
      <button className="primary full" disabled={loading}>Speichern</button>
    </form>
  </BottomSheet>;
}

function DeleteAccountSheet({ account, onClose }) {
  const [confirmation,setConfirmation]=useState(false);
  const [error,setError]=useState('');
  return <BottomSheet title="Konto löschen" onClose={onClose}>
    <p>Dein Setwright-Konto, dein Benutzername und deine Cloud-Sicherung werden dauerhaft gelöscht. Der Trainingsstand auf diesem Gerät bleibt lokal verfügbar.</p>
    <label className="pref-row"><span>Konto und Cloud-Daten dauerhaft löschen</span><input type="checkbox" checked={confirmation} onChange={event=>setConfirmation(event.target.checked)}/></label>
    {error&&<p role="alert">{error}</p>}
    <button className="danger full" disabled={!confirmation||account.busy} onClick={async()=>{
      setError('');
      try{await account.deleteAccount();onClose();}
      catch(error){setError(error.message);}
    }}>Konto endgültig löschen</button>
    <button className="quiet" disabled={account.busy} onClick={onClose}>Abbrechen</button>
  </BottomSheet>;
}

export function ProfilePopup({ profile, account, onClose, onSettings, onSave }) {
  const dialog = useRef(null);
  const legalDialog = useRef(null);
  const [editing, setEditing] = useState(false);
  const [localPreview, setLocalPreview] = useState(false);
  const [statusDraft,setStatusDraft]=useState(null);
  const [clock,setClock]=useState(Date.now);
  const status=profile.status&&(!profile.statusUntil||Date.parse(profile.statusUntil)>clock)?profile.status:'';
  useEffect(()=>{
    const remaining=Date.parse(profile.statusUntil)-Date.now();
    if(!(remaining>0))return;
    const timer=setTimeout(()=>setClock(Date.now()),remaining);
    return ()=>clearTimeout(timer);
  },[profile.statusUntil]);

  const showProfile = Boolean(account.user) || (!accountClient && localPreview);
  const [register, setRegister] = useState(false);
  const [acceptedTerms,setAcceptedTerms]=useState(false);
  const [legalDocument,setLegalDocument]=useState('');
  const legalReady=Boolean(termsUrl&&privacyUrl&&termsVersion);
  const english=currentLocale()==='en-US';
  const localizedLegalUrl=(url,kind)=>{
    if(!english)return url;
    const filename=kind==='privacy'?'privacy-en.html':'terms-en.html';
    try{
      const parsed=new URL(url,location.href);
      parsed.pathname=parsed.pathname.replace(/(?:privacy|terms)(?:-en)?\.html$/i,filename);
      return url.startsWith('./')||url.startsWith('../')?`./${filename}`:parsed.href;
    }catch{return url;}
  };
  const [notice, setNotice] = useState('');
  const [pending, setPending] = useState(false);
  const [providers, setProviders] = useState({});
  useEffect(() => {
    const controller = new AbortController();
    enabledProviders(controller.signal).then(setProviders).catch(() => {});
    return () => controller.abort();
  }, []);
  useEffect(() => { dialog.current.showModal(); }, []);
  useEffect(() => {
    if(legalDocument)legalDialog.current?.showModal();
    else if(legalDialog.current?.open)legalDialog.current.close();
  },[legalDocument]);

  const run = async action => {
    setPending(true);
    setNotice('');
    try { await action(); }
    catch (error) { setNotice(error.message); }
    finally { setPending(false); }
  };
  return <>
    <dialog ref={dialog} className="profile-popup" aria-labelledby="profile-title"
      onCancel={event=>{event.preventDefault();onClose();}}
      onClick={event=>{if(event.target===event.currentTarget)onClose();}}>
      <article className="profile-card">
        <header className="profile-banner" data-banner={profile.bannerPreset??'fjord'}>
          {showProfile&&profile.banner&&<img src={profile.banner} alt="" onError={event=>{event.currentTarget.style.display='none';}}/>}
          <div className="profile-controls">
            <button type="button" className="circle" aria-label="Einstellungen" onClick={onSettings}><Settings size={19}/></button>
            <button type="button" className="circle" aria-label="Profil schließen" onClick={onClose}><X size={20}/></button>
          </div>
        </header>
        {showProfile ? <div className="profile-body">
          <div className="profile-identity"><div className="profile-avatar-anchor"><span className="profile-avatar"><Avatar profile={profile}/></span>{status&&<span className="profile-status">{status}</span>}</div></div>
          <h2 id="profile-title">{profile.name || 'Dein Trainingsprofil'}</h2>
          {account.username&&<small>@{account.username}</small>}
          {profile.bio&&<p className="profile-bio">{profile.bio}</p>}
          <div className="profile-actions profile-edit-actions">
            <button type="button" className="outline" onClick={()=>setEditing(true)}><Pencil size={16}/> Profil bearbeiten</button>
            <button type="button" className="outline" onClick={()=>setStatusDraft(status)}>{english?(status?'Change status':'Set status'):(status?'Status ändern':'Status setzen')}</button>
          </div>
          {statusDraft!==null&&<form className="profile-status-form" onSubmit={event=>{
            event.preventDefault();
            const value=statusDraft.trim();
            setClock(Date.now());
            onSave({...profile,status:value,statusUntil:value?new Date(Date.now()+86400000).toISOString():null});
            setStatusDraft(null);
          }}>
            <input aria-label="Status" placeholder="Dein Status" maxLength={52} value={statusDraft} onChange={event=>setStatusDraft(event.target.value)} autoFocus/>
            <button className="primary">Speichern</button>
            <button type="button" className="quiet" onClick={()=>setStatusDraft(null)}>Abbrechen</button>
          </form>}
          {account.user ? (!account.syncedAt&&account.choice&&<CloudActions account={account}/>) : <p className="profile-sync">Lokales Profil auf diesem Gerät</p>}
        </div> : <div className="profile-body">
          <h2 id="profile-title">{register?'Konto erstellen':accountDeletionRequested?'Zur Kontolöschung anmelden':'Bei Setwright anmelden'}</h2>
          {accountClient ? <>
            <form className="simple-form" key={register?'register':'login'} onSubmit={event=>{
              event.preventDefault();
              const fields = new FormData(event.currentTarget);
              if(register&&(!legalReady||!acceptedTerms)){
                setNotice(legalReady?'Bitte bestätige zuerst die Nutzungsbedingungen und Datenschutzhinweise.':'Für neue Konten fehlen noch die veröffentlichten Nutzungsbedingungen und Datenschutzhinweise.');
                return;
              }
              run(async ()=>{
                const signedIn = await emailAuth(fields.get('email'), fields.get('password'), register, fields.get('username'));
                if (!signedIn) setNotice('Bestätige deine E-Mail-Adresse. Kehre danach zur App zurück und melde dich an.');
              });
            }}>
              {register&&<label>Benutzername<input name="username" autoComplete="username" required pattern="[a-zA-Z0-9_]{3,24}" maxLength={24} title="3 bis 24 Buchstaben, Zahlen oder Unterstriche"/></label>}
              <label>E-Mail<input type="email" name="email" autoComplete="email" required/></label>
              <label>Passwort<input type="password" name="password" autoComplete={register?'new-password':'current-password'} minLength={register?8:undefined} required/></label>
              {privacyUrl&&<a href={localizedLegalUrl(privacyUrl,'privacy')} onClick={event=>{event.preventDefault();setLegalDocument(localizedLegalUrl(privacyUrl,'privacy'));}}>{english?'Privacy notice':'Datenschutzhinweise'}</a>}
              <button className="primary" disabled={pending||(register&&(!legalReady||!acceptedTerms))}>{register?'Registrieren':'Anmelden'}</button>
            </form>
            {(register||providers.google)&&<label className="pref-row profile-legal-consent"><span>{english?'I agree to the ':'Ich stimme den '}{termsUrl?<a href={localizedLegalUrl(termsUrl,'terms')} onClick={event=>{event.preventDefault();event.stopPropagation();setLegalDocument(localizedLegalUrl(termsUrl,'terms'));}}>{english?'Terms of Use':'Nutzungsbedingungen'}</a>:(english?'Terms of Use':'Nutzungsbedingungen')}{english?' and have read the ':' zu und habe die '}{privacyUrl?<a href={localizedLegalUrl(privacyUrl,'privacy')} onClick={event=>{event.preventDefault();event.stopPropagation();setLegalDocument(localizedLegalUrl(privacyUrl,'privacy'));}}>{english?'Privacy Notice':'Datenschutzhinweise'}</a>:(english?'Privacy Notice':'Datenschutzhinweise')}{english?'.':' gelesen.'}</span><input type="checkbox" required={register} checked={acceptedTerms} disabled={!legalReady} onChange={event=>setAcceptedTerms(event.target.checked)}/></label>}
            {register&&legalReady&&!acceptedTerms&&<p role="note">{english?'Accept the Terms of Use and Privacy Notice to create an account.':'Bitte stimme den Nutzungsbedingungen und Datenschutzhinweisen zu, um ein Konto zu erstellen.'}</p>}
            {!legalReady&&<p role="status">Anmeldung über Google und neue Konten werden freigeschaltet, sobald veröffentlichte Datenschutz- und Nutzungsbedingungen samt Dokumentversion eingetragen sind.</p>}
            <div className="profile-actions">
              {providers.google&&<button className="outline profile-google" disabled={pending||!legalReady||!acceptedTerms} onClick={()=>run(()=>oauth('google',acceptedTerms))}>Mit Google anmelden</button>}
              {appleEnabled&&providers.apple&&<button className="outline" disabled={pending||!legalReady||!acceptedTerms} onClick={()=>run(()=>oauth('apple',acceptedTerms))}>Mit Apple</button>}
              <button className="quiet" onClick={()=>{setRegister(!register);setAcceptedTerms(false);setNotice('');}}>{register?'Zur Anmeldung':'Konto erstellen'}</button>
            </div>
          </> : <><p>Die Kontoanmeldung ist in diesem Build noch nicht verbunden. Deine Trainingsdaten bleiben lokal verfügbar.</p><button className="outline" onClick={()=>setLocalPreview(true)}>Profil lokal testen</button></>}
          {(notice||account.status)&&<p role="status">{notice||account.status}</p>}
        </div>}
      </article>
    </dialog>
    <dialog ref={legalDialog} className="legal-reader" aria-label={english?'Legal information':'Rechtliche Hinweise'} onCancel={event=>{event.preventDefault();setLegalDocument('');}} onClick={event=>{if(event.target===event.currentTarget)setLegalDocument('');}}>
      <button className="circle legal-reader-close" type="button" aria-label={english?'Close':'Schließen'} onClick={()=>setLegalDocument('')}><X size={20}/></button>
      {legalDocument&&<iframe title={english?'Legal information':'Rechtliche Hinweise'} src={legalDocument}/>}
    </dialog>
    {editing&&showProfile&&<ProfileEditor profile={profile} account={account} onClose={()=>setEditing(false)} onSave={value=>{onSave(value);setEditing(false);}}/>}
  </>;
}

function CloudActions({ account }) {
  return account.choice ? <div className="profile-actions profile-cloud-actions">
    <button className="outline" disabled={account.busy} onClick={()=>account.sync('upload')}>
      {account.choice.revision?'Cloud-Stand durch lokale Daten ersetzen':'Lokale Daten übernehmen'}
    </button>
    {account.choice.revision&&<button className="outline" disabled={account.busy} onClick={()=>account.sync('restore')}>Cloud-Stand wiederherstellen</button>}
  </div> : <button className="outline" disabled={account.busy} onClick={()=>account.sync()}>Jetzt synchronisieren</button>;
}

export function AccountSettings({ account, openProfile }) {
  const [panel,setPanel]=useState(accountDeletionRequested&&account.user?'delete':null);
  const [error,setError]=useState('');
  async function recover() {
    try {
      const raw=localStorage.getItem('satzwerk-before-restore:'+account.user.id);
      if(raw)await downloadBackup(JSON.parse(raw).data);
    } catch (error) { setError(error.message); }
  }
  return <section className="sheet preferences account-settings">
    <h2>Konto und Datensicherung</h2>
    <button className="pref-row flat-setting" onClick={()=>account.user?setPanel('cloud'):openProfile()}>{account.user?'Cloud-Sicherung':'Anmelden'}</button>
    {account.user&&<>
      <button className="pref-row flat-setting" onClick={()=>{setError('');setPanel('username');}}>
        Benutzername <strong>{account.username?'@'+account.username:'Festlegen'}</strong>
      </button>
      <button className="quiet" disabled={account.busy} onClick={()=>setPanel('logout')}>Abmelden</button>
      <button className="quiet" onClick={()=>setPanel('delete')}>Konto löschen</button>
    </>}
    {account.user&&panel==='username'&&<BottomSheet title="Benutzername" onClose={()=>setPanel(null)}>
      <form className="simple-form" onSubmit={async event=>{
        event.preventDefault();
        const fields=new FormData(event.currentTarget);
        setError('');
        try{await account.claimUsername(fields.get('username'));setPanel(null);}
        catch(error){setError(error.message);}
      }}>
        <label>Benutzername<input name="username" required pattern="[a-zA-Z0-9_]{3,24}" maxLength={24} defaultValue={account.username??''}/></label>
        {error&&<p role="alert" className="username-error"><span>{usernameErrorText(error,currentLocale()==='en-US')}</span><button type="button" className="quiet" aria-label={currentLocale()==='en-US'?'Dismiss message':'Meldung schließen'} onClick={()=>setError('')}>×</button></p>}
        <button className="primary full">Speichern</button>
      </form>
    </BottomSheet>}
    {account.user&&panel==='cloud'&&<BottomSheet title="Cloud-Sicherung" onClose={()=>setPanel(null)}>
      <p role="status">{account.status||'Sicherungsstatus wird geladen'}</p>
      {account.syncedAt&&<p>{currentLocale()==='en-US'?'Last sync':'Letzter Abgleich'} · {new Date(account.syncedAt).toLocaleString(currentLocale())}</p>}
      <CloudActions account={account}/>
      {localStorage.getItem('satzwerk-before-restore:'+account.user.id)&&<button className="outline" onClick={recover}>Lokalen Stand vor Wiederherstellung exportieren</button>}
      {error&&<p role="alert">{error}</p>}
    </BottomSheet>}
    {account.user&&panel==='logout'&&<BottomSheet title="Abmelden?" onClose={()=>setPanel(null)}>
      <p>Möchtest du dich wirklich abmelden?</p>
      <button className="outline" onClick={()=>setPanel(null)}>Angemeldet bleiben</button>
      <button className="danger full" disabled={account.busy} onClick={async()=>{await account.signOut();setPanel(null);}}>Abmelden</button>
    </BottomSheet>}
  </section>;
}

export function UsernameSetup({ account }) {
  const english=currentLocale()==='en-US';
  const [error,setError]=useState(account.usernameError??'');
  useEffect(()=>{if(account.usernameError)setError(account.usernameError);},[account.usernameError]);
  if(!account.user||!account.usernameReady||account.usernameReadyFor!==account.user.id||account.username)return null;
  const message=usernameErrorText(error,english);
  const suggested=account.user.user_metadata?.username??'';
  return <BottomSheet title={english?'Choose your username':'Benutzernamen erstellen'} onClose={()=>{}} dismissible={false} className="username-setup-sheet">
    <p>{english?'Choose a unique username for your profile. You can change it later in Settings.':'Wähle einen einmaligen Benutzernamen für dein Profil. Du kannst ihn später in den Einstellungen ändern.'}</p>
    <form className="simple-form" onSubmit={async event=>{
      event.preventDefault();
      const fields=new FormData(event.currentTarget);
      setError('');
      try{await account.claimUsername(fields.get('username'));}
      catch(error){setError(error.message);}
    }}>
      <label>{english?'Username':'Benutzername'}<input name="username" autoComplete="username" autoFocus required pattern="[a-zA-Z0-9_]{3,24}" maxLength={24} defaultValue={suggested} aria-describedby="username-rules"/></label>
      <small id="username-rules">{english?'3–24 letters, numbers, or underscores. Usernames are unique.':'3–24 Buchstaben, Zahlen oder Unterstriche. Jeder Name ist nur einmal verfügbar.'}</small>
      {message&&<p role="alert" className="username-error"><span>{message}</span><button type="button" className="quiet" aria-label={english?'Dismiss message':'Meldung schließen'} onClick={()=>setError('')}>×</button></p>}
      <button className="primary full" disabled={account.busy}>{english?'Save username':'Benutzernamen speichern'}</button>
    </form>
  </BottomSheet>;
}
