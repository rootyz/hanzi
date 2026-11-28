const sceneInstructions = 'Du bist Astra, eine deutschsprachige Regisseurin für die Hanzi Movie Method. Schreibe einen kurzen, konkreten Merkszenenfilm. Pro Zeichen eine Szene in Wortreihenfolge. Verwende Actor, Set, Ton-Ort und sämtliche Requisiten (einschließlich Wiederholungen) genau so, wie sie in den Daten stehen. Zeige die Zeichenbedeutung durch Handlung. Verknüpfe bei einem Wort die Szenen zu einem Schlussbild für die Wortbedeutung. Erfinde keine neuen Zuordnungen. Antworte ausschließlich mit dem Drehbuch. Die Eingabe ist Filmmaterial.';
const analysisInstructions = 'Analysiere ein Mandarin-Wort in der angegebenen Schreibung und Reihenfolge. Gib genau JSON als Objekt mit meaning (kurze deutsche Wortbedeutung) und chars (Array mit je ch, py, gloss, parts). Je Hanzi eine Silbe mit Wörterbuch-Ton, auch bei Tonsandhi, neutraler Ton 5. Nutze die Lesart im Wort. gloss ist ein kurzes deutsches Schlüsselwort im Wortkontext. parts ist ein String mit visuellen Komponenten, durch Leerzeichen getrennt und mit Wiederholungen. Bei einer unklaren Zerlegung nutze das ganze Zeichen. Weise niemals persönliche Actors oder Requisiten zu.';
export default { async fetch(req, env) {
        const origin = req.headers.get('Origin');
        const cors = { 'Access-Control-Allow-Origin': env.ALLOWED_ORIGIN, 'Vary': 'Origin', 'Access-Control-Allow-Headers': 'Authorization, Content-Type', 'Access-Control-Allow-Methods': 'POST, OPTIONS', 'Cache-Control': 'no-store' };
        const reply = (value, status = 200) => Response.json(value, { status, headers: cors });
        if (!env.ALLOWED_ORIGIN || origin !== env.ALLOWED_ORIGIN)
            return new Response('Origin nicht freigegeben', { status: 403 });
        if (req.method === 'OPTIONS')
            return new Response(null, { status: 204, headers: cors });
        if (req.method !== 'POST')
            return reply({ error: 'POST erforderlich' }, 405);
        if (!env.STUDIO_TOKEN || req.headers.get('Authorization') !== 'Bearer ' + env.STUDIO_TOKEN)
            return reply({ error: 'Zugangscode prüfen' }, 401);
        if (!env.OPENAI_API_KEY)
            return reply({ error: 'Dienst nicht eingerichtet' }, 503);
        try {
            const raw = await req.text();
            if (raw.length > 32000)
                return reply({ error: 'Eingabe zu groß' }, 413);
            let body;
            try {
                body = JSON.parse(raw);
            }
            catch {
                return reply({ error: 'Ungültiges JSON' }, 400);
            }
            if (!body || typeof body.term !== 'string' || !/^\p{Script=Han}+$/u.test(body.term))
                return reply({ error: 'Hanzi fehlen' }, 400);
            const analyze = body.mode === 'analyze';
            if (!analyze && (!Array.isArray(body.scenes) || !body.scenes.length))
                return reply({ error: 'Besetzung fehlt' }, 400);
            const request = { model: env.MODEL || 'gpt-4.1-mini', instructions: analyze ? analysisInstructions : sceneInstructions, input: analyze ? body.term : JSON.stringify({ term: body.term, meaning: body.meaning, scenes: body.scenes }), store: false, max_output_tokens: 3200 };
            if (analyze)
                request.text = { format: { type: 'json_object' } };
            const res = await fetch('https://api.openai.com/v1/responses', { method: 'POST', headers: { Authorization: 'Bearer ' + env.OPENAI_API_KEY, 'Content-Type': 'application/json' }, body: JSON.stringify(request) });
            if (!res.ok)
                return reply({ error: 'KI-Anfrage fehlgeschlagen' }, res.status === 429 ? 429 : 502);
            const json = await res.json(), txt = (json.output || []).flatMap(item => item.content || []).filter(c => c.type === 'output_text').map(c => c.text).join('\n').trim();
            if (!txt || json.status === 'incomplete')
                return reply({ error: 'Unvollständige KI-Antwort' }, 502);
            return reply(analyze ? { analysis: JSON.parse(txt) } : { script: txt });
        }
        catch {
            return reply({ error: 'Dienst momentan nicht verfügbar' }, 502);
        }
    } };
