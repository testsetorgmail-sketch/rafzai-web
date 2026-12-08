RAFZAI V2 — PANDUAN DEPLOY CLOUDFLARE PAGES

ISI ZIP
- public/index.html, style.css, app.js : tampilan website
- public/logos/*.svg : ikon model AI bergaya sesuai referensi gambar
- functions/api/chat.js : backend API (Cloudflare Pages Function)
- wrangler.toml : konfigurasi deploy
- README-ID.txt : panduan ini

1. UPLOAD KE CLOUDFLARE
Cara mudah:
1) Ekstrak ZIP di HP/komputer.
2) Buka Cloudflare Dashboard > Workers & Pages > Create > Pages.
3) Hubungkan repository Git atau gunakan upload aset statis jika tersedia.
   Untuk fitur chat API, deploy sebagai project Pages yang menyertakan folder `functions`.
4) Alternatif lewat terminal dari folder RafzAi-V2:
   npm install -D wrangler
   npx wrangler pages project create rafzai-v2
   npx wrangler pages deploy public --project-name rafzai-v2
   CATATAN: perintah deploy folder public saja tidak mengemas Pages Functions.
   Untuk deployment Functions via Wrangler, gunakan integrasi Pages project dengan source/repository
   atau `npx wrangler pages deploy` dari project yang dibangun melalui Wrangler sesuai dokumentasi Pages.
   Paling mudah: hubungkan folder project lengkap (public + functions) ke GitHub lalu import ke Pages.

2. PASANG API KEY DENGAN AMAN
JANGAN masukkan API key ke app.js atau index.html.
Di Cloudflare Pages:
Workers & Pages > rafzai-v2 > Settings > Variables and Secrets > Add.
Buat secret bernama:
PROVIDERS_JSON

Isi nilainya berupa JSON seperti contoh berikut (ganti URL, key, dan model dengan detail API provider Anda):

{
  "claude-fable-5.2": {
    "protocol": "anthropic",
    "url": "https://api.anthropic.com/v1/messages",
    "key": "ISI_API_KEY_CLAUDE",
    "model": "MODEL_ID_PROVIDER_ANDA",
    "max_tokens": 4096
  },
  "gpt-6.2-astra": {
    "protocol": "openai",
    "url": "https://API_PROVIDER_GPT_ANDA/v1/chat/completions",
    "key": "ISI_API_KEY_GPT",
    "model": "MODEL_ID_PROVIDER_ANDA"
  },
  "kimi-k3.1-pro": {
    "protocol": "openai",
    "url": "https://API_PROVIDER_KIMI_ANDA/v1/chat/completions",
    "key": "ISI_API_KEY_KIMI",
    "model": "MODEL_ID_PROVIDER_ANDA"
  },
  "glm-5.4": {
    "protocol": "openai",
    "url": "https://API_PROVIDER_GLM_ANDA/v1/chat/completions",
    "key": "ISI_API_KEY_GLM",
    "model": "MODEL_ID_PROVIDER_ANDA"
  },
  "qwen4-max": {
    "protocol": "openai",
    "url": "https://API_PROVIDER_QWEN_ANDA/v1/chat/completions",
    "key": "ISI_API_KEY_QWEN",
    "model": "MODEL_ID_PROVIDER_ANDA"
  },
  "deepseek-v4.1-flash-1017": {
    "protocol": "openai",
    "url": "https://API_PROVIDER_DEEPSEEK_ANDA/v1/chat/completions",
    "key": "ISI_API_KEY_DEEPSEEK",
    "model": "MODEL_ID_PROVIDER_ANDA"
  }
}

PENTING:
- Nama pilihan di website (mis. gpt-6.2-astra) adalah ID tampilan internal.
- Nilai `model` harus merupakan ID model yang benar-benar diberikan penyedia API Anda.
- URL harus endpoint API yang kompatibel dengan protokol yang dipilih.
- `protocol: "openai"` untuk endpoint OpenAI-compatible (request /v1/chat/completions).
- `protocol: "anthropic"` untuk endpoint format Anthropic Messages API.
- Tidak semua layanan mendukung endpoint/protokol yang sama. Sesuaikan berdasarkan dokumentasi provider API key Anda.
- Setelah mengubah secret, lakukan redeploy/restart deployment jika dashboard meminta.

3. CATATAN FITUR
- Pemilihan model melalui tombol model di atas kolom chat.
- Chat dikirim ke backend Cloudflare, API key tidak dikirim ke browser.
- Input suara menggunakan dukungan Speech Recognition browser (jika tersedia).
- Tombol lampiran pada versi ini hanya memilih/menampilkan nama file; upload isi file belum dihubungkan ke model.
- Riwayat chat belum disimpan permanen.
- Website ini tidak menyertakan API key. Anda harus mengisi secret sendiri.
- Model-model pada daftar adalah label pilihan. Pastikan provider Anda benar-benar menyediakan model dan akses API tersebut.

4. JIKA ERROR
- "PROVIDERS_JSON belum dipasang": buat secret dengan nama tepat tersebut.
- "Konfigurasi ... belum lengkap": periksa url, key, model pada JSON.
- HTTP 401/403: API key atau izin akses provider salah.
- HTTP 404: endpoint atau model ID salah.
- CORS: request provider dilakukan dari Worker, bukan langsung browser; pastikan endpoint provider dapat diakses dari Cloudflare Workers.
