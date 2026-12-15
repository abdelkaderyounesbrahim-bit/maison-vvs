"use client";
import { useState } from "react";
import { supabaseBrowser } from "@/lib/supabase/browser";
export default function AdminLoginPage(){
 const [error,setError]=useState("");const [busy,setBusy]=useState(false);
 async function submit(e:React.FormEvent<HTMLFormElement>){e.preventDefault();setBusy(true);setError("");const data=new FormData(e.currentTarget);try{const {error}=await supabaseBrowser().auth.signInWithPassword({email:String(data.get("email")),password:String(data.get("password"))});if(error)throw error;window.location.assign("/admin");}catch{setError("تعذر تسجيل الدخول. تحقق من البريد الإلكتروني وكلمة المرور.");setBusy(false);}}
 return <main className="container flex min-h-[60vh] max-w-md items-center py-16"><form onSubmit={submit} className="w-full space-y-5 border bg-white p-7"><h1 className="text-2xl font-semibold">دخول الإدارة</h1><label className="block text-sm">البريد الإلكتروني<input name="email" type="email" autoComplete="username" required dir="ltr" className="mt-2 w-full border p-3 text-left"/></label><label className="block text-sm">كلمة المرور<input name="password" type="password" autoComplete="current-password" required className="mt-2 w-full border p-3"/></label><button disabled={busy} className="w-full bg-[#171717] p-3 font-bold text-white disabled:opacity-50">{busy?"جارٍ الدخول...":"تسجيل الدخول"}</button>{error&&<p role="alert" className="text-sm text-red-600">{error}</p>}</form></main>;
}
