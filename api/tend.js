// Once a day this reads one flower, so the garden's free database stays awake.
const URL_ = 'https://kuohgvaeadshebgbdkxx.supabase.co', KEY = 'sb_publishable_Fx0vfxui2eH2bd7v8eLZmg_bMKXlu3u';
module.exports = async (req, res) => {
  try { const r = await fetch(`${URL_}/rest/v1/flowers?select=id&limit=1`, { headers: { apikey: KEY } }); res.status(r.ok ? 200 : 502).json({ awake: r.ok }); }
  catch (e) { res.status(502).json({ awake: false }); }
};
