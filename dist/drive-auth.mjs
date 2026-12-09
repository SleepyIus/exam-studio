import {DRIVE_SCOPE,DriveError} from './drive-api.mjs';

let loading;
export function loadGoogleIdentity(){
 if(globalThis.google?.accounts?.oauth2)return Promise.resolve(globalThis.google.accounts.oauth2);
 if(loading)return loading;
 loading=new Promise((resolve,reject)=>{
  const script=document.createElement('script');script.src='https://accounts.google.com/gsi/client';script.async=true;script.referrerPolicy='strict-origin-when-cross-origin';
  const timeout=setTimeout(()=>finish(Error('Google sign-in did not load. Check your connection and try again.')),20000);
  function finish(error){clearTimeout(timeout);if(error){script.remove();loading=null;reject(error);}else resolve(globalThis.google.accounts.oauth2);}
  script.onload=()=>finish(globalThis.google?.accounts?.oauth2?null:Error('Google sign-in is unavailable. Try again.'));
  script.onerror=()=>finish(Error('Google sign-in could not load. Check your connection or browser settings.'));
  document.head.append(script);
 });
 return loading;
}
export function createGoogleAuthorization(oauth,clientId,{now=Date.now}={}){
 let pending=false;
 return ()=>{
  if(pending)return Promise.reject(new DriveError('Finish the open Google sign-in window first.'));
  pending=true;
  return new Promise((resolve,reject)=>{
   let settled=false;
   function finish(error,value){
    if(settled)return;settled=true;pending=false;clearTimeout(timer);
    if(error)reject(error);else resolve(value);
   }
   const timer=setTimeout(()=>finish(new DriveError('Google sign-in timed out. Try Connect again.')),120000);
   // A separate client binds callbacks to this request; a late popup cannot complete a later sign-in.
   try{
    const client=oauth.initTokenClient({client_id:clientId,scope:DRIVE_SCOPE,include_granted_scopes:false,
     callback:response=>{
      if(response.error||!response.access_token||!oauth.hasGrantedAllScopes(response,DRIVE_SCOPE)){finish(new DriveError('Drive access was not granted. Your local exams are unchanged.','permission'));return;}
      const seconds=Number(response.expires_in);
      if(!Number.isFinite(seconds)||seconds<=60){finish(new DriveError('Google returned an expired connection. Try again.','auth'));return;}
      finish(null,{accessToken:response.access_token,expiresAt:now()+(seconds-60)*1000});
     },error_callback:()=>finish(new DriveError('Google sign-in was closed or blocked. Allow the popup and try Connect again.','auth'))
    });
    // Runs synchronously from the Connect click, preserving the browser's user gesture.
    client.requestAccessToken({prompt:'select_account'});
   }catch(error){finish(error);}
  });
 };
}
