const MODELS = [
 {id:"claude-fable-5.2",name:"Claude Fable 5.2",short:"Claude",logo:"/logos/claude.svg",color:"#d97858",desc:"Anthropic-compatible"},
 {id:"gpt-6.2-astra",name:"GPT-6.2 Astra",short:"GPT",logo:"/logos/gpt.svg",color:"#111111",desc:"OpenAI-compatible"},
 {id:"kimi-k3.1-pro",name:"Kimi K3.1 Pro",short:"Kimi",logo:"/logos/kimi.svg",color:"#161616",desc:"OpenAI-compatible"},
 {id:"glm-5.4",name:"GLM 5.4",short:"GLM",logo:"/logos/glm.svg",color:"#111111",desc:"OpenAI-compatible"},
 {id:"qwen4-max",name:"Qwen4 Max",short:"Qwen",logo:"/logos/qwen.svg",color:"#3155e9",desc:"OpenAI-compatible"},
 {id:"deepseek-v4.1-flash-1017",name:"DeepSeek V4.1 Flash 1017",short:"DeepSeek",logo:"/logos/deepseek.svg",color:"#fff",desc:"OpenAI-compatible"}
];
let selected = MODELS[0].id;
let messages = [];
let busy = false;
const $ = id => document.getElementById(id);
const feed = $("chatFeed"), welcome = $("welcome"), input = $("promptInput");
function model(id){return MODELS.find(m=>m.id===id)||MODELS[0]}
function selectModel(id){
 selected=id; const m=model(id);
 $("activeModelName").textContent=m.name;
 $("activeDot").innerHTML=`<img src="${m.logo}" alt="" />`; $("activeDot").style.background="transparent";
 document.querySelectorAll(".model-option").forEach(el=>el.classList.toggle("selected",el.dataset.id===id));
 $("modelPopover").classList.remove("open"); $("modelSelect").setAttribute("aria-expanded","false");
}
function optionHTML(m){return `<button class="model-option ${m.id===selected?'selected':''}" data-id="${m.id}" role="option"><span class="model-logo" style="background:${m.color}"><img src="${m.logo}" alt=""></span><span><strong>${m.name}</strong><small>${m.desc}</small></span></button>`}
function renderModels(){
 $("modelPopover").innerHTML=MODELS.map(optionHTML).join("");
 $("drawerModels").innerHTML=MODELS.map(optionHTML).join("");
 document.querySelectorAll(".model-option").forEach(el=>el.addEventListener("click",()=>{selectModel(el.dataset.id);closeDrawer()}));
 selectModel(selected);
}
function addMessage(role,content){
 const m=document.createElement("article");m.className=`message ${role}`;
 const avatar=document.createElement("div");avatar.className="avatar";if(role==="user"){avatar.textContent="U"}else{avatar.innerHTML=`<img src="${model(selected).logo}" alt="">`}
 const body=document.createElement("div");body.className="message-body";body.textContent=content;
 m.append(avatar,body);feed.append(m);feed.scrollTop=feed.scrollHeight;return body;
}
function showChat(){welcome.classList.add("hidden");feed.classList.add("active")}
function newChat(){messages=[];feed.innerHTML="";feed.classList.remove("active");welcome.classList.remove("hidden");input.value="";input.focus()}
async function sendMessage(text){
 if(!text.trim()||busy)return;
 const clean=text.trim();showChat();addMessage("user",clean);messages.push({role:"user",content:clean});
 input.value="";resizeInput();busy=true;$("sendBtn").disabled=true;
 const pending=addMessage("assistant","Sedang berpikir…");pending.classList.add("typing");
 try{
  const res=await fetch("/api/chat",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({model:selected,messages})});
  const data=await res.json();
  if(!res.ok)throw new Error(data.error||`HTTP ${res.status}`);
  pending.classList.remove("typing");pending.textContent=data.reply||"Model tidak mengembalikan jawaban.";
  messages.push({role:"assistant",content:data.reply||""});
 }catch(err){pending.classList.remove("typing");pending.classList.add("error");pending.textContent="Gagal: "+err.message+"\nPeriksa konfigurasi API di Cloudflare."}
 finally{busy=false;$("sendBtn").disabled=false;feed.scrollTop=feed.scrollHeight;input.focus()}
}
function resizeInput(){input.style.height="auto";input.style.height=Math.min(input.scrollHeight,130)+"px"}
function openDrawer(){$("drawer").classList.add("open");$("scrim").classList.add("show")}
function closeDrawer(){$("drawer").classList.remove("open");$("scrim").classList.remove("show")}
$("modelSelect").addEventListener("click",()=>{$("modelPopover").classList.toggle("open");$("modelSelect").setAttribute("aria-expanded",$("modelPopover").classList.contains("open"))});
$("chatForm").addEventListener("submit",e=>{e.preventDefault();sendMessage(input.value)});
input.addEventListener("input",resizeInput);
input.addEventListener("keydown",e=>{if(e.key==="Enter"&&!e.shiftKey){e.preventDefault();sendMessage(input.value)}});
$("newChatBtn").addEventListener("click",newChat);$("homeBtn").addEventListener("click",newChat);
$("menuBtn").addEventListener("click",openDrawer);$("closeDrawer").addEventListener("click",closeDrawer);$("scrim").addEventListener("click",closeDrawer);
$("historyBtn").addEventListener("click",()=>alert("Riwayat chat lokal belum diaktifkan pada versi awal ini."));
$("attachBtn").addEventListener("click",()=>$("fileInput").click());
$("fileInput").addEventListener("change",e=>{const f=e.target.files[0];if(f)input.value+=(input.value?"\n":"")+`[File dipilih: ${f.name}] `;input.focus()});
$("micBtn").addEventListener("click",()=>{const SR=window.SpeechRecognition||window.webkitSpeechRecognition;if(!SR){alert("Browser ini belum mendukung input suara.");return}const r=new SR();r.lang="id-ID";r.onresult=e=>{input.value+=(input.value?" ":"")+e.results[0][0].transcript;resizeInput()};r.start()});
document.addEventListener("click",e=>{if(!$("modelSelect").contains(e.target)&&!$("modelPopover").contains(e.target)){$("modelPopover").classList.remove("open");$("modelSelect").setAttribute("aria-expanded","false")}});
renderModels();
