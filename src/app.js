const PAGE = 20;
const json = (body,status=200,headers={})=> Response.json(body, {status, headers});

function readCursor(c,total){
    if(c===null) return 0;
    try{
        const {o} = JSON.parse(atob(c)); // atob(c) decodes a Base64 string.
        return Number.isInteger(o) && o>=0 && o<total && o%PAGE===0 ? o:null;
    }catch{
        return null;
    }
}

export async function handle(req, {messages, teams, key, flag, allow}){
    const url = new URL(req.url);
    const token = req.headers.get("X-Team-Token");
    if (!teams.has(token)) return json({error: "Missing or wrong Team-Token"}, 401);
    if (!(await allow(token))) return json({error:"Too many requests. Slow down"}, 429, {"Retry-After":"10"});

    if(url.pathname==="/api/messages" && req.method === "GET"){
        const o = readCursor(url.searchParams.get("cursor"),messages.length);
        if (o===null) return json({error: "Bad cursor"},400);
        const end = o + PAGE;
        return json({
            messages: messages.slice(o,end),
            next: end<messages.length?btoa(JSON.stringify({o:end})):null,
        });
    }
    if (url.pathname==="/api/vault" && req.method==="POST"){
        const body = await req.json().catch(()=> null);
        return body?.key===key?json({flag}):json({error:"Vault stays shut."},403);
    }
    return json({error:"Not found"},404);

}