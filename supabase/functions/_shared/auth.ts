// _shared/auth.ts

import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

export async function obtenerUserId(req: Request): Promise<string | null>{
    try{
        const authHeader = req.headers.get("Authorization");
        if(!authHeader) return null;

        const supabaseUser = createClient(
            Deno.env.get("SUPABASE_URL")!,
            Deno.env.get("SUPABASE_ANON_KEY")!,
            { global: {headers: {Authorization: authHeader}}}
        );

        const {data:{user}, error} = await supabaseUser.auth.getUser();

        if(error || !user)return null;
        return user.id;
    } catch(e){
        console.error("obtenerUserId falló (se continúa como invitado): ", e)
        return null;
    }
}