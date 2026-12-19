import { NextRequest, NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { db } from "@/db/client";
import { customerAddresses, customers, stores, users } from "@/db/schema";
import { getCustomerSession } from "@/lib/auth/customer-session";
export const runtime = "nodejs";
export const dynamic = "force-dynamic";
async function getContext() {
 const user=await getCustomerSession();
 if(!user)return {response:NextResponse.json({message:"Silakan masuk terlebih dahulu."},{status:401})};
 const [store]=await db.select({id:stores.id}).from(stores).where(and(eq(stores.slug,"costa-demo"),eq(stores.status,"active"))).limit(1);
 if(!store)return {response:NextResponse.json({message:"Toko tidak ditemukan."},{status:404})};
 return {user,store};
}
export async function GET(){
 try{
  const ctx=await getContext();if("response" in ctx)return ctx.response;
  const [customer]=await db.select({id:customers.id,phone:customers.phone}).from(customers).where(and(eq(customers.storeId,ctx.store.id),eq(customers.userId,ctx.user.id))).limit(1);
  const addresses=customer?await db.select({id:customerAddresses.id,label:customerAddresses.label,recipientName:customerAddresses.recipientName,phone:customerAddresses.phone,addressLine:customerAddresses.addressLine,city:customerAddresses.city,district:customerAddresses.district,province:customerAddresses.province,postalCode:customerAddresses.postalCode,isDefault:customerAddresses.isDefault,createdAt:customerAddresses.createdAt}).from(customerAddresses).where(and(eq(customerAddresses.storeId,ctx.store.id),eq(customerAddresses.customerId,customer.id))).orderBy(customerAddresses.createdAt):[];
  const sortedAddresses=[...addresses].sort((a,b)=>Number(b.isDefault)-Number(a.isDefault));
  const address=sortedAddresses[0]??null;
  return NextResponse.json({phone:customer?.phone??"",address,addresses:sortedAddresses});
 }catch(error){console.error("[account-profile][get]",error);return NextResponse.json({message:"Profil tidak dapat dimuat."},{status:500});}
}
export async function PUT(request:NextRequest){
 try{
  const ctx=await getContext();if("response" in ctx)return ctx.response;
  const body=await request.json() as {fullName?:unknown;phone?:unknown;address?:Record<string,unknown>};
  const fullName=body.fullName===undefined?undefined:String(body.fullName).trim();
  if(fullName!==undefined&&(fullName.length<2||fullName.length>160))return NextResponse.json({message:"Nama lengkap harus terdiri dari 2–160 karakter."},{status:422});
  let phone:string|undefined;
  if(body.phone!==undefined){const digits=String(body.phone).replace(/\D/g,"");phone=digits.startsWith("0")?"62"+digits.slice(1):digits.startsWith("8")?"62"+digits:digits;if(!/^62[0-9]{8,13}$/.test(phone))return NextResponse.json({message:"Masukkan nomor HP Indonesia yang valid."},{status:422});}
  let address:{label:string;recipientName:string;phone:string;addressLine:string;city:string;district:string;province:string;postalCode:string|null}|undefined;
  if(body.address!==undefined){
   const a=body.address;const digits=String(a.phone??"").replace(/\D/g,"");const ap=digits.startsWith("0")?"62"+digits.slice(1):digits.startsWith("8")?"62"+digits:digits;
   address={label:String(a.label??"Rumah").trim(),recipientName:String(a.recipientName??ctx.user.fullName??"").trim(),phone:ap,addressLine:String(a.addressLine??"").trim(),city:String(a.city??"").trim(),district:String(a.district??"").trim(),province:String(a.province??"").trim(),postalCode:String(a.postalCode??"").trim()||null};
   if(!address.label||address.label.length>80||address.recipientName.length<2||address.recipientName.length>160||!/^62[0-9]{8,13}$/.test(ap)||address.addressLine.length<5||address.addressLine.length>2000||address.city.length<2||address.city.length>120||address.district.length<2||address.district.length>120||address.province.length<2||address.province.length>120||(address.postalCode?.length??0)>16)return NextResponse.json({message:"Periksa kembali nama penerima, nomor HP, alamat, kota, provinsi, dan kode pos."},{status:422});
  }
  if(fullName===undefined&&phone===undefined&&!address)return NextResponse.json({message:"Tidak ada perubahan profil."},{status:400});
  const now=new Date();
  await db.transaction(async tx=>{
   if(fullName!==undefined){await tx.update(users).set({fullName,updatedAt:now}).where(eq(users.id,ctx.user.id));await tx.update(customers).set({fullName,updatedAt:now}).where(and(eq(customers.storeId,ctx.store.id),eq(customers.userId,ctx.user.id)));}
   let [customer]=await tx.select({id:customers.id}).from(customers).where(and(eq(customers.storeId,ctx.store.id),eq(customers.userId,ctx.user.id))).limit(1);
   if(!customer&&(phone||address)){[customer]=await tx.insert(customers).values({storeId:ctx.store.id,userId:ctx.user.id,email:ctx.user.email,fullName:fullName??ctx.user.fullName??"Pelanggan",phone:phone??null,status:"active"}).returning({id:customers.id});}
   if(customer&&phone)await tx.update(customers).set({phone,updatedAt:now}).where(eq(customers.id,customer.id));
   if(customer&&address){
    const [existing]=await tx.select({id:customerAddresses.id}).from(customerAddresses).where(and(eq(customerAddresses.storeId,ctx.store.id),eq(customerAddresses.customerId,customer.id),eq(customerAddresses.isDefault,true))).limit(1);
    await tx.update(customerAddresses).set({isDefault:false,updatedAt:now}).where(and(eq(customerAddresses.storeId,ctx.store.id),eq(customerAddresses.customerId,customer.id)));
    const values={...address,storeId:ctx.store.id,customerId:customer.id,countryCode:"ID",isDefault:true,updatedAt:now};
    if(existing)await tx.update(customerAddresses).set(values).where(eq(customerAddresses.id,existing.id));else await tx.insert(customerAddresses).values(values);
   }
  });
  return NextResponse.json({message:address?"Alamat berhasil disimpan.":"Informasi profil berhasil disimpan.",...(fullName!==undefined?{fullName}:{}),...(phone?{phone}:{})});
 }catch(error){console.error("[account-profile][put]",error);return NextResponse.json({message:"Profil gagal disimpan. Coba lagi."},{status:500});}
}