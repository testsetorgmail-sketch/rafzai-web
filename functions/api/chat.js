const ALLOWED = new Set([
  "claude-fable-5.2","gpt-6.2-astra","kimi-k3.1-pro",
  "glm-5.4","qwen4-max","deepseek-v4.1-flash-1017"
]);

export async function onRequestPost({ request, env }) {
  try {
    const body = await request.json();
    const modelId = body?.model;
    const messages = body?.messages;
    if (!ALLOWED.has(modelId)) return json({error:"Model tidak dikenal."},400);
    if (!Array.isArray(messages) || messages.length === 0) return json({error:"Pesan kosong."},400);
    if (!env.PROVIDERS_JSON) return json({error:"Secret PROVIDERS_JSON belum dipasang di Cloudflare."},500);

    let providers;
    try { providers = JSON.parse(env.PROVIDERS_JSON); }
    catch { return json({error:"Format secret PROVIDERS_JSON bukan JSON yang valid."},500); }
    const cfg = providers[modelId];
    if (!cfg?.url || !cfg?.key || !cfg?.model) {
      return json({error:`Konfigurasi ${modelId} belum lengkap (url, key, model).`},500);
    }

    const protocol = (cfg.protocol || "openai").toLowerCase();
    let upstream, headers, payload;
    if (protocol === "anthropic") {
      headers = {
        "content-type":"application/json",
        "x-api-key":cfg.key,
        "anthropic-version":cfg.anthropic_version || "2023-06-01"
      };
      const system = messages.filter(m=>m.role==="system").map(m=>m.content).join("\n");
      const conversation = messages.filter(m=>m.role!=="system").map(m=>({role:m.role==="assistant"?"assistant":"user",content:m.content}));
      payload = {model:cfg.model,max_tokens:cfg.max_tokens || 4096,messages:conversation};
      if(system) payload.system=system;
      upstream = await fetch(cfg.url,{method:"POST",headers,body:JSON.stringify(payload)});
    } else {
      headers = {"content-type":"application/json","authorization":`Bearer ${cfg.key}`};
      payload = {model:cfg.model,messages:messages.map(m=>({role:m.role,content:m.content})),temperature:cfg.temperature ?? 0.7};
      upstream = await fetch(cfg.url,{method:"POST",headers,body:JSON.stringify(payload)});
    }
    const raw = await upstream.text();
    let result; try { result=JSON.parse(raw); } catch { result={raw}; }
    if(!upstream.ok){
      const detail=result?.error?.message || result?.message || result?.raw || `Provider mengembalikan HTTP ${upstream.status}`;
      return json({error:String(detail).slice(0,700)},upstream.status);
    }
    let reply="";
    if(protocol==="anthropic") reply=(result.content||[]).filter(x=>x.type==="text").map(x=>x.text).join("\n");
    else reply=result?.choices?.[0]?.message?.content ?? result?.output_text ?? result?.response ?? "";
    if(typeof reply!=="string") reply=JSON.stringify(reply);
    return json({reply});
  } catch (e) {
    return json({error:e?.message || "Kesalahan server."},500);
  }
}
function json(data,status=200){return new Response(JSON.stringify(data),{status,headers:{"content-type":"application/json; charset=utf-8","cache-control":"no-store"}})}
