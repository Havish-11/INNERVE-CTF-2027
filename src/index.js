import messages from "./messages.json";
import tokens from "./teams.json";
import {handle} from "./app";

const teams = new Set(tokens);

export default {
    fetch: (req,env) => 
        handle(req,{
            messages, teams, key: env.VAULT_KEY, flag: env.FLAG,
            allow:async(t) => (await env.LIMITER.limit({key:t})).success,
    })
}