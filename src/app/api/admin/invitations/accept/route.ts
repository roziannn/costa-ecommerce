import { NextRequest,NextResponse } from "next/server";
import { createHash,randomBytes,scrypt as scryptCallback } from "node:crypto";
import { promisify } from "node:util";
import { and,eq,gt,isNull } from "drizzle-orm";
import { db } from "@/db/client";
import { authTokens,roles,stores,userRoles,users } from "@/db/schema";
const scrypt=promisify(scryptCallback);const hash=(s:string)=>createHash("sha256").update(s).digest("hex");
export const runtime="nodejs";
export async function POST(request:NextRequest){
 try{
  const body=await request.json() as {token?:unknown;fullName?:unknown;password?:unknown};
  const token=String(body.token??"");const fullName=String(body.fullName??"").trim();const password=String(body.password??"");
  if(!token||token.length>200||fullName.length<2||fullName.length>160||password.length<8||password.length>128)return NextResponse.json({message:"Data registrasi tidak valid. Password minimal 8 karakter."},{status:422});
  const [invitation]=await db.select({tokenId:authTokens.id,userId:authTokens.userId,roleId:authTokens.roleId,email:users.email})
   .from(authTokens).innerJoin(users,eq(authTokens.userId,users.id))
   .where(and(eq(authTokens.tokenHash,hash(token)),eq(authTokens.purpose,"admin_invite"),isNull(authTokens.consumedAt),gt(authTokens.expiresAt,new Date()),eq(users.status,"inactive")))
   .limit(1);
  if(!invitation||!invitation.roleId)return NextResponse.json({message:"Undangan tidak valid atau sudah kedaluwarsa."},{status:400});
  const [role]=await db.select({id:roles.id,storeId:roles.storeId,code:roles.code}).from(roles).where(eq(roles.id,invitation.roleId)).limit(1);
  if(!role||!role.storeId||role.code==="store_admin")return NextResponse.json({message:"Role undangan sudah tidak tersedia."},{status:400});
  const [store]=await db.select({id:stores.id}).from(stores).where(and(eq(stores.id,role.storeId),eq(stores.slug,"costa-demo"),eq(stores.status,"active"))).limit(1);
  if(!store)return NextResponse.json({message:"Store tidak tersedia."},{status:400});
  const salt=randomBytes(16).toString("hex");const derived=(await scrypt(password,salt,64)) as Buffer;const passwordHash="scrypt$"+salt+"$"+derived.toString("hex");const now=new Date();
  await db.transaction(async tx=>{
   await tx.update(users).set({fullName,passwordHash,status:"active",emailVerifiedAt:now,updatedAt:now}).where(eq(users.id,invitation.userId));
   await tx.insert(userRoles).values({userId:invitation.userId,roleId:role.id,storeId:store.id}).onConflictDoNothing();
   await tx.update(authTokens).set({consumedAt:now}).where(eq(authTokens.id,invitation.tokenId));
  });
  return NextResponse.json({message:"Akun admin berhasil diaktifkan. Silakan login melalui /admin-login."});
 }catch(error){console.error("[admin-invitation-accept]",error);return NextResponse.json({message:"Registrasi belum dapat diproses. Silakan coba lagi."},{status:500});}
}