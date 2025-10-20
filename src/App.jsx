import React, { useEffect, useMemo, useState } from 'react'
import { saveAs } from 'file-saver'
import * as XLSX from 'xlsx'
import jsPDF from 'jspdf'
import 'jspdf-autotable'
import { Plus, Edit, Trash2, ArrowDownCircle, FileSpreadsheet, FileText, Home, AlertTriangle, Moon, Sun } from 'lucide-react'
import NavButton from './components/NavButton'

export default function App(){
  const [items, setItems] = useState(() => { try { return JSON.parse(localStorage.getItem('stock_items_v1')||'[]') } catch(e){return []} })
  const [form, setForm] = useState({ id:'', code:'', name:'', qty:'', unit:'قطعة', price:'', date:new Date().toISOString().slice(0,10), notes:'', alertLevel:5 })
  const [withdraw, setWithdraw] = useState({ itemId:'', qty:'', date:new Date().toISOString().slice(0,10), notes:'' })
  const [view, setView] = useState('dashboard')
  const [filterText, setFilterText] = useState('')
  const [darkMode, setDarkMode] = useState(() => localStorage.getItem('dark_mode')==='true')

  useEffect(()=> localStorage.setItem('stock_items_v1', JSON.stringify(items)), [items])
  useEffect(()=> localStorage.setItem('dark_mode', darkMode), [darkMode])

  const resetForm = ()=> setForm({ id:'', code:'', name:'', qty:'', unit:'قطعة', price:'', date:new Date().toISOString().slice(0,10), notes:'', alertLevel:5 })
  const genId = ()=> Date.now().toString(36)+Math.random().toString(36).slice(2,7)

  const validateItem = (f)=>{ if(!f.name.trim()) return 'اسم الصنف مطلوب'; if(isNaN(Number(f.qty))||Number(f.qty)<0) return 'الكمية يجب أن تكون رقمًا غير سالب'; if(isNaN(Number(f.price))||Number(f.price)<0) return 'سعر الوحدة يجب أن يكون رقمًا غير سالب'; return null }

  const handleSaveItem = ()=>{
    const err = validateItem(form); if(err) return alert(err)
    const total = Number(form.qty)*Number(form.price||0)
    if(form.id){ setItems(prev=> prev.map(it=> it.id===form.id? {...it,...form, qty:Number(form.qty), price:Number(form.price), total, alertLevel:Number(form.alertLevel)}: it )) }
    else{ const newItem = {...form, id:genId(), qty:Number(form.qty||0), price:Number(form.price||0), total, alertLevel:Number(form.alertLevel)}; setItems(prev=> [newItem, ...prev]) }
    resetForm(); setView('dashboard')
  }

  const handleEdit = (id)=>{ const it = items.find(i=>i.id===id); if(!it) return; setForm({...it}); setView('add') }
  const handleDelete = (id)=>{ if(!confirm('هل أنت متأكد من حذف الصنف؟')) return; setItems(prev=> prev.filter(i=>i.id!==id)) }

  const handleWithdraw = ()=>{ if(!withdraw.itemId) return alert('اختر صنفًا للسحب'); if(isNaN(Number(withdraw.qty))||Number(withdraw.qty)<=0) return alert('الكمية المسحوبة يجب أن تكون رقمًا موجبًا'); const q=Number(withdraw.qty)
    setItems(prev=> prev.map(it=>{ if(it.id!==withdraw.itemId) return it; if(it.qty<q){ alert('الكمية المسحوبة أكبر من الكمية المتوفرة!'); return it } const newQty=it.qty-q; const newTotal = Number((newQty*it.price).toFixed(2)); return {...it, qty:newQty, total:newTotal}}))
    setWithdraw({ itemId:'', qty:'', date:new Date().toISOString().slice(0,10), notes:''}); setView('dashboard') }

  const totalStockValue = useMemo(()=> items.reduce((s,it)=> s + Number(it.total||0), 0), [items])
  const lowStockItems = items.filter(it=> Number(it.qty) <= Number(it.alertLevel))
  const visibleItems = items.filter(it=> filterText ? `${it.code} ${it.name}`.toLowerCase().includes(filterText.trim().toLowerCase()) : true )

  const exportExcel = ()=>{ const wsData = [['رقم الصنف','اسم الصنف','الكمية','الوحدة','السعر','الإجمالي'], ...items.map(it=>[it.code||'', it.name, it.qty, it.unit, it.price, it.total])]; const wb = XLSX.utils.book_new(); XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(wsData), 'المخزون'); const wbout = XLSX.write(wb, {bookType:'xlsx', type:'array'}); saveAs(new Blob([wbout], {type:'application/octet-stream'}), `stock_${new Date().toISOString().slice(0,10)}.xlsx`) }

  const exportPDF = ()=>{ const doc = new jsPDF({ unit:'pt', format:'a4' }); doc.text('تقرير المخزون', 520, 40, { align:'right' }); doc.autoTable({ head:[['رقم الصنف','اسم','كمية','وحدة','سعر','إجمالي']], body: items.map(it=>[it.code||'', it.name, it.qty, it.unit, it.price, it.total]), styles:{halign:'right'}, startY:60 }); doc.text(`إجمالي المخزون: ${totalStockValue}`, 520, doc.lastAutoTable.finalY + 30, { align:'right' }); doc.save('تقرير_المخزون.pdf') }

  return (
    <div className={`${darkMode? 'bg-gray-900 text-gray-100' : 'bg-gradient-to-b from-gray-50 to-gray-100 text-gray-800'} min-h-screen p-4`} dir="rtl">
      <div className="max-w-6xl mx-auto">
        <header className="flex flex-wrap items-center justify-between mb-6 border-b pb-3">
          <h1 className="text-2xl font-bold flex items-center gap-2"><Home className="text-blue-500"/> تطبيق إدارة مخازن الأرجوان</h1>
          <div className="flex gap-2 items-center">
            <button onClick={()=>setDarkMode(!darkMode)} className={`p-2 rounded-full ${darkMode? 'bg-gray-800' : 'bg-gray-200'}`}>
              {darkMode? <Sun className="text-yellow-400"/> : <Moon className="text-gray-800"/>}
            </button>
            <nav className="flex flex-wrap gap-2">
              <NavButton icon={Home} label="الرئيسية" active={view==='dashboard'} onClick={()=>setView('dashboard')} darkMode={darkMode}/>
              <NavButton icon={Plus} label="إضافة صنف" active={view==='add'} onClick={()=>{ resetForm(); setView('add') }} className="bg-green-600 text-white" />
              <NavButton icon={ArrowDownCircle} label="سحب" active={view==='withdraw'} onClick={()=>setView('withdraw')} className="bg-yellow-600 text-white" />
              <NavButton icon={FileText} label="التقارير" active={view==='reports'} onClick={()=>setView('reports')} className="bg-gray-700 text-white" />
            </nav>
          </div>
        </header>

        {view==='dashboard' && (
          <section>
            <div className="mb-4 flex flex-col md:flex-row md:items-center md:justify-between gap-3">
              <input value={filterText} onChange={(e)=>setFilterText(e.target.value)} placeholder="🔍 بحث باسم أو رقم الصنف" className="p-2 border rounded w-full md:w-64" />
              <div className="flex items-center gap-2">
                <span className="font-medium">إجمالي المخزون: <strong className="text-blue-700">{totalStockValue.toFixed(2)}</strong></span>
                <button onClick={exportExcel} className="p-2 bg-green-600 text-white rounded flex items-center gap-1"><FileSpreadsheet size={14}/> Excel</button>
                <button onClick={exportPDF} className="p-2 bg-red-600 text-white rounded flex items-center gap-1"><FileText size={14}/> PDF</button>
              </div>
            </div>

            {lowStockItems.length>0 && (
              <div className="mb-4 p-3 bg-yellow-100 border border-yellow-300 rounded flex items-center gap-2">
                <AlertTriangle /> <span>تنبيه: هناك {lowStockItems.length} أصناف منخفضة بالمخزون.</span>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {visibleItems.map(it=> (
                <div key={it.id} className={`p-3 rounded-lg shadow-sm bg-white border ${it.qty<=it.alertLevel? 'border-red-400': 'border-gray-200'}`}>
                  <div className="flex justify-between items-start mb-2">
                    <div>
                      <h3 className="font-semibold text-gray-800">{it.name}</h3>
                      <p className="text-sm text-gray-500">رمز: {it.code}</p>
                    </div>
                    <div className="text-right text-sm text-gray-700">
                      <div>الكمية: <strong>{it.qty}</strong></div>
                      <div>السعر: {it.price}</div>
                    </div>
                  </div>
                  <p className="text-xs text-gray-500 mb-2">إجمالي: <strong>{it.total}</strong></p>
                  <div className="flex gap-2 text-sm">
                    <button onClick={()=>handleEdit(it.id)} className="flex-1 flex items-center justify-center gap-1 bg-blue-600 text-white rounded py-1"><Edit size={14}/> تعديل</button>
                    <button onClick={()=>{ setWithdraw({ ...withdraw, itemId: it.id }); setView('withdraw')}} className="flex-1 flex items-center justify-center gap-1 bg-yellow-500 text-white rounded py-1"><ArrowDownCircle size={14}/> سحب</button>
                    <button onClick={()=>handleDelete(it.id)} className="flex-1 flex items-center justify-center gap-1 bg-red-600 text-white rounded py-1"><Trash2 size={14}/> حذف</button>
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        {view==='add' && (
          <section className="bg-white p-4 rounded-lg shadow-md">
            <h2 className="text-lg font-semibold mb-3 flex items-center gap-2"><Plus/> {form.id? 'تعديل الصنف': 'إضافة صنف جديد'}</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <label className="flex flex-col"><span>رقم الصنف</span><input value={form.code} onChange={(e)=>setForm({...form, code:e.target.value})} className="p-2 border rounded"/></label>
              <label className="flex flex-col"><span>اسم الصنف *</span><input value={form.name} onChange={(e)=>setForm({...form, name:e.target.value})} className="p-2 border rounded"/></label>
              <label className="flex flex-col"><span>الكمية *</span><input type="number" value={form.qty} onChange={(e)=>setForm({...form, qty:e.target.value})} className="p-2 border rounded"/></label>
              <label className="flex flex-col"><span>الوحدة</span><input value={form.unit} onChange={(e)=>setForm({...form, unit:e.target.value})} className="p-2 border rounded"/></label>
              <label className="flex flex-col"><span>سعر الوحدة *</span><input type="number" value={form.price} onChange={(e)=>setForm({...form, price:e.target.value})} className="p-2 border rounded"/></label>
              <label className="flex flex-col"><span>حد التنبيه</span><input type="number" value={form.alertLevel} onChange={(e)=>setForm({...form, alertLevel:e.target.value})} className="p-2 border rounded"/></label>
              <label className="flex flex-col md:col-span-2"><span>ملاحظات</span><textarea value={form.notes} onChange={(e)=>setForm({...form, notes:e.target.value})} className="p-2 border rounded"/></label>
            </div>
            <div className="mt-3 flex gap-2"><button onClick={handleSaveItem} className="px-4 py-2 bg-blue-600 text-white rounded">حفظ</button><button onClick={()=>setView('dashboard')} className="px-4 py-2 bg-gray-200 rounded">رجوع</button></div>
          </section>
        )}

        {view==='withdraw' && (
          <section className="bg-white p-4 rounded-lg shadow-md">
            <h2 className="text-lg font-semibold mb-3 flex items-center gap-2"><ArrowDownCircle/> سحب كمية</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <label className="flex flex-col"><span>اختر الصنف</span><select value={withdraw.itemId} onChange={(e)=>setWithdraw({...withdraw, itemId:e.target.value})} className="p-2 border rounded"><option value="">-- اختر --</option>{items.map(it=>(<option key={it.id} value={it.id}>{it.name} (المتبقي: {it.qty})</option>))}</select></label>
              <label className="flex flex-col"><span>الكمية المسحوبة</span><input type="number" value={withdraw.qty} onChange={(e)=>setWithdraw({...withdraw, qty:e.target.value})} className="p-2 border rounded"/></label>
              <label className="flex flex-col md:col-span-2"><span>ملاحظات</span><input value={withdraw.notes} onChange={(e)=>setWithdraw({...withdraw, notes:e.target.value})} className="p-2 border rounded"/></label>
            </div>
            <div className="mt-3 flex gap-2"><button onClick={handleWithdraw} className="px-4 py-2 bg-yellow-600 text-white rounded">تنفيذ السحب</button><button onClick={()=>setView('dashboard')} className="px-4 py-2 bg-gray-200 rounded">إلغاء</button></div>
          </section>
        )}

        {view==='reports' && (
          <section className="bg-white p-4 rounded-lg shadow-md">
            <h2 className="text-lg font-semibold mb-3 flex items-center gap-2"><FileText/> التقارير</h2>
            <div className="mb-3">إجمالي قيمة المخزون: <strong>{totalStockValue.toFixed(2)}</strong></div>
            <div className="overflow-x-auto"><table className="w-full text-sm border border-gray-200"><thead className="bg-gray-100"><tr><th className="p-2 border">رمز</th><th className="p-2 border">اسم</th><th className="p-2 border">كمية</th><th className="p-2 border">وحدة</th><th className="p-2 border">سعر</th><th className="p-2 border">إجمالي</th><th className="p-2 border">تاريخ</th></tr></thead><tbody>{items.map(it=>(<tr key={it.id} className={`${it.qty<=it.alertLevel? 'bg-red-50':''}`}><td className="p-2 border">{it.code}</td><td className="p-2 border">{it.name}</td><td className="p-2 border">{it.qty}</td><td className="p-2 border">{it.unit}</td><td className="p-2 border">{it.price}</td><td className="p-2 border">{it.total}</td><td className="p-2 border">{it.date}</td></tr>))}</tbody></table></div>
            <div className="mt-3 flex gap-2"><button onClick={exportExcel} className="px-3 py-1 bg-green-600 text-white rounded flex items-center gap-1"><FileSpreadsheet size={14}/> Excel</button><button onClick={exportPDF} className="px-3 py-1 bg-red-600 text-white rounded flex items-center gap-1"><FileText size={14}/> PDF</button></div>
          </section>
        )}

        <footer className="mt-6 text-sm text-gray-500">نسخة مبدئية جاهزة — أخبرني إذا تريد رفعها لسيرفر أو ربطها بقاعدة بيانات.</footer>

      </div>
    </div>
  )
}
