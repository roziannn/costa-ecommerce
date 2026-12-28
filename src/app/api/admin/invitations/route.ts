import { NextRequest, NextResponse } from "next/server";
import { createHash, randomBytes } from "node:crypto";
import { and, eq, isNull, gt } from "drizzle-orm";
import { db } from "@/db/client";
import { authTokens, roles, userRoles, users } from "@/db/schema";
import { AuthorizationError, requireStoreRole } from "@/lib/auth/authorization";
import { sendBrevoEmail } from "@/lib/email/brevo";
export const runtime="nodejs";
const hash=(s:string)=>createHash("sha256").update(s).digest("hex");
const esc=(s:string)=>s.replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]??c));

export async function GET(request:NextRequest){
 try{
  const {store}=await requireStoreRole(["store_admin"]);
  const roleId=request.nextUrl.searchParams.get("roleId")||"";
  if(!roleId)return NextResponse.json({message:"Role tidak valid."},{status:422});
  const [role]=await db.select({id:roles.id}).from(roles).where(and(eq(roles.id,roleId),eq(roles.storeId,store.id))).limit(1);
  if(!role)return NextResponse.json({message:"Role tidak ditemukan."},{status:404});
  const active=await db.select({id:users.id,email:users.email,fullName:users.fullName,status:users.status,createdAt:userRoles.createdAt})
   .from(userRoles).innerJoin(users,eq(userRoles.userId,users.id))
   .where(and(eq(userRoles.roleId,roleId),eq(userRoles.storeId,store.id)));
  const pending=await db.select({id:users.id,email:users.email,fullName:users.fullName,expiresAt:authTokens.expiresAt,createdAt:authTokens.createdAt})
   .from(authTokens).innerJoin(users,eq(authTokens.userId,users.id))
   .where(and(eq(authTokens.roleId,roleId),eq(authTokens.purpose,"admin_invite"),isNull(authTokens.consumedAt),gt(authTokens.expiresAt,new Date()),eq(users.status,"inactive")));
  const activeIds=new Set(active.map(u=>u.id));
  const list=[
   ...active.map(u=>({id:u.id,email:u.email,name:u.fullName,status:u.status==="active"?"Aktif":"Nonaktif",createdAt:u.createdAt})),
   ...pending.filter(u=>!activeIds.has(u.id)).map(u=>({id:u.id,email:u.email,name:u.fullName,status:"Menunggu registrasi",createdAt:u.createdAt}))
  ].sort((a,b)=>b.createdAt.getTime()-a.createdAt.getTime());
  return NextResponse.json({users:list});
 }catch(e){console.error("[admin-invitation-list]",e);const status=e instanceof AuthorizationError?e.statusCode:503;const detail=e instanceof Error?e.message:"Unknown error";return NextResponse.json({message:process.env.NODE_ENV==="development"?`Daftar user gagal dimuat: ${detail}`:"Daftar user gagal dimuat.",...(e instanceof AuthorizationError?{}:{})},{status});}
}

export async function POST(request:NextRequest){
 try{
  const {store,user:inviter}=await requireStoreRole(["store_admin"]);
  const form=await request.formData(); const email=String(form.get("email")??"").trim().toLowerCase(); const roleId=String(form.get("roleId")??"");
  if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)||email.length>255||!roleId)return NextResponse.json({message:"Email atau role tidak valid."},{status:422});
  const [role]=await db.select({id:roles.id,name:roles.name,code:roles.code}).from(roles).where(and(eq(roles.id,roleId),eq(roles.storeId,store.id))).limit(1);
  if(!role||role.code==="store_admin")return NextResponse.json({message:"Role tidak valid."},{status:422});
  const [existing]=await db.select({id:users.id}).from(users).where(eq(users.email,email)).limit(1);
  if(existing)return NextResponse.json({message:"Email sudah terdaftar. Gunakan email lain."},{status:409});
  const [pending]=await db.insert(users).values({email,status:"inactive",passwordHash:null}).returning({id:users.id});
  if(!pending)throw new Error("Unable to create invitation.");
  try{
   const token=randomBytes(32).toString("base64url");
   await db.insert(authTokens).values({userId:pending.id,roleId:role.id,tokenHash:hash(token),purpose:"admin_invite",expiresAt:new Date(Date.now()+48*60*60*1000)});
   const base=process.env.NEXT_PUBLIC_APP_URL?.trim()||process.env.APP_URL?.trim(); if(!base)throw new Error("App URL missing");
   const url=new URL("/admin-register",base);url.searchParams.set("token",token);
   await sendBrevoEmail({to:{email},subject:"Undangan akses admin Costa",textContent:`Kamu diundang oleh ${inviter.fullName||inviter.email} sebagai ${role.name}. Selesaikan registrasi: ${url.toString()} (berlaku 48 jam).`,htmlContent:`<div style="font-family:Arial,sans-serif;max-width:560px;margin:auto;color:#171717"><h2>Undangan Admin Costa</h2><p>Kamu diundang sebagai <strong>${esc(role.name)}</strong>.</p><p>Tautan berlaku 48 jam.</p><p><a href="${url.toString()}" style="background:#111;color:#fff;padding:13px 22px;border-radius:999px;text-decoration:none">Terima undangan</a></p></div>`});
  }catch(e){await db.delete(users).where(eq(users.id,pending.id));throw e;}
  return NextResponse.json({message:`Undangan untuk ${email} sebagai ${role.name} berhasil dikirim.`},{status:201});
 }catch(e){console.error("[admin-invitation]",e);const status=e instanceof AuthorizationError?e.statusCode:503;const detail=e instanceof Error?e.message:"Unknown error";return NextResponse.json({message:process.env.NODE_ENV==="development"?`Undangan gagal dikirim: ${detail}`:"Undangan gagal dikirim. Periksa konfigurasi email dan coba lagi."},{status});}
}