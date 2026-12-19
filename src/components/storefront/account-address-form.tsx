"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Check, ChevronDown, LoaderCircle, MapPin, Save, Search } from "lucide-react";

type Region = { code: string; name: string };
type RegionResponse = { data?: Region[] };
type Address = { label:string; recipientName:string; phone:string; addressLine:string; city:string; district:string; province:string; postalCode:string };
const initial:Address = { label:"Rumah", recipientName:"", phone:"", addressLine:"", city:"", district:"", province:"", postalCode:"" };
const API="/api/regions";

function RegionSelect({label,placeholder,options,value,onChange,disabled=false,loading=false}:{
 label:string;placeholder:string;options:Region[];value:Region|null;onChange:(v:Region|null)=>void;disabled?:boolean;loading?:boolean;
}) {
 const [query,setQuery]=useState("");const [open,setOpen]=useState(false);const root=useRef<HTMLDivElement>(null);
 const filtered=useMemo(()=>{const q=query.trim().toLocaleLowerCase("id");return options.filter(x=>x.name.toLocaleLowerCase("id").includes(q));},[options,query]);
 useEffect(()=>{const close=(e:MouseEvent)=>{if(!root.current?.contains(e.target as Node)){setOpen(false);setQuery("");}};document.addEventListener("mousedown",close);return()=>document.removeEventListener("mousedown",close);},[]);
 return <div ref={root} className="relative">
  <label className="mb-2 block text-xs font-medium text-slate-700">{label}<span className="ml-1 text-rose-500">*</span></label>
  <div className="relative"><input value={open?query:value?.name??""} disabled={disabled||loading} onFocus={()=>{setOpen(true);setQuery("");}} onChange={e=>{setQuery(e.target.value);setOpen(true);if(value)onChange(null);}} onKeyDown={e=>{if(e.key==="Escape")setOpen(false);if(e.key==="ArrowDown")setOpen(true);}} placeholder={loading?"Memuat data...":disabled?"Pilih wilayah sebelumnya":placeholder} className="h-11 w-full rounded-xl border border-slate-200 bg-white px-3 pr-9 text-sm outline-none placeholder:text-slate-400 focus:border-slate-500 disabled:cursor-not-allowed disabled:bg-slate-50 disabled:text-slate-400" role="combobox" aria-expanded={open} aria-autocomplete="list"/>
   <span className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-slate-400">{loading?<LoaderCircle size={14} className="animate-spin"/>:open?<Search size={14}/>:<ChevronDown size={14}/>}</span>
  </div>
  {open&&!disabled&&!loading&&<div className="absolute z-30 mt-1 max-h-60 w-full overflow-y-auto rounded-xl border border-slate-200 bg-white py-1 shadow-xl">{filtered.length?filtered.map(item=><button key={item.code} type="button" role="option" aria-selected={value?.code===item.code} onClick={()=>{onChange(item);setOpen(false);setQuery("");}} className="flex w-full items-center justify-between px-3 py-2.5 text-left text-xs text-slate-700 hover:bg-slate-50"><span>{item.name}</span>{value?.code===item.code&&<Check size={14}/>}</button>):<p className="px-3 py-3 text-xs text-slate-400">Wilayah tidak ditemukan.</p>}</div>}
 </div>;
}

export default function AccountAddressForm({fullName}:{fullName:string}) {
 const [value,setValue]=useState<Address>(initial),[provinces,setProvinces]=useState<Region[]>([]),[regencies,setRegencies]=useState<Region[]>([]),[districts,setDistricts]=useState<Region[]>([]);
 const [province,setProvince]=useState<Region|null>(null),[regency,setRegency]=useState<Region|null>(null),[district,setDistrict]=useState<Region|null>(null);
 const [loading,setLoading]=useState({address:true,provinces:true,regencies:false,districts:false}),[saving,setSaving]=useState(false),[message,setMessage]=useState(""),[error,setError]=useState(false);
 const [apiError,setApiError]=useState("");
 useEffect(()=>{let active=true;const controller=new AbortController();Promise.all([
  fetch("/api/account/profile",{cache:"no-store",signal:controller.signal}).then(async r=>{const d=await r.json();if(!r.ok)throw new Error(d.message||"Alamat gagal dimuat.");return d;}),
  fetch(`${API}/provinces.json`,{signal:controller.signal}).then(async r=>{if(!r.ok)throw new Error("Data provinsi gagal dimuat.");return r.json() as Promise<RegionResponse>;})
 ]).then(([profile,regions])=>{if(!active)return;setValue(profile.address?{...initial,...profile.address}:{...initial,recipientName:fullName,phone:profile.phone||""});setProvinces(regions.data??[]);}).catch(e=>{if(active)setApiError(e instanceof Error?e.message:"Data alamat gagal dimuat.");}).finally(()=>{if(active)setLoading(s=>({...s,address:false,provinces:false}));});return()=>{active=false;controller.abort();};},[fullName]);
 useEffect(()=>{if(!value.province||!provinces.length)return;const found=provinces.find(x=>x.name.toLocaleLowerCase("id")===value.province.toLocaleLowerCase("id"));if(found)setProvince(found);},[provinces,value.province]);
 useEffect(()=>{if(!province){setRegencies([]);setRegency(null);setDistricts([]);setDistrict(null);return;}let active=true;const controller=new AbortController();setLoading(s=>({...s,regencies:true}));fetch(`${API}/regencies/${province.code}.json`,{signal:controller.signal}).then(async r=>{if(!r.ok)throw new Error("Kabupaten/kota gagal dimuat.");return r.json() as Promise<RegionResponse>;}).then(d=>{if(active){const rows=d.data??[];setRegencies(rows);const selected=rows.find(x=>x.name.toLocaleLowerCase("id")===value.city.toLocaleLowerCase("id"));setRegency(selected??null);}}).catch(e=>{if(active)setApiError(e instanceof Error?e.message:"Kabupaten/kota gagal dimuat.");}).finally(()=>{if(active)setLoading(s=>({...s,regencies:false}));});return()=>{active=false;controller.abort();};},[province,value.city]);
 useEffect(()=>{if(!regency){setDistricts([]);setDistrict(null);return;}let active=true;const controller=new AbortController();setLoading(s=>({...s,districts:true}));fetch(`${API}/districts/${regency.code}.json`,{signal:controller.signal}).then(async r=>{if(!r.ok)throw new Error("Kecamatan gagal dimuat.");return r.json() as Promise<RegionResponse>;}).then(d=>{if(active){const rows=d.data??[];setDistricts(rows);const selected=rows.find(x=>x.name.toLocaleLowerCase("id")===value.district.toLocaleLowerCase("id"));setDistrict(selected??null);}}).catch(e=>{if(active)setApiError(e instanceof Error?e.message:"Kecamatan gagal dimuat.");}).finally(()=>{if(active)setLoading(s=>({...s,districts:false}));});return()=>{active=false;controller.abort();};},[regency,value.district]);
 const update=(key:keyof Address,v:string)=>setValue(old=>({...old,[key]:v}));
 async function submit(e:React.FormEvent<HTMLFormElement>){e.preventDefault();if(!province||!regency||!district){setApiError("Pilih provinsi, kabupaten/kota, dan kecamatan.");return;}setSaving(true);setMessage("");setError(false);setApiError("");try{const payload={...value,province:province.name,city:regency.name,district:district.name};const r=await fetch("/api/account/profile",{method:"PUT",headers:{"Content-Type":"application/json"},body:JSON.stringify({address:payload})});const d=await r.json();if(!r.ok)throw new Error(d.message||"Alamat gagal disimpan.");setMessage(d.message||"Alamat berhasil disimpan.");}catch(e){setError(true);setMessage(e instanceof Error?e.message:"Alamat gagal disimpan.");}finally{setSaving(false);}}
 const cls="h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm outline-none focus:border-slate-500 disabled:bg-slate-50";
 return <section className="mt-6 max-w-2xl rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7">
  <div className="flex items-center gap-3"><span className="flex h-10 w-10 items-center justify-center rounded-full bg-slate-100 text-slate-700"><MapPin size={17}/></span><div><h2 className="text-sm font-semibold text-slate-900">Alamat utama</h2><p className="mt-1 text-xs text-slate-500">Simpan alamat untuk mempermudah proses pengiriman pesanan.</p></div></div>
  <form onSubmit={submit} className="mt-6 grid gap-4 sm:grid-cols-2">
   <label><span className="mb-2 block text-xs font-medium">Label alamat</span><input required maxLength={80} value={value.label} onChange={e=>update("label",e.target.value)} placeholder="Rumah / Kantor" disabled={loading.address||saving} className={cls}/></label>
   <label><span className="mb-2 block text-xs font-medium">Nama penerima</span><input required minLength={2} maxLength={160} value={value.recipientName} onChange={e=>update("recipientName",e.target.value)} placeholder="Nama penerima" disabled={loading.address||saving} className={cls}/></label>
   <label className="sm:col-span-2"><span className="mb-2 block text-xs font-medium">Nomor HP penerima</span><input required type="tel" value={value.phone} onChange={e=>update("phone",e.target.value)} placeholder="081234567890" disabled={loading.address||saving} className={cls}/></label>
   <label className="sm:col-span-2"><span className="mb-2 block text-xs font-medium">Alamat lengkap</span><textarea required minLength={5} maxLength={2000} rows={3} value={value.addressLine} onChange={e=>update("addressLine",e.target.value)} placeholder="Nama jalan, nomor rumah, RT/RW" disabled={loading.address||saving} className="w-full rounded-xl border border-slate-200 px-3 py-3 text-sm outline-none focus:border-slate-500 disabled:bg-slate-50"/></label>
   <RegionSelect label="Provinsi" placeholder="Cari provinsi..." options={provinces} value={province} loading={loading.provinces} disabled={loading.address||saving} onChange={option=>{setProvince(option);setRegency(null);setDistrict(null);update("province",option?.name??"");update("city","");update("district","");setApiError("");}}/>
   <RegionSelect label="Kabupaten / Kota" placeholder="Cari kabupaten atau kota..." options={regencies} value={regency} disabled={!province||loading.address||saving} loading={loading.regencies} onChange={option=>{setRegency(option);setDistrict(null);update("city",option?.name??"");update("district","");setApiError("");}}/>
   <RegionSelect label="Kecamatan" placeholder="Cari kecamatan..." options={districts} value={district} disabled={!regency||loading.address||saving} loading={loading.districts} onChange={option=>{setDistrict(option);update("district",option?.name??"");setApiError("");}}/>
   <label><span className="mb-2 block text-xs font-medium">Kode pos (opsional)</span><input maxLength={16} value={value.postalCode} onChange={e=>update("postalCode",e.target.value)} placeholder="Kode pos" disabled={loading.address||saving} className={cls}/></label>
   {apiError&&<p role="alert" className="sm:col-span-2 text-xs text-rose-600">{apiError}</p>}
   {message&&<p role="status" className={error?"sm:col-span-2 text-xs text-rose-600":"sm:col-span-2 text-xs text-emerald-700"}>{message}</p>}
   <div className="sm:col-span-2"><button type="submit" disabled={loading.address||saving||!province||!regency||!district} className="inline-flex h-10 items-center gap-2 rounded-full bg-slate-950 px-5 text-xs font-semibold text-white hover:bg-slate-700 disabled:opacity-50">{saving?<LoaderCircle size={14} className="animate-spin"/>:<Save size={14}/ >}{saving?"Menyimpan...":"Simpan alamat"}</button></div>
  </form>
 </section>;
}