import React from 'react'

export default function NavButton({ icon: Icon, label, active, onClick, className = '' }){
  const base = active ? 'bg-blue-600 text-white' : 'bg-white text-gray-800 hover:bg-gray-100'
  return (
    <button onClick={onClick} className={`flex items-center gap-2 px-3 py-2 rounded-md font-medium transition ${base} ${className}`}>
      <Icon size={18} />
      <span>{label}</span>
    </button>
  )
}
