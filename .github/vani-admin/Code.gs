/** Private Apps Script web app. Deploy access = Only myself. Never put secrets in Git. */
const VANI = {repo:'bunnyoon326/VANI-portfolio', index:'projects/published.json', maxImages:8, maxBytes:1250000};
function property_(name) {return PropertiesService.getScriptProperties().getProperty(name) || '';}
function owner_(){
  const expected=property_('VANI_OWNER_EMAIL').trim().toLowerCase();
  const actual=Session.getActiveUser().getEmail().trim().toLowerCase();
  if(!expected || !actual || actual!==expected) throw new Error('관리자 Google 계정으로 접속해 주세요.');
  return actual;
}
function digest_(bytes){return Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256,bytes).map(x=>('0'+(x&255).toString(16)).slice(-2)).join('');}
function textBytes_(value){return Utilities.newBlob(value).getBytes();}
function doGet(){
  try{owner_();return HtmlService.createHtmlOutputFromFile('Admin').setTitle('VANI 프로젝트 관리자').addMetaTag('viewport','width=device-width, initial-scale=1');}
  catch(e){return HtmlService.createHtmlOutput('관리자 계정으로 접속해 주세요.');}
}
function login(password){
  owner_();
  const expected=property_('VANI_PASSWORD_HASH').trim().toLowerCase();
  if(!/^[a-f0-9]{64}$/.test(expected)) throw new Error('관리자 비밀번호 초기 설정이 필요합니다.');
  if(typeof password!=='string'||password.length>256) throw new Error('비밀번호를 확인해 주세요.');
  const cache=CacheService.getUserCache();
  const lock=LockService.getScriptLock();lock.waitLock(8000);
  try {
    const n=Number(cache.get('vani-fails')||0);
    if(n>=6) throw new Error('입력 시도가 너무 많아요. 10분 뒤 다시 시도해 주세요.');
    if(property_('VANI_PASSWORD_SALT').length<16) throw new Error('관리자 비밀번호 초기 설정이 필요합니다.');
    const given=digest_(textBytes_(property_('VANI_PASSWORD_SALT')+':'+password));
    let diff=0;for(let i=0;i<64;i++)diff|=expected.charCodeAt(i)^given.charCodeAt(i);
    if(diff){cache.put('vani-fails',String(n+1),600);throw new Error('비밀번호가 맞지 않아요.');}
    cache.remove('vani-fails');
    const token=Utilities.getUuid()+Utilities.getUuid();
    cache.put('vani-session',token,1800);
    return token;
  } finally {lock.releaseLock();}
}
function session_(token){
  owner_();
  const cache=CacheService.getUserCache();
  if(typeof token!=='string'||!token||cache.get('vani-session')!==token)
    throw new Error('로그인이 만료됐어요. 새로고침 후 다시 로그인해 주세요.');
  cache.put('vani-session',token,1800);
}
function store_(){
  const p=PropertiesService.getScriptProperties(), f=p.getProperty('VANI_DB_FILE_ID');
  if(f)return DriveApp.getFileById(f);
  const folder=DriveApp.createFolder('VANI Portfolio private');
  const file=folder.createFile('vani-projects.json',JSON.stringify({drafts:[]}),MimeType.PLAIN_TEXT);
  p.setProperties({VANI_DB_FILE_ID:file.getId(),VANI_DB_FOLDER_ID:folder.getId()});
  return file;
}
function read_(){
  const file=store_();
  return {file,state:JSON.parse(file.getBlob().getDataAsString('UTF-8'))};
}
function trim_(str,n){return typeof str==='string'?str.trim().slice(0,n):'';}
function slug_(slug){
  if(typeof slug!=='string'||!(/^[a-z0-9]+(?:-[a-z0-9]+)*$/).test(slug)||slug.length>64)throw new Error('주소 ID는 영문 소문자·숫자·하이픈, 최대 64자로 적어 주세요.');
  return slug;
}
function listDrafts(token){
  session_(token);const lock=LockService.getScriptLock();lock.waitLock(8000);
  try{return read_().state.drafts;}finally{lock.releaseLock();}
}
function media_(data){
  const b64=typeof data==='string'?data.replace(/^data:image\/webp;base64,/,''):'';
  if(!/^[A-Za-z0-9+/]+={0,2}$/.test(b64)||b64.length>Math.ceil(VANI.maxBytes/3)*4)throw new Error('이미지는 압축된 WebP 1.25 MB 이하만 가능해요.');
  const bytes=Utilities.base64Decode(b64);
  if(bytes.length>VANI.maxBytes||bytes.length<16||[0,1,2,3,8,9,10,11].map(i=>String.fromCharCode(bytes[i]&255)).join('')!=='RIFFWEBP')throw new Error('올바른 WebP 이미지를 선택해 주세요.');
  return {bytes,hash:digest_(bytes)};
}
function saveDraft(token,input){
  session_(token);
  const lock=LockService.getScriptLock();lock.waitLock(12000);
  try{
    const slug=slug_(input.slug), title=trim_(input.title,130);
    if(!title)throw new Error('프로젝트 제목은 꼭 적어 주세요.');
    const {file,state}=read_(), previous=state.drafts.find(x=>x.slug===slug);
    if(input.previousSlug && input.previousSlug!==slug)throw new Error('저장한 프로젝트의 주소 ID는 바꿀 수 없어요.');
    if(previous && !input.previousSlug)throw new Error('이미 있는 주소 ID예요. 목록에서 불러온 뒤 수정해 주세요.');
    if(previous && input.revision!==previous.revision)throw new Error('다른 창에서 이 초안이 바뀌었어요. 목록에서 다시 불러와 주세요.');
    const prior=[previous?.cover,...(previous?.gallery||[])].filter(Boolean);
    const items=Array.isArray(input.gallery)?input.gallery:[];
    if(items.length>VANI.maxImages)throw new Error('주요 화면은 8장까지 등록할 수 있어요.');
    function saveMedia(item){
      if(!item)return null;
      const alt=trim_(item.alt,170),caption=trim_(item.caption,360);
      if(!alt)throw new Error('이미지마다 대체 텍스트를 적어 주세요.');
      if(item.data){
        const {bytes,hash}=media_(item.data);
        const folder=DriveApp.getFolderById(property_('VANI_DB_FOLDER_ID'));
        const name=hash+'.webp', found=folder.getFilesByName(name);
        const asset=found.hasNext()?found.next():folder.createFile(Utilities.newBlob(bytes,'image/webp',name));
        return {id:asset.getId(),hash,alt,caption};
      }
      const older=prior.find(m=>m.hash===item.hash);
      if(!older)throw new Error('이미지를 다시 선택해 주세요.');
      return {...older,alt,caption};
    }
    const url=trim_(input.liveUrl,800);
    if(url&&!/^https:\/\/[^\s]+$/i.test(url))throw new Error('실제 사이트 주소는 https://로 입력해 주세요.');
    const data={slug,title,category:trim_(input.category,65),summary:trim_(input.summary,550),role:trim_(input.role,210),period:trim_(input.period,90),tools:trim_(input.tools,180),liveUrl:url,
      sections:{challenge:trim_(input.challenge,3000),approach:trim_(input.approach,3000),outcome:trim_(input.outcome,3000)},
      cover:saveMedia(input.cover),gallery:items.map(saveMedia),revision:Utilities.getUuid(),updatedAt:new Date().toISOString()};
    state.drafts=[...state.drafts.filter(x=>x.slug!==slug),data];
    file.setContent(JSON.stringify(state,null,2));
    return data;
  }finally{lock.releaseLock();}
}
function github_(verb,path,data){
  const pat=property_('VANI_GITHUB_TOKEN').trim();
  if(!pat)throw new Error('게시하려면 GitHub 연결을 먼저 설정해 주세요. Drive 초안은 그대로 있어요.');
  const opt={method:verb,headers:{Authorization:'Bearer '+pat,Accept:'application/vnd.github+json','X-GitHub-Api-Version':'2022-11-28'},muteHttpExceptions:true};
  if(data!==undefined){opt.contentType='application/json';opt.payload=JSON.stringify(data);}
  const r=UrlFetchApp.fetch('https://api.github.com/repos/'+VANI.repo+path,opt);
  if(r.getResponseCode()<200||r.getResponseCode()>299) throw new Error('GitHub 게시 요청이 처리되지 않았어요 (HTTP '+r.getResponseCode()+'). 저장된 Drive 초안은 남아 있어요.');
  return JSON.parse(r.getContentText());
}
function publishDraft(token,id,revision){
  session_(token);const slug=slug_(id);
  const lock=LockService.getScriptLock();lock.waitLock(12000);
  try{
    const p=read_().state.drafts.find(x=>x.slug===slug);
    if(!p || p.revision!==revision)throw new Error('현재 초안을 다시 불러와 저장한 뒤 게시해 주세요.');
    if(!p.cover||!p.summary)throw new Error('공개 전 대표 이미지와 한 줄 소개를 채워 주세요.');
    const branch=property_('VANI_GITHUB_BRANCH')||'main', ref='/git/refs/heads/'+branch.split('/').map(encodeURIComponent).join('/');
    const head=github_('get',ref.replace('/refs/','/ref/')).object.sha, base=github_('get','/git/commits/'+head);
    const snapshot=github_('get','/contents/'+VANI.index+'?ref='+encodeURIComponent(head));
    const published=JSON.parse(Utilities.newBlob(Utilities.base64Decode(snapshot.content.replace(/\s/g,''))).getDataAsString('UTF-8'));
    const entries=[], seen=new Set();
    function projectMedia(m){
      const path='projects/media/'+m.hash+'.webp';
      if(!seen.has(m.hash)){
        seen.add(m.hash);
        const b=DriveApp.getFileById(m.id).getBlob().getBytes();
        const result=github_('post','/git/blobs',{content:Utilities.base64Encode(b),encoding:'base64'});
        entries.push({path,sha:result.sha,mode:'100644',type:'blob'});
      }
      return {src:path,alt:m.alt,caption:m.caption};
    }
    const publicData={slug:p.slug,title:p.title,category:p.category,summary:p.summary,role:p.role,period:p.period,tools:p.tools,liveUrl:p.liveUrl,sections:p.sections,cover:projectMedia(p.cover),gallery:p.gallery.map(projectMedia)};
    const updated={projects:[publicData,...published.projects.filter(x=>x.slug!==slug)]};
    entries.push({path:VANI.index,content:JSON.stringify(updated,null,2)+'\n',mode:'100644',type:'blob'});
    const tree=github_('post','/git/trees',{base_tree:base.tree.sha,tree:entries});
    const commit=github_('post','/git/commits',{message:'Publish portfolio project: '+slug,tree:tree.sha,parents:[head]});
    const review='vani-publish/'+slug+'-'+Utilities.getUuid().slice(0,8);
    github_('post','/git/refs',{ref:'refs/heads/'+review,sha:commit.sha});
    const pr=github_('post','/pulls',{title:'Publish case study: '+p.title,head:review,base:branch,body:'Created by the private VANI portfolio editor.'});
    let merged=false;
    try{merged=github_('put','/pulls/'+pr.number+'/merge',{sha:commit.sha}).merged===true;}catch(e){/* Keep the PR open for the repository rules. */}
    return {commit:commit.sha,branch,slug,prUrl:pr.html_url,merged};
  }finally{lock.releaseLock();}
}
